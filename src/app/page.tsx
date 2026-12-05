"use client";

import Link from "next/link";
import { useState } from "react";
import Image from "next/image";
import { cardBrowseLabel, getCollectionGroups } from "@/lib/cards/catalog";
import type { CollectionFilter as Filter } from "@/lib/cards/catalog";
import { CollectionFilter } from "@/components/cards/CollectionFilter";
import { SUNSHINE_ARTWORK_SRC } from "@/components/cards/sunshine/SunshineCard";
import { SKY_ARTWORK_SRC } from "@/components/cards/sky/SkyCard";
import { WISH_ARTWORK_SRC } from "@/components/cards/wish/WishCard";
import { BirthdayTileArt } from "@/components/cards/birthday/BirthdayTileArt";
import { GeneralTileArt } from "@/components/cards/general/GeneralTileArt";
import { isBirthdayArtSlug } from "@/lib/cards/birthday/designs";
import { isGeneralArtSlug } from "@/lib/cards/general/designs";
import styles from "./page.module.css";

/** Hand-poured terracotta wax seal embossed with the Sunshine starburst emblem. */
function SunshineWaxSeal() {
  return (
    <svg className={styles.paperSeal} viewBox="0 0 64 64" fill="none" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="tileSunshineWax" cx="34%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#df9882" />
          <stop offset="48%" stopColor="#b8654f" />
          <stop offset="86%" stopColor="#863d2d" />
          <stop offset="100%" stopColor="#692d20" />
        </radialGradient>
        <radialGradient id="tileSunshineWell" cx="62%" cy="66%" r="64%">
          <stop offset="0%" stopColor="#c5745d" />
          <stop offset="72%" stopColor="#9d4c39" />
          <stop offset="100%" stopColor="#773425" />
        </radialGradient>
      </defs>
      <path
        d="M31.5 4.8 C38.4 4.3 45.2 7.1 50.1 11.4 C55 15.8 58.6 21.6 59.1 28.4 C59.6 35.2 57.5 42.3 53.3 48 C49.1 53.6 42.6 58 35.4 59.2 C28.2 60.4 20.5 58.5 14.8 54 C9.1 49.4 5.2 42.4 4.8 35 C4.3 27.6 6.8 19.9 11.8 14.2 C16.8 8.6 24.4 5.2 31.5 4.8 Z"
        fill="url(#tileSunshineWax)"
      />
      <path
        d="M14.8 16.4 C19.8 10.6 27.2 7.9 35 8.4"
        stroke="rgba(255, 226, 210, 0.52)"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <circle cx="32" cy="32" r="20.2" fill="url(#tileSunshineWell)" stroke="rgba(88, 30, 18, 0.48)" strokeWidth="1.2" />
      <circle cx="32" cy="32" r="18.6" stroke="rgba(255, 224, 208, 0.32)" strokeWidth="0.9" />
      {/* Embossed starburst matching SunshineCard */}
      <circle cx="32" cy="32" r="5.2" stroke="rgba(255, 232, 218, 0.88)" strokeWidth="1.5" />
      <g stroke="rgba(255, 232, 218, 0.86)" strokeWidth="1.4" strokeLinecap="round">
        <path d="M32 17.5v5.5M32 41v5.5M17.5 32h5.5M41 32h5.5" />
        <path d="M21.8 21.8l3.9 3.9M38.3 38.3l3.9 3.9M42.2 21.8l-3.9 3.9M25.7 38.3l-3.9 3.9" />
      </g>
      <g fill="rgba(255, 232, 218, 0.82)">
        <circle cx="32" cy="14.6" r="1.15" />
        <circle cx="32" cy="49.4" r="1.15" />
        <circle cx="14.6" cy="32" r="1.15" />
        <circle cx="49.4" cy="32" r="1.15" />
      </g>
    </svg>
  );
}

export default function ExperienceLibrary() {
  const [filter, setFilter] = useState<Filter>("all");
  const groups = getCollectionGroups(filter);
  return (
    <main className={styles.page}>
      <div className={styles.shell}>
        <header className={styles.header}>
          <span className={styles.wordmark}>little <em>moments</em></span>
          <nav className={styles.headerLinks} aria-label="Collection navigation">
            <span className={styles.headerMeta}>Interactive cards</span>
            <Link href="/create" className={styles.createLink}>Create a card</Link>
          </nav>
        </header>
        <div className={styles.intro}>
          <span className={styles.eyebrow}>THE COLLECTION</span>
          <h1>Choose a little moment.</h1>
          <p>Find a beautiful way to say what matters.</p>
        </div>
        <div className={styles.filterBar}>
          <CollectionFilter value={filter} onChange={setFilter} />
        </div>
        <div className={styles.collections}>
          {groups.map(({ collection, cards }) => (
            <section key={collection.id} className={styles.collection} aria-labelledby={collection.id + "-heading"}>
              <div className={styles.collectionHeading}>
                <h2 id={collection.id + "-heading"}>{collection.title}</h2>
                <p>{collection.description}</p>
              </div>
              <div className={styles.grid}>
                {cards.map((card) => (
                  <Link
                    key={card.slug}
                    href={`/cards/${card.slug}`}
                    className={styles.tile}
                    aria-label={`${card.title} — open interactive card`}
                  >
                    <div className={`${styles.art} ${styles[card.theme]}`}>
                      {card.theme === "sunshine" && (
                        <>
                          <Image
                            className={styles.sunshineThumbArt}
                            src={SUNSHINE_ARTWORK_SRC}
                            alt=""
                            fill
                            sizes="(max-width: 560px) 90vw, (max-width: 830px) 45vw, 350px"
                            unoptimized
                          />
                          <div className={styles.paperEnvelope} aria-hidden="true">
                            <SunshineWaxSeal />
                          </div>
                        </>
                      )}
                      {card.theme === "night-sky" && (
                        <div className={styles.nightScene} aria-hidden="true">
                          <span className={styles.nightBook}>
                            <Image
                              className={styles.nightBookArt}
                              src={SKY_ARTWORK_SRC}
                              alt=""
                              fill
                              sizes="(max-width: 560px) 70vw, 240px"
                              unoptimized
                            />
                            <span className={styles.nightBookBorder} />
                          </span>
                        </div>
                      )}
                      {card.theme === "general" && isGeneralArtSlug(card.slug) && (
                        <GeneralTileArt slug={card.slug} />
                      )}
                      {card.theme === "birthday" && isBirthdayArtSlug(card.slug) && (
                        <BirthdayTileArt slug={card.slug} />
                      )}
                      {card.theme === "birthday" && !isBirthdayArtSlug(card.slug) && (
                        <div className={styles.cakeThumbScene} aria-hidden="true">
                          <Image
                            className={styles.cakeThumbArt}
                            src={WISH_ARTWORK_SRC}
                            alt=""
                            fill
                            sizes="(max-width: 560px) 90vw, (max-width: 830px) 45vw, 350px"
                            unoptimized
                          />
                          <span className={styles.thumbCandle}>
                            <span className={styles.thumbFlame} />
                          </span>
                        </div>
                      )}
                      {card.theme === "city-postcard" && (
                        <Image
                          className={styles.postcardThumbnail}
                          src={card.postcard.frontImage}
                          alt=""
                          fill
                          sizes="(max-width: 560px) 90vw, (max-width: 830px) 45vw, 350px"
                          unoptimized
                        />
                      )}

                    </div>
                    <div className={styles.tileMeta}>
                      <div>
                        <h3>{card.title}</h3>
                        <span>{cardBrowseLabel(card)}</span>
                      </div>
                      <span className={styles.action} aria-hidden="true">
                        {"↗"}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}
