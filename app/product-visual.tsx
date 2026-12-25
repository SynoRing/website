export type MediaImage = { src: string; srcSet?: string; alt: string };

/** V11 renders on a transparent background, cropped to the ring (1346 × 1372)
    and exported 600 and 1200 px wide. Shadows are added in CSS. */
function ringRender(file: string, finish: string): MediaImage {
  return {
    src: `/images/synoring-${file}-1200.webp`,
    srcSet: `/images/synoring-${file}-600.webp 600w, /images/synoring-${file}-1200.webp 1200w`,
    alt: `Syno Ring R1 in ${finish}`,
  };
}
export const ringRenders = {
  "space-gray": ringRender("graphite", "Space Gray"),
  platinum: ringRender("platinum", "Platinum"),
  "rose-gold": ringRender("rose-gold", "Rose Gold"),
  gold: ringRender("yellow-gold", "Gold"),
};
export const ringRenderSize = { width: 1200, height: 1223 };

/** Each finish standing in a studio set of its own metal (16 : 9). */
const studio = (finish: string): MediaImage => ({
  src: `/images/studio-${finish}-2400.webp`,
  srcSet: `/images/studio-${finish}-1200.webp 1200w, /images/studio-${finish}-2400.webp 2400w`,
  alt: "",
});
export const studioShots = {
  "space-gray": studio("space-gray"),
  platinum: studio("platinum"),
  "rose-gold": studio("rose-gold"),
  gold: studio("gold"),
};

/** The flexible circuit around its arc battery, on a transparent ground. */
export const circuitView = {
  src: "/images/circuit-dark-2400.webp",
  srcSet: "/images/circuit-dark-1200.webp 1200w, /images/circuit-dark-2400.webp 2400w",
  width: 2400,
  height: 1500,
};

/** The ring worn, and the four finishes together. */
export const productMedia = {
  worn: {
    src: "/images/synoring-worn-2064.webp",
    srcSet: "/images/synoring-worn-1100.webp 1100w, /images/synoring-worn-2064.webp 2064w",
    width: 2064,
    height: 1080,
  },
  lineup: {
    src: "/images/studio-lineup-2600.webp",
    srcSet: "/images/studio-lineup-1300.webp 1300w, /images/studio-lineup-2600.webp 2600w",
    width: 2600,
    height: 1300,
  },
};
