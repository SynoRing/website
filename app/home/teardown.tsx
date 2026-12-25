"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { clamp, during, follow, FrameSequence, smooth } from "./frames";
import geometry from "./geometry.json";

const parts = ["shell", "circuit", "battery", "band"] as const;
export type Part = (typeof parts)[number];
type Layers = Record<Part, { title: string; text: string }>;

/* The ring comes apart along the finger as the section scrolls. Two takes of
   the same scene: across the screen, and upright for phones. */
const takes = {
  wide: { frames: 48, width: 1920, height: 1080 },
  tall: { frames: 36, width: 1000, height: 1600 },
};

export function Teardown({
  layers,
  alt,
  children,
}: {
  layers: Layers;
  alt: string;
  children: ReactNode;
}) {
  const section = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const root = section.current;
    const surface = canvas.current;
    const context = surface?.getContext("2d");
    if (!root || !surface || !context) return;
    const c = context;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const upright = matchMedia("(max-width: 860px)");
    let take: keyof typeof takes = "wide";
    let sequence: FrameSequence;
    let width = 0;
    let height = 0;
    let shown = -1;
    let dirty = true;
    let visible = false;
    let frame = 0;
    let last = 0;

    function pick() {
      take = upright.matches ? "tall" : "wide";
      const name = take;
      sequence = new FrameSequence(
        takes[name].frames,
        (index) => `/sequences/open-${name}/${String(index).padStart(2, "0")}.webp`,
        () => {
          dirty = true;
        },
      );
      if (visible) sequence.load();
      dirty = true;
    }

    function measure() {
      width = surface!.clientWidth;
      height = surface!.clientHeight;
      const density = Math.min(devicePixelRatio, 2, 2600 / Math.max(width, 1));
      surface!.width = Math.round(width * density);
      surface!.height = Math.round(height * density);
      c.setTransform(density, 0, 0, density, 0, 0);
      c.imageSmoothingQuality = "high";
      const spec = takes[take];
      // The wide take keeps to the page's measure; the tall one leaves room for its labels.
      const scale =
        take === "wide"
          ? Math.min((width * 0.94) / spec.width, 1360 / spec.width, (height * 0.86) / spec.height)
          : Math.min((height * 0.74) / spec.height, (width * 1.2) / spec.width);
      const left = (take === "wide" ? width / 2 : width * 0.285) - (spec.width * scale) / 2;
      const top =
        take === "wide"
          ? height * 0.5 - (spec.height * scale) / 2
          : height * 0.985 - spec.height * scale;
      placed = { left, top, width: spec.width * scale, height: spec.height * scale };
      const marks = geometry.open[take] as Record<Part, number[]>;
      for (const part of parts) {
        const [x, y] = marks[part];
        root!.style.setProperty(`--${part}-x`, `${(left + x * placed.width).toFixed(1)}px`);
        root!.style.setProperty(`--${part}-y`, `${(top + y * placed.height).toFixed(1)}px`);
      }
      // As wide as the closest two lines allow.
      root!.style.setProperty(
        "--part-width",
        `${((marks.band[0] - marks.battery[0]) * placed.width - 12).toFixed(1)}px`,
      );
      dirty = true;
    }
    let placed = { left: 0, top: 0, width: 0, height: 0 };

    function tick(now: number) {
      frame = 0;
      if (!visible) return;
      const passed = Math.min(0.1, (now - last) / 1000);
      last = now;
      const box = root!.getBoundingClientRect();
      const target = reduced ? 1 : clamp(-box.top / Math.max(1, box.height - height));
      const next =
        shown < 0 || Math.abs(target - shown) > 0.6
          ? target
          : shown + (target - shown) * follow(passed);
      const position = Math.abs(target - next) < 0.0003 ? target : next;
      if (position !== shown || dirty) {
        shown = position;
        dirty = false;
        const open = clamp((position - 0.06) / 0.62);
        root!.style.setProperty("--open", open.toFixed(4));
        parts.forEach((part, index) =>
          root!.style.setProperty(
            `--${part}`,
            during(position, 0.5 + index * 0.07, 0.62 + index * 0.07).toFixed(3),
          ),
        );
        c.clearRect(0, 0, width, height);
        const image = sequence.at(open);
        // Closed, the ring stands right of the heading; it comes apart to the
        // centre and moves a little closer.
        const closed = take === "wide" ? 1 - smooth(open) : 0;
        const size = 1 - 0.24 * closed;
        if (image)
          c.drawImage(
            image,
            placed.left + (placed.width * (1 - size)) / 2 + placed.width * 0.2 * closed,
            placed.top + (placed.height * (1 - size)) / 2,
            placed.width * size,
            placed.height * size,
          );
      }
      frame = requestAnimationFrame(tick);
    }

    const start = () => {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    const change = () => {
      pick();
      measure();
    };
    pick();
    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(surface);
    // Starts loading one screen early.
    const near = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible) {
          sequence.load();
          start();
        } else sequence.rest();
      },
      { rootMargin: "100% 0px" },
    );
    near.observe(root);
    upright.addEventListener("change", change);
    return () => {
      visible = false;
      cancelAnimationFrame(frame);
      resize.disconnect();
      near.disconnect();
      upright.removeEventListener("change", change);
    };
  }, []);

  return (
    <div className="teardown" ref={section}>
      <div className="teardown-pin">
        <canvas ref={canvas} role="img" aria-label={alt} />
        <div className="teardown-head gutter">{children}</div>
        <ol className="teardown-parts">
          {parts.map((part) => (
            <li
              key={part}
              style={
                {
                  "--x": `var(--${part}-x)`,
                  "--y": `var(--${part}-y)`,
                  "--shown": `var(--${part})`,
                } as CSSProperties
              }
            >
              <h3>{layers[part].title}</h3>
              <p>{layers[part].text}</p>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
