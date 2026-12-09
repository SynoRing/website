"use client";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  formatAddress,
  replyRecipients,
  replySubject,
} from "../../mail-format.mjs";
import { api, message, type Notify } from "./api";

/* The Inbox tab: conversations sent to the company addresses, read and
   answered from here. Mail arrives through the Cloudflare mail worker;
   see the README's Inbox section. */

type Address = { address: string; name?: string };
type Folder = "inbox" | "sent" | "archived";
type Thread = {
  id: string;
  subject: string;
  mailbox: string;
  counterpart: Address;
  lastAt: string;
  lastDirection: "in" | "out";
  lastFrom: Address;
  snippet: string;
  count: number;
  attachments: boolean;
  unread: boolean;
};
type MailFile = {
  filename: string;
  type: string;
  size: number;
  contentId?: string;
  inline?: boolean;
  parts: number;
  dropped?: boolean;
};
type Mail = {
  id: string;
  direction: "in" | "out";
  mailbox: string;
  from: Address;
  to: Address[];
  cc: Address[];
  replyTo: Address[];
  subject: string;
  date: string;
  text: string;
  html: string;
  attachments: MailFile[];
  auth?: string;
};
type Opened = { thread: Thread & { archived: boolean }; messages: Mail[] };
type Upload = { filename: string; type: string; size: number; content: string };
type Draft = {
  thread?: string;
  from: string;
  to: string;
  cc: string;
  showCc: boolean;
  subject: string;
  text: string;
  quote: boolean;
  files: Upload[];
};
export type MailSetup = {
  storage: boolean;
  email: boolean;
  inbound: boolean;
  senders: Address[];
};

const folderNames: Record<Folder, string> = {
  inbox: "Inbox",
  sent: "Sent",
  archived: "Archived",
};

/** Attachments go inside the send request, under Vercel's 4.5 MB limit. */
const maxUpload = 3 * 1024 * 1024;

export function MailboxView({
  setup,
  active,
  onNotice,
  onUnread,
}: {
  setup: MailSetup;
  active: boolean;
  onNotice: Notify;
  onUnread: (count: number) => void;
}) {
  const [folder, setFolder] = useState<Folder>("inbox");
  const [threads, setThreads] = useState<Thread[] | null>(null);
  const [query, setQuery] = useState("");
  const [opened, setOpened] = useState<Opened | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [sending, setSending] = useState(false);
  const own = useMemo(() => setup.senders.map((entry) => entry.address), [setup.senders]);

  async function load(which = folder) {
    try {
      const data = await api(`mail?folder=${which}`);
      setThreads(data.threads);
      onUnread(data.unread);
    } catch (error) {
      onNotice({ tone: "error", text: message(error) });
    }
  }

  useEffect(() => {
    if (!setup.storage) return;
    setThreads(null);
    load(folder);
  }, [folder]);

  // New mail shows up while the tab is open.
  useEffect(() => {
    if (!setup.storage || !active) return;
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") load();
    }, 60_000);
    return () => clearInterval(timer);
  }, [active, folder]);

  function discardDraft() {
    if (draft && (draft.text.trim() || draft.files.length) && !confirm("Discard this draft?"))
      return false;
    setDraft(null);
    return true;
  }

  async function open(id: string) {
    if (draft && !discardDraft()) return;
    setSelected(id);
    setOpened(null);
    try {
      const data: Opened = await api(`mail/${id}`);
      setOpened(data);
      setThreads((list) =>
        list?.map((item) => (item.id === id ? { ...item, unread: false } : item)) ?? list,
      );
      load();
    } catch (error) {
      onNotice({ tone: "error", text: message(error) });
    }
  }

  function close() {
    if (draft && !discardDraft()) return;
    setSelected(null);
    setOpened(null);
  }

  async function update(id: string, change: { read?: boolean; archived?: boolean }, done: string) {
    try {
      await api(`mail/${id}`, "PATCH", change);
      onNotice({ tone: "ok", text: done });
      setSelected(null);
      setOpened(null);
      setDraft(null);
      load();
    } catch (error) {
      onNotice({ tone: "error", text: message(error) });
    }
  }

  async function remove(id: string) {
    if (!confirm("Delete this conversation and its attachments? This can’t be undone.")) return;
    try {
      await api(`mail/${id}`, "DELETE");
      onNotice({ tone: "ok", text: "Conversation deleted." });
      setSelected(null);
      setOpened(null);
      setDraft(null);
      load();
    } catch (error) {
      onNotice({ tone: "error", text: message(error) });
    }
  }

  function defaultSender(mailbox?: string) {
    return own.includes(mailbox ?? "") ? mailbox! : own[0];
  }

  function startReply(all: boolean) {
    if (!opened) return;
    const last = opened.messages.at(-1);
    if (!last) return;
    const { to, cc } = replyRecipients(last, own, all);
    setDraft({
      thread: opened.thread.id,
      from: defaultSender(last.direction === "in" ? last.mailbox : opened.thread.mailbox),
      to: to.map(formatAddress).join(", "),
      cc: cc.map(formatAddress).join(", "),
      showCc: cc.length > 0,
      subject: replySubject(opened.thread.subject),
      text: "",
      quote: true,
      files: [],
    });
  }

  function startNew() {
    if (draft && !discardDraft()) return;
    setSelected(null);
    setOpened(null);
    setDraft({
      from: own[0],
      to: "",
      cc: "",
      showCc: false,
      subject: "",
      text: "",
      quote: false,
      files: [],
    });
  }

  async function send() {
    if (!draft) return;
    setSending(true);
    try {
      const result = await api("mail/send", "POST", {
        thread: draft.thread,
        from: draft.from,
        to: draft.to,
        cc: draft.showCc ? draft.cc : "",
        subject: draft.subject,
        text: draft.text,
        quote: draft.quote,
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        attachments: draft.files.map(({ filename, type, content }) => ({ filename, type, content })),
      });
      setDraft(null);
      onNotice({ tone: "ok", text: "Sent." });
      setSelected(result.thread);
      setOpened(await api(`mail/${result.thread}`));
      load();
    } catch (error) {
      onNotice({ tone: "error", text: message(error) });
    } finally {
      setSending(false);
    }
  }

  if (!setup.storage)
    return <p className="mk-empty">Connect the database to use the inbox.</p>;

  const shown = (threads ?? []).filter((thread) => {
    const needle = query.trim().toLowerCase();
    if (!needle) return true;
    return [thread.subject, thread.snippet, thread.counterpart.address, thread.counterpart.name]
      .join(" ")
      .toLowerCase()
      .includes(needle);
  });
  const reading = Boolean(selected || draft);

  return (
    <section className={`mk-mail${reading ? " mk-mail-reading" : ""}`} aria-label="Inbox">
      <aside className="mk-mail-list">
        <div className="mk-mail-tools">
          <div className="mk-segments" role="group" aria-label="Folder">
            {(Object.keys(folderNames) as Folder[]).map((name) => (
              <button
                key={name}
                aria-pressed={folder === name}
                onClick={() => {
                  setFolder(name);
                  setSelected(null);
                  setOpened(null);
                }}
              >
                {folderNames[name]}
              </button>
            ))}
          </div>
          <button className="button button-small button-dark" onClick={startNew}>
            New email
          </button>
        </div>
        <div className="mk-mail-search">
          <input
            type="search"
            placeholder="Search"
            aria-label="Search conversations"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <button className="mk-quiet" onClick={() => load()}>
            Refresh
          </button>
        </div>
        {threads === null ? (
          <p className="mk-empty">Loading…</p>
        ) : shown.length ? (
          <ul className="mk-threads">
            {shown.map((thread) => (
              <li key={thread.id}>
                <button
                  className="mk-thread"
                  aria-current={selected === thread.id ? "true" : undefined}
                  data-unread={thread.unread || undefined}
                  onClick={() => open(thread.id)}
                >
                  <span className="mk-thread-top">
                    <strong>
                      {thread.unread && <span className="mk-dot" aria-label="Unread" />}
                      {folder === "sent" || thread.lastDirection === "out"
                        ? `To: ${displayName(thread.counterpart)}`
                        : displayName(thread.lastFrom.address ? thread.lastFrom : thread.counterpart)}
                      {thread.count > 1 && <small>{thread.count}</small>}
                    </strong>
                    <time dateTime={thread.lastAt}>{shortDate(thread.lastAt)}</time>
                  </span>
                  <span className="mk-thread-subject">
                    {thread.subject || "(no subject)"}
                    {thread.attachments && <span className="mk-clip" aria-label="Has attachments">📎</span>}
                  </span>
                  <span className="mk-thread-snippet">{thread.snippet}</span>
                  {own.length > 1 && <span className="mk-thread-box">{thread.mailbox}</span>}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyFolder folder={folder} setup={setup} searching={Boolean(query.trim())} />
        )}
      </aside>

      <div className="mk-mail-view">
        {reading && (
          <button className="mk-quiet mk-mail-back" onClick={close}>
            ← Back
          </button>
        )}
        {selected && !opened && <p className="mk-empty">Loading…</p>}
        {opened && (
          <ThreadView
            opened={opened}
            onArchive={() =>
              update(
                opened.thread.id,
                { archived: !opened.thread.archived },
                opened.thread.archived ? "Moved to the inbox." : "Archived.",
              )
            }
            onUnread={() => update(opened.thread.id, { read: false }, "Marked unread.")}
            onDelete={() => remove(opened.thread.id)}
            onReply={startReply}
            canReply={setup.email && !draft}
            own={own}
          />
        )}
        {draft && (
          <Composer
            draft={draft}
            senders={setup.senders}
            canSend={setup.email}
            sending={sending}
            onChange={setDraft}
            onSend={send}
            onDiscard={discardDraft}
            onNotice={onNotice}
          />
        )}
        {!reading && (
          <p className="mk-empty mk-mail-placeholder">Choose a conversation, or write a new email.</p>
        )}
      </div>
    </section>
  );
}

function EmptyFolder({
  folder,
  setup,
  searching,
}: {
  folder: Folder;
  setup: MailSetup;
  searching: boolean;
}) {
  if (searching) return <p className="mk-empty">Nothing matches.</p>;
  if (folder !== "inbox") return <p className="mk-empty">Nothing here.</p>;
  if (!setup.inbound)
    return (
      <p className="mk-empty">
        Receiving isn’t set up yet. Add <code>MAIL_INBOUND_SECRET</code> in Vercel and connect
        the Cloudflare mail worker; the README’s Inbox section has the steps.
      </p>
    );
  return (
    <p className="mk-empty">
      No mail yet. Messages to {setup.senders.map((entry) => entry.address).join(", ")} arrive
      here.
    </p>
  );
}

function ThreadView({
  opened,
  onArchive,
  onUnread,
  onDelete,
  onReply,
  canReply,
  own,
}: {
  opened: Opened;
  onArchive: () => void;
  onUnread: () => void;
  onDelete: () => void;
  onReply: (all: boolean) => void;
  canReply: boolean;
  own: string[];
}) {
  const { thread, messages } = opened;
  const [expanded, setExpanded] = useState<Set<string>>(
    () => new Set(messages.slice(-1).map((mail) => mail.id)),
  );
  useEffect(() => {
    setExpanded(new Set(messages.slice(-1).map((mail) => mail.id)));
  }, [opened]);
  const last = messages.at(-1);
  // Reply all only when it reaches more people than Reply.
  const count = (all: boolean) => {
    if (!last) return 0;
    const { to, cc } = replyRecipients(last, own, all);
    return to.length + cc.length;
  };
  const replyAll = count(true) > count(false);

  return (
    <article className="mk-conversation">
      <header className="mk-conversation-head">
        <h2>{thread.subject || "(no subject)"}</h2>
        <div className="mk-inline">
          <button className="mk-quiet" onClick={onArchive}>
            {thread.archived ? "Move to inbox" : "Archive"}
          </button>
          <button className="mk-quiet" onClick={onUnread}>
            Mark unread
          </button>
          <button className="mk-quiet" onClick={onDelete}>
            Delete
          </button>
        </div>
      </header>
      {messages.map((mail) => (
        <MessageView
          key={mail.id}
          mail={mail}
          open={expanded.has(mail.id)}
          onToggle={() =>
            setExpanded((current) => {
              const next = new Set(current);
              if (next.has(mail.id)) next.delete(mail.id);
              else next.add(mail.id);
              return next;
            })
          }
        />
      ))}
      {canReply && last && (
        <div className="mk-reply-actions">
          <button className="button button-small button-dark" onClick={() => onReply(false)}>
            Reply
          </button>
          {replyAll && (
            <button className="mk-quiet" onClick={() => onReply(true)}>
              Reply all
            </button>
          )}
        </div>
      )}
    </article>
  );
}

function MessageView({ mail, open, onToggle }: { mail: Mail; open: boolean; onToggle: () => void }) {
  const [images, setImages] = useState(false);
  const [quotes, setQuotes] = useState(false);
  const files = mail.attachments
    .map((file, index) => ({ file, index }))
    .filter(({ file }) => !file.inline || !file.type.startsWith("image/"));
  const unverified = /dmarc=fail/.test(mail.auth ?? "");
  const remoteImages = /<img[^>]+src\s*=\s*["']?https?:|url\(\s*["']?https?:/i.test(mail.html);
  const quoted = mail.html ? hasQuote(mail.html) : splitQuoted(mail.text)[1] !== "";

  return (
    <section className="mk-message" data-open={open || undefined}>
      <button className="mk-message-head" onClick={onToggle} aria-expanded={open}>
        <span className="mk-message-from">
          <strong>{mail.direction === "out" ? "You" : displayName(mail.from)}</strong>
          {open && <span>{mail.from.address}</span>}
          {unverified && <span className="mk-tag mk-tag-warn">Sender not verified</span>}
        </span>
        <time dateTime={mail.date}>{longDate(mail.date)}</time>
        {!open && <span className="mk-message-snippet">{mail.text.slice(0, 140)}</span>}
      </button>
      {open && (
        <>
          <p className="mk-message-to">
            To {mail.to.map(formatAddress).join(", ") || mail.mailbox}
            {mail.cc.length > 0 && <> · Cc {mail.cc.map(formatAddress).join(", ")}</>}
            {mail.replyTo.length > 0 && mail.replyTo[0].address !== mail.from.address && (
              <> · Reply to {mail.replyTo.map(formatAddress).join(", ")}</>
            )}
          </p>
          {(remoteImages || quoted) && (
            <div className="mk-message-options">
              {remoteImages && !images && (
                <button className="mk-quiet" onClick={() => setImages(true)}>
                  Show images
                </button>
              )}
              {quoted && (
                <button className="mk-quiet" onClick={() => setQuotes((value) => !value)}>
                  {quotes ? "Hide quoted text" : "Show quoted text"}
                </button>
              )}
            </div>
          )}
          {mail.html ? (
            <MailFrame mail={mail} images={images} quotes={quotes} />
          ) : (
            <div className="mk-message-text">
              <Linkified text={quotes ? mail.text : splitQuoted(mail.text)[0]} />
            </div>
          )}
          {files.length > 0 && (
            <ul className="mk-files">
              {files.map(({ file, index }) => (
                <li key={index}>
                  {file.parts > 0 ? (
                    <a href={`/api/marketing/mail/attachment/${mail.id}/${index}`} download={file.filename}>
                      {file.filename} <small>{fileSize(file.size)}</small>
                    </a>
                  ) : (
                    <span title="Too large to keep; the forwarded copy has it, if FORWARD_TO is set.">
                      {file.filename} <small>{fileSize(file.size)} · not kept</small>
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}

/* Quoted earlier messages, as the common mail apps mark them. */
const quoteSelectors =
  '.gmail_quote,.gmail_extra,blockquote[type="cite"],.yahoo_quoted,#appendonsend~*,div[id^="divRplyFwdMsg"],div[id^="divRplyFwdMsg"]~*,#mail-editor-reference-message-container';

function hasQuote(html: string) {
  return /gmail_quote|type=["']?cite|yahoo_quoted|appendonsend|divRplyFwdMsg|mail-editor-reference-message-container/i.test(html);
}

/** The message's HTML in a frame: no scripts, no forms, links open in a
    new tab, and remote images only on request. Inline cid: images load
    from the attachment route. */
function MailFrame({ mail, images, quotes }: { mail: Mail; images: boolean; quotes: boolean }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const observer = useRef<ResizeObserver | null>(null);
  const [height, setHeight] = useState(120);
  const source = useMemo(() => {
    const origin = location.origin;
    const html = mail.html
      .replace(/<meta[^>]+http-equiv\s*=\s*["']?refresh[^>]*>/gi, "")
      .replace(/<base\b[^>]*>/gi, "")
      .replace(/(["'(\s])cid:([^"')\s>]+)/gi, (match, before, id) => {
        const index = mail.attachments.findIndex(
          (file) => file.parts > 0 && file.contentId === decodeURIComponent(id),
        );
        return index < 0
          ? match
          : `${before}${origin}/api/marketing/mail/attachment/${mail.id}/${index}?inline=1`;
      });
    const remote = images ? " https: http:" : "";
    return `<!doctype html><html><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src ${origin} data:${remote}; style-src 'unsafe-inline'${remote}; font-src data:${remote}">
<meta name="referrer" content="no-referrer"><base target="_blank">
<style>html,body{margin:0;padding:0}body{font:14px/1.55 -apple-system,BlinkMacSystemFont,"Segoe UI",Helvetica,Arial,sans-serif;color:#1e2420;overflow-wrap:anywhere}img{max-width:100%;height:auto}${quotes ? "" : `${quoteSelectors}{display:none!important}`}</style>
</head><body>${html}</body></html>`;
  }, [mail, images, quotes]);

  // The frame is same-origin without scripts, so its height can be read
  // from here and kept in step as images load.
  function fit() {
    const page = frame.current?.contentDocument;
    if (!page?.body) return;
    const measure = () => setHeight(Math.max(60, page.documentElement.scrollHeight));
    measure();
    observer.current?.disconnect();
    observer.current = new ResizeObserver(measure);
    observer.current.observe(page.body);
  }
  useEffect(() => () => observer.current?.disconnect(), []);

  return (
    <iframe
      ref={frame}
      className="mk-message-frame"
      title={`Message from ${mail.from.address}`}
      sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"
      srcDoc={source}
      onLoad={fit}
      style={{ height }}
    />
  );
}

/** Splits plain text at the quoted reply: [what was written, the quote]. */
function splitQuoted(text: string): [string, string] {
  const lines = text.split("\n");
  let start = lines.findIndex((line) => line.startsWith(">"));
  if (start < 0) return [text, ""];
  if (start > 0 && /(wrote|写道)\s*[:：]\s*$/.test(lines[start - 1])) start--;
  return [lines.slice(0, start).join("\n").trimEnd(), lines.slice(start).join("\n")];
}

function Linkified({ text }: { text: string }) {
  const parts: ReactNode[] = [];
  const pattern = /\bhttps?:\/\/[^\s<>"]+[^\s<>".,;:!?)\]'’]/g;
  let last = 0;
  for (const match of text.matchAll(pattern)) {
    parts.push(text.slice(last, match.index));
    parts.push(
      <a key={match.index} href={match[0]} target="_blank" rel="noreferrer noopener">
        {match[0]}
      </a>,
    );
    last = match.index! + match[0].length;
  }
  parts.push(text.slice(last));
  return <>{parts}</>;
}

function Composer({
  draft,
  senders,
  canSend,
  sending,
  onChange,
  onSend,
  onDiscard,
  onNotice,
}: {
  draft: Draft;
  senders: Address[];
  canSend: boolean;
  sending: boolean;
  onChange: (draft: Draft) => void;
  onSend: () => void;
  onDiscard: () => void;
  onNotice: Notify;
}) {
  const body = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (draft.thread) body.current?.focus();
  }, []);
  const set = <K extends keyof Draft>(field: K, value: Draft[K]) =>
    onChange({ ...draft, [field]: value });
  const total = draft.files.reduce((sum, file) => sum + file.size, 0);

  async function attach(list: FileList | null) {
    const picked = [...(list ?? [])];
    const size = picked.reduce((sum, file) => sum + file.size, total);
    if (size > maxUpload)
      return onNotice({
        tone: "error",
        text: `Attachments can add up to ${fileSize(maxUpload)}. For larger files, send a link.`,
      });
    const read = await Promise.all(
      picked.map(
        (file) =>
          new Promise<Upload>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () =>
              resolve({
                filename: file.name,
                type: file.type || "application/octet-stream",
                size: file.size,
                content: String(reader.result).split(",")[1] ?? "",
              });
            reader.onerror = () => reject(reader.error);
            reader.readAsDataURL(file);
          }),
      ),
    ).catch(() => null);
    if (!read) return onNotice({ tone: "error", text: "A file couldn’t be read." });
    onChange({ ...draft, files: [...draft.files, ...read] });
  }

  const ready = canSend && draft.to.trim() && draft.subject.trim() && (draft.text.trim() || draft.files.length);

  return (
    <form
      className="mk-composer"
      aria-label={draft.thread ? "Reply" : "New email"}
      onSubmit={(event) => {
        event.preventDefault();
        if (ready && !sending) onSend();
      }}
    >
      <h2>{draft.thread ? "Reply" : "New email"}</h2>
      <label className="mk-mail-field">
        <span>From</span>
        <select value={draft.from} onChange={(event) => set("from", event.target.value)}>
          {senders.map((entry) => (
            <option key={entry.address} value={entry.address}>
              {formatAddress(entry)}
            </option>
          ))}
        </select>
      </label>
      <label className="mk-mail-field">
        <span>To</span>
        <input
          value={draft.to}
          placeholder="name@example.com, …"
          onChange={(event) => set("to", event.target.value)}
        />
        {!draft.showCc && (
          <button type="button" className="mk-link" onClick={() => set("showCc", true)}>
            Cc
          </button>
        )}
      </label>
      {draft.showCc && (
        <label className="mk-mail-field">
          <span>Cc</span>
          <input value={draft.cc} onChange={(event) => set("cc", event.target.value)} />
        </label>
      )}
      <label className="mk-mail-field">
        <span>Subject</span>
        <input value={draft.subject} onChange={(event) => set("subject", event.target.value)} />
      </label>
      <textarea
        ref={body}
        aria-label="Message"
        value={draft.text}
        placeholder="Write your message"
        onChange={(event) => set("text", event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && (event.metaKey || event.ctrlKey) && ready && !sending) {
            event.preventDefault();
            onSend();
          }
        }}
      />
      {draft.files.length > 0 && (
        <ul className="mk-files">
          {draft.files.map((file, index) => (
            <li key={`${file.filename}-${index}`}>
              <span>
                {file.filename} <small>{fileSize(file.size)}</small>
              </span>
              <button
                type="button"
                aria-label={`Remove ${file.filename}`}
                onClick={() => set("files", draft.files.filter((_, i) => i !== index))}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="mk-composer-bar">
        <button className="button button-small button-dark" type="submit" disabled={!ready || sending}>
          {sending ? "Sending…" : "Send"}
        </button>
        <label className="mk-quiet mk-attach">
          Attach
          <input
            type="file"
            multiple
            onChange={(event) => {
              attach(event.target.files);
              event.target.value = "";
            }}
          />
        </label>
        {draft.thread && (
          <label className="mk-check">
            <input
              type="checkbox"
              checked={draft.quote}
              onChange={(event) => set("quote", event.target.checked)}
            />
            Quote the last message
          </label>
        )}
        <button type="button" className="mk-quiet mk-discard" onClick={onDiscard}>
          Discard
        </button>
      </div>
      {!canSend && (
        <p className="mk-hint">
          Sending isn’t set up yet: add CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_EMAIL_TOKEN in Vercel.
        </p>
      )}
      <p className="mk-hint">⌘/Ctrl + Enter sends. Attachments up to {fileSize(maxUpload)} in all.</p>
    </form>
  );
}

function displayName(entry: Address) {
  return entry?.name || entry?.address || "Unknown sender";
}

function shortDate(value: string) {
  const date = new Date(value);
  const now = new Date();
  if (date.toDateString() === now.toDateString())
    return date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    ...(date.getFullYear() === now.getFullYear() ? {} : { year: "numeric" }),
  });
}

function longDate(value: string) {
  return new Date(value).toLocaleString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function fileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
