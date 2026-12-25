import { Fragment } from "react";

/** Copy with line breaks: each "\n" becomes a <br />. */
export function Br({ text }: { text: string }) {
  return text.split("\n").map((line, index) => (
    <Fragment key={index}>
      {index > 0 && <br />}
      {line}
    </Fragment>
  ));
}

/** Like Br, but the lines share one row when there is room for them. */
export function Phrases({ text }: { text: string }) {
  const phrases = text.split("\n");
  if (phrases.length === 1) return text;
  return phrases.map((phrase, index) => (
    <Fragment key={index}>
      <span className="phrase">{phrase}</span>
      {/[a-z.,]$/i.test(phrase) && " "}
    </Fragment>
  ));
}

/** Fills {name} placeholders. */
export const fill = (text: string, values: Record<string, string | number>) =>
  text.replace(/\{(\w+)\}/g, (match, key) => String(values[key] ?? match));
