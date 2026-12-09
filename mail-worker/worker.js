/* Syno inbound mail relay: a Cloudflare Email Worker.

   Email Routing hands every message sent to the domain to this worker,
   which posts the raw message to the website's inbox
   (/api/mail/inbound). No dependencies, so it can be pasted into the
   Cloudflare dashboard's editor as is.

   Settings (Worker → Settings → Variables and Secrets):
     INBOUND_SECRET  secret, the same value as MAIL_INBOUND_SECRET on Vercel
     INBOUND_URL     optional, default https://www.synoring.ai/api/mail/inbound
     FORWARD_TO      optional, an address that also gets a copy, such as a
                     personal Gmail. It must be a verified destination
                     address under Email Routing.

   If the website can't take a message, the worker defers it and the
   sending server retries for a few days. With FORWARD_TO set, the
   forwarded copy is enough to accept the message instead. */

const defaultUrl = "https://www.synoring.ai/api/mail/inbound";
// Raw bytes per request: under Vercel's 4.5 MB request limit.
const partBytes = 3 * 1024 * 1024;

export default {
  async email(message, env) {
    const raw = new Uint8Array(await new Response(message.raw).arrayBuffer());

    let stored = false;
    let failure;
    try {
      await relay(raw, message, env);
      stored = true;
    } catch (error) {
      failure = error;
      console.error(`Inbox delivery failed for ${message.to}: ${error.message}`);
    }

    if (env.FORWARD_TO) {
      try {
        await message.forward(env.FORWARD_TO);
        if (!stored) return; // The forwarded copy is safe; accept the message.
      } catch (error) {
        console.error(`Forwarding to ${env.FORWARD_TO} failed: ${error.message}`);
      }
    }

    // Throwing answers with a temporary failure, so the sender retries.
    if (!stored) throw failure;
  },
};

async function relay(raw, message, env) {
  if (!env.INBOUND_SECRET) throw new Error("INBOUND_SECRET is not set");
  const id = crypto.randomUUID();
  const parts = Math.max(1, Math.ceil(raw.length / partBytes));
  for (let part = 0; part < parts; part++) {
    const response = await fetch(env.INBOUND_URL || defaultUrl, {
      method: "POST",
      headers: {
        authorization: `Bearer ${env.INBOUND_SECRET}`,
        "content-type": "message/rfc822",
        "x-mail-id": id,
        "x-mail-part": String(part),
        "x-mail-parts": String(parts),
        "x-mail-from": message.from,
        "x-mail-to": message.to,
      },
      body: raw.subarray(part * partBytes, (part + 1) * partBytes),
    });
    if (!response.ok) {
      const detail = (await response.text().catch(() => "")).slice(0, 200);
      throw new Error(`Inbox responded ${response.status} ${detail}`);
    }
  }
}
