/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import type { CardPersonalization, CardTextSize } from "@/types/card";
import { KeepsakeStage } from "@/components/cards/KeepsakeStage";
import { renderRecipientCard } from "@/components/cards/RecipientCard";
import { getCardTemplate } from "@/lib/cards/catalog";
import { birthdayArtDemo, isBirthdayArtSlug } from "@/lib/cards/birthday/designs";
import { animalArtDemo, isAnimalArtSlug } from "@/lib/cards/cute-animals/designs";
import { generalArtDemo, isGeneralArtSlug } from "@/lib/cards/general/designs";
import { SUNSHINE_DEMO } from "@/lib/cards/personalization";
import { SKY_DEMO } from "@/lib/cards/sky-demo";
import { WISH_DEMO } from "@/lib/cards/wish-demo";
import { extractKeepsakeToken } from "@/lib/shopify/fulfillment";
import styles from "./KeepsakeHashViewer.module.css";

const DEFAULT_API_URL = "https://zrgnwwrfrchhgmznbblb.supabase.co/functions/v1/get-card";
const DEFAULT_STOREFRONT_URL = "https://littlemomentscards.me";

type ViewerState =
  | { status: "loading" }
  | { status: "ready"; slug: string; content: CardPersonalization; isDemo: boolean }
  | { status: "not-found"; title: string; message: string }
  | { status: "error"; title: string; message: string };

type FetchResult = {
  requestKey: string;
  state: ViewerState;
};

type ParsedLocation =
  | { kind: "hydrating" }
  | { kind: "resolved"; state: ViewerState }
  | { kind: "token"; token: string };

function normalizeTextSize(value: unknown): CardTextSize {
  if (value === "small" || value === "medium" || value === "large") return value;
  return "medium";
}

function getDemoContent(slug: string): CardPersonalization | null {
  const template = getCardTemplate(slug);
  if (!template) return null;
  if (template.theme === "city-postcard") return template.postcardDemo;
  if (slug === "little-sunshine") return SUNSHINE_DEMO;
  if (slug === "same-sky") return SKY_DEMO;
  if (slug === "make-a-wish") return WISH_DEMO;
  if (isBirthdayArtSlug(slug)) return birthdayArtDemo[slug];
  if (isAnimalArtSlug(slug)) return animalArtDemo[slug];
  if (isGeneralArtSlug(slug)) return generalArtDemo[slug];
  return null;
}

function subscribeLocation(onStoreChange: () => void): () => void {
  window.addEventListener("hashchange", onStoreChange);
  window.addEventListener("popstate", onStoreChange);
  return () => {
    window.removeEventListener("hashchange", onStoreChange);
    window.removeEventListener("popstate", onStoreChange);
  };
}

function getLocationSnapshot(): string {
  return `${window.location.hash}\0${window.location.search}`;
}

function getServerLocationSnapshot(): string {
  return "";
}

function parseLocationSnapshot(snapshot: string): ParsedLocation {
  if (!snapshot) return { kind: "hydrating" };
  const sepIndex = snapshot.indexOf("\0");
  const hash = sepIndex >= 0 ? snapshot.slice(0, sepIndex) : snapshot;
  const search = sepIndex >= 0 ? snapshot.slice(sepIndex + 1) : "";

  const demoMatch = hash.match(/^#demo=([a-z0-9-]+)$/i);
  if (demoMatch) {
    const slug = demoMatch[1].toLowerCase();
    const demo = getDemoContent(slug);
    if (!demo) {
      return {
        kind: "resolved",
        state: {
          status: "not-found",
          title: "This card preview wasn't found",
          message: "Double-check the link or browse the Little Moments collection.",
        },
      };
    }
    return {
      kind: "resolved",
      state: { status: "ready", slug, content: demo, isDemo: true },
    };
  }

  const token = extractKeepsakeToken(hash, search);
  if (!token) {
    return {
      kind: "resolved",
      state: {
        status: "not-found",
        title: "This card link isn't valid",
        message: "Double-check that you copied the full private link from your email or message.",
      },
    };
  }

  return { kind: "token", token };
}

export function KeepsakeHashViewer() {
  const locationSnapshot = useSyncExternalStore(
    subscribeLocation,
    getLocationSnapshot,
    getServerLocationSnapshot,
  );
  const [fetchResult, setFetchResult] = useState<FetchResult | null>(null);
  const [replayKey, setReplayKey] = useState(0);
  const [retryCount, setRetryCount] = useState(0);

  const apiUrl = (process.env.NEXT_PUBLIC_KEEPSAKE_API_URL || DEFAULT_API_URL).trim();
  const storefrontUrl = (
    process.env.NEXT_PUBLIC_STOREFRONT_URL || DEFAULT_STOREFRONT_URL
  )
    .trim()
    .replace(/\/+$/, "");

  const parsed = parseLocationSnapshot(locationSnapshot);
  const activeToken = parsed.kind === "token" ? parsed.token : null;
  const requestKey = activeToken ? `${activeToken}:${retryCount}` : null;

  useEffect(() => {
    if (!activeToken || !requestKey) return;
    const controller = new AbortController();

    async function fetchCard(token: string, key: string) {
      try {
        const res = await fetch(apiUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token }),
          cache: "no-store",
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        if (res.status === 404) {
          setFetchResult({
            requestKey: key,
            state: {
              status: "not-found",
              title: "This card is no longer available",
              message:
                "Private card links expire automatically for privacy, or the link may be incomplete.",
            },
          });
          return;
        }

        if (!res.ok) {
          setFetchResult({
            requestKey: key,
            state: {
              status: "error",
              title: "Couldn't open your card right now",
              message: "Please check your connection and try again in a moment.",
            },
          });
          return;
        }

        const data = (await res.json()) as {
          templateSlug?: unknown;
          recipientName?: unknown;
          senderName?: unknown;
          message?: unknown;
          textSize?: unknown;
        };

        if (
          typeof data.templateSlug !== "string" ||
          !getCardTemplate(data.templateSlug) ||
          typeof data.recipientName !== "string" ||
          typeof data.senderName !== "string" ||
          typeof data.message !== "string"
        ) {
          setFetchResult({
            requestKey: key,
            state: {
              status: "not-found",
              title: "This card couldn't be displayed",
              message: "The card template in this link is no longer available.",
            },
          });
          return;
        }

        setFetchResult({
          requestKey: key,
          state: {
            status: "ready",
            slug: data.templateSlug,
            isDemo: false,
            content: {
              recipientName: data.recipientName,
              senderName: data.senderName,
              message: data.message,
              textSize: normalizeTextSize(data.textSize),
            },
          },
        });
      } catch (err) {
        if (
          controller.signal.aborted ||
          (err instanceof Error && err.name === "AbortError")
        ) {
          return;
        }
        setFetchResult({
          requestKey: key,
          state: {
            status: "error",
            title: "Couldn't open your card right now",
            message: "Please check your connection and try again in a moment.",
          },
        });
      }
    }

    void fetchCard(activeToken, requestKey);
    return () => {
      controller.abort();
    };
  }, [activeToken, apiUrl, requestKey]);

  const state: ViewerState =
    parsed.kind === "hydrating"
      ? { status: "loading" }
      : parsed.kind === "resolved"
        ? parsed.state
        : fetchResult && fetchResult.requestKey === requestKey
          ? fetchResult.state
          : { status: "loading" };

  if (state.status === "loading") {
    return (
      <main className={styles.shell} aria-busy="true">
        <div className={styles.candleGlow} aria-hidden="true" />
        <div className={styles.loadingInner}>
          <img
            src="/email/envelope-sealed-cutout.webp"
            alt=""
            width={224}
            height={162}
            className={styles.envelopeImg}
          />
          <p className={styles.loadingCopy}>Unsealing your envelope…</p>
          <div className={styles.dots} aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
        </div>
        <span className={styles.brandMark}>little moments</span>
      </main>
    );
  }

  if (state.status === "not-found" || state.status === "error") {
    return (
      <main className={styles.shell}>
        <div className={styles.candleGlow} aria-hidden="true" />
        <div className={styles.statusCard} role="alert">
          <img
            src="/email/brand-seal.png"
            alt=""
            width={54}
            height={54}
            className={styles.sealImg}
          />
          <p className={styles.eyebrow}>little moments</p>
          <h1 className={styles.heading}>{state.title}</h1>
          <p className={styles.copy}>{state.message}</p>
          <div className={styles.actions}>
            {state.status === "error" ? (
              <button
                type="button"
                className={styles.primaryBtn}
                onClick={() => setRetryCount((n) => n + 1)}
              >
                Try again
              </button>
            ) : null}
            <a className={styles.linkBtn} href={storefrontUrl}>
              Visit little moments
            </a>
          </div>
        </div>
      </main>
    );
  }

  const cardElement = renderRecipientCard(state.slug, state.content);
  if (!cardElement) {
    return (
      <main className={styles.shell}>
        <div className={styles.candleGlow} aria-hidden="true" />
        <div className={styles.statusCard} role="alert">
          <img
            src="/email/brand-seal.png"
            alt=""
            width={54}
            height={54}
            className={styles.sealImg}
          />
          <p className={styles.eyebrow}>little moments</p>
          <h1 className={styles.heading}>This card couldn&apos;t be displayed</h1>
          <p className={styles.copy}>Please double-check the link or visit our shop.</p>
          <div className={styles.actions}>
            <a className={styles.linkBtn} href={storefrontUrl}>
              Visit little moments
            </a>
          </div>
        </div>
      </main>
    );
  }

  return (
    <KeepsakeStage
      slug={state.slug}
      brandHref={storefrontUrl}
      onReplay={() => setReplayKey((n) => n + 1)}
      onClose={state.isDemo ? () => { window.location.href = storefrontUrl; } : undefined}
      closeLabel={state.isDemo ? "← Back to shop" : undefined}
    >
      <div key={`${locationSnapshot}:${replayKey}`} className={styles.cardMount}>
        {cardElement}
      </div>
    </KeepsakeStage>
  );
}
