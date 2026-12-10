import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import type { CardPersonalization, CardTextSize } from "@/types/card";
import { getCardTemplate } from "@/lib/cards/catalog";
import { birthdayArtDemo, isBirthdayArtSlug } from "@/lib/cards/birthday/designs";
import { generalArtDemo, isGeneralArtSlug } from "@/lib/cards/general/designs";
import { SUNSHINE_DEMO } from "@/lib/cards/personalization";
import { SKY_DEMO } from "@/lib/cards/sky-demo";
import { WISH_DEMO } from "@/lib/cards/wish-demo";
import { renderRecipientCard } from "@/components/cards/RecipientCard";
import "./widget.css";

export interface MountCardOptions {
  slug: string;
  content?: Partial<CardPersonalization>;
  embedded?: boolean;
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
  registerApi: (api: {
    setDraft: (next: Partial<CardPersonalization>) => void;
    resetKey: () => void;
  }) => void;
}

function CardWidgetHost({ slug, initialDraft, embedded, registerApi }: HostProps) {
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

  return (
    <div
      key={instanceKey}
      className={`lm-card-widget ${embedded ? "lm-card-widget--embedded" : "lm-card-widget--fullscreen"}`}
    >
      {card}
    </div>
  );
}

/** Mounts any of the 18 interactive React card templates into a Shopify DOM node. */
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

  container.innerHTML = "";
  const root = createRoot(container);
  root.render(
    <StrictMode>
      <CardWidgetHost
        slug={options.slug}
        initialDraft={options.content}
        embedded={options.embedded ?? true}
        registerApi={registerApi}
      />
    </StrictMode>,
  );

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
    },
  };
}

declare global {
  interface Window {
    LittleMomentsCards?: {
      mount: typeof mountCard;
    };
  }
}

if (typeof window !== "undefined") {
  window.LittleMomentsCards = { mount: mountCard };
  window.dispatchEvent(new CustomEvent("little-moments:cards-ready"));
}
