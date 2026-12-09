/* The shared inbox behind the dashboard's Inbox tab. Mail sent to the
   company domain reaches a Cloudflare Email Worker (mail-worker/), which
   posts the raw message to /api/mail/inbound; this module parses it, files
   it into a conversation, and keeps it in the same Upstash database as the
   waitlist. Replies go out through Cloudflare's sending API and are filed
   next to what they answer. Server only.

   A conversation (thread) is a hash plus a sorted set of its messages.
   Three sorted sets list threads by last activity: inbox, sent, archived.
   An incoming message joins the thread of a message it names in
   In-Reply-To or References. Cloudflare picks the Message-ID of what we
   send, so a reply to our own first message is matched on its subject and
   sender instead. Attachments are kept in base64 parts that stream back on
   download. */

import { createHash } from "node:crypto";
import PostalMime from "postal-mime";
import { htmlToText } from "./email-template.mjs";
import { isReplySubject, referencesHeader, subjectKey } from "./mail-format.mjs";
import { parseAddress } from "./mailer.mjs";
import { upstash, upstashFromEnv } from "./waitlist.mjs";

/** @typedef {{ address: string, name?: string }} Address */
/** @typedef {{ filename: string, type: string, size: number, contentId?: string, inline?: boolean, content?: string }} Attachment */
/** @typedef {{ from: Address, to: Address[], cc: Address[], replyTo: Address[], subject: string, date: string, messageId: string, inReplyTo: string, references: string[], text: string, html: string, attachments: Attachment[], auth: string }} ParsedEmail */

/** Bytes per stored part: under Upstash's request limit once in base64. */
export const partBytes = 2 * 1024 * 1024;
// Whole base64 quads, so each part decodes on its own.
const partChars = Math.floor(partBytes / 3) * 4;
/** Largest raw message the worker relays, matching Cloudflare's 25 MiB. */
export const maxMessageBytes = 25 * 1024 * 1024;
/** Attachments kept per message; larger ones are listed but not stored. */
export const maxStoredBytes = 20 * 1024 * 1024;
/** Raw bytes per request from the worker, under Vercel's 4.5 MB limit. */
export const uploadPartBytes = 3 * 1024 * 1024;
export const maxUploadParts = Math.ceil(maxMessageBytes / uploadPartBytes);
const maxHtml = 2_000_000;
const maxText = 500_000;
const day = 86400;

export const folders = ["inbox", "sent", "archived"];

export function keyPrefix(environment) {
  return environment === "production" ? "mail" : `${environment || "development"}:mail`;
}

/** "<abc@host>" → "abc@host" */
export function cleanId(value) {
  return typeof value === "string" ? value.trim().replace(/^<|>$/g, "").trim() : "";
}

/** Every <id> in a References or In-Reply-To value, in order. */
export function messageIds(value) {
  if (!value) return [];
  const found = String(value).match(/<[^<>\s]+>/g);
  return (found ?? String(value).split(/\s+/)).map(cleanId).filter(Boolean);
}

function addresses(value) {
  const list = [];
  for (const entry of [value ?? []].flat()) {
    if (entry?.group) list.push(...addresses(entry.group));
    else if (entry?.address)
      list.push({ address: entry.address.toLowerCase(), name: entry.name || "" });
  }
  return list;
}

/** The verdicts Cloudflare's MX added. It prepends its own
    Authentication-Results, so only the first one is trusted, and only if
    Cloudflare wrote it. */
export function cloudflareAuth(headers = []) {
  const first = headers.find((header) => header.key === "authentication-results");
  if (!first || !/^\s*mx\.cloudflare\.net\s*;/i.test(first.value)) return "";
  return ["dmarc", "spf", "dkim"]
    .map((method) => {
      const match = new RegExp(`\\b${method}=([a-z]+)`, "i").exec(first.value);
      return match ? `${method}=${match[1].toLowerCase()}` : "";
    })
    .filter(Boolean)
    .join(" ");
}

/** Parses a raw RFC 5322 message.
    @param {ArrayBuffer | Uint8Array | string} raw
    @param {{ envelopeFrom?: string, now?: Date }} [options]
    @returns {Promise<ParsedEmail>} */
export async function parseEmail(raw, { envelopeFrom = "", now = new Date() } = {}) {
  const email = await PostalMime.parse(raw, { attachmentEncoding: "base64" });
  const html = email.html && email.html.length <= maxHtml ? email.html : "";
  const text = (email.text || (email.html ? htmlToText(email.html) : "")).slice(0, maxText);
  const date = email.date && !Number.isNaN(Date.parse(email.date)) ? email.date : now.toISOString();
  const from = addresses(email.from)[0] ??
    (envelopeFrom ? { address: envelopeFrom.toLowerCase(), name: "" } : { address: "", name: "" });
  return {
    from,
    to: addresses(email.to),
    cc: addresses(email.cc),
    replyTo: addresses(email.replyTo),
    subject: (email.subject ?? "").slice(0, 998),
    date,
    messageId: cleanId(email.messageId),
    inReplyTo: messageIds(email.inReplyTo)[0] ?? "",
    references: messageIds(email.references),
    text,
    html,
    attachments: (email.attachments ?? []).map((file, index) => {
      const content = typeof file.content === "string" ? file.content : "";
      const contentId = cleanId(file.contentId);
      return {
        filename: file.filename || `attachment-${index + 1}`,
        type: file.mimeType || "application/octet-stream",
        size: base64Bytes(content),
        ...(contentId ? { contentId } : {}),
        ...(file.disposition === "inline" || (contentId && html.includes(`cid:${contentId}`))
          ? { inline: true }
          : {}),
        content,
      };
    }),
    auth: cloudflareAuth(email.headers),
  };
}

function base64Bytes(content) {
  const padding = content.endsWith("==") ? 2 : content.endsWith("=") ? 1 : 0;
  return Math.max(0, (content.length / 4) * 3 - padding);
}

const digest = (value) => createHash("sha256").update(value).digest("hex").slice(0, 32);

/** The addresses the dashboard may send from: MAIL_ADDRESSES, a comma
    separated list such as "Syno <contact@synolabs.org>, Kevin
    <kevin@synolabs.org>", or `fallback` without it.
    @param {Address} fallback
    @returns {Address[]} */
export function senderAddresses(env = process.env, fallback) {
  const list = String(env.MAIL_ADDRESSES ?? "")
    .split(/[,\n]/)
    .map((piece) => piece.trim())
    .filter(Boolean)
    .map((piece) => {
      const { address, name } = parseAddress(piece);
      return { address: address.toLowerCase(), name: name || fallback.name || "" };
    })
    .filter((entry) => /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(entry.address));
  return list.length ? list : [fallback];
}

export function createMailbox({ url, token, prefix = "mail", fetch: send = fetch }) {
  const pipeline = upstash({ url, token, fetch: send });
  const threadKey = (id) => `${prefix}:thread:${id}`;
  const threadMessages = (id) => `${prefix}:thread:${id}:messages`;
  const messageKey = (id) => `${prefix}:message:${id}`;
  const folderKey = (folder) => `${prefix}:folder:${folder}`;
  const unreadKey = `${prefix}:unread`;
  const midKey = (id) => `${prefix}:mid:${digest(id)}`;
  const subjectIndex = (subject, address) =>
    `${prefix}:subject:${digest(`${subjectKey(subject)}|${address.toLowerCase()}`)}`;
  const seenKey = (messageId, mailbox) => `${prefix}:seen:${digest(`${messageId}|${mailbox}`)}`;
  const partKey = (message, index, part) => `${prefix}:part:${message}:${index}:${part}`;
  const uploadKey = (upload, part) => `${prefix}:upload:${upload}:${part}`;

  /** Writes attachment parts a few at a time, keeping requests small, and
      returns the attachment list to store with the message, without the
      content. Attachments past `maxStoredBytes` are listed as not kept. */
  async function storeAttachments(messageId, attachments) {
    let budget = maxStoredBytes;
    const listed = [];
    let batch = [];
    let batchChars = 0;
    const flush = async () => {
      if (batch.length) await pipeline(batch);
      batch = [];
      batchChars = 0;
    };
    for (const [index, file] of attachments.entries()) {
      const { content = "", ...meta } = file;
      const keep = content.length > 0 && meta.size <= budget;
      const parts = keep ? Math.ceil(content.length / partChars) : 0;
      for (let part = 0; part < parts; part++) {
        const chunk = content.slice(part * partChars, (part + 1) * partChars);
        if (batchChars + chunk.length > 6_000_000) await flush();
        batch.push(["SET", partKey(messageId, index, part), chunk]);
        batchChars += chunk.length;
      }
      if (keep) budget -= meta.size;
      listed.push({ ...meta, parts, ...(keep ? {} : { dropped: true }) });
    }
    await flush();
    return listed;
  }

  /** The thread a message belongs to, if any: one it names in its
      headers, or, for a reply, the latest with its subject and sender. */
  async function findThread(email, counterpart) {
    const named = [email.inReplyTo, ...[...email.references].reverse()].filter(Boolean);
    const candidates = [...new Set(named)].slice(0, 50);
    const lookups = candidates.map((id) => ["GET", midKey(id)]);
    const replying = named.length > 0 || isReplySubject(email.subject);
    if (replying && counterpart) lookups.push(["GET", subjectIndex(email.subject, counterpart)]);
    if (!lookups.length) return null;
    const found = (await pipeline(lookups)).filter(Boolean);
    if (!found.length) return null;
    const exists = await pipeline(found.map((id) => ["EXISTS", threadKey(id)]));
    return found.find((id, i) => exists[i]) ?? null;
  }

  const box = {
    /** Files an incoming message. Resolves `{ duplicate: true }` when the
        same message to the same address arrived before, as a retry would.
        @param {ParsedEmail} email
        @param {{ mailbox: string, now?: Date }} options */
    async receive(email, { mailbox, now = new Date() }) {
      const seen = email.messageId ? seenKey(email.messageId, mailbox) : null;
      if (seen) {
        const [earlier] = await pipeline([["GET", seen]]);
        if (earlier) return { duplicate: true, message: earlier };
      }
      const counterpart = email.from.address;
      const threadId = (await findThread(email, counterpart)) ?? newId(now);
      const id = newId(now);
      const at = now.getTime();
      const attachments = await storeAttachments(id, email.attachments);
      const visible = attachments.some((file) => !file.inline);
      const commands = [
        [
          "HSET",
          messageKey(id),
          ...Object.entries({
            id,
            threadId,
            direction: "in",
            mailbox,
            from: JSON.stringify(email.from),
            to: JSON.stringify(email.to),
            cc: JSON.stringify(email.cc),
            replyTo: JSON.stringify(email.replyTo),
            subject: email.subject,
            date: now.toISOString(),
            sentAt: email.date,
            messageId: email.messageId,
            inReplyTo: email.inReplyTo,
            references: email.references.join(" "),
            text: email.text,
            html: email.html,
            attachments: JSON.stringify(attachments),
            auth: email.auth,
          }).flat(),
        ],
        ["ZADD", threadMessages(threadId), at, id],
        ["HSETNX", threadKey(threadId), "id", threadId],
        ["HSETNX", threadKey(threadId), "subject", email.subject],
        ["HSETNX", threadKey(threadId), "mailbox", mailbox],
        ["HSETNX", threadKey(threadId), "counterpart", JSON.stringify(email.from)],
        ["HSETNX", threadKey(threadId), "createdAt", now.toISOString()],
        [
          "HSET",
          threadKey(threadId),
          "lastAt",
          now.toISOString(),
          "lastDirection",
          "in",
          "lastFrom",
          JSON.stringify(email.from),
          "snippet",
          snippet(email.text),
        ],
        ["HINCRBY", threadKey(threadId), "count", 1],
        ["ZADD", folderKey("inbox"), at, threadId],
        ["ZREM", folderKey("archived"), threadId],
        ["ZADD", folderKey("sent"), "XX", at, threadId],
        ["SADD", unreadKey, threadId],
      ];
      if (visible) commands.push(["HSET", threadKey(threadId), "attachments", "1"]);
      if (email.messageId)
        commands.push(
          ["SET", midKey(email.messageId), threadId, "EX", 365 * day],
          ["SET", seen, id, "EX", 30 * day],
        );
      if (counterpart)
        commands.push(["SET", subjectIndex(email.subject, counterpart), threadId, "EX", 180 * day]);
      await pipeline(commands);
      return { thread: threadId, message: id };
    },

    /** Files a message the dashboard sent.
        @param {{ thread?: string, mailbox: string, from: Address, to: Address[], cc: Address[], subject: string, text: string, html: string, attachments: Attachment[], messageId?: string, inReplyTo?: string, references?: string[], now?: Date }} sent */
    async recordSent(sent) {
      const now = sent.now ?? new Date();
      const threadId = sent.thread || newId(now);
      const id = newId(now);
      const at = now.getTime();
      const attachments = await storeAttachments(id, sent.attachments ?? []);
      const counterpart = sent.to[0] ?? sent.cc[0] ?? { address: "", name: "" };
      const commands = [
        [
          "HSET",
          messageKey(id),
          ...Object.entries({
            id,
            threadId,
            direction: "out",
            mailbox: sent.mailbox,
            from: JSON.stringify(sent.from),
            to: JSON.stringify(sent.to),
            cc: JSON.stringify(sent.cc),
            replyTo: "[]",
            subject: sent.subject,
            date: now.toISOString(),
            messageId: sent.messageId ?? "",
            inReplyTo: sent.inReplyTo ?? "",
            references: (sent.references ?? []).join(" "),
            text: sent.text,
            html: sent.html,
            attachments: JSON.stringify(attachments),
          }).flat(),
        ],
        ["ZADD", threadMessages(threadId), at, id],
        ["HSETNX", threadKey(threadId), "id", threadId],
        ["HSETNX", threadKey(threadId), "subject", sent.subject],
        ["HSETNX", threadKey(threadId), "mailbox", sent.mailbox],
        ["HSETNX", threadKey(threadId), "counterpart", JSON.stringify(counterpart)],
        ["HSETNX", threadKey(threadId), "createdAt", now.toISOString()],
        [
          "HSET",
          threadKey(threadId),
          "lastAt",
          now.toISOString(),
          "lastDirection",
          "out",
          "lastFrom",
          JSON.stringify(sent.from),
          "snippet",
          snippet(sent.text),
        ],
        ["HINCRBY", threadKey(threadId), "count", 1],
        ["ZADD", folderKey("sent"), at, threadId],
        ["ZADD", folderKey("inbox"), "XX", at, threadId],
        ["ZADD", folderKey("archived"), "XX", at, threadId],
        ["SREM", unreadKey, threadId],
      ];
      if (attachments.length) commands.push(["HSET", threadKey(threadId), "attachments", "1"]);
      if (sent.messageId)
        commands.push(["SET", midKey(sent.messageId), threadId, "EX", 365 * day]);
      for (const person of [...sent.to, ...sent.cc])
        commands.push(["SET", subjectIndex(sent.subject, person.address), threadId, "EX", 180 * day]);
      await pipeline(commands);
      return { thread: threadId, message: id };
    },

    /** Threads in a folder, latest first, with `unread` set. */
    async list(folder = "inbox", limit = 200) {
      const [ids, unread] = await pipeline([
        ["ZREVRANGE", folderKey(folder), 0, limit - 1],
        ["SMEMBERS", unreadKey],
      ]);
      if (!ids.length) return [];
      const unreadSet = new Set(unread);
      const rows = await pipeline(ids.map((id) => ["HGETALL", threadKey(id)]));
      return rows
        .filter((row) => row.length)
        .map((row) => {
          const thread = toObject(row);
          return {
            ...thread,
            counterpart: parseJson(thread.counterpart, {}),
            lastFrom: parseJson(thread.lastFrom, {}),
            count: Number(thread.count ?? 0),
            attachments: thread.attachments === "1",
            unread: unreadSet.has(thread.id),
          };
        });
    },

    async unreadCount() {
      const [count] = await pipeline([["SCARD", unreadKey]]);
      return count;
    },

    /** A thread with all its messages, oldest first, or null. */
    async thread(id) {
      const [row, ids, unread, archived] = await pipeline([
        ["HGETALL", threadKey(id)],
        ["ZRANGE", threadMessages(id), 0, -1],
        ["SISMEMBER", unreadKey, id],
        ["ZSCORE", folderKey("archived"), id],
      ]);
      if (!row.length) return null;
      const rows = ids.length ? await pipeline(ids.map((message) => ["HGETALL", messageKey(message)])) : [];
      const thread = toObject(row);
      return {
        thread: {
          ...thread,
          counterpart: parseJson(thread.counterpart, {}),
          count: Number(thread.count ?? 0),
          unread: unread === 1,
          archived: archived !== null,
        },
        messages: rows.filter((message) => message.length).map((message) => readMessage(toObject(message))),
      };
    },

    /** One message, for downloads and replies. */
    async message(id) {
      const [row] = await pipeline([["HGETALL", messageKey(id)]]);
      return row.length ? readMessage(toObject(row)) : null;
    },

    async setRead(id, read) {
      await pipeline([[read ? "SREM" : "SADD", unreadKey, id]]);
    },

    /** Archiving takes a thread out of the inbox; a new message brings it
        back. Unarchiving returns it to the inbox if it ever received mail. */
    async setArchived(id, archived) {
      const thread = await box.thread(id);
      if (!thread) return false;
      const at = Date.parse(thread.thread.lastAt);
      const received = thread.messages.some((message) => message.direction === "in");
      await pipeline(
        archived
          ? [
              ["ZREM", folderKey("inbox"), id],
              ["ZADD", folderKey("archived"), at, id],
              ["SREM", unreadKey, id],
            ]
          : [
              ["ZREM", folderKey("archived"), id],
              ...(received ? [["ZADD", folderKey("inbox"), at, id]] : []),
            ],
      );
      return true;
    },

    /** Deletes a thread with its messages and attachments. */
    async remove(id) {
      const thread = await box.thread(id);
      if (!thread) return false;
      const keys = [threadKey(id), threadMessages(id)];
      for (const message of thread.messages) {
        keys.push(messageKey(message.id));
        message.attachments.forEach((file, index) => {
          for (let part = 0; part < file.parts; part++) keys.push(partKey(message.id, index, part));
        });
      }
      await pipeline([
        ["DEL", ...keys],
        ...folders.map((folder) => ["ZREM", folderKey(folder), id]),
        ["SREM", unreadKey, id],
      ]);
      return true;
    },

    /** @returns {Promise<string | null>} one stored part, base64 */
    async attachmentPart(message, index, part) {
      const [chunk] = await pipeline([["GET", partKey(message, index, part)]]);
      return chunk;
    },

    /** Headers for answering the latest message in a thread: the ids to
        name in In-Reply-To and References. */
    async replyHeaders(id) {
      const thread = await box.thread(id);
      if (!thread) return null;
      const ids = [];
      for (const message of thread.messages) {
        ids.push(...messageIds(message.references));
        if (message.messageId.includes("@")) ids.push(message.messageId);
      }
      // Our own ids come from Cloudflare's API, so In-Reply-To names the
      // latest message we received, whose id is certain.
      const answered = [...thread.messages]
        .reverse()
        .find((message) => message.direction === "in" && message.messageId);
      return {
        thread,
        inReplyTo: answered?.messageId ?? "",
        references: [...new Set(ids)],
        header: referencesHeader(ids),
      };
    },

    /* Messages over the request limit arrive from the worker in parts. */
    async saveUploadPart(upload, part, base64) {
      await pipeline([["SET", uploadKey(upload, part), base64, "EX", 3600]]);
    },

    /** The whole raw message, or null if a part is missing.
        @returns {Promise<Uint8Array | null>} */
    async readUpload(upload, parts) {
      const chunks = [];
      for (let part = 0; part < parts; part++) {
        const [chunk] = await pipeline([["GET", uploadKey(upload, part)]]);
        if (chunk == null) return null;
        chunks.push(Buffer.from(chunk, "base64"));
      }
      return new Uint8Array(Buffer.concat(chunks));
    },

    async clearUpload(upload, parts) {
      await pipeline([["DEL", ...Array.from({ length: parts }, (_, part) => uploadKey(upload, part))]]);
    },
  };
  return box;
}

function readMessage(message) {
  return {
    ...message,
    from: parseJson(message.from, {}),
    to: parseJson(message.to, []),
    cc: parseJson(message.cc, []),
    replyTo: parseJson(message.replyTo, []),
    attachments: parseJson(message.attachments, []),
    messageId: message.messageId ?? "",
    references: message.references ?? "",
    text: message.text ?? "",
    html: message.html ?? "",
  };
}

function snippet(text = "") {
  return String(text)
    .split("\n")
    .filter((line) => !line.startsWith(">"))
    .join(" ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 160);
}

function parseJson(value, fallback) {
  try {
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

/** @param {string[]} row */
function toObject(row) {
  /** @type {Record<string, string>} */
  const object = {};
  for (let i = 0; i < row.length; i += 2) object[row[i]] = row[i + 1];
  return object;
}

/** Sortable ids: time first, then a random tail. */
function newId(now) {
  return `${now.getTime().toString(36)}-${crypto.randomUUID().slice(0, 8)}`;
}

/** The inbox configured for this deployment, or null without storage. */
export function mailboxFromEnv(env = process.env) {
  const credentials = upstashFromEnv(env);
  if (!credentials) return null;
  return createMailbox({ ...credentials, prefix: keyPrefix(env.VERCEL_ENV) });
}
