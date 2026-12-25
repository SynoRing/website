import { sceneImage, size } from "../../_og/shared";
import { locales } from "../../i18n";

export const alt =
  "About Syno Ring R1, a gesture ring for AR and smart glasses";
export { size };
export const contentType = "image/png";

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export default function Image() {
  return sceneImage({
    scene: "about",
    title: ["Why a ring?"],
    text: "Gesture control for smart glasses",
  });
}
