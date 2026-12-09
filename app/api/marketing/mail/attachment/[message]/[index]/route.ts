import { authorizeMail, json } from "../../../../../../(tools)/marketing/server";

type Context = { params: Promise<{ message: string; index: string }> };

/* Images a message shows inline (its cid: parts) may display in place;
   everything else downloads. SVG can carry script, so it always
   downloads. */
const inlineTypes = /^image\/(png|jpe?g|gif|webp|avif|bmp)$/i;

/** Streams one attachment, part by part. ?inline=1 shows an image in place. */
export async function GET(request: Request, { params }: Context) {
  const { mailbox, denied } = await authorizeMail(request);
  if (denied) return denied;
  const { message: id, index } = await params;
  const message = await mailbox.message(id);
  const file = message?.attachments[Number(index)];
  if (!file || !file.parts) return json(404, { error: "not_found" });

  const inline =
    new URL(request.url).searchParams.get("inline") === "1" && inlineTypes.test(file.type);
  const name = String(file.filename).replace(/[\r\n"\\]/g, "_");
  let part = 0;
  const body = new ReadableStream<Uint8Array>({
    async pull(controller) {
      if (part >= file.parts) return controller.close();
      const chunk = await mailbox.attachmentPart(id, Number(index), part++);
      if (chunk == null) return controller.error(new Error("Attachment part missing"));
      controller.enqueue(new Uint8Array(Buffer.from(chunk, "base64")));
    },
  });
  return new Response(body, {
    headers: {
      "content-type": inline ? file.type : "application/octet-stream",
      "content-length": String(file.size),
      "content-disposition": `${inline ? "inline" : "attachment"}; filename="${name.replace(/[^\x20-\x7e]/g, "_")}"; filename*=UTF-8''${encodeURIComponent(name)}`,
      "cache-control": "private, max-age=3600",
      "content-security-policy": "sandbox",
      "x-content-type-options": "nosniff",
      "x-robots-tag": "noindex",
    },
  });
}
