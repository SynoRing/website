"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { PauseIcon, PlayIcon } from "../icons";
import {
  clamp,
  during,
  follow,
  FrameSequence,
  loadBitmap,
  mix,
  project,
  smooth,
  whenIdle,
  type Matrix,
} from "./frames";
import geometry from "./geometry.json";
import { createHud, type Gesture, type HudCopy } from "./hud";

/* The opening scene, one continuous shot tied to the scroll position:

   0.0  the ring on a polished table, a photograph
   0.8  it has turned to face the visitor, and the street shows through it
   1.5  the camera has passed through the ring, into the view through glasses
   2.4  the touch strip on the left, the lens on the right, and the gestures

   Positions are in screens scrolled. */
const TURNED = 0.8;
const THROUGH = 1.5;
const SETTLE = [1.9, 2.4] as const;

const TURN_FRAMES = 48;
const GESTURE_SECONDS = 5;
const order: Gesture[] = ["tap", "glide", "circle", "hold"];
const lens = geometry.lens as { left: number[][]; right: number[][] };
const LEFT_EYE = [479.4, 553.2];
const RIGHT_EYE = [1440.6, 553.2];
const LENS = [719, 559];
const BORE = 9.8;
const RADIUS = 12.56;

/* The hand that draws the circle, in the pixels of its 1086 × 1300 picture:
   the fingertip, the ring on the finger, and the wrist it turns about. */
const HAND = { width: 1086, height: 1300, tip: [176, 236], ring: [488, 584], wrist: [860, 1180] };
/** The part of the circle gesture in which the finger is moving. */
const LAPS = 2;
const DRAWING = [0.18, 0.82] as const;

/* The photograph on the first screen: its size, where the ring stands in it,
   and how tall the ring is, as fractions. globals.css puts the same picture in
   the same place (.opening-photo), so it is there before the canvas draws. */
const PHOTO = { width: 2880, height: 1800, ring: [0.501, 0.408], tall: 0.356 } as const;

/** What is rehearsed: screens scrolled, the gesture, how far it has played, and
    whether the hand is in view. Between them they use every effect there is. */
const moments: [number, Gesture, number, number][] = [
  [0.3, "tap", 0, 0],
  [0.7, "tap", 0, 0],
  [1.3, "tap", 0, 0],
  [2.2, "tap", 0.24, 0],
  [2.6, "tap", 0.34, 0],
  [2.6, "glide", 0.3, 0],
  [2.6, "circle", 0.3, 0.4],
  [2.6, "circle", 0.6, 1],
  [2.6, "hold", 0.3, 0],
  [2.6, "hold", 0.7, 0],
];

type Item = { id: string; name: string; text: string };

export function Stage({
  items,
  hud,
  title,
  labels,
  children,
}: {
  items: readonly Item[];
  hud: HudCopy;
  title: string;
  labels: { gestures: string; play: string; pause: string };
  children: ReactNode;
}) {
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const photo = useRef<HTMLImageElement>(null);
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(true);
  /** Written by the buttons, read by the animation loop. */
  const control = useRef({ index: 0, elapsed: 0, playing: true });

  function choose(index: number) {
    control.current.index = index;
    control.current.elapsed = 0;
    setActive(index);
    // Choosing a gesture plays it, unless the visitor asked for less motion.
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      control.current.playing = true;
      setPlaying(true);
    }
  }
  function toggle() {
    control.current.playing = !control.current.playing;
    setPlaying(control.current.playing);
  }

  useEffect(() => {
    const root = section.current;
    const surface = canvas.current;
    const context = surface?.getContext("2d");
    if (!root || !surface || !context) return;
    /** What draw() draws on: the canvas, or a hidden one while rehearsing. */
    let c: CanvasRenderingContext2D = context;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      control.current.playing = false;
      setPlaying(false);
    }
    const compact = Math.min(innerWidth, 1000) * devicePixelRatio < 1300;
    const size = compact ? 720 : 1280;
    let width = 0;
    let height = 0;
    let shown = -1;
    let visible = true;
    let frame = 0;
    let last = performance.now();
    let dirty = true;
    /** 0 is the ring up close, 1 is the hand wearing it (the circle gesture). */
    let worn = 0;
    const art: Partial<Record<"strip" | "hand" | "glasses" | "photo", ImageBitmap>> = {};
    /** The street, already darkened: around the lenses, and seen through them. */
    let streets: { around: HTMLCanvasElement; through: HTMLCanvasElement } | null = null;
    const drawHud = createHud(getComputedStyle(document.body).fontFamily, hud);
    const redraw = () => {
      dirty = true;
    };
    const turn = new FrameSequence(
      TURN_FRAMES,
      (index) => `/sequences/turn-${size}/${String(index).padStart(2, "0")}.webp`,
      redraw,
    );
    turn.load();
    const picked = (url: string, keep: (image: ImageBitmap) => void) =>
      loadBitmap(url)
        .then(keep)
        .then(redraw)
        .catch(() => {});
    const loaded = Promise.all([
      picked(`/sequences/strip-${size}.webp`, (image) => (art.strip = image)),
      picked(`/sequences/hand-${size}.webp`, (image) => (art.hand = image)),
      picked("/images/glasses-frame.webp", (image) => (art.glasses = image)),
      picked("/images/night-street.webp", (image) => {
        streets = { around: darken(image, 0.62), through: darken(image, 0.08) };
        image.close();
      }),
    ]);
    function darken(image: ImageBitmap, shade: number) {
      const copy = document.createElement("canvas");
      copy.width = image.width;
      copy.height = image.height;
      const brush = copy.getContext("2d");
      brush?.drawImage(image, 0, 0);
      if (brush) brush.fillStyle = `rgb(5 7 9 / ${shade})`;
      brush?.fillRect(0, 0, copy.width, copy.height);
      return copy;
    }

    // The canvas stays clear, with the page's own picture showing through it,
    // until it can draw that picture itself.
    let ready = false;
    /** A tiny copy of the photograph, for running its edges on. */
    const tiny = document.createElement("canvas");
    tiny.width = 64;
    tiny.height = 40;
    const picture = photo.current;
    const photographed = picture
      ?.decode()
      .then(() => createImageBitmap(picture))
      .then((image) => {
        const brush = tiny.getContext("2d");
        if (brush) {
          brush.imageSmoothingQuality = "high";
          brush.drawImage(image, 0, 0, 64, 40);
        }
        art.photo = image;
      })
      .catch(() => {})
      .finally(() => {
        ready = true;
        dirty = true;
      });

    function measure() {
      width = surface!.clientWidth;
      height = surface!.clientHeight;
      const density = Math.min(devicePixelRatio, 2, 2600 / Math.max(width, 1));
      surface!.width = Math.round(width * density);
      surface!.height = Math.round(height * density);
      c.setTransform(density, 0, 0, density, 0, 0);
      c.imageSmoothingQuality = "high";
      dirty = true;
    }

    function backdrop(x: number, y: number, radius: number, strength: number) {
      c.fillStyle = "#050709";
      c.fillRect(0, 0, width, height);
      if (strength <= 0) return;
      const light = c.createRadialGradient(x, y, 0, x, y, radius);
      light.addColorStop(0, `rgb(52 66 80 / ${0.62 * strength})`);
      light.addColorStop(0.5, `rgb(26 34 43 / ${0.42 * strength})`);
      light.addColorStop(1, "rgb(5 7 9 / 0)");
      c.fillStyle = light;
      c.fillRect(0, 0, width, height);
    }

    /** The street through the glasses. `k` scales the 1920-wide render, and
        (`x`, `y`) is where its point (`focusX`, `focusY`) lands. */
    function view(
      k: number,
      x: number,
      y: number,
      focusX: number,
      focusY: number,
      gesture: Gesture,
      t: number,
      seconds: number,
      hudAlpha: number,
    ) {
      const { glasses } = art;
      const left = x - focusX * k;
      const top = y - focusY * k;
      const street = (zoom: number, picture: "around" | "through") => {
        if (!streets) return;
        const cover = Math.max((1920 * k) / 2000, width / 2000, height / 1200) * zoom;
        // It is out of focus, and fills the screen: "high" looks no different
        // here and takes three quarters of the frame rate.
        c.imageSmoothingQuality = "low";
        c.drawImage(
          streets[picture],
          left + 960 * k - 1000 * cover,
          top + 560 * k - 670 * cover,
          2000 * cover,
          1200 * cover,
        );
        c.imageSmoothingQuality = "high";
      };
      street(1.12, "around");
      for (const [outline, [eyeX, eyeY]] of [
        [lens.left, LEFT_EYE],
        [lens.right, RIGHT_EYE],
      ] as const) {
        c.save();
        c.beginPath();
        outline.forEach(([px, py]) => c.lineTo(left + px * k, top + py * k));
        c.closePath();
        c.clip();
        street(1.2, "through");
        c.globalAlpha *= hudAlpha;
        c.translate(left + eyeX * k, top + eyeY * k);
        c.scale(k, k);
        drawHud(c, gesture, t, seconds);
        c.restore();
      }
      if (glasses) c.drawImage(glasses, left, top, 1920 * k, 1080 * k);
    }

    /** The fingertip on the touch strip, `angle` degrees round from the logo. */
    function fingertip(x: number, y: number, side: number, angle: number, press: number, alpha: number) {
      if (alpha <= 0) return;
      const m = geometry.strip as Matrix;
      const at = (degrees: number, across: number): [number, number] => {
        const a = (degrees * Math.PI) / 180;
        const [u, v] = project(m, RADIUS * Math.sin(a), across, RADIUS * Math.cos(a));
        return [x + u * side, y + v * side];
      };
      const radius = mix(3, 2.6, press);
      const outline = (r: number, from = 0, to = 1) => {
        c.beginPath();
        for (let step = 0; step <= 64; step++) {
          const a = Math.PI * 2 * mix(from, to, step / 64);
          c.lineTo(...at(angle - ((r * Math.cos(a)) / RADIUS) * (180 / Math.PI), r * Math.sin(a)));
        }
      };
      const [cx, cy] = at(angle, 0);
      const reach = side * 0.09;
      c.save();
      c.globalAlpha *= alpha;
      c.globalCompositeOperation = "screen";
      const halo = c.createRadialGradient(cx, cy, 0, cx, cy, reach * 2.6);
      halo.addColorStop(0, `rgb(214 230 255 / ${0.26 + 0.3 * press})`);
      halo.addColorStop(1, "rgb(214 230 255 / 0)");
      c.fillStyle = halo;
      c.fillRect(cx - reach * 3, cy - reach * 3, reach * 6, reach * 6);
      c.globalCompositeOperation = "source-over";
      outline(radius);
      c.fillStyle = `rgb(255 255 255 / ${0.2 + 0.3 * press})`;
      c.fill();
      c.strokeStyle = "rgb(255 255 255 / 0.95)";
      c.lineWidth = Math.max(1.4, side * 0.0024);
      c.stroke();
      c.restore();
      return { outline };
    }

    /** The hand wearing the ring, its fingertip drawing a small circle in the
        air. The wrist stays where it is, so the hand turns rather than slides. */
    function circling(x: number, y: number, side: number, t: number, arrived: number) {
      const { hand } = art;
      if (!hand) return;
      const { tip, ring, wrist } = HAND;
      const k = (side * 1.32) / HAND.height;
      const at = ([px, py]: number[]) => [x + (px - 540) * k, y + (py - 620) * k];
      const [homeX, homeY] = at(tip);
      const [wristX, wristY] = at(wrist);
      const radius = side * 0.105;
      const progress = during(t, ...DRAWING);
      const angle = -Math.PI * 0.75 + Math.PI * 2 * LAPS * progress;
      // The finger rests on the circle, so it neither jumps in nor out of it.
      const centerX = homeX + radius * Math.SQRT1_2;
      const centerY = homeY + radius * Math.SQRT1_2;
      const tipX = centerX + radius * Math.cos(angle);
      const tipY = centerY + radius * Math.sin(angle);

      const swept = Math.min(0.86, progress * LAPS);
      const line = 1 - during(t, 0.85, 0.92);
      if (swept > 0.002 && line > 0) {
        const fade = c.createConicGradient(angle, centerX, centerY);
        fade.addColorStop(0, "rgb(255 255 255 / 0)");
        fade.addColorStop(1 - swept, "rgb(255 255 255 / 0)");
        fade.addColorStop(1, "rgb(255 255 255 / 0.95)");
        c.save();
        c.globalAlpha *= line * arrived;
        c.strokeStyle = fade;
        c.lineWidth = Math.max(1.6, side * 0.0042);
        c.beginPath();
        c.arc(centerX, centerY, radius, angle - Math.PI * 2 * swept, angle);
        c.stroke();
        c.restore();
      }

      // Turn and scale about the wrist, which puts the fingertip on the circle.
      const fromX = homeX - wristX;
      const fromY = homeY - wristY;
      const toX = tipX - wristX;
      const toY = tipY - wristY;
      const reach = fromX * fromX + fromY * fromY;
      const cos = (fromX * toX + fromY * toY) / reach;
      const sin = (fromX * toY - fromY * toX) / reach;
      // On its way in, the picture draws back from the ring.
      const closer = mix(1.9, 1, arrived);
      const [ringX, ringY] = at(ring);
      c.save();
      c.globalAlpha *= during(arrived, 0.3, 0.85);
      c.translate(mix(x, ringX, arrived), mix(y, ringY, arrived));
      c.scale(closer, closer);
      c.translate(-ringX, -ringY);
      c.transform(cos, sin, -sin, cos, wristX, wristY);
      c.translate(-wristX, -wristY);
      const [left, top] = at([0, 0]);
      c.drawImage(hand, left, top, HAND.width * k, HAND.height * k);
      c.restore();
    }

    /** The left half: the ring and the finger that makes the gesture. */
    function hand(x: number, y: number, side: number, gesture: Gesture, t: number) {
      const { strip } = art;
      if (!strip) return;
      const drawn = art.hand ? smooth(worn) : 0;
      if (drawn > 0) circling(x, y, side, gesture === "circle" ? t : 0, drawn);
      if (drawn >= 0.6) return;
      c.save();
      c.globalAlpha *= 1 - during(drawn, 0.1, 0.6);
      const { ring } = HAND;
      const k = (side * 1.32) / HAND.height;
      const size = side * mix(1, 0.4, drawn);
      const left = x + (ring[0] - 540) * k * drawn - size / 2;
      const top = y + (ring[1] - 620) * k * drawn - size / 2;
      c.drawImage(strip, left, top, size, size);
      if (drawn < 0.02) touch(left, top, side, gesture, t);
      c.restore();
    }

    /** The finger on the ring's touch strip. */
    function touch(left: number, top: number, side: number, gesture: Gesture, t: number) {
      if (gesture === "tap") {
        const press = during(t, 0.2, 0.26) * (1 - during(t, 0.31, 0.38));
        fingertip(left, top, side, 80, press, during(t, 0.06, 0.14) * (1 - during(t, 0.42, 0.52)));
        const ring = clamp((t - 0.26) / 0.2);
        if (ring > 0 && ring < 1) {
          const m = geometry.strip as Matrix;
          const a = (80 * Math.PI) / 180;
          const [u, v] = project(m, RADIUS * Math.sin(a), 0, RADIUS * Math.cos(a));
          c.strokeStyle = `rgb(255 255 255 / ${0.5 * (1 - ring)})`;
          c.lineWidth = 1.5;
          c.beginPath();
          c.ellipse(left + u * side, top + v * side, side * (0.07 + 0.1 * ring), side * (0.09 + 0.12 * ring), 0, 0, Math.PI * 2);
          c.stroke();
        }
      } else if (gesture === "glide") {
        for (const [start, end] of [[0.1, 0.4], [0.46, 0.76]]) {
          const alpha = during(t, start - 0.04, start + 0.03) * (1 - during(t, end - 0.05, end + 0.02));
          fingertip(left, top, side, mix(106, 58, during(t, start + 0.03, end - 0.03)), 0.7, alpha);
        }
      } else if (gesture === "hold") {
        const alpha = during(t, 0.06, 0.14) * (1 - during(t, 0.56, 0.64));
        const mark = fingertip(left, top, side, 80, during(t, 0.13, 0.18), alpha);
        if (mark) {
          c.save();
          c.globalAlpha *= alpha;
          mark.outline(3.7, 0.25, 0.25 + Math.max(0.002, clamp((t - 0.18) / 0.26)));
          c.strokeStyle = "#fff";
          c.lineWidth = Math.max(2.4, side * 0.0052);
          c.lineCap = "round";
          c.stroke();
          c.restore();
        }
      }
    }

    /** Where the ring is on the first screen, and how large. `side` is that of
        the turning ring's square frames, so that one can take over the other. */
    function place(upright: boolean) {
      const { ring, tall } = PHOTO;
      if (upright) {
        // Phones: the whole ring above the words.
        const k = Math.min(height * 0.29, width * 0.72) / (tall * PHOTO.height);
        return { x: width * 0.5, y: height * 0.275, side: (tall * PHOTO.height * k) / 0.86 };
      }
      // The picture always covers the screen.
      const k = Math.max(width / PHOTO.width, height / PHOTO.height);
      const w = PHOTO.width * k;
      const h = PHOTO.height * k;
      const left = clamp(width * 0.5 - ring[0] * w, width - w, 0);
      const top = clamp(height * 0.38 - ring[1] * h, height - h, 0);
      return { x: left + ring[0] * w, y: top + ring[1] * h, side: (tall * h) / 0.86 };
    }

    /** The photograph, with its ring at (`x`, `y`) and as large as `side`. */
    function table(x: number, y: number, side: number, alpha: number) {
      const image = art.photo;
      if (!image || alpha <= 0) return;
      const h = (side * 0.86) / PHOTO.tall;
      const w = (h * PHOTO.width) / PHOTO.height;
      const left = x - PHOTO.ring[0] * w;
      const top = y - PHOTO.ring[1] * h;
      const right = left + w;
      const bottom = top + h;
      c.save();
      c.globalAlpha = alpha;
      c.drawImage(image, left, top, w, h);
      // Where the picture ends beside or above, its edge runs on, taken from
      // the tiny copy so that the grain does not turn into stripes.
      if (right < width) c.drawImage(tiny, 63, 0, 1, 40, right - 1, top, width - right + 2, h);
      if (top > 0) c.drawImage(tiny, 0, 0, 64, 1, left, -1, w, top + 2);
      // Downwards it fades out under the words, as .opening-photo does.
      const short = smooth((height - bottom) / (h * 0.15));
      if (short > 0) {
        const fade = c.createLinearGradient(0, top + h * 0.7, 0, bottom);
        fade.addColorStop(0, "rgb(5 7 9 / 0)");
        fade.addColorStop(1, `rgb(5 7 9 / ${short})`);
        c.fillStyle = fade;
        c.fillRect(0, top + h * 0.7, width, height);
      }
      c.restore();
    }

    function draw(
      q: number,
      seconds: number,
      { index, elapsed }: { index: number; elapsed: number } = control.current,
    ) {
      const settled = during(q, ...SETTLE);
      const gesture = settled > 0 ? order[index] : "tap";
      // Before the gestures begin, the player is already in view.
      const t = settled > 0 ? elapsed / GESTURE_SECONDS : 0.6;
      const upright = width < height * 0.95;

      const turned = during(q, 0, TURNED);
      const push = smooth((q - TURNED + 0.04) / (THROUGH - TURNED));
      const homeY = upright ? 0.34 : 0.42;
      const homeSide = upright ? Math.min(width * 0.84, height * 0.44) : Math.min(height * 0.6, width * 0.44, 580);
      let x = width * 0.5;
      let y = mix(height * homeY, height * 0.5, turned);
      const near = Math.min(height * 0.84, width * 1.02);
      const passed = Math.hypot(width, height) * 1.9;
      let side = mix(homeSide, near, turned) * Math.pow(passed / near, push);

      // The photograph hands over to the turning ring on the way.
      const start = place(upright);
      const handover = during(q, 0.1, 0.44);
      side = mix(start.side, side, handover);
      x = mix(start.x, x, handover);
      y = mix(start.y, y, handover);

      backdrop(x, y, Math.max(width, height) * 0.62, 1 - push);
      table(x, y, side, 1 - during(handover, 0.2, 0.85));

      // The view through the glasses, first inside the ring and then around it.
      const arrival = during(q, 0.34, TURNED + 0.1);
      if (arrival > 0) {
        c.save();
        if (push < 1) {
          const m = turnMatrix(turned);
          for (const depth of [-4, 4]) {
            c.beginPath();
            for (let step = 0; step < 72; step++) {
              const a = (Math.PI * step) / 36;
              const [u, v] = project(m, BORE * Math.sin(a), depth, BORE * Math.cos(a));
              c.lineTo(x + (u - 0.5) * side, y + (v - 0.5) * side);
            }
            c.closePath();
            c.clip();
          }
        }
        c.globalAlpha = arrival;
        const wide = upright ? (width * 1.04) / LENS[0] : Math.max(width / 1920, height / 1080);
        const lensK = upright
          ? wide
          : Math.min((width * 0.5) / LENS[0], (height * 0.62) / LENS[1]);
        const enter = mix(0.4, 1, smooth((q - 0.3) / (THROUGH - 0.2)));
        const k = mix(wide, lensK, settled) * enter;
        const focusX = mix(upright ? RIGHT_EYE[0] : 960, RIGHT_EYE[0], settled);
        view(
          k,
          mix(width * 0.5, width * (upright ? 0.5 : 0.705), settled),
          mix(height * (upright ? 0.42 : 0.47), height * (upright ? 0.27 : 0.42), settled),
          focusX,
          553,
          gesture,
          t,
          seconds,
          1,
        );
        c.restore();
      }

      if (push < 1) {
        const image = turn.at(turned);
        if (image) {
          c.save();
          c.globalAlpha = (1 - during(push, 0.72, 1)) * during(handover, 0.25, 0.75);
          // Rushing past, and several times its own size.
          if (push > 0.2) c.imageSmoothingQuality = "low";
          c.drawImage(image, x - side / 2, y - side / 2, side, side);
          c.restore();
        }
      } else turn.rest();

      if (settled > 0) {
        c.save();
        c.globalAlpha = settled;
        if (upright) {
          const shade = c.createLinearGradient(0, height * 0.4, 0, height * 0.58);
          shade.addColorStop(0, "rgb(5 7 9 / 0)");
          shade.addColorStop(1, "rgb(5 7 9 / 1)");
          c.fillStyle = shade;
          c.fillRect(0, height * 0.4, width, height * 0.6);
          const ringSide = Math.min(width * 0.66, height * 0.29);
          hand(width * 0.5, height * 0.625 + (1 - settled) * 60, ringSide, gesture, t);
        } else {
          const shade = c.createLinearGradient(width * 0.38, 0, width * 0.55, 0);
          shade.addColorStop(0, "rgb(5 7 9 / 1)");
          shade.addColorStop(1, "rgb(5 7 9 / 0)");
          c.fillStyle = shade;
          c.fillRect(0, 0, width * 0.55, height);
          const floor = c.createLinearGradient(0, height * 0.62, 0, height * 0.86);
          floor.addColorStop(0, "rgb(5 7 9 / 0)");
          floor.addColorStop(1, "rgb(5 7 9 / 1)");
          c.fillStyle = floor;
          c.fillRect(0, height * 0.62, width, height * 0.38);
          const ringSide = Math.min(height * 0.6, width * 0.38, 580);
          hand(width * 0.24 - (1 - settled) * width * 0.08, height * 0.42, ringSide, gesture, t);
        }
        c.restore();
      }
    }

    function turnMatrix(position: number): Matrix {
      const all = geometry.turn as Matrix[];
      const at = clamp(position) * (all.length - 1);
      const from = all[Math.floor(at)];
      const to = all[Math.ceil(at)];
      return from.map((value, index) => mix(value, to[index], at % 1));
    }

    function tick(now: number) {
      frame = 0;
      if (!visible) return;
      const passed = Math.min(0.1, (now - last) / 1000);
      last = now;
      const box = root!.getBoundingClientRect();
      const target = clamp(-box.top / height, 0, (box.height - height) / height);
      // Jumps (anchors, reload) are instant.
      const next =
        shown < 0 || reduced || Math.abs(target - shown) > 1.2
          ? target
          : shown + (target - shown) * follow(passed);
      const q = Math.abs(target - next) < 0.0004 ? target : next;
      const moved = q !== shown;
      shown = q;
      const state = control.current;
      const live = q > (SETTLE[0] + SETTLE[1]) / 2;
      // Draw back to the hand for the circle, and return as it ends.
      const circle = order[state.index] === "circle" && state.elapsed < GESTURE_SECONDS * 0.92;
      const goal = live && circle ? 1 : 0;
      if (worn !== goal) {
        const step = reduced ? 1 : passed / 0.6;
        worn = goal > worn ? Math.min(goal, worn + step) : Math.max(goal, worn - step);
        dirty = true;
      }
      if (live && state.playing) {
        state.elapsed += passed;
        if (state.elapsed >= GESTURE_SECONDS) {
          state.elapsed = 0;
          state.index = (state.index + 1) % order.length;
          setActive(state.index);
        }
        dirty = true;
      } else if (live && !state.playing && state.elapsed < GESTURE_SECONDS * 0.76) {
        // Paused or reduced motion: show the gesture's result and stay there.
        if (reduced) state.elapsed = GESTURE_SECONDS * 0.76;
        dirty ||= reduced;
      }
      if (moved || dirty) {
        dirty = false;
        root!.style.setProperty("--q", q.toFixed(4));
        root!.style.setProperty("--t", clamp(state.elapsed / GESTURE_SECONDS).toFixed(4));
        root!.dataset.phase = q < 0.6 ? "ring" : q < SETTLE[0] ? "view" : live ? "gestures" : "between";
        if (ready || q > 0.44) draw(q, now / 1000);
      }
      frame = requestAnimationFrame(tick);
    }
    /** The graphics driver prepares an effect the first time it is drawn, and the
        page stands still meanwhile, for up to a third of a second. So the scene
        is drawn once out of sight while the first screen is still. */
    function rehearse() {
      const rehearsal = [...moments];
      const hidden = document.createElement("canvas");
      const brush = hidden.getContext("2d");
      if (!brush) return;
      hidden.width = surface!.width;
      hidden.height = surface!.height;
      brush.setTransform(c.getTransform());
      brush.imageSmoothingQuality = "high";
      const next = () => {
        const moment = rehearsal.shift();
        // Once the visitor scrolls, the real thing comes first.
        if (!moment || !visible || shown > 0.05) {
          hidden.width = 0;
          dirty = true;
          return;
        }
        const [q, gesture, t, hand] = moment;
        const now = { c, worn };
        c = brush;
        worn = hand;
        draw(q, 0, { index: order.indexOf(gesture), elapsed: t * GESTURE_SECONDS });
        ({ c, worn } = now);
        // Reading it back is what makes the browser really draw it.
        createImageBitmap(hidden, 0, 0, 1, 1)
          .then((pixel) => pixel.close())
          .catch(() => {})
          .finally(() => whenIdle(next));
      };
      whenIdle(next);
    }
    Promise.all([loaded, photographed, document.fonts.ready]).then(rehearse);

    const start = () => {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };

    measure();
    start();
    const resize = new ResizeObserver(measure);
    resize.observe(surface);
    const watch = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
      else turn.rest();
    });
    watch.observe(root);
    document.fonts.ready.then(redraw);
    return () => {
      visible = false;
      cancelAnimationFrame(frame);
      resize.disconnect();
      watch.disconnect();
    };
  }, [hud]);

  return (
    <section className="opening" ref={section} data-phase="ring" aria-labelledby="hero-title">
      <div className="opening-pin">
        <img
          ref={photo}
          className="opening-photo"
          src="/images/hero-2880.webp"
          srcSet="/images/hero-1440.webp 1440w, /images/hero-2880.webp 2880w"
          sizes="(max-aspect-ratio: 95/100) min(130vh, 324vw), max(100vw, 160vh)"
          width={PHOTO.width}
          height={PHOTO.height}
          fetchPriority="high"
          alt=""
        />
        <canvas ref={canvas} aria-hidden="true" />
        <div className="opening-hero gutter">{children}</div>
        <p className="opening-title" aria-hidden="true">
          {/* One line where there is room, two on phones. */}
          {title.split("\n").map((line, index) => (
            <span key={line}>
              {index > 0 && !/[\u3000-\uffef]/.test(line) && " "}
              {line}
            </span>
          ))}
        </p>
        <div className="opening-gestures gutter">
          <h2 className="sr-only">{title}</h2>
          <ul aria-label={labels.gestures}>
            {items.map((item, index) => (
              <li key={item.id} data-active={index === active || undefined}>
                <button type="button" aria-pressed={index === active} onClick={() => choose(index)}>
                  <h3>{item.name}</h3>
                  <p>{item.text}</p>
                </button>
              </li>
            ))}
          </ul>
          <button
            type="button"
            className="opening-toggle"
            aria-label={playing ? labels.pause : labels.play}
            onClick={toggle}
          >
            {playing ? <PauseIcon /> : <PlayIcon />}
          </button>
        </div>
      </div>
      <span className="opening-anchor" id="gestures" />
    </section>
  );
}
