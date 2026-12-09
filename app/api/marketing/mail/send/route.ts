import { authorizeMail, json, senders } from "../../../../(tools)/marketing/server";
import { angle, composeBody, formatAddress, parseRecipients } from "../../../../mail-format.mjs";
import { mailerFromEnv } from "../../../../mailer.mjs";

export const maxDuration = 30;

/** Attachments travel inside this request, so they stay under Vercel's
    4.5 MB request limit once in base64. */
const maxAttachmentBytes = 3 * 1024 * 1024;
const maxAttachments = 10;
const base64 = /^[A-Za-z0-9+/]*={0,2}$/;

type Upload = { filename: string; type: string; content: string; size: number };

/** Sends a new message, or a reply when `thread` is given:
    { thread?, from, to, cc?, subject, text, quote?, timeZone?,
      attachments?: [{ filename, type, content (base64) }] } */
export async function POST(request: Request) {
  const { mailbox, denied } = await authorizeMail(request);
  if (denied) return denied;
  const mailer = mailerFromEnv();
  if (!mailer) return json(503, { error: "email_unavailable" });
  const body = await request.json().catch(() => ({}));

  const sender = senders().find((entry) => entry.address === String(body.from ?? "").toLowerCase());
  if (!sender) return json(400, { error: "invalid_sender" });
  const to = parseRecipients(body.to);
  const cc = parseRecipients(body.cc ?? "");
  if (!to || !cc) return json(400, { error: "invalid_recipients" });
  if (!to.length || to.length + cc.length > 50) return json(400, { error: "invalid_recipients" });
  const subject = typeof body.subject === "string" ? body.subject.trim().slice(0, 998) : "";
  const text = typeof body.text === "string" ? body.text.slice(0, 200_000) : "";

  const attachments: Upload[] = [];
  for (const file of Array.isArray(body.attachments) ? body.attachments : []) {
    if (
      typeof file?.filename !== "string" ||
      typeof file.content !== "string" ||
      !base64.test(file.content)
    )
      return json(400, { error: "invalid_request" });
    attachments.push({
      filename: file.filename.slice(0, 200) || "attachment",
      type: typeof file.type === "string" && file.type ? file.type : "application/octet-stream",
      content: file.content,
      size: Buffer.byteLength(file.content, "base64"),
    });
  }
  if (attachments.length > maxAttachments) return json(400, { error: "too_many_files" });
  if (attachments.reduce((sum, file) => sum + file.size, 0) > maxAttachmentBytes)
    return json(413, { error: "attachments_too_large" });
  if (!subject || (!text.trim() && !attachments.length))
    return json(400, { error: "missing_content" });

  // A reply names what it answers and quotes the latest message.
  let context = null;
  if (body.thread) {
    context = await mailbox.replyHeaders(String(body.thread));
    if (!context) return json(404, { error: "not_found" });
  }
  const last = context?.thread.messages.at(-1);
  const { html, text: plain } = composeBody({
    text,
    quote: body.quote !== false && last ? last : null,
    timeZone: typeof body.timeZone === "string" ? body.timeZone : undefined,
  });
  const headers: Record<string, string> = {};
  if (context?.inReplyTo) headers["In-Reply-To"] = angle(context.inReplyTo);
  if (context?.header) headers.References = context.header;

  let messageId = "";
  try {
    messageId = await mailer.send({
      to: to.map((entry) => entry.address),
      cc: cc.map((entry) => entry.address),
      from: formatAddress(sender),
      replyTo: null,
      subject,
      html,
      text: plain,
      ...(Object.keys(headers).length ? { headers } : {}),
      attachments,
    });
  } catch (error) {
    return json(502, { error: "send_failed", detail: (error as Error).message });
  }

  // The inbox keeps what was written; the quote is already in the thread.
  const written = composeBody({ text });
  const saved = await mailbox.recordSent({
    thread: context ? String(body.thread) : undefined,
    mailbox: sender.address,
    from: sender,
    to,
    cc,
    subject,
    text: written.text,
    html: written.html,
    attachments,
    messageId,
    inReplyTo: context?.inReplyTo,
    references: context?.references,
  });
  return json(200, saved);
}
