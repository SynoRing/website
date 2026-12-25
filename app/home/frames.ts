/* Image sequences drawn on a canvas as the page scrolls. The frames are
   rendered from the product's 3D model (see README, "Product renders").

   They are ImageBitmaps because an <img> is decoded again, on the main thread,
   whenever the browser has let go of its pixels: up to 15 ms in the middle of a
   scroll. Decoded frames are large, so only those near the current one are kept. */

/** Frames on either side of the current one that are ready to draw. */
const REACH = 7;
/** One in this many stays ready for good, so that there is always one to show. */
const KEEP = 12;

export class FrameSequence {
  private readonly files: Blob[] = [];
  private readonly frames = new Map<number, ImageBitmap>();
  private readonly decoding = new Set<number>();
  private wanted = 0;
  private resting = false;
  private started = false;

  constructor(
    private readonly count: number,
    private readonly url: (index: number) => string,
    private readonly onFrame: () => void,
  ) {}

  /** Loads coarse to fine (every 12th frame, then every 4th, …), so scrolling
      already works, in larger steps, while the rest arrives. */
  load() {
    if (this.started) return;
    this.started = true;
    const order = new Set<number>([0, this.count - 1]);
    for (const step of [KEEP, 4, 2, 1])
      for (let index = 0; index < this.count; index += step) order.add(index);
    const queue = [...order];
    const pull = () => {
      const index = queue.shift();
      if (index === undefined) return;
      fetch(this.url(index), { priority: "low" })
        .then((response) => response.blob())
        .then((file) => {
          this.files[index] = file;
          this.decode(index);
        })
        .catch(() => {})
        .finally(pull);
    };
    for (let lane = 0; lane < 5; lane++) pull();
  }

  /** The ready frame closest to `position` (0–1). */
  at(position: number): ImageBitmap | null {
    const wanted = Math.round(clamp(position) * (this.count - 1));
    if (wanted !== this.wanted || this.resting) {
      this.wanted = wanted;
      this.resting = false;
      this.tidy();
      for (let away = 0; away <= REACH; away++) {
        this.decode(wanted + away);
        this.decode(wanted - away);
      }
    }
    return this.frames.get(this.closest()) ?? null;
  }

  /** Lets go of most frames while the sequence is out of sight. */
  rest() {
    if (this.resting) return;
    this.resting = true;
    this.tidy();
  }

  private closest() {
    let best = -Infinity;
    for (const index of this.frames.keys())
      if (Math.abs(index - this.wanted) < Math.abs(best - this.wanted)) best = index;
    return best;
  }

  private needed(index: number) {
    return (
      index % KEEP === 0 ||
      index === this.count - 1 ||
      (!this.resting && Math.abs(index - this.wanted) <= REACH)
    );
  }

  private tidy() {
    for (const [index, frame] of this.frames)
      if (!this.needed(index)) {
        frame.close();
        this.frames.delete(index);
      }
  }

  private decode(index: number) {
    const file = this.files[index];
    if (!file || this.frames.has(index) || this.decoding.has(index) || !this.needed(index)) return;
    this.decoding.add(index);
    createImageBitmap(file)
      .then((frame) => {
        if (!this.needed(index)) return frame.close();
        this.frames.set(index, frame);
        if (this.closest() === index) this.onFrame();
      })
      .catch(() => {})
      .finally(() => this.decoding.delete(index));
  }
}

export const loadBitmap = (url: string) =>
  fetch(url)
    .then((response) => response.blob())
    .then((file) => createImageBitmap(file));

/** Runs `work` when the browser has nothing better to do. */
export const whenIdle = (work: () => void) =>
  "requestIdleCallback" in window ? requestIdleCallback(work) : setTimeout(work, 50);

/** Follows the wheel with a little inertia: the share of the way to go in `seconds`. */
export const follow = (seconds: number) => 1 - Math.exp(-seconds * 24);

export const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value));
export const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;
export const smooth = (value: number) => {
  const x = clamp(value);
  return x * x * (3 - 2 * x);
};
/** How far `value` is through the span from `start` to `end`, eased. */
export const during = (value: number, start: number, end: number) =>
  smooth((value - start) / (end - start));

export type Matrix = readonly number[];
/** Projects a point on the ring (mm, finger axis along y) into the frame, 0–1. */
export function project(m: Matrix, x: number, y: number, z: number): [number, number] {
  const row = (index: number) =>
    m[index * 4] * x + m[index * 4 + 1] * y + m[index * 4 + 2] * z + m[index * 4 + 3];
  const w = row(3);
  return [(row(0) / w) * 0.5 + 0.5, 0.5 - (row(1) / w) * 0.5];
}
