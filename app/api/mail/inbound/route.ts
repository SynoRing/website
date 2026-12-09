import { createHash, timingSafeEqual } from "node:crypto";
import { json } from "../../../(tools)/marketing/server";
import {
  mailboxFromEnv,
  maxUploadParts,
  parseEmail,
  uploadPartBytes,
} from "../../../mailbox.mjs";
import { normalizeEmail } from "../../../waitlist.mjs";

export const maxDuration = 60;

const digest = (value: string) => createHash("sha256").update(value).digest();

/* Where the Cloudflare Email Worker (mail-worker/worker.js) delivers mail.
   It authenticates with MAIL_INBOUND_SECRET and sends the raw message as
   the body, split into parts when it's over the request limit:
     x-mail-id     one id for all parts of a message
     x-mail-part   this part, from 0
     x-mail-parts  how many parts there are
     x-mail-from   the envelope sender
     x-mail-to     the envelope recipient: the inbox address it reached
   Any response but 2xx makes the worker defer the message, so the sending
   server tries again later. */
export async function POST(request: Request) {
  const secret = process.env.MAIL_INBOUND_SECRET;
  if (!secret) return json(404, { error: "not_configured" });
  const supplied = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (!timingSafeEqual(digest(supplied), digest(secret)))
    return json(401, { error: "unauthorized" });
  const mailbox = mailboxFromEnv();
  if (!mailbox) return json(503, { error: "storage_unavailable" });

  const id = request.headers.get("x-mail-id") ?? "";
  const part = Number(request.headers.get("x-mail-part") ?? 0);
  const parts = Number(request.headers.get("x-mail-parts") ?? 1);
  const to = normalizeEmail(request.headers.get("x-mail-to"));
  const from = request.headers.get("x-mail-from") ?? "";
  if (
    !/^[\w-]{8,64}$/.test(id) ||
    !Number.isInteger(parts) ||
    parts < 1 ||
    parts > maxUploadParts ||
    !Number.isInteger(part) ||
    part < 0 ||
    part >= parts ||
    !to
  )
    return json(400, { error: "invalid_request" });

  const bytes = new Uint8Array(await request.arrayBuffer());
  if (!bytes.length || bytes.length > uploadPartBytes)
    return json(413, { error: "too_large" });

  let raw: Uint8Array | null = bytes;
  if (parts > 1) {
    await mailbox.saveUploadPart(id, part, Buffer.from(bytes).toString("base64"));
    if (part < parts - 1) return json(202, { received: part });
    raw = await mailbox.readUpload(id, parts);
    if (!raw) return json(409, { error: "upload_incomplete" });
  }

  const email = await parseEmail(raw, { envelopeFrom: from });
  const result = await mailbox.receive(email, { mailbox: to });
  if (parts > 1) await mailbox.clearUpload(id, parts);
  return json(200, result);
}
