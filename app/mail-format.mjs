/* Formatting shared by the inbox's server routes and its dashboard view:
   reply subjects and recipients, quoting, and threading headers. No
   server-only imports, so the dashboard can use it too. */

import { escapeHtml } from "./email-template.mjs";

/** @typedef {{ address: string, name?: string }} Address */

const replyPrefix = /^\s*((re|fwd?|aw|wg|sv|antw|回复|答复|转发)\s*(\[\d+\])?\s*[:：]\s*)+/i;

/** The subject without Re:/Fwd: prefixes, lower-cased, for matching. */
export function subjectKey(subject = "") {
  return String(subject).replace(replyPrefix, "").replace(/\s+/g, " ").trim().toLowerCase();
}

export function isReplySubject(subject = "") {
  return replyPrefix.test(String(subject));
}

/** "Re: Hello" for "Hello", "Re: Hello", or "RE: Re: Hello". */
export function replySubject(subject = "") {
  const base = String(subject).replace(replyPrefix, "").trim();
  return base ? `Re: ${base}` : "Re:";
}

/** "Ada <ada@x.io>", or the bare address without a name. */
export function formatAddress(entry) {
  if (!entry?.address) return "";
  return entry.name ? `${entry.name} <${entry.address}>` : entry.address;
}

const addressPattern = /^[^\s@"<>()[\]\\,;:]+@[^\s@"<>()[\]\\,;:]+\.[a-z]{2,}$/i;

/** Splits "a@x.io, Bob <b@y.io>" into addresses. Returns null when any
    piece isn't an address.
    @returns {Address[] | null} */
export function parseRecipients(value = "") {
  const pieces = String(value)
    .split(/[,;\n]/)
    .map((piece) => piece.trim())
    .filter(Boolean);
  const list = [];
  for (const piece of pieces) {
    const match = /^(.*?)\s*<([^>]+)>$/.exec(piece);
    const address = (match ? match[2] : piece).trim().toLowerCase();
    if (address.length > 254 || !addressPattern.test(address)) return null;
    const name = match?.[1].replace(/^"|"$/g, "").trim();
    if (!list.some((item) => item.address === address))
      list.push(name ? { address, name } : { address });
  }
  return list;
}

/** Who a reply goes to. The message being answered is the latest one in
    the thread; `own` lists our addresses, which never get a copy.
    @param {{ direction: string, from: Address, to: Address[], cc: Address[], replyTo: Address[] }} message
    @param {string[]} own
    @param {boolean} all */
export function replyRecipients(message, own, all = false) {
  const ours = new Set(own.map((address) => address.toLowerCase()));
  const notOurs = (list) =>
    (list ?? []).filter((entry) => entry?.address && !ours.has(entry.address.toLowerCase()));
  const outgoing = message.direction === "out";
  const to = outgoing
    ? notOurs(message.to)
    : notOurs(message.replyTo?.length ? message.replyTo : [message.from]);
  if (!all) return { to, cc: outgoing ? notOurs(message.cc) : [] };
  const taken = new Set(to.map((entry) => entry.address.toLowerCase()));
  const cc = notOurs([...(outgoing ? [] : message.to ?? []), ...(message.cc ?? [])]).filter(
    (entry) => !taken.has(entry.address.toLowerCase()) && taken.add(entry.address.toLowerCase()),
  );
  return { to, cc };
}

const urlPattern = /\bhttps?:\/\/[^\s<>"]+[^\s<>".,;:!?)\]'’]/g;

/** Plain text as HTML: escaped, links made clickable, line breaks kept. */
export function textToHtml(text = "") {
  return escapeHtml(String(text).replace(/\r\n?/g, "\n"))
    .replace(urlPattern, (url) => `<a href="${url}">${url}</a>`)
    .replace(/\n/g, "<br>\n");
}

/** The part of an HTML document that goes inside a quote. */
export function bodyOf(html = "") {
  const body = /<body\b[^>]*>([\s\S]*?)(<\/body>|$)/i.exec(html);
  return (body ? body[1] : html)
    .replace(/<!doctype[^>]*>/gi, "")
    .replace(/<\/?(html|head)\b[^>]*>/gi, "")
    .replace(/<(title|meta|base|script)\b[\s\S]*?(<\/\1>|>)/gi, "")
    .trim();
}

/** "On Tue, Dec 8, 2026 at 10:00 AM, Ada <ada@x.io> wrote:" in the
    writer's time zone; an unknown zone falls back to UTC. */
export function quoteIntro(message, timeZone = "UTC") {
  const date = new Date(message.date);
  let when;
  try {
    when = formatQuoteDate(date, timeZone);
  } catch {
    when = formatQuoteDate(date, "UTC");
  }
  return `On ${when}, ${formatAddress(message.from)} wrote:`;
}

function formatQuoteDate(date, timeZone) {
  const day = date.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone,
  });
  const time = date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone,
  });
  return `${day} at ${time}`;
}

const font =
  "font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:14px;line-height:1.55;color:#1d231f;";

/** The HTML and text of an outgoing message: what was written, then the
    message it answers, quoted the way mail apps do.
    @param {{ text: string, quote?: { date: string, from: Address, html?: string, text?: string } | null, timeZone?: string }} input */
export function composeBody({ text, quote = null, timeZone }) {
  const written = String(text ?? "").replace(/\r\n?/g, "\n").trimEnd();
  let html = `<div style="${font}">${textToHtml(written)}</div>`;
  let plain = written;
  if (quote) {
    const intro = quoteIntro(quote, timeZone);
    // Inline cid: images aren't sent along, so they'd show up broken.
    const original = quote.html
      ? bodyOf(quote.html).replace(/<img\b[^>]*\bsrc\s*=\s*["']?cid:[^>]*>/gi, "")
      : textToHtml(quote.text ?? "");
    html +=
      `\n<br><div style="${font}color:#5c665f;">${escapeHtml(intro)}</div>\n` +
      `<blockquote style="margin:4px 0 0 0.8ex;padding-left:1ex;border-left:2px solid #c9d0c6;">${original}</blockquote>`;
    const quoted = String(quote.text ?? "")
      .replace(/\r\n?/g, "\n")
      .trimEnd()
      .split("\n")
      .map((line) => (line ? `> ${line}` : ">"))
      .join("\n");
    plain += `\n\n${intro}\n${quoted}`;
  }
  return { html, text: plain };
}

/** Message-IDs as written in headers: "<id@host>". */
export function angle(id) {
  return `<${String(id).replace(/^<|>$/g, "")}>`;
}

/** A References value within Cloudflare's 2,048-byte header limit. It keeps
    the first id (the thread's root) and as many recent ones as fit, the
    trimming RFC 5322 suggests.
    @param {string[]} ids */
export function referencesHeader(ids, limit = 2000) {
  const list = [...new Set(ids.filter(Boolean))].map(angle);
  const fits = (items) => items.join(" ").length <= limit;
  if (fits(list)) return list.join(" ");
  const [root, ...rest] = list;
  const kept = [];
  for (let i = rest.length - 1; i >= 0; i--) {
    if (!fits([root, rest[i], ...kept])) break;
    kept.unshift(rest[i]);
  }
  return fits([root, ...kept]) ? [root, ...kept].join(" ") : kept.join(" ");
}
