import { sceneImage, size } from "../../_og/shared";
import { locales } from "../../i18n";

export const alt =
  "Try Syno Ring R1 in your browser: music controls in the lens of smart glasses";
export { size };
export const contentType = "image/png";

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export default function Image() {
  return sceneImage({
    scene: "demo",
    title: ["Try it in", "your browser"],
    text: "Interactive demo · No hardware needed",
  });
}
