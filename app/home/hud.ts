/* The interface inside the glasses, drawn on the stage canvas around the
   centre of a lens. Units are the 1920 × 1080 space of the glasses render. */

import { clamp, during, mix } from "./frames";

export type Gesture = "tap" | "glide" | "circle" | "hold";
export type HudCopy = {
  track: string;
  playing: string;
  paused: string;
  volume: string;
  tracks: readonly string[];
  apps: readonly string[];
};

type Context = CanvasRenderingContext2D;

const covers = [
  ["#dfe9f2", "#5f7f9c", "#172534"],
  ["#f4dcc6", "#b5765a", "#3a211d"],
  ["#d8e6dc", "#6c9484", "#18302b"],
  ["#e6ddf0", "#8576a8", "#231e38"],
];

function box(c: Context, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
}

function glass(c: Context, x: number, y: number, w: number, h: number, r: number, light = 1) {
  box(c, x, y, w, h, r);
  c.fillStyle = "rgb(9 13 18 / 0.44)";
  c.fill();
  const sheen = c.createLinearGradient(0, y, 0, y + h);
  sheen.addColorStop(0, `rgb(255 255 255 / ${0.16 * light})`);
  sheen.addColorStop(1, `rgb(255 255 255 / ${0.05 * light})`);
  c.fillStyle = sheen;
  c.fill();
  c.strokeStyle = `rgb(255 255 255 / ${0.28 * light})`;
  c.lineWidth = 1.4;
  c.stroke();
}

function cover(c: Context, x: number, y: number, size: number, index: number) {
  c.save();
  box(c, x, y, size, size, size * 0.18);
  c.clip();
  const fill = c.createLinearGradient(x, y, x + size, y + size);
  covers[index % covers.length].forEach((color, stop) => fill.addColorStop(stop / 2, color));
  c.fillStyle = fill;
  c.fillRect(x, y, size, size);
  c.strokeStyle = "rgb(255 255 255 / 0.8)";
  c.lineWidth = size * 0.035;
  c.beginPath();
  c.ellipse(x + size / 2, y + size / 2, size * 0.27, size * 0.17, -0.5, 0, Math.PI * 2);
  c.stroke();
  c.restore();
}

export function createHud(font: string, copy: HudCopy) {
  function text(
    c: Context,
    value: string,
    x: number,
    y: number,
    size: number,
    { alpha = 1, weight = 500, align = "left" as CanvasTextAlign } = {},
  ) {
    c.font = `${weight} ${size}px ${font}`;
    c.textAlign = align;
    c.fillStyle = `rgb(255 255 255 / ${alpha})`;
    c.fillText(value, x, y);
  }

  function rail(c: Context, x: number, y: number, w: number, value: number, thickness: number) {
    c.lineCap = "round";
    c.lineWidth = thickness;
    c.strokeStyle = "rgb(255 255 255 / 0.22)";
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + w, y);
    c.stroke();
    c.strokeStyle = "#fff";
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + w * clamp(value, 0.001), y);
    c.stroke();
  }

  /** The player. `play` runs 0 to 1 as the tap lands. */
  function player(c: Context, play: number, seconds: number) {
    glass(c, -240, -132, 480, 264, 34);
    cover(c, -210, -102, 104, 0);
    text(c, copy.track, -84, -56, 34);
    text(c, play > 0.5 ? copy.playing : copy.paused, -84, -20, 22, { alpha: 0.64, weight: 400 });
    c.fillStyle = "#fff";
    for (let bar = 0; bar < 4; bar++) {
      const height = 5 + play * 16 * Math.abs(Math.sin(seconds * 5.2 + bar * 1.7));
      box(c, 172 + bar * 9.5, -50 - height / 2, 4.6, height, 2.2);
      c.fill();
    }
    rail(c, -207, 34, 414, 0.22 + 0.012 * play * seconds, 5);
    for (const [x, way] of [[-104, -1], [104, 1]]) {
      c.fillStyle = "rgb(255 255 255 / 0.9)";
      c.beginPath();
      c.moveTo(x - 11 * way, 72);
      c.lineTo(x + 9 * way, 85);
      c.lineTo(x - 11 * way, 98);
      c.closePath();
      c.fill();
      c.fillRect(x + (way > 0 ? 9 : -13), 72, 4, 26);
    }
    c.beginPath();
    c.arc(0, 85, 30, 0, Math.PI * 2);
    c.fillStyle = `rgb(255 255 255 / ${mix(0.18, 0.97, play)})`;
    c.fill();
    c.fillStyle = play > 0.5 ? "#0c1116" : "#fff";
    if (play > 0.5) {
      box(c, -9.5, 74, 6.5, 22, 2);
      c.fill();
      box(c, 3, 74, 6.5, 22, 2);
      c.fill();
    } else {
      c.beginPath();
      c.moveTo(-8, 73);
      c.lineTo(13, 85);
      c.lineTo(-8, 97);
      c.closePath();
      c.fill();
    }
  }

  /** The playlist. `position` is the selected track; fractions are in motion. */
  function playlist(c: Context, position: number) {
    const row = 74;
    c.save();
    c.beginPath();
    c.rect(-260, -190, 520, 380);
    c.clip();
    glass(c, -240, -row / 2, 480, row, 20);
    copy.tracks.forEach((name, index) => {
      const y = (index - position) * row;
      const near = clamp(1 - Math.abs(index - position) / 2.6);
      if (near <= 0) return;
      const on = clamp(1 - Math.abs(index - position));
      c.save();
      c.globalAlpha *= mix(0.18, 1, near * near);
      cover(c, -222, y - 23, 46, index);
      text(c, name, -156, y + 10, 28, { alpha: mix(0.62, 1, on), weight: on > 0.5 ? 500 : 400 });
      c.restore();
    });
    c.restore();
  }

  function volume(c: Context, value: number) {
    glass(c, -240, -52, 480, 104, 30);
    c.save();
    c.translate(-196, 0);
    c.fillStyle = "#fff";
    c.beginPath();
    for (const [x, y] of [[-15, -6], [-7, -6], [4, -15], [4, 15], [-7, 6], [-15, 6]]) c.lineTo(x, y);
    c.closePath();
    c.fill();
    c.strokeStyle = "#fff";
    c.lineWidth = 3;
    [11, 18].forEach((radius, index) => {
      c.save();
      c.globalAlpha *= clamp(value * 2.6 - index * 0.8, 0.2, 1);
      c.beginPath();
      c.arc(3, 0, radius, -0.8, 0.8);
      c.stroke();
      c.restore();
    });
    c.restore();
    rail(c, -146, 0, 282, value, 9);
    text(c, String(Math.round(value * 100)), 210, 12, 34, { align: "right" });
  }

  const icons: ((c: Context) => void)[] = [
    (c) => {
      c.moveTo(-9, 13);
      c.lineTo(-9, -13);
      c.lineTo(14, -17);
      c.lineTo(14, 9);
      c.moveTo(-9, 13);
      c.ellipse(-14, 13, 5, 4, 0, 0, Math.PI * 2);
      c.moveTo(14, 9);
      c.ellipse(9, 9, 5, 4, 0, 0, Math.PI * 2);
    },
    (c) => {
      c.moveTo(0, -10);
      c.bezierCurveTo(-6, -15, -13, -15, -19, -13);
      c.lineTo(-19, 12);
      c.bezierCurveTo(-13, 10, -6, 10, 0, 15);
      c.bezierCurveTo(6, 10, 13, 10, 19, 12);
      c.lineTo(19, -13);
      c.bezierCurveTo(13, -15, 6, -15, 0, -10);
      c.lineTo(0, 15);
    },
    (c) => {
      c.moveTo(0, -18);
      c.lineTo(14, 16);
      c.lineTo(0, 9);
      c.lineTo(-14, 16);
      c.closePath();
    },
    (c) => {
      c.moveTo(0, -18);
      c.quadraticCurveTo(2, -2, 18, 0);
      c.quadraticCurveTo(2, 2, 0, 18);
      c.quadraticCurveTo(-2, 2, -18, 0);
      c.quadraticCurveTo(-2, -2, 0, -18);
    },
  ];

  /** The app launcher, opening one app after the other. */
  function launcher(c: Context, open: number) {
    copy.apps.forEach((name, index) => {
      const shown = during(open, index * 0.12, 0.5 + index * 0.12);
      if (shown <= 0) return;
      c.save();
      c.globalAlpha *= shown;
      c.translate(-198 + index * 132, mix(22, 0, shown));
      const first = index === 0;
      if (first) {
        box(c, -45, -62, 90, 90, 26);
        c.fillStyle = "rgb(255 255 255 / 0.94)";
        c.fill();
      } else glass(c, -45, -62, 90, 90, 26);
      c.save();
      c.translate(0, -17);
      c.strokeStyle = first ? "#0c1116" : "#fff";
      c.lineWidth = 3;
      c.lineJoin = "round";
      c.lineCap = "round";
      c.beginPath();
      icons[index](c);
      c.stroke();
      c.restore();
      text(c, name, 0, 62, 20, { align: "center", weight: 400, alpha: 0.92 });
      c.restore();
    });
  }

  /** What the lens shows `t` (0–1) of the way through a gesture. */
  return function draw(c: Context, gesture: Gesture, t: number, seconds: number) {
    if (gesture === "tap") player(c, during(t, 0.27, 0.31), seconds);
    else if (gesture === "glide")
      playlist(c, 1 + during(t, 0.16, 0.38) + during(t, 0.52, 0.74));
    else if (gesture === "circle") volume(c, mix(0.32, 0.78, during(t, 0.18, 0.82)));
    else {
      c.save();
      c.globalAlpha *= 1 - 0.9 * during(t, 0.4, 0.5);
      player(c, 1, seconds);
      c.restore();
      launcher(c, clamp((t - 0.46) / 0.24));
    }
  };
}
