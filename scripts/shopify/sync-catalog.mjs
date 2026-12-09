#!/usr/bin/env node
/**
 * Idempotent catalog sync from src/lib/cards/catalog.ts -> Shopify Admin GraphQL API.
 *
 * Uses Shopify Dev Dashboard Client Credentials Grant (24h dynamic token exchange),
 * reading SHOPIFY_STORE_DOMAIN, SHOPIFY_CLIENT_ID, and SHOPIFY_CLIENT_SECRET from .env.local.
 *
 * Usage:
 *   npm run build
 *   npm run shopify:render-thumbs
 *   npm run shopify:sync -- --status DRAFT --price 0.00
 *
 * Options:
 *   --status DRAFT|ACTIVE     Product status (default: DRAFT)
 *   --price 0.00              Price per card in store currency (default: 0.00)
 *   --app-url https://...     Optional live app URL for interactive preview links
 *   --publish                 Also publish products & collections to Online Store
 *   --refresh-media           Replace existing product images with current local media
 *   --dry-run                 Print planned sync without calling Shopify mutations
 */

import { existsSync, readFileSync, statSync } from "node:fs";
import { registerHooks } from "node:module";
import { basename, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const REPO_ROOT = resolve(import.meta.dirname, "..", "..");
const API_VERSION = "2026-01";

// Resolve `@/*` TypeScript path aliases so this script imports src/lib/shopify/catalog-export.ts directly.
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/")) {
      const base = join(REPO_ROOT, "src", specifier.slice(2));
      for (const candidate of [base, `${base}.ts`, `${base}.tsx`, join(base, "index.ts")]) {
        if (existsSync(candidate) && statSync(candidate).isFile()) {
          return nextResolve(pathToFileURL(candidate).href, context);
        }
      }
    }
    if (specifier.startsWith(".") && context.parentURL?.startsWith("file:")) {
      const parentDir = resolve(fileURLToPath(context.parentURL), "..");
      const base = resolve(parentDir, specifier);
      for (const candidate of [`${base}.ts`, `${base}.tsx`, join(base, "index.ts")]) {
        if (existsSync(candidate) && statSync(candidate).isFile()) {
          return nextResolve(pathToFileURL(candidate).href, context);
        }
      }
    }
    return nextResolve(specifier, context);
  },
});

function loadEnvLocal() {
  const envPath = join(REPO_ROOT, ".env.local");
  const env = { ...process.env };
  if (!existsSync(envPath)) return env;
  const raw = readFileSync(envPath, "utf8");
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const idx = trimmed.indexOf("=");
    if (idx === -1) continue;
    const key = trimmed.slice(0, idx).trim();
    const val = trimmed.slice(idx + 1).trim().replace(/^["']|["']$/g, "");
    if (!env[key]) env[key] = val;
  }
  return env;
}

function parseArgs(argv) {
  const opts = {
    status: "DRAFT",
    price: "0.00",
    appUrl: "",
    publish: false,
    refreshMedia: false,
    dryRun: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--status" && argv[i + 1]) opts.status = argv[++i].toUpperCase();
    else if (arg === "--price" && argv[i + 1]) opts.price = argv[++i];
    else if (arg === "--app-url" && argv[i + 1]) opts.appUrl = argv[++i];
    else if (arg === "--publish") opts.publish = true;
    else if (arg === "--refresh-media") opts.refreshMedia = true;
    else if (arg === "--dry-run") opts.dryRun = true;
  }
  if (opts.status !== "DRAFT" && opts.status !== "ACTIVE") {
    throw new Error(`Invalid --status "${opts.status}". Use DRAFT or ACTIVE.`);
  }
  return opts;
}

async function fetchAccessToken(domain, clientId, clientSecret) {
  const res = await fetch(`https://${domain}/admin/oauth/access_token`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: "client_credentials",
    }),
  });
  if (!res.ok) {
    throw new Error(`Shopify token exchange failed (${res.status}): ${(await res.text()).slice(0, 300)}`);
  }
  const data = await res.json();
  if (!data.access_token) throw new Error("Shopify token response did not include access_token.");
  return data.access_token;
}

function createGraphqlClient(domain, token) {
  const endpoint = `https://${domain}/admin/api/${API_VERSION}/graphql.json`;
  return async function gql(query, variables = {}) {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Shopify-Access-Token": token,
      },
      body: JSON.stringify({ query, variables }),
    });
    const json = await res.json();
    if (!res.ok || json.errors) {
      throw new Error(`Shopify GraphQL error (${res.status}): ${JSON.stringify(json.errors || json)}`);
    }
    return json.data;
  };
}

function assertNoUserErrors(label, userErrors) {
  if (userErrors && userErrors.length > 0) {
    throw new Error(`${label} failed: ${JSON.stringify(userErrors)}`);
  }
}

async function ensureMetafieldDefinition(gql) {
  const data = await gql(
    `mutation CreateTemplateSlugDef($definition: MetafieldDefinitionInput!) {
      metafieldDefinitionCreate(definition: $definition) {
        createdDefinition { id }
        userErrors { field message code }
      }
    }`,
    {
      definition: {
        name: "Template Slug",
        namespace: "little_moments",
        key: "template_slug",
        description: "Links this Shopify digital product to its interactive Little Moments card template slug.",
        type: "single_line_text_field",
        ownerType: "PRODUCT",
        pin: true,
      },
    },
  );
  const errors = data.metafieldDefinitionCreate.userErrors || [];
  const realErrors = errors.filter((e) => e.code !== "TAKEN" && !/already exists|in use/i.test(e.message));
  assertNoUserErrors("metafieldDefinitionCreate", realErrors);
}

async function upsertCollection(gql, col) {
  const existing = await gql(
    `query CollectionByHandle($handle: String!) {
      collectionByHandle(handle: $handle) { id handle title }
    }`,
    { handle: col.handle },
  );

  if (existing.collectionByHandle) {
    const id = existing.collectionByHandle.id;
    const upd = await gql(
      `mutation CollectionUpdate($input: CollectionInput!) {
        collectionUpdate(input: $input) {
          collection { id handle title }
          userErrors { field message }
        }
      }`,
      {
        input: {
          id,
          title: col.title,
          descriptionHtml: col.descriptionHtml,
        },
      },
    );
    assertNoUserErrors(`collectionUpdate(${col.handle})`, upd.collectionUpdate.userErrors);
    return { id, action: "updated" };
  }

  const created = await gql(
    `mutation CollectionCreate($input: CollectionInput!) {
      collectionCreate(input: $input) {
        collection { id handle title }
        userErrors { field message }
      }
    }`,
    {
      input: {
        handle: col.handle,
        title: col.title,
        descriptionHtml: col.descriptionHtml,
      },
    },
  );
  assertNoUserErrors(`collectionCreate(${col.handle})`, created.collectionCreate.userErrors);
  return { id: created.collectionCreate.collection.id, action: "created" };
}

async function stageAndUploadMedia(gql, productId, mediaSpecs) {
  const inputs = mediaSpecs.map((spec) => {
    const absPath = join(REPO_ROOT, spec.relativePath);
    if (!existsSync(absPath)) {
      throw new Error(
        `Missing product image "${spec.relativePath}". Run \`npm run build && npm run shopify:render-thumbs\` first.`,
      );
    }
    const bytes = readFileSync(absPath);
    return { spec, bytes, filename: basename(absPath) };
  });

  const staged = await gql(
    `mutation StagedUploadsCreate($input: [StagedUploadInput!]!) {
      stagedUploadsCreate(input: $input) {
        stagedTargets {
          url
          resourceUrl
          parameters { name value }
        }
        userErrors { field message }
      }
    }`,
    {
      input: inputs.map(({ spec, bytes, filename }) => ({
        resource: "PRODUCT_IMAGE",
        filename,
        mimeType: spec.mimeType,
        fileSize: String(bytes.length),
        httpMethod: "POST",
      })),
    },
  );
  assertNoUserErrors("stagedUploadsCreate", staged.stagedUploadsCreate.userErrors);

  const targets = staged.stagedUploadsCreate.stagedTargets;
  const mediaInputs = [];

  for (let i = 0; i < inputs.length; i++) {
    const target = targets[i];
    const { spec, bytes, filename } = inputs[i];
    const form = new FormData();
    for (const param of target.parameters) {
      form.append(param.name, param.value);
    }
    form.append("file", new Blob([bytes], { type: spec.mimeType }), filename);

    const uploadRes = await fetch(target.url, { method: "POST", body: form });
    if (!uploadRes.ok) {
      throw new Error(`Staged upload failed for ${filename} (${uploadRes.status}): ${(await uploadRes.text()).slice(0, 200)}`);
    }
    mediaInputs.push({
      originalSource: target.resourceUrl,
      alt: spec.alt,
      mediaContentType: "IMAGE",
    });
  }

  const attached = await gql(
    `mutation ProductCreateMedia($productId: ID!, $media: [CreateMediaInput!]!) {
      productCreateMedia(productId: $productId, media: $media) {
        media { id status }
        mediaUserErrors { field message }
      }
    }`,
    { productId, media: mediaInputs },
  );
  assertNoUserErrors("productCreateMedia", attached.productCreateMedia.mediaUserErrors);
}

async function deleteProductMedia(gql, productId, mediaIds) {
  if (!mediaIds.length) return;
  const del = await gql(
    `mutation ProductDeleteMedia($productId: ID!, $mediaIds: [ID!]!) {
      productDeleteMedia(productId: $productId, mediaIds: $mediaIds) {
        deletedMediaIds
        mediaUserErrors { field message }
      }
    }`,
    { productId, mediaIds },
  );
  assertNoUserErrors("productDeleteMedia", del.productDeleteMedia.mediaUserErrors);
}

async function upsertProduct(gql, prod, { refreshMedia }) {
  const existing = await gql(
    `query ProductByHandle($handle: String!) {
      productByHandle(handle: $handle) {
        id
        handle
        variants(first: 1) { nodes { id } }
        media(first: 20) { nodes { id } }
      }
    }`,
    { handle: prod.handle },
  );

  let productId;
  let variantId;
  let existingMediaIds = [];
  let action;

  if (existing.productByHandle) {
    productId = existing.productByHandle.id;
    variantId = existing.productByHandle.variants.nodes[0]?.id;
    existingMediaIds = existing.productByHandle.media.nodes.map((n) => n.id);
    const upd = await gql(
      `mutation ProductUpdate($product: ProductUpdateInput!) {
        productUpdate(product: $product) {
          product { id variants(first: 1) { nodes { id } } }
          userErrors { field message }
        }
      }`,
      {
        product: {
          id: productId,
          title: prod.title,
          descriptionHtml: prod.descriptionHtml,
          productType: prod.productType,
          vendor: prod.vendor,
          status: prod.status,
          tags: [...prod.tags],
          metafields: [prod.metafield],
        },
      },
    );
    assertNoUserErrors(`productUpdate(${prod.handle})`, upd.productUpdate.userErrors);
    variantId = variantId || upd.productUpdate.product.variants.nodes[0]?.id;
    action = "updated";
  } else {
    const created = await gql(
      `mutation ProductCreate($product: ProductCreateInput!) {
        productCreate(product: $product) {
          product { id variants(first: 1) { nodes { id } } }
          userErrors { field message }
        }
      }`,
      {
        product: {
          handle: prod.handle,
          title: prod.title,
          descriptionHtml: prod.descriptionHtml,
          productType: prod.productType,
          vendor: prod.vendor,
          status: prod.status,
          tags: [...prod.tags],
          metafields: [prod.metafield],
        },
      },
    );
    assertNoUserErrors(`productCreate(${prod.handle})`, created.productCreate.userErrors);
    productId = created.productCreate.product.id;
    variantId = created.productCreate.product.variants.nodes[0]?.id;
    action = "created";
  }

  if (variantId) {
    const varUpd = await gql(
      `mutation VariantUpdate($productId: ID!, $variants: [ProductVariantsBulkInput!]!) {
        productVariantsBulkUpdate(productId: $productId, variants: $variants) {
          productVariants { id price }
          userErrors { field message }
        }
      }`,
      {
        productId,
        variants: [
          {
            id: variantId,
            price: prod.price,
            inventoryItem: {
              tracked: false,
              requiresShipping: false,
            },
          },
        ],
      },
    );
    assertNoUserErrors(`productVariantsBulkUpdate(${prod.handle})`, varUpd.productVariantsBulkUpdate.userErrors);
  }

  let mediaUploaded = 0;
  if (refreshMedia && existingMediaIds.length > 0) {
    await deleteProductMedia(gql, productId, existingMediaIds);
    existingMediaIds = [];
  }
  if (existingMediaIds.length === 0) {
    await stageAndUploadMedia(gql, productId, prod.media);
    mediaUploaded = prod.media.length;
  }

  return { id: productId, action, mediaUploaded };
}

async function addProductsToCollection(gql, collectionId, productIds) {
  if (!productIds.length) return;
  const res = await gql(
    `mutation CollectionAddProducts($id: ID!, $productIds: [ID!]!) {
      collectionAddProducts(id: $id, productIds: $productIds) {
        collection { id }
        userErrors { field message }
      }
    }`,
    { id: collectionId, productIds },
  );
  // Ignore benign "already in collection" errors on idempotent re-runs
  const errors = (res.collectionAddProducts.userErrors || []).filter(
    (e) => !/already|exists/i.test(e.message),
  );
  assertNoUserErrors("collectionAddProducts", errors);
}

async function getOnlineStorePublicationId(gql) {
  const data = await gql(`{
    publications(first: 20) {
      nodes { id name }
    }
  }`);
  const pub = data.publications.nodes.find((p) => /online store/i.test(p.name));
  return pub?.id || null;
}

async function publishResource(gql, id, publicationId) {
  const res = await gql(
    `mutation PublishResource($id: ID!, $input: [PublicationInput!]!) {
      publishablePublish(id: $id, input: $input) {
        userErrors { field message }
      }
    }`,
    { id, input: [{ publicationId }] },
  );
  assertNoUserErrors("publishablePublish", res.publishablePublish.userErrors);
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const env = loadEnvLocal();

  const { buildShopifyCollections, buildShopifyProducts } = await import(
    pathToFileURL(join(REPO_ROOT, "src", "lib", "shopify", "catalog-export.ts")).href
  );

  const previewAppUrl = opts.appUrl || env.SHOPIFY_PREVIEW_APP_URL || "";
  const collections = buildShopifyCollections();
  const products = buildShopifyProducts({
    status: opts.status,
    price: opts.price,
    previewAppUrl,
  });

  // Verify every required local image exists before calling Shopify.
  for (const prod of products) {
    for (const media of prod.media) {
      const absPath = join(REPO_ROOT, media.relativePath);
      if (!existsSync(absPath)) {
        throw new Error(
          `Missing local media "${media.relativePath}" for "${prod.slug}". Run \`npm run build && npm run shopify:render-thumbs\` first.`,
        );
      }
    }
  }

  if (opts.dryRun) {
    console.log(`[dry-run] Collections (${collections.length}):`, collections.map((c) => c.handle).join(", "));
    console.log(`[dry-run] Products (${products.length}, status=${opts.status}, price=$${opts.price}):`);
    for (const p of products) {
      console.log(`  - ${p.handle} (${p.collectionHandle}) -> ${p.media.length} image(s)`);
    }
    return;
  }

  const domain = (env.SHOPIFY_STORE_DOMAIN || "").replace(/^https?:\/\//, "").replace(/\/.*$/, "");
  const clientId = env.SHOPIFY_CLIENT_ID || "";
  const clientSecret = env.SHOPIFY_CLIENT_SECRET || "";
  if (!domain || !clientId || !clientSecret) {
    throw new Error("Missing SHOPIFY_STORE_DOMAIN, SHOPIFY_CLIENT_ID, or SHOPIFY_CLIENT_SECRET in .env.local.");
  }

  const token = await fetchAccessToken(domain, clientId, clientSecret);
  const gql = createGraphqlClient(domain, token);

  await ensureMetafieldDefinition(gql);

  const collectionIds = new Map();
  for (const col of collections) {
    const res = await upsertCollection(gql, col);
    collectionIds.set(col.handle, res.id);
    console.log(`Collection ${res.action}: ${col.title} (${col.handle})`);
  }

  const productsByCollection = new Map(collections.map((c) => [c.handle, []]));
  const syncedProductIds = [];
  for (const prod of products) {
    const res = await upsertProduct(gql, prod, { refreshMedia: opts.refreshMedia });
    syncedProductIds.push(res.id);
    productsByCollection.get(prod.collectionHandle)?.push(res.id);
    console.log(
      `Product ${res.action}: ${prod.title} (${prod.handle}) | ${prod.status} | $${prod.price} | media uploaded: ${res.mediaUploaded}`,
    );
  }

  for (const [handle, ids] of productsByCollection.entries()) {
    const colId = collectionIds.get(handle);
    if (colId && ids.length > 0) {
      await addProductsToCollection(gql, colId, ids);
      console.log(`Assigned ${ids.length} product(s) to collection "${handle}".`);
    }
  }

  if (opts.publish) {
    const pubId = await getOnlineStorePublicationId(gql);
    if (!pubId) {
      console.warn("Could not find Online Store publication; skipping publish step.");
    } else {
      for (const colId of collectionIds.values()) {
        await publishResource(gql, colId, pubId);
      }
      for (const prodId of syncedProductIds) {
        await publishResource(gql, prodId, pubId);
      }
      console.log(`Published ${collectionIds.size} collections and ${syncedProductIds.length} products to Online Store.`);
    }
  }

  const storeHandle = domain.replace(/\.myshopify\.com$/i, "");
  console.log(`\nSync complete! Review products at: https://admin.shopify.com/store/${storeHandle}/products`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
