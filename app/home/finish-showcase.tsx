"use client";

import type { ReactNode } from "react";
import { FinishOptions } from "../finish-picker";
import { finishes, preorderPrice, regularPrice, type Finish } from "../store/product";
import { studioShots } from "../product-visual";
import { useFinish } from "../store/use-finish";
import { fill } from "../text";

/** The four finishes, each in its own studio set. `children` is what to do
    next, across from the swatches. */
export function FinishShowcase({
  names,
  alt,
  legend,
  children,
}: {
  names: Record<Finish, string>;
  alt: string;
  legend: string;
  children: ReactNode;
}) {
  const [finish, choose] = useFinish();
  return (
    <>
      <div className="showcase-view">
        <div className="showcase-picture">
          {finishes.map(({ id }) => (
            <img
              key={id}
              className={id === finish ? "is-active" : undefined}
              src={studioShots[id].src}
              srcSet={studioShots[id].srcSet}
              sizes="(max-width: 860px) 170vw, 1200px"
              width="2400"
              height="1350"
              loading="lazy"
              decoding="async"
              alt={id === finish ? fill(alt, { finish: names[id] }) : ""}
            />
          ))}
        </div>
        <p className="showcase-name" aria-live="polite">
          {names[finish]}
          <span>
            ${preorderPrice} <del>${regularPrice}</del>
          </span>
        </p>
      </div>
      <div className="showcase-bar">
        <FinishOptions
          name="home-finish"
          legend={legend}
          names={names}
          finish={finish}
          choose={choose}
        />
        <div className="actions">{children}</div>
      </div>
    </>
  );
}
