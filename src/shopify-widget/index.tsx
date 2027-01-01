import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import type { Root } from "react-dom/client";
import type { CardPersonalization, CardTextSize } from "@/types/card";
import { getCardTemplate } from "@/lib/cards/catalog";
import { birthdayArtDemo, isBirthdayArtSlug } from "@/lib/cards/birthday/designs";
import { animalArtDemo, isAnimalArtSlug } from "@/lib/cards/cute-animals/designs";
import { generalArtDemo, isGeneralArtSlug } from "@/lib/cards/general/designs";
import { SUNSHINE_DEMO } from "@/lib/cards/personalization";
import { SKY_DEMO } from "@/lib/cards/sky-demo";
import { WISH_DEMO } from "@/lib/cards/wish-demo";
import { renderRecipientCard } from "@/components/cards/RecipientCard";
import { KeepsakeStage } from "@/components/cards/KeepsakeStage";
import "./widget.css";

export interface MountCardOptions {
  slug: string;
  content?: Partial<CardPersonalization>;
  embedded?: boolean;
  onClose?: () => void;
  closeLabel?: string;
}

/** Returns true if the given card slug matches a published card template. */
export function hasCard(slug: string): boolean {
  return getCardTemplate(slug) !== undefined;
}

export interface MountedCardHandle {
  update: (next: Partial<CardPersonalization>) => void;
  reset: () => void;
  unmount: () => void;
}

function getSampleContent(slug: string): CardPersonalization {
  const template = getCardTemplate(slug);
  if (template?.theme === "city-postcard") {
    return { ...template.postcardDemo };
  }
  if (isBirthdayArtSlug(slug)) {
    return { ...birthdayArtDemo[slug] };
  }
  if (isAnimalArtSlug(slug)) {
    return { ...animalArtDemo[slug] };
  }
  if (isGeneralArtSlug(slug)) {
    return { ...generalArtDemo[slug] };
  }
  if (slug === "same-sky") return { ...SKY_DEMO };
  if (slug === "make-a-wish") return { ...WISH_DEMO };
  return { ...SUNSHINE_DEMO };
}

function normalizeTextSize(
  value: string | undefined,
  fallback: CardTextSize | undefined,
): CardTextSize | undefined {
  if (!value) return fallback;
  const lower = value.toLowerCase();
  if (lower === "small" || lower === "s") return "small";
  if (lower === "medium" || lower === "m") return "medium";
  if (lower === "large" || lower === "l") return "large";
  return fallback;
}

function mergePersonalization(
  sample: CardPersonalization,
  draft?: Partial<CardPersonalization>,
): CardPersonalization {
  if (!draft) return sample;
  const textSize = normalizeTextSize(draft.textSize, sample.textSize);

  return {
    recipientName: draft.recipientName?.trim() ? draft.recipientName : sample.recipientName,
    senderName: draft.senderName?.trim() ? draft.senderName : sample.senderName,
    message: draft.message?.trim() ? draft.message : sample.message,
    textSize,
  };
}

interface HostProps {
  slug: string;
  initialDraft?: Partial<CardPersonalization>;
  embedded: boolean;
  onClose?: () => void;
  closeLabel?: string;
  registerApi: (api: {
    setDraft: (next: Partial<CardPersonalization>) => void;
    resetKey: () => void;
  }) => void;
}

function CardWidgetHost({
  slug,
  initialDraft,
  embedded,
  onClose,
  closeLabel,
  registerApi,
}: HostProps) {
  const sample = getSampleContent(slug);
  const [draft, setDraft] = useState<Partial<CardPersonalization>>(initialDraft ?? {});
  const [instanceKey, setInstanceKey] = useState(0);

  useEffect(() => {
    registerApi({
      setDraft: (next) => setDraft((prev) => ({ ...prev, ...next })),
      resetKey: () => setInstanceKey((k) => k + 1),
    });
  }, [registerApi]);

  const resolved = mergePersonalization(sample, draft);
  const card = renderRecipientCard(slug, resolved);

  if (!card) return null;

  if (!embedded) {
    return (
      <div className="lm-card-widget lm-card-widget--keepsake">
        <KeepsakeStage
          slug={slug}
          onReplay={() => setInstanceKey((k) => k + 1)}
          onClose={onClose}
          closeLabel={closeLabel}
        >
          <div key={instanceKey} style={{ width: "100%", height: "100%" }}>
            {card}
          </div>
        </KeepsakeStage>
      </div>
    );
  }

  return (
    <div key={instanceKey} className="lm-card-widget">
      {card}
    </div>
  );
}

/**
 * Collects card widget stylesheet and Google Fonts links from the parent document
 * so an embedded same-origin iframe renders with identical card styles and typography.
 */
function buildIframeHeadMarkup(): string {
  const tags: string[] = [];
  const links = document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]');
  links.forEach((link) => {
    const href = link.getAttribute("href") ?? "";
    if (
      href.includes("little-moments-cards") ||
      href.includes("fonts.googleapis.com")
    ) {
      tags.push(`<link rel="stylesheet" href="${href.replace(/"/g, "&quot;")}">`);
    }
  });
  return tags.join("\n");
}

function createEmbeddedFrameMount(container: HTMLElement): {
  mountTarget: HTMLElement;
  reveal: () => void;
  cleanup: () => void;
} {
  if (typeof window !== "undefined" && window.getComputedStyle(container).position === "static") {
    container.style.position = "relative";
  }

  const iframe = document.createElement("iframe");
  iframe.title = "Interactive greeting card preview";
  iframe.className = "lm-card-iframe";
  iframe.style.position = "absolute";
  iframe.style.inset = "0";
  iframe.style.width = "100%";
  iframe.style.height = "100%";
  iframe.style.border = "0";
  iframe.style.display = "block";
  iframe.style.background = "transparent";
  iframe.style.opacity = "0";
  iframe.style.transition = "opacity 220ms ease";

  // Keep any fallback <img> underneath visible until the iframe has rendered so there is no white flash.
  container.appendChild(iframe);

  const doc = iframe.contentDocument;
  if (!doc) {
    iframe.style.opacity = "1";
    return {
      mountTarget: container,
      reveal: () => {},
      cleanup: () => {
        iframe.remove();
      },
    };
  }

  // Inherit Shopify CDN asset map inside the iframe window as well.
  if (iframe.contentWindow && window.__LM_CARD_ASSETS__) {
    iframe.contentWindow.__LM_CARD_ASSETS__ = window.__LM_CARD_ASSETS__;
  }

  const headLinks = buildIframeHeadMarkup();
  doc.open();
  doc.write(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  ${headLinks}
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    html, body, #lm-frame-root {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100%;
      overflow: hidden;
      background: transparent;
      -webkit-font-smoothing: antialiased;
    }
  </style>
</head>
<body><div id="lm-frame-root"></div></body>
</html>`);
  doc.close();

  const frameRoot = doc.getElementById("lm-frame-root") ?? doc.body;

  let disposed = false;
  let revealed = false;
  let fallbackTimer: number | null = null;
  let raf1: number | null = null;
  let raf2: number | null = null;

  function showFrame() {
    if (disposed || revealed) return;
    revealed = true;
    if (fallbackTimer !== null) {
      window.clearTimeout(fallbackTimer);
      fallbackTimer = null;
    }
    raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        if (!disposed) {
          iframe.style.opacity = "1";
        }
      });
    });
  }

  function reveal() {
    if (disposed || revealed) return;
    const cardStylesheet = doc?.querySelector<HTMLLinkElement>(
      'link[rel="stylesheet"][href*="little-moments-cards"]',
    );
    if (cardStylesheet && !cardStylesheet.sheet) {
      cardStylesheet.addEventListener("load", showFrame, { once: true });
      cardStylesheet.addEventListener("error", showFrame, { once: true });
      fallbackTimer = window.setTimeout(showFrame, 350);
    } else {
      showFrame();
    }
  }

  return {
    mountTarget: frameRoot,
    reveal,
    cleanup: () => {
      disposed = true;
      if (fallbackTimer !== null) window.clearTimeout(fallbackTimer);
      if (raf1 !== null) window.cancelAnimationFrame(raf1);
      if (raf2 !== null) window.cancelAnimationFrame(raf2);
      iframe.remove();
    },
  };
}

/** Mounts any of the 49 interactive React card templates into a Shopify DOM node. */
export function mountCard(
  container: HTMLElement,
  options: MountCardOptions,
): MountedCardHandle {
  let hostApi: {
    setDraft: (next: Partial<CardPersonalization>) => void;
    resetKey: () => void;
  } | null = null;
  let pendingDraft: Partial<CardPersonalization> | null = null;

  const registerApi = (api: NonNullable<typeof hostApi>) => {
    hostApi = api;
    if (pendingDraft) {
      api.setDraft(pendingDraft);
      pendingDraft = null;
    }
  };

  const embedded = options.embedded ?? true;
  let root: Root;
  let cleanupFrame = () => {};
  let revealFrame = () => {};

  if (embedded) {
    // Embedded previews mount inside a same-origin iframe so each card's viewport units
    // (100vw, 100svh, mobile breakpoints) measure the preview frame instead of the browser window.
    const frame = createEmbeddedFrameMount(container);
    cleanupFrame = frame.cleanup;
    revealFrame = frame.reveal;
    root = createRoot(frame.mountTarget);
  } else {
    container.innerHTML = "";
    root = createRoot(container);
  }

  root.render(
    <StrictMode>
      <CardWidgetHost
        slug={options.slug}
        initialDraft={options.content}
        embedded={embedded}
        onClose={options.onClose}
        closeLabel={options.closeLabel}
        registerApi={registerApi}
      />
    </StrictMode>,
  );

  revealFrame();

  return {
    update(next) {
      if (hostApi) {
        hostApi.setDraft(next);
      } else {
        pendingDraft = { ...(pendingDraft ?? {}), ...next };
      }
    },
    reset() {
      hostApi?.resetKey();
    },
    unmount() {
      root.unmount();
      cleanupFrame();
    },
  };
}

declare global {
  interface Window {
    LittleMomentsCards?: {
      mount: typeof mountCard;
      hasCard: typeof hasCard;
    };
  }
}

if (typeof window !== "undefined") {
  window.LittleMomentsCards = { mount: mountCard, hasCard };
  window.dispatchEvent(new CustomEvent("little-moments:cards-ready"));
}
