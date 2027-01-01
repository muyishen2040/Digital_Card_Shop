/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { getCardPrimaryArtworkUrl } from "./card-artwork";
import styles from "./KeepsakeStage.module.css";

export interface KeepsakeStageProps {
  slug: string;
  children: ReactNode;
  onReplay?: () => void;
  onClose?: () => void;
  closeLabel?: string;
  brandHref?: string;
}

function is3dFlipSlug(slug: string): boolean {
  return slug.startsWith("city-postcard-") || slug === "same-sky";
}

/**
 * Full-screen keepsake stage with a blurred artwork halo backdrop.
 * Frames any of the 49 interactive cards as an elevated 3:4 archival print
 * over a soft blurred echo of its own primary artwork with whisper-quiet chrome.
 */
export function KeepsakeStage({
  slug,
  children,
  onReplay,
  onClose,
  closeLabel = "Close",
  brandHref = "/",
}: KeepsakeStageProps) {
  const [localReplayKey, setLocalReplayKey] = useState(0);
  const [loadedArtworkUrl, setLoadedArtworkUrl] = useState<string | null>(null);
  const haloImgRef = useRef<HTMLImageElement>(null);
  const artworkUrl = getCardPrimaryArtworkUrl(slug);
  const is3dFlip = is3dFlipSlug(slug);
  const haloLoaded = Boolean(artworkUrl && loadedArtworkUrl === artworkUrl);

  useEffect(() => {
    if (!artworkUrl) return;
    const img = haloImgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      setLoadedArtworkUrl(artworkUrl);
    }
  }, [artworkUrl]);

  function handleReplay() {
    if (onReplay) {
      onReplay();
    } else {
      setLocalReplayKey((k) => k + 1);
    }
  }

  return (
    <div className={styles.stage} data-keepsake-stage="">
      <div className={styles.haloBackdrop} aria-hidden="true">
        {artworkUrl ? (
          <img
            ref={haloImgRef}
            key={artworkUrl}
            src={artworkUrl}
            alt=""
            className={`${styles.haloImage} ${haloLoaded ? styles.haloImageLoaded : ""}`}
            decoding="async"
            onLoad={() => setLoadedArtworkUrl(artworkUrl)}
          />
        ) : null}
        <div className={styles.haloVignette} />
        <div className={styles.haloGrain} />
      </div>

      {onClose ? (
        <button
          type="button"
          className={`${styles.chromePill} ${styles.closeBtn}`}
          onClick={onClose}
          aria-label={closeLabel === "Close" ? "Close card preview" : closeLabel}
        >
          {closeLabel}
        </button>
      ) : null}

      <button
        type="button"
        className={`${styles.chromePill} ${styles.replayBtn}`}
        onClick={handleReplay}
        aria-label="Replay card animation"
      >
        Replay
      </button>

      <div
        className={`${styles.printFrame} ${is3dFlip ? styles.printFrame3d : ""}`}
        data-keepsake-frame=""
      >
        <div key={localReplayKey} className={styles.printInner}>
          {children}
        </div>
      </div>

      <a
        href={brandHref}
        target="_blank"
        rel="noopener noreferrer"
        className={styles.brandLink}
      >
        little moments
      </a>
    </div>
  );
}
