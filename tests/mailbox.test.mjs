import assert from "node:assert/strict";
import test from "node:test";
import {
  composeBody,
  parseRecipients,
  referencesHeader,
  replyRecipients,
  replySubject,
  subjectKey,
  textToHtml,
} from "../app/mail-format.mjs";
import {
  cloudflareAuth,
  createMailbox,
  keyPrefix,
  mailboxFromEnv,
  messageIds,
  parseEmail,
  senderAddresses,
} from "../app/mailbox.mjs";
import { createMailer } from "../app/mailer.mjs";
import { fakeUpstash } from "./fake-upstash.mjs";

/** A raw message; `parts` makes it multipart/mixed. */
function mime({ headers = {}, text = "Hello", html, files = [] }) {
  const head = Object.entries({ "MIME-Version": "1.0", ...headers }).map(([k, v]) => `${k}: ${v}`);
  if (!html && !files.length)
    return [...head, "Content-Type: text/plain; charset=utf-8", "", text, ""].join("\r\n");
  const lines = [...head, 'Content-Type: multipart/mixed; boundary="b1"', ""];
  if (html)
    lines.push(
      "--b1",
      'Content-Type: multipart/alternative; boundary="b2"',
      "",
      "--b2",
      "Content-Type: text/plain; charset=utf-8",
      "",
      text,
      "--b2",
      "Content-Type: text/html; charset=utf-8",
      "",
      html,
      "--b2--",
    );
  else lines.push("--b1", "Content-Type: text/plain; charset=utf-8", "", text);
  for (const file of files)
    lines.push(
      "--b1",
      `Content-Type: ${file.type}; name="${file.name}"`,
      `Content-Disposition: ${file.inline ? "inline" : "attachment"}; filename="${file.name}"`,
      ...(file.cid ? [`Content-ID: <${file.cid}>`] : []),
      "Content-Transfer-Encoding: base64",
      "",
      Buffer.from(file.content).toString("base64"),
    );
  lines.push("--b1--", "");
  return lines.join("\r\n");
}

const adaFirst = () =>
  mime({
    headers: {
      "Authentication-Results": "mx.cloudflare.net; dkim=pass; dmarc=pass header.from=example.com; spf=pass",
      From: '"Ada Lovelace" <Ada@Example.com>',
      To: "contact@synolabs.org",
      Cc: "Team: bob@example.com, carol@example.com;",
      Subject: "=?UTF-8?B?5L2g5aW9?= and hello",
      "Message-ID": "<first@example.com>",
      Date: "Tue, 08 Dec 2026 10:00:00 -0600",
    },
    text: "Hi Syno,\nLove the ring.",
    html: '<p>Hi Syno,</p><p>Love the ring.</p><img src="cid:logo@x">',
    files: [
      { name: "deck.pdf", type: "application/pdf", content: "%PDF-1.4 fake" },
      { name: "logo.png", type: "image/png", content: "png-bytes", cid: "logo@x", inline: true },
    ],
  });

const setup = () => {
  const fake = fakeUpstash();
  const box = createMailbox({ url: "https://kv.test", token: "t", prefix: "mail", fetch: fake.fetch });
  return { fake, box };
};

test("parses addresses, threading headers, attachments, and Cloudflare's verdicts", async () => {
  const email = await parseEmail(adaFirst());
  assert.deepEqual(email.from, { address: "ada@example.com", name: "Ada Lovelace" });
  assert.deepEqual(email.to, [{ address: "contact@synolabs.org", name: "" }]);
  assert.deepEqual(
    email.cc.map((entry) => entry.address),
    ["bob@example.com", "carol@example.com"],
  );
  assert.equal(email.subject, "你好 and hello");
  assert.equal(email.messageId, "first@example.com");
  assert.equal(email.date, "2026-12-08T16:00:00.000Z");
  assert.match(email.text, /Love the ring/);
  assert.match(email.html, /cid:logo@x/);
  assert.equal(email.auth, "dmarc=pass spf=pass dkim=pass");
  assert.equal(email.attachments.length, 2);
  assert.deepEqual(
    { ...email.attachments[0], content: undefined },
    { filename: "deck.pdf", type: "application/pdf", size: 13, content: undefined },
  );
  assert.equal(Buffer.from(email.attachments[0].content, "base64").toString(), "%PDF-1.4 fake");
  assert.equal(email.attachments[1].contentId, "logo@x");
  assert.equal(email.attachments[1].inline, true);

  const reply = await parseEmail(
    mime({
      headers: {
        From: "ada@example.com",
        Subject: "Re: hello",
        "In-Reply-To": "<first@example.com>",
        References: "<root@x>\r\n <first@example.com>",
      },
    }),
  );
  assert.equal(reply.inReplyTo, "first@example.com");
  assert.deepEqual(reply.references, ["root@x", "first@example.com"]);

  // Without a From header, the envelope sender stands in.
  const bare = await parseEmail(mime({ headers: { Subject: "x" } }), { envelopeFrom: "Bounce@Host.io" });
  assert.equal(bare.from.address, "bounce@host.io");
});

test("trusts only the first Authentication-Results, and only Cloudflare's", () => {
  assert.equal(cloudflareAuth([]), "");
  assert.equal(
    cloudflareAuth([{ key: "authentication-results", value: "evil.example; dmarc=pass" }]),
    "",
  );
  assert.equal(
    cloudflareAuth([
      { key: "authentication-results", value: "mx.cloudflare.net; spf=fail; dmarc=fail" },
      { key: "authentication-results", value: "mx.cloudflare.net; dmarc=pass" },
    ]),
    "dmarc=fail spf=fail",
  );
  assert.deepEqual(messageIds("<a@x> <b@y>"), ["a@x", "b@y"]);
  assert.deepEqual(messageIds("a@x b@y"), ["a@x", "b@y"]);
  assert.deepEqual(messageIds(""), []);
});

test("files mail into threads, and keeps retries and folders straight", async () => {
  const { fake, box } = setup();
  const first = await box.receive(await parseEmail(adaFirst()), {
    mailbox: "contact@synolabs.org",
    now: new Date("2026-12-08T16:00:00Z"),
  });
  assert.ok(first.thread);

  // The worker retrying the same message changes nothing.
  const again = await box.receive(await parseEmail(adaFirst()), { mailbox: "contact@synolabs.org" });
  assert.deepEqual(again, { duplicate: true, message: first.message });

  let [thread] = await box.list("inbox");
  assert.equal(thread.id, first.thread);
  assert.equal(thread.count, 1);
  assert.equal(thread.unread, true);
  assert.equal(thread.attachments, true);
  assert.equal(thread.mailbox, "contact@synolabs.org");
  assert.deepEqual(thread.counterpart, { address: "ada@example.com", name: "Ada Lovelace" });
  assert.equal(thread.snippet, "Hi Syno, Love the ring.");
  assert.equal(await box.unreadCount(), 1);

  // Attachments come back in parts.
  const opened = await box.thread(first.thread);
  const [message] = opened.messages;
  assert.equal(message.attachments[0].parts, 1);
  const part = await box.attachmentPart(message.id, 0, 0);
  assert.equal(Buffer.from(part, "base64").toString(), "%PDF-1.4 fake");

  // A reply naming the first message joins its thread.
  const followUp = await box.receive(
    await parseEmail(
      mime({
        headers: {
          From: "ada@example.com",
          Subject: "Re: 你好 and hello",
          "Message-ID": "<second@example.com>",
          "In-Reply-To": "<first@example.com>",
        },
        text: "One more thing.\n\nOn Tue, Ada wrote:\n> Hi Syno",
      }),
    ),
    { mailbox: "contact@synolabs.org", now: new Date("2026-12-08T17:00:00Z") },
  );
  assert.equal(followUp.thread, first.thread);
  [thread] = await box.list("inbox");
  assert.equal(thread.count, 2);
  assert.equal(thread.snippet, "One more thing. On Tue, Ada wrote:");

  // Our answer goes to Sent, reads the thread, and names what it answers.
  const headers = await box.replyHeaders(first.thread);
  assert.equal(headers.inReplyTo, "second@example.com");
  assert.equal(headers.header, "<first@example.com> <second@example.com>");
  await box.recordSent({
    thread: first.thread,
    mailbox: "contact@synolabs.org",
    from: { address: "contact@synolabs.org", name: "Syno" },
    to: [{ address: "ada@example.com" }],
    cc: [],
    subject: "Re: 你好 and hello",
    text: "Thanks, Ada!",
    html: "<p>Thanks, Ada!</p>",
    attachments: [],
    messageId: "cf-123",
    now: new Date("2026-12-08T18:00:00Z"),
  });
  assert.equal(await box.unreadCount(), 0);
  assert.deepEqual((await box.list("sent")).map((item) => item.id), [first.thread]);
  assert.equal((await box.list("inbox"))[0].lastDirection, "out");

  // Her reply to our message carries an id we never saw: matched on the
  // subject and sender instead.
  const third = await box.receive(
    await parseEmail(
      mime({
        headers: {
          From: "Ada <ada@example.com>",
          Subject: "RE: 你好 and hello",
          "Message-ID": "<third@example.com>",
          "In-Reply-To": "<unknown@cloudflare.net>",
        },
      }),
    ),
    { mailbox: "contact@synolabs.org" },
  );
  assert.equal(third.thread, first.thread);

  // A new message with the same subject, not a reply, starts a new thread.
  const fresh = await box.receive(
    await parseEmail(mime({ headers: { From: "ada@example.com", Subject: "你好 and hello" } })),
    { mailbox: "contact@synolabs.org" },
  );
  assert.notEqual(fresh.thread, first.thread);

  // Archiving takes the thread out of the inbox; new mail brings it back.
  await box.setArchived(first.thread, true);
  assert.ok(!(await box.list("inbox")).some((item) => item.id === first.thread));
  assert.deepEqual((await box.list("archived")).map((item) => item.id), [first.thread]);
  assert.equal((await box.thread(first.thread)).thread.archived, true);
  await box.receive(
    await parseEmail(
      mime({ headers: { From: "ada@example.com", Subject: "Re: x", References: "<third@example.com>" } }),
    ),
    { mailbox: "contact@synolabs.org" },
  );
  assert.ok((await box.list("inbox")).some((item) => item.id === first.thread));
  assert.deepEqual(await box.list("archived"), []);
  await box.setRead(first.thread, true);
  await box.setRead(first.thread, false);
  assert.equal((await box.thread(first.thread)).thread.unread, true);

  // Deleting removes the messages and attachment parts too.
  assert.equal(await box.remove(first.thread), true);
  assert.equal(await box.thread(first.thread), null);
  assert.ok(![...fake.data.keys()].some((key) => key.startsWith(`mail:part:${message.id}`)));
  assert.ok(![...fake.data.keys()].some((key) => key.includes(first.thread)));
  assert.equal(await box.remove(first.thread), false);
});

test("splits large attachments into parts and reassembles worker uploads", async () => {
  const { box } = setup();
  const big = Buffer.alloc(5 * 1024 * 1024, 7);
  const { message } = await box.receive(
    {
      ...(await parseEmail(mime({ headers: { From: "a@x.io", Subject: "big" } }))),
      attachments: [{ filename: "big.bin", type: "application/octet-stream", size: big.length, content: big.toString("base64") }],
    },
    { mailbox: "contact@synolabs.org" },
  );
  const stored = await box.message(message);
  assert.equal(stored.attachments[0].parts, 3);
  const parts = await Promise.all([0, 1, 2].map((part) => box.attachmentPart(message, 0, part)));
  assert.ok(Buffer.concat(parts.map((part) => Buffer.from(part, "base64"))).equals(big));

  await box.saveUploadPart("upload-1", 0, Buffer.from("Subject: hi\r\n").toString("base64"));
  assert.equal(await box.readUpload("upload-1", 2), null);
  await box.saveUploadPart("upload-1", 1, Buffer.from("\r\nbody").toString("base64"));
  assert.equal(Buffer.from(await box.readUpload("upload-1", 2)).toString(), "Subject: hi\r\n\r\nbody");
  await box.clearUpload("upload-1", 2);
  assert.equal(await box.readUpload("upload-1", 2), null);
});

test("works out reply subjects, recipients, and quoting", () => {
  assert.equal(replySubject("Hello"), "Re: Hello");
  assert.equal(replySubject("RE: Re: Hello"), "Re: Hello");
  assert.equal(replySubject("回复：你好"), "Re: 你好");
  assert.equal(subjectKey("Fwd: Re:  Hello  World"), "hello world");

  assert.deepEqual(parseRecipients("a@x.io, Bob <B@Y.io>; a@x.io"), [
    { address: "a@x.io" },
    { address: "b@y.io", name: "Bob" },
  ]);
  assert.deepEqual(parseRecipients(""), []);
  assert.equal(parseRecipients("a@x.io, nope"), null);

  const own = ["contact@synolabs.org"];
  const incoming = {
    direction: "in",
    from: { address: "ada@x.io", name: "Ada" },
    to: [{ address: "contact@synolabs.org" }, { address: "bob@x.io" }],
    cc: [{ address: "carol@x.io" }, { address: "ada@x.io" }],
    replyTo: [],
  };
  assert.deepEqual(replyRecipients(incoming, own), { to: [{ address: "ada@x.io", name: "Ada" }], cc: [] });
  assert.deepEqual(replyRecipients(incoming, own, true), {
    to: [{ address: "ada@x.io", name: "Ada" }],
    cc: [{ address: "bob@x.io" }, { address: "carol@x.io" }],
  });
  assert.deepEqual(
    replyRecipients({ ...incoming, replyTo: [{ address: "list@x.io" }] }, own).to,
    [{ address: "list@x.io" }],
  );
  const outgoing = {
    direction: "out",
    from: { address: "contact@synolabs.org" },
    to: [{ address: "ada@x.io" }],
    cc: [{ address: "bob@x.io" }],
    replyTo: [],
  };
  assert.deepEqual(replyRecipients(outgoing, own), { to: [{ address: "ada@x.io" }], cc: [{ address: "bob@x.io" }] });

  assert.equal(
    textToHtml('a < b & "c"\nsee https://synolabs.org/x.'),
    'a &lt; b &amp; &quot;c&quot;<br>\nsee <a href="https://synolabs.org/x">https://synolabs.org/x</a>.',
  );

  const { html, text } = composeBody({
    text: "Thanks!",
    quote: {
      date: "2026-12-08T16:00:00Z",
      from: { address: "ada@x.io", name: "Ada" },
      html: "<html><head><title>t</title></head><body><p>Hi there</p></body></html>",
      text: "Hi there\n\nBye",
    },
    timeZone: "America/Chicago",
  });
  assert.match(html, /^<div style="[^"]*">Thanks!<\/div>/);
  assert.match(html, /On Tue, Dec 8, 2026 at 10:00 AM, Ada &lt;ada@x\.io&gt; wrote:/);
  assert.match(html, /<blockquote[^>]*><p>Hi there<\/p><\/blockquote>$/);
  assert.equal(text, "Thanks!\n\nOn Tue, Dec 8, 2026 at 10:00 AM, Ada <ada@x.io> wrote:\n> Hi there\n>\n> Bye");
  assert.match(composeBody({ text: "x", quote: { date: "2026-12-08T16:00:00Z", from: { address: "a@x.io" }, text: "y" }, timeZone: "Not/AZone" }).text, /4:00 PM/);
});

test("keeps References within the header limit, root first", () => {
  assert.equal(referencesHeader(["a@x", "<b@x>", "a@x", ""]), "<a@x> <b@x>");
  const ids = Array.from({ length: 200 }, (_, i) => `message-${i}@example.com`);
  const header = referencesHeader(ids);
  assert.ok(header.length <= 2000);
  assert.ok(header.startsWith("<message-0@example.com> "));
  assert.ok(header.endsWith("<message-199@example.com>"));
});

test("reads the sending addresses and the storage prefix", () => {
  const fallback = { address: "contact@synolabs.org", name: "Syno" };
  assert.deepEqual(senderAddresses({}, fallback), [fallback]);
  assert.deepEqual(
    senderAddresses(
      { MAIL_ADDRESSES: "Syno <Contact@synolabs.org>, kevin@synolabs.org,\n not-an-address" },
      fallback,
    ),
    [
      { address: "contact@synolabs.org", name: "Syno" },
      { address: "kevin@synolabs.org", name: "Syno" },
    ],
  );
  assert.equal(keyPrefix("production"), "mail");
  assert.equal(keyPrefix("preview"), "preview:mail");
  assert.equal(keyPrefix(undefined), "development:mail");
  assert.equal(mailboxFromEnv({}), null);
});

test("sends with Cc, attachments, and its own From and Reply-To", async () => {
  const calls = [];
  const mailer = createMailer({
    accountId: "acc",
    token: "tok",
    from: "Syno <noreply@synolabs.org>",
    replyTo: "contact@synolabs.org",
    fetch: async (url, init) => {
      calls.push(JSON.parse(init.body));
      return Response.json({ success: true, result: { message_id: "m2" } });
    },
  });
  assert.equal(
    await mailer.send({
      to: ["ada@x.io"],
      cc: ["bob@x.io"],
      from: "Kevin <kevin@synolabs.org>",
      replyTo: null,
      subject: "Re: Hi",
      html: "<p>Hi</p>",
      text: "Hi",
      headers: { "In-Reply-To": "<first@x.io>" },
      attachments: [{ filename: "a.txt", type: "", content: "aGk=" }],
    }),
    "m2",
  );
  assert.deepEqual(calls[0], {
    to: ["ada@x.io"],
    cc: ["bob@x.io"],
    from: { address: "kevin@synolabs.org", name: "Kevin" },
    subject: "Re: Hi",
    html: "<p>Hi</p>",
    text: "Hi",
    headers: { "In-Reply-To": "<first@x.io>" },
    attachments: [
      { content: "aGk=", filename: "a.txt", type: "application/octet-stream", disposition: "attachment" },
    ],
  });
});
