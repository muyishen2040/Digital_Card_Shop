"use client";

import Link from "next/link";
import { useState, useSyncExternalStore, type FormEvent } from "react";
import { KeepsakeStage } from "@/components/cards/KeepsakeStage";
import { renderRecipientCard } from "@/components/cards/RecipientCard";
import {
  cardBrowseLabel,
  getCardTemplate,
  getCollectionFilters,
  getVisibleCardTemplates,
  type CollectionFilter as Filter,
} from "@/lib/cards/catalog";
import { CARD_TEXT_SIZES } from "@/lib/cards/text-size";
import type { CardTextSize } from "@/types/card";
import {
  BETA_RETENTION_OPTIONS,
  BETA_STARTER_NOTES,
  buildLivePreviewContent,
  validateBetaSendForm,
  type BetaRetentionDays,
} from "./beta-send";
import styles from "./BetaSendStudio.module.css";

const DEFAULT_API_URL =
  "https://zrgnwwrfrchhgmznbblb.supabase.co/functions/v1/send-beta-card";
const DEFAULT_CARD_SLUG = "hamster-stash";
const PASSCODE_STORAGE_KEY = "lm_beta_send_passcode";
const PASSCODE_EVENT = "lm-beta-passcode-change";

interface SendResult {
  keepsakeUrl: string;
  retentionDays: number;
  recipientEmailSent: boolean;
  senderEmailSent: boolean;
  recipientEmail: string | null;
  buyerEmail: string | null;
  cardTitle: string;
}

function is3dFlipSlug(slug: string): boolean {
  return slug.startsWith("city-postcard-") || slug === "same-sky";
}

function subscribeUrlCard(onStoreChange: () => void): () => void {
  window.addEventListener("popstate", onStoreChange);
  return () => window.removeEventListener("popstate", onStoreChange);
}

function getUrlCardSnapshot(): string {
  const params = new URLSearchParams(window.location.search);
  const candidate = (params.get("card") ?? "").trim().toLowerCase();
  return candidate && getCardTemplate(candidate) ? candidate : "";
}

function getEmptySnapshot(): string {
  return "";
}

function subscribeSavedPasscode(onStoreChange: () => void): () => void {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(PASSCODE_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(PASSCODE_EVENT, onStoreChange);
  };
}

function getSavedPasscodeSnapshot(): string {
  try {
    return window.localStorage.getItem(PASSCODE_STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

function persistPasscode(value: string): void {
  try {
    if (value) {
      window.localStorage.setItem(PASSCODE_STORAGE_KEY, value);
    } else {
      window.localStorage.removeItem(PASSCODE_STORAGE_KEY);
    }
    window.dispatchEvent(new Event(PASSCODE_EVENT));
  } catch {
    // Ignore storage failures in private browsing modes.
  }
}

export function BetaSendStudio() {
  const urlCardSlug = useSyncExternalStore(
    subscribeUrlCard,
    getUrlCardSnapshot,
    getEmptySnapshot,
  );
  const savedPasscode = useSyncExternalStore(
    subscribeSavedPasscode,
    getSavedPasscodeSnapshot,
    getEmptySnapshot,
  );

  const [collectionFilter, setCollectionFilter] = useState<Filter>("all");
  const [selectedSlugOverride, setSelectedSlugOverride] = useState<string | null>(null);
  const [recipientName, setRecipientName] = useState("");
  const [senderName, setSenderName] = useState("");
  const [message, setMessage] = useState("");
  const [textSize, setTextSize] = useState<CardTextSize>("medium");
  const [retentionDays, setRetentionDays] = useState<BetaRetentionDays>(7);
  const [buyerEmail, setBuyerEmail] = useState("");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [passcodeDraft, setPasscodeDraft] = useState<string | null>(null);
  const [showPasscode, setShowPasscode] = useState(false);

  const [replayKey, setReplayKey] = useState(0);
  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<SendResult | null>(null);
  const [copied, setCopied] = useState(false);

  const activeSlug = selectedSlugOverride ?? (urlCardSlug || DEFAULT_CARD_SLUG);
  const activeCard = getCardTemplate(activeSlug) ?? getCardTemplate(DEFAULT_CARD_SLUG)!;
  const filters = getCollectionFilters();
  const visibleCards = getVisibleCardTemplates(collectionFilter);
  const passcode = passcodeDraft ?? savedPasscode;

  const liveContent = buildLivePreviewContent(activeCard.slug, {
    recipientName,
    senderName,
    message,
    textSize,
  });

  const apiUrl = (process.env.NEXT_PUBLIC_BETA_SEND_API_URL || DEFAULT_API_URL).trim();

  function selectCard(nextSlug: string) {
    setSelectedSlugOverride(nextSlug);
    setReplayKey((k) => k + 1);
    setError("");
    setResult(null);
    setCopied(false);
  }

  function handleCollectionChange(nextFilter: Filter) {
    setCollectionFilter(nextFilter);
    const nextVisible = getVisibleCardTemplates(nextFilter);
    if (nextVisible.length > 0 && !nextVisible.some((card) => card.slug === activeCard.slug)) {
      selectCard(nextVisible[0].slug);
    }
  }

  function handleDraftEdit() {
    if (error) setError("");
    if (result) {
      setResult(null);
      setCopied(false);
    }
  }

  async function handleCopyLink(link: string) {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;

    const checked = validateBetaSendForm({
      templateSlug: activeCard.slug,
      recipientName,
      senderName,
      message,
      textSize,
      retentionDays,
      buyerEmail,
      recipientEmail,
      passcode,
    });

    if (!checked.ok) {
      setError(checked.error);
      return;
    }

    setSending(true);
    setError("");
    setResult(null);
    setCopied(false);

    try {
      const res = await fetch(apiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(checked.payload),
        cache: "no-store",
      });

      const data = (await res.json().catch(() => ({}))) as {
        error?: unknown;
        keepsakeUrl?: unknown;
        retentionDays?: unknown;
        recipientEmailSent?: unknown;
        senderEmailSent?: unknown;
      };

      if (!res.ok) {
        setError(
          typeof data.error === "string" && data.error.trim()
            ? data.error.trim()
            : "Couldn't send your card right now. Please try again.",
        );
        return;
      }

      if (typeof data.keepsakeUrl !== "string" || !data.keepsakeUrl) {
        setError("Card was created, but no link was returned.");
        return;
      }

      persistPasscode(checked.payload.passcode);
      setResult({
        keepsakeUrl: data.keepsakeUrl,
        retentionDays:
          typeof data.retentionDays === "number"
            ? data.retentionDays
            : checked.payload.retentionDays,
        recipientEmailSent: data.recipientEmailSent === true,
        senderEmailSent: data.senderEmailSent === true,
        recipientEmail: checked.payload.recipientEmail ?? null,
        buyerEmail: checked.payload.buyerEmail ?? null,
        cardTitle: checked.payload.title,
      });
    } catch {
      setError("Network error while sending. Please check your connection and try again.");
    } finally {
      setSending(false);
    }
  }

  const cardPreviewElement = renderRecipientCard(activeCard.slug, liveContent);

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link href="/" className={styles.brand}>
            little <em>moments</em>
          </Link>
          <div className={styles.headerRight}>
            <Link href="/" className={styles.headerLink}>
              Browse all 58 cards
            </Link>
            <span className={styles.betaBadge}>Beta send</span>
          </div>
        </div>
      </header>

      <main className={styles.main}>
        <div className={styles.grid}>
          {/* LEFT COLUMN: STICKY LIVE INTERACTIVE CARD STAGE */}
          <section className={styles.stageCol} aria-label="Live card preview">
            <div className={styles.stageMat}>
              <div
                className={`${styles.liveFrame} ${is3dFlipSlug(activeCard.slug) ? styles.liveFrame3d : ""}`}
                data-keepsake-frame=""
              >
                <div key={`${activeCard.slug}:${replayKey}`} className={styles.cardMount}>
                  {cardPreviewElement}
                </div>
              </div>
            </div>

            <div className={styles.stageToolbar}>
              <button
                type="button"
                className={styles.toolBtn}
                onClick={() => setReplayKey((k) => k + 1)}
              >
                Replay
              </button>
              <button
                type="button"
                className={styles.toolBtn}
                onClick={() => setFullscreenOpen(true)}
              >
                Preview as recipient ↗
              </button>
            </div>
            <p className={styles.stageHint}>Tap the card above to test your note live</p>
          </section>

          {/* RIGHT COLUMN: STUDIO FORM */}
          <section className={styles.formCol} aria-label="Personalize and send">
            <form className={styles.cardBox} onSubmit={handleSubmit} noValidate>
              <div className={styles.cardHeader}>
                <div className={styles.cardHeaderRow}>
                  <h1 className={styles.cardTitle}>{activeCard.title}</h1>
                  <span className={styles.freePill}>Free beta</span>
                </div>
                <p className={styles.cardDesc}>{activeCard.description}</p>
              </div>

              {/* CARD SELECTOR */}
              <div className={styles.field}>
                <span className={styles.fieldLabel}>Choose a card</span>
                <div className={styles.filterPills} role="group" aria-label="Card collections">
                  {filters.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={`${styles.filterPill} ${collectionFilter === item.id ? styles.filterPillActive : ""}`}
                      aria-pressed={collectionFilter === item.id}
                      onClick={() => handleCollectionChange(item.id)}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                <label htmlFor="beta-card-select" className={styles.srOnly}>
                  Card design
                </label>
                <select
                  id="beta-card-select"
                  className={styles.select}
                  value={activeCard.slug}
                  onChange={(e) => selectCard(e.target.value)}
                >
                  {visibleCards.map((card) => (
                    <option key={card.slug} value={card.slug}>
                      {card.title} — {cardBrowseLabel(card)}
                    </option>
                  ))}
                </select>
              </div>

              {/* TO & FROM */}
              <div className={styles.fieldPair}>
                <div className={styles.field}>
                  <label htmlFor="beta-input-to" className={styles.fieldLabel}>
                    To
                  </label>
                  <input
                    id="beta-input-to"
                    type="text"
                    className={styles.input}
                    required
                    maxLength={40}
                    placeholder="Dear Maya,"
                    value={recipientName}
                    onChange={(e) => {
                      setRecipientName(e.target.value);
                      handleDraftEdit();
                    }}
                  />
                </div>

                <div className={styles.field}>
                  <label htmlFor="beta-input-from" className={styles.fieldLabel}>
                    From
                  </label>
                  <input
                    id="beta-input-from"
                    type="text"
                    className={styles.input}
                    required
                    maxLength={40}
                    placeholder="With love, Alex"
                    value={senderName}
                    onChange={(e) => {
                      setSenderName(e.target.value);
                      handleDraftEdit();
                    }}
                  />
                </div>
              </div>

              {/* MESSAGE + STARTERS */}
              <div className={styles.field}>
                <div className={styles.fieldRow}>
                  <label htmlFor="beta-input-message" className={styles.fieldLabel}>
                    Message
                  </label>
                  <span className={styles.charCount}>{message.length} / 600</span>
                </div>

                <div className={styles.starters}>
                  <p className={styles.startersHint}>
                    Need a starting point? Tap a starter note to fill and edit:
                  </p>
                  <div className={styles.starterPills} role="group" aria-label="Starter notes">
                    {BETA_STARTER_NOTES.map((starter) => (
                      <button
                        key={starter.label}
                        type="button"
                        className={styles.starterPill}
                        onClick={() => {
                          setMessage(starter.text);
                          handleDraftEdit();
                        }}
                      >
                        {starter.label}
                      </button>
                    ))}
                  </div>
                </div>

                <textarea
                  id="beta-input-message"
                  className={styles.textarea}
                  rows={4}
                  required
                  maxLength={600}
                  placeholder="Write your note here..."
                  value={message}
                  onChange={(e) => {
                    setMessage(e.target.value);
                    handleDraftEdit();
                  }}
                />
              </div>

              {/* TEXT SIZE */}
              <div className={styles.field}>
                <span className={styles.fieldLabel} id="beta-size-label">
                  Text size
                </span>
                <div className={styles.segmented} role="group" aria-labelledby="beta-size-label">
                  {CARD_TEXT_SIZES.map((sizeOption) => (
                    <button
                      key={sizeOption}
                      type="button"
                      className={`${styles.segBtn} ${textSize === sizeOption ? styles.segBtnActive : ""}`}
                      aria-pressed={textSize === sizeOption}
                      onClick={() => {
                        setTextSize(sizeOption);
                        handleDraftEdit();
                      }}
                    >
                      {sizeOption[0].toUpperCase() + sizeOption.slice(1)}
                    </button>
                  ))}
                </div>
              </div>

              {/* KEEP ACTIVE */}
              <div className={styles.field}>
                <span className={styles.fieldLabel} id="beta-expiry-label">
                  Keep link active for
                </span>
                <div className={styles.segmented} role="group" aria-labelledby="beta-expiry-label">
                  {BETA_RETENTION_OPTIONS.map((option) => (
                    <button
                      key={option.days}
                      type="button"
                      className={`${styles.segBtn} ${retentionDays === option.days ? styles.segBtnActive : ""}`}
                      aria-pressed={retentionDays === option.days}
                      onClick={() => {
                        setRetentionDays(option.days);
                        handleDraftEdit();
                      }}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
                <p className={styles.helpText}>Free links expire automatically for privacy.</p>
              </div>

              {/* DELIVERY EMAILS */}
              <div className={styles.deliveryBox}>
                <div className={styles.field}>
                  <label htmlFor="beta-buyer-email" className={styles.fieldLabel}>
                    Your email <span className={styles.optionalTag}>(for your copy &amp; open alert)</span>
                  </label>
                  <input
                    id="beta-buyer-email"
                    type="email"
                    className={styles.input}
                    maxLength={120}
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={buyerEmail}
                    onChange={(e) => {
                      setBuyerEmail(e.target.value);
                      handleDraftEdit();
                    }}
                  />
                  <p className={styles.helpText}>
                    We&apos;ll email you a copy of the link and send one quick alert when your friend opens it.
                  </p>
                </div>

                <div className={styles.field}>
                  <label htmlFor="beta-recipient-email" className={styles.fieldLabel}>
                    Recipient&apos;s email <span className={styles.optionalTag}>(optional)</span>
                  </label>
                  <input
                    id="beta-recipient-email"
                    type="email"
                    className={styles.input}
                    maxLength={120}
                    autoComplete="off"
                    placeholder="friend@example.com"
                    value={recipientEmail}
                    onChange={(e) => {
                      setRecipientEmail(e.target.value);
                      handleDraftEdit();
                    }}
                  />
                  <p className={styles.helpText}>
                    Enter their email to send a gift invitation with you as Reply-To, or leave blank to copy and share the link yourself.
                  </p>
                </div>
              </div>

              {/* BETA PASSCODE */}
              <div className={styles.field}>
                <label htmlFor="beta-passcode" className={styles.fieldLabel}>
                  Beta passcode
                </label>
                <div className={styles.passcodeRow}>
                  <input
                    id="beta-passcode"
                    type={showPasscode ? "text" : "password"}
                    className={styles.input}
                    autoComplete="current-password"
                    placeholder="Enter your beta passcode"
                    value={passcode}
                    onChange={(e) => {
                      setPasscodeDraft(e.target.value);
                      handleDraftEdit();
                    }}
                  />
                  <button
                    type="button"
                    className={styles.togglePassBtn}
                    onClick={() => setShowPasscode((v) => !v)}
                  >
                    {showPasscode ? "Hide" : "Show"}
                  </button>
                </div>
                <p className={styles.helpText}>
                  Remembered in this browser after your first send so you don&apos;t have to retype it.
                </p>
              </div>

              {error ? (
                <div className={styles.errorBox} role="alert">
                  {error}
                </div>
              ) : null}

              <button type="submit" className={styles.submitBtn} disabled={sending}>
                {sending
                  ? "Sending your card…"
                  : recipientEmail.trim()
                    ? "Send card & email invite"
                    : "Create & send private link"}
              </button>

              {result ? (
                <div className={styles.resultBox} role="status" aria-live="polite">
                  <p className={styles.resultEyebrow}>Card ready</p>
                  <h2 className={styles.resultHeading}>{result.cardTitle} is live</h2>
                  <p className={styles.resultSummary}>
                    {result.recipientEmailSent && result.recipientEmail
                      ? `Gift invite emailed to ${result.recipientEmail}. `
                      : ""}
                    {result.senderEmailSent && result.buyerEmail
                      ? `Confirmation sent to ${result.buyerEmail} (plus a one-time alert when it's opened).`
                      : "Share the private link below — it opens directly with no password."}
                  </p>

                  <input
                    type="text"
                    readOnly
                    className={styles.linkInput}
                    aria-label="Private card link"
                    value={result.keepsakeUrl}
                    onFocus={(e) => e.currentTarget.select()}
                  />

                  <div className={styles.resultActions}>
                    <button
                      type="button"
                      className={styles.copyBtn}
                      onClick={() => void handleCopyLink(result.keepsakeUrl)}
                    >
                      {copied ? "Copied!" : "Copy private link"}
                    </button>
                    <a
                      href={result.keepsakeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={styles.openLinkBtn}
                    >
                      Open card ↗
                    </a>
                    <button
                      type="button"
                      className={styles.resetBtn}
                      onClick={() => {
                        setRecipientName("");
                        setMessage("");
                        setRecipientEmail("");
                        setResult(null);
                        setCopied(false);
                        setReplayKey((k) => k + 1);
                      }}
                    >
                      Send another
                    </button>
                  </div>
                </div>
              ) : null}
            </form>
          </section>
        </div>
      </main>

      {fullscreenOpen ? (
        <div className={styles.modalOverlay} role="dialog" aria-modal="true" aria-label="Full-screen card preview">
          <KeepsakeStage
            slug={activeCard.slug}
            brandHref="/"
            onReplay={() => setReplayKey((k) => k + 1)}
            onClose={() => setFullscreenOpen(false)}
            closeLabel="← Back to studio"
          >
            <div key={`modal:${activeCard.slug}:${replayKey}`} className={styles.cardMount}>
              {cardPreviewElement}
            </div>
          </KeepsakeStage>
        </div>
      ) : null}
    </div>
  );
}
