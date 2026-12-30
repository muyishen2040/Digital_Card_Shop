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
import { AnimalTileArt } from "@/components/cards/cute-animals/AnimalTileArt";
import { GeneralTileArt } from "@/components/cards/general/GeneralTileArt";
import { isBirthdayArtSlug } from "@/lib/cards/birthday/designs";
import { isAnimalArtSlug } from "@/lib/cards/cute-animals/designs";
import { isGeneralArtSlug } from "@/lib/cards/general/designs";
import styles from "./page.module.css";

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
                        <Image
                          className={styles.sunshineThumbArt}
                          src={SUNSHINE_ARTWORK_SRC}
                          alt=""
                          fill
                          sizes="(max-width: 560px) 90vw, (max-width: 830px) 45vw, 350px"
                          unoptimized
                        />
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
                      {card.theme === "cute-animals" && isAnimalArtSlug(card.slug) && (
                        <AnimalTileArt slug={card.slug} />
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
