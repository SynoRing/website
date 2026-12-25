import { sceneImage, size } from "../_og/shared";
import { locales } from "../i18n";

export const alt = "Syno Ring R1: the ring that controls your smart glasses";
export { size };
export const contentType = "image/png";

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export default function Image() {
  return sceneImage({
    scene: "home",
    title: ["The ring that", "controls your", "smart glasses."],
    text: "Syno Ring R1 · Pre-order for $99",
  });
}
