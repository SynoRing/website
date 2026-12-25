/* Image sequences drawn on a canvas as the page scrolls. The frames are
   rendered from the product's 3D model (see README, "Product renders"). */

export class FrameSequence {
  readonly images: HTMLImageElement[] = [];
  private ready: boolean[] = [];
  private started = false;

  constructor(
    private readonly count: number,
    private readonly url: (index: number) => string,
    private readonly onFrame: () => void,
  ) {}

  /** Loads coarse to fine (every 8th frame, then every 4th, …), so scrolling
      already works, in larger steps, while the rest arrives. */
  load() {
    if (this.started) return;
    this.started = true;
    const order: number[] = [];
    for (const step of [8, 4, 2, 1])
      for (let index = 0; index < this.count; index += step)
        if (!order.includes(index)) order.push(index);
    if (!order.includes(this.count - 1)) order.splice(1, 0, this.count - 1);
    let next = 0;
    const pull = () => {
      const index = order[next++];
      if (index === undefined) return;
      const image = new Image();
      image.decoding = "async";
      image.src = this.url(index);
      image
        .decode()
        .then(() => {
          this.images[index] = image;
          this.ready[index] = true;
          this.onFrame();
        })
        .catch(() => {})
        .finally(pull);
    };
    for (let lane = 0; lane < 5; lane++) pull();
  }

  /** The loaded frame closest to `position` (0–1). */
  at(position: number): HTMLImageElement | null {
    const wanted = Math.round(Math.min(1, Math.max(0, position)) * (this.count - 1));
    for (let away = 0; away < this.count; away++) {
      if (this.ready[wanted - away]) return this.images[wanted - away];
      if (this.ready[wanted + away]) return this.images[wanted + away];
    }
    return null;
  }
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = src;
  return image.decode().then(() => image);
}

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
