"use client";

import { useState } from "react";
import { circuitView, productMedia, studioShots } from "../product-visual";
import { fill } from "../text";
import { finishes, type Finish } from "./product";
import type { PanelCopy } from "./purchase-panel";

const views = ["ring", "worn", "inside"] as const;
type View = (typeof views)[number];

/** The ring in the chosen finish, on a hand, and opened up. */
export function ProductGallery({ finish, copy }: { finish: Finish; copy: PanelCopy }) {
  const [view, setView] = useState<View>("ring");
  const text = copy.gallery;
  const name = copy.finishes[finish];
  const labels: Record<View, string> = {
    ring: fill(text.product, { finish: name }),
    worn: text.wornAlt,
    inside: text.inside,
  };
  return (
    <div className="store-gallery" data-view={view}>
      <div id="product-view" role="region" aria-label={labels[view]}>
        {finishes.map(({ id }) => (
          <img
            key={id}
            className={`gallery-ring${view === "ring" && id === finish ? " is-active" : ""}`}
            src={studioShots[id].src}
            srcSet={studioShots[id].srcSet}
            sizes="(max-width: 860px) 200vw, 110vw"
            width="2400"
            height="1350"
            loading={id === finish ? "eager" : "lazy"}
            decoding="async"
            alt={view === "ring" && id === finish ? fill(copy.renderAlt, { finish: name }) : ""}
          />
        ))}
        <img
          className={`gallery-worn${view === "worn" ? " is-active" : ""}`}
          src={productMedia.worn.src}
          srcSet={productMedia.worn.srcSet}
          sizes="(max-width: 860px) 200vw, 110vw"
          width={productMedia.worn.width}
          height={productMedia.worn.height}
          loading="lazy"
          decoding="async"
          alt={view === "worn" ? text.wornAlt : ""}
        />
        <img
          className={`gallery-inside${view === "inside" ? " is-active" : ""}`}
          src={circuitView.src}
          srcSet={circuitView.srcSet}
          sizes="(max-width: 860px) 200vw, 110vw"
          width={circuitView.width}
          height={circuitView.height}
          loading="lazy"
          decoding="async"
          alt={view === "inside" ? copy.circuitAlt : ""}
        />
      </div>
      <div className="gallery-switch" role="group" aria-label={text.views}>
        {views.map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={view === id}
            aria-controls="product-view"
            onClick={() => setView(id)}
          >
            {text[id === "inside" ? "insideButton" : id]}
          </button>
        ))}
      </div>
    </div>
  );
}
