import { sceneImage, size } from "../../_og/shared";
import { locales } from "../../i18n";

export const alt =
  "Syno for developers: map a tap, a glide, or a circle to your app";
export { size };
export const contentType = "image/png";

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export default function Image() {
  return sceneImage({
    scene: "developers",
    title: ["Bring ring input", "to your app"],
    text: "Syno for developers",
  });
}
