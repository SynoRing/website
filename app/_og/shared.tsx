import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

/* The build-time Open Graph images (1200 × 630). Each one is a picture from
   the site with the page's headline over its dark side. The pictures and the
   font live in assets/og because the renderer reads neither WebP nor WOFF2,
   nor variable fonts: figtree-regular.ttf is the weight of the site's headings. */

export const size = { width: 1200, height: 630 };

const file = (name: string) => readFile(join(process.cwd(), "assets/og", name));
const url = async (name: string, type: string) =>
  `data:image/${type};base64,${(await file(name)).toString("base64")}`;

export async function sceneImage({
  scene,
  title,
  text,
}: {
  scene: "home" | "store" | "about" | "developers" | "demo";
  /** One entry per line: the renderer has no <br>. */
  title: string[];
  text: string;
}) {
  const [picture, wordmark, figtree] = await Promise.all([
    url(`scene-${scene}.jpg`, "jpeg"),
    url("wordmark-light.png", "png"),
    file("figtree-regular.ttf"),
  ]);
  return new ImageResponse(
    <div
      style={{
        position: "relative",
        display: "flex",
        width: "100%",
        height: "100%",
        color: "#f2f4f6",
        background: "#050709",
      }}
    >
      <img src={picture} {...size} style={{ position: "absolute", left: 0, top: 0 }} />
      <img
        src={wordmark}
        width={126}
        height={50}
        style={{ position: "absolute", left: 60, top: 52 }}
      />
      <div
        style={{
          position: "absolute",
          left: 60,
          bottom: 56,
          display: "flex",
          flexDirection: "column",
        }}
      >
        {title.map((line) => (
          <div
            key={line}
            style={{ display: "flex", fontSize: 76, lineHeight: 1.04, letterSpacing: -2 }}
          >
            {line}
          </div>
        ))}
        <div style={{ display: "flex", marginTop: 26, fontSize: 27, color: "#d3d8dd" }}>
          {text}
        </div>
      </div>
    </div>,
    { ...size, fonts: [{ name: "Figtree", data: figtree, weight: 400 }] },
  );
}
