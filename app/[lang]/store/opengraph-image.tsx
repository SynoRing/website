import { sceneImage, size } from "../../_og/shared";
import { locales } from "../../i18n";

export const alt =
  "Pre-order Syno Ring R1 for $99, regularly $129, shipping Q1 2027";
export { size };
export const contentType = "image/png";

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export default function Image() {
  return sceneImage({
    scene: "store",
    title: ["Syno Ring R1"],
    text: "Pre-order for $99 · Ships Q1 2027",
  });
}
