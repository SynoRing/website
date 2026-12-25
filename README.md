# Syno website

The official Syno product and early-access website, built with the native
Next.js App Router and deployed on Vercel.

## Stack

- Next.js 16
- React 19
- TypeScript
- Vercel

## Local development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Validation

```bash
npm test
```

The test command creates a production Next.js build and verifies each page's
metadata (title, description length, canonical URL, Open Graph and X card
images, breadcrumbs), the homepage structured data, `robots.txt`,
`sitemap.xml`, and the web app manifest. It also checks circle recognition,
input normalization, the demo's scene controls, and the waitlist store
(validation, merging repeat signups, rate limiting, unsubscribes, drafts,
campaign queues, and the CSV export), email rendering, signed
unsubscribe links, and the inbox (parsing, threading, folders, attachment
parts, reply recipients, and quoting).

## Search and sharing

- Titles and descriptions: `app/copy/site.ts` sets the homepage defaults in
  each language; each page passes its own to `pageMetadata`, which also adds
  the canonical URL and hreflang links to the page in every language.
- Share images: every route has an `opengraph-image.tsx`, rendered at build
  time to a 1200 × 630 PNG. `twitter-image.tsx` re-exports the same image.
  `app/_og/shared.tsx` sets each page's headline over a picture from the site.
  The pictures (`scene-*.jpg`) and a static copy of Figtree live in
  `assets/og/`, because the renderer reads neither WebP nor variable fonts.
- Structured data: `app/structured-data.ts` holds the Organization, WebSite,
  and Product (with the pre-order offer and free US shipping) graphs. The
  homepage and store include the product; every inner page adds a breadcrumb.
- Icons: `favicon.svg`, `app/apple-icon.png` (180 px), and 192/512 px PNGs in
  `public/` for the manifest, including a maskable one.
- The sitemap lists every page in every language, with hreflang alternates,
  and product renders as image entries for image search.

## Production

The `master` branch is the production branch. Vercel detects the project as
Next.js and runs the native Next.js production build.

## Waitlist and email

The homepage signup and the store's pre-order request both post to
`/api/waitlist`. Entries are kept in Upstash Redis, one per email: a later
pre-order adds `preorderAt`, the finish, and the quantity to an existing
waitlist entry instead of creating a second one. New signups and every
pre-order request get a confirmation email.

`/marketing` is the dashboard, behind one shared password:

- Mailing list: counts, filters (subscribed, pre-orders, waitlist only,
  unsubscribed), search, delete on request, and CSV export.
- Compose: write the body as plain HTML (`h1`, `h2`, `p`, `ul`, `img`, `hr`;
  `<a class="button">` for a button) with a live desktop and phone preview.
  `{{email}}`, `{{finish}}`, and `{{quantity}}` are filled per person. Start
  from a template, save drafts, and send a test before sending.
- Campaigns: sending runs in batches of 20 driven by the open dashboard tab,
  so it can pause and resume without mailing anyone twice. Failed addresses
  can be retried; people who unsubscribe meanwhile are skipped.

Every email carries the layout in `app/email-template.mjs`: the Syno
wordmark, a footer saying why the person is receiving it, an unsubscribe
link, and the postal address. One-click unsubscribe headers (RFC 8058) are
included for Gmail and Yahoo. `/unsubscribe` asks for a click before
unsubscribing, so link scanners can't unsubscribe anyone; signing up again
opts back in. Templates and the confirmation emails are in
`app/email-template.mjs`; storage is `app/waitlist.mjs`; sending is
`app/mailer.mjs`; the dashboard is `app/(tools)/marketing/`.

Setup:

1. Vercel → Storage → Create Database → Upstash for Redis (free plan), and
   connect it to this project. That adds `KV_REST_API_URL` and
   `KV_REST_API_TOKEN`, or `STORAGE_KV_REST_API_URL`/`_TOKEN` with the
   default `STORAGE` prefix (`UPSTASH_REDIS_REST_URL`/`_TOKEN` also work).
2. Cloudflare → Compute → Email Service → Email Sending → Onboard Domain →
   `synolabs.org` (done). It adds the SPF, DKIM, DMARC, and bounce records.
   All mail is sent from `synolabs.org`; `synoring.ai` isn't onboarded for
   sending. Sending needs the Workers Paid plan. Create an API token with
   the Email Sending: Edit permission.
3. Vercel → Settings → Environment Variables:
   - `WAITLIST_ADMIN_PASSWORD`: the dashboard password.
   - `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_EMAIL_TOKEN`.
   - `MAIL_POSTAL_ADDRESS`: shown in every email footer; US law (CAN-SPAM)
     requires it, and campaigns stay disabled until it is set.
   - Optional: `MAIL_FROM` (default `Syno <noreply@synolabs.org>`) and
     `MAIL_REPLY_TO` (default `contact@synolabs.org`).
4. Redeploy.

Production writes to `waitlist:*` keys; previews and local runs write to
`preview:waitlist:*` and `development:waitlist:*`, so test data stays out of
the real list. Signups are limited to 10 an hour per connection, and sign-in
attempts likewise. Without storage, production returns 503 and the form
offers the contact email; `npm run dev` accepts signups and only logs them.
Without email settings, signups still work and no email is sent.

## Inbox

The Inbox tab in `/marketing` reads and answers mail sent to
`@synolabs.org`, threaded into conversations: Inbox, Sent, and Archived,
search, reply and reply all with the last message quoted, new emails,
attachments both ways, and an unread count on the tab.

- Receiving: Cloudflare Email Routing hands each message to the Email
  Worker in `mail-worker/worker.js`, which posts the raw message to
  `/api/mail/inbound` with `MAIL_INBOUND_SECRET`. Messages over 3 MB arrive
  in parts. If the site doesn't answer, the worker defers the message and
  the sending server retries, so nothing is lost while a deploy is down.
  With `FORWARD_TO` set, the worker also forwards a copy, and that copy is
  enough to accept a message the site couldn't take.
- Threading: a message joins the conversation it names in `In-Reply-To` or
  `References`. Cloudflare sets the Message-ID of what we send, so a reply
  to our own first message is matched on its subject and sender instead.
- Sending: replies carry `In-Reply-To` and `References`, so they thread in
  the other person's mail app too. They go out without the marketing
  layout or an unsubscribe link, from one of the addresses in
  `MAIL_ADDRESSES`, the one the message was sent to by default.
- Reading: HTML shows in a frame without scripts or forms. Remote images
  wait for "Show images", so senders can't track opens, and quoted earlier
  messages fold away. Messages that fail Cloudflare's DMARC check are
  marked "Sender not verified".
- Storage: the same Upstash database, under `mail:*` keys
  (`preview:mail:*` and `development:mail:*` elsewhere). Attachments are
  kept in 2 MB base64 parts, up to 20 MB per message. Larger ones are
  listed but not kept, so set `FORWARD_TO` if you need them. Outgoing
  attachments go inside the request and can add up to 3 MB.

Setup:

1. Vercel → Settings → Environment Variables:
   - `MAIL_INBOUND_SECRET`: a long random string, such as the output of
     `openssl rand -base64 32`.
   - `MAIL_ADDRESSES`: the addresses you send from, comma separated, for
     example `Syno <contact@synolabs.org>, Kevin <kevin@synolabs.org>`.
     Without it, the inbox sends from `contact@synolabs.org`.
   - Sending also needs `CLOUDFLARE_ACCOUNT_ID` and
     `CLOUDFLARE_EMAIL_TOKEN`, as above.
2. Redeploy.
3. Cloudflare → Workers & Pages → Create → Start with Hello World, name it
   `syno-mail-inbound`, then Edit code, paste `mail-worker/worker.js`, and
   Deploy. Or run `npx wrangler deploy` in `mail-worker/`.
4. The worker → Settings → Variables and Secrets: add `INBOUND_SECRET`
   (Secret) with the same value as `MAIL_INBOUND_SECRET`. Optional:
   `FORWARD_TO` (Text), a verified destination address.
5. synolabs.org → Email → Email Routing → Routing rules: set the
   catch-all, or a rule per address, to "Send to a Worker" →
   `syno-mail-inbound`. Check that rules which forward to a personal inbox
   now go through the worker instead, with that inbox as `FORWARD_TO`.
6. Send a test message to `contact@synolabs.org`. It should appear in the
   Inbox within a minute. Otherwise check the worker's logs (Observability).

## Business plan

`/bp` is the confidential business plan. It is written under Business plan
in `/marketing`:

- Latest: the live plan. The web version is HTML, with a live preview and
  snippets for sections, key numbers, tables, and callouts; an optional PDF
  version (up to 40 MB) sits beside it. Edits save as you type and reach
  recipients who see Latest right away. Lock as version N saves a numbered
  copy that never changes.
- Versions: the locked copies. Preview one, copy it back to Latest, or
  delete it.
- Recipients: one password per person or firm, each seeing Latest or pinned
  to a locked version. Copy invite copies the link and password. Turning a
  password off ends access at once.

HTML wrapped in `<div class="deck">`, with one `<section class="slide">` per
page, shows as 16:9 slides styled by `app/(tools)/bp/deck.css` (classes such
as `panel`, `card`, `stat`, `flow`, `callout`, and `timeline`). Slides scale
with the window, and Save as PDF prints one slide per landscape page, so the
PDF is always the current version. Images and video uploaded in the editor
are stored privately and served at `/api/bp/asset/<id>` only to signed-in
viewers and the dashboard, with byte ranges so video can seek.

A visitor enters their password and accepts the confidentiality terms
(`app/(tools)/bp/terms.ts`). They then see Latest, labeled with the date it was last
updated, or their locked version, labeled with its number and date. It shows
on the web or as the PDF, and they can download the PDF or save the web
version as one. The dashboard records each acceptance with its time and
location, how often each recipient viewed the plan, and the version they
last saw.

The repository is public, so the plan is never committed: it lives in the
same Upstash database (`bp:*` keys; `preview:bp:*` and `development:bp:*`
elsewhere), with PDFs in 2 MB parts that are streamed to viewers. Wrong
passwords are limited to 10 an hour per connection. Storage is
`app/business-plan.mjs`; the page is `app/(tools)/bp/`.

## Design

The site is dark, and the ring is lit the way it would be photographed. The
rules for pictures, type, and motion are at the top of `app/globals.css`;
inner pages are in `app/pages.css`. Text is set in Figtree, on a measure of
1200px. A picture either stays on that measure, whole, or fills the screen and
fades out before the next section. The internal tools
and `/unsubscribe` keep a light theme (`data-theme="light"`).

The navigation bar is one pane of glass floating over every page
(`FloatingHeader` in `app/interactions.tsx`). It steps aside on the way down and
comes back on the way up; with reduced motion it stays.

The home page opens with one continuous shot in `app/home/stage.tsx`, driven
by the scroll position: the ring stands on a polished table, turns, the camera
passes through it into a view through glasses, and the four gestures play on the
ring and the lens. The first picture is a plain image (`.opening-photo`) until
the canvas takes over in the same place. Change its size or its ring in `PHOTO`
and in the CSS together. For the circle, the camera draws back to the hand
wearing the ring; `HAND` marks its fingertip, ring, and wrist.
`app/home/hud.ts` draws the display. `app/home/teardown.tsx` takes the ring
apart, on the home page and in the store. With reduced motion, both show their
finished state without playing.

## Product renders

All product pictures are rendered from the ring's Blender model.

- `public/images/hero-*`: the ring on the table, the first screen.
- `public/sequences/hand-*`: the hand that draws the circle, cut out. It comes
  from the product film's picture of the hand, with less colour and the wrist
  faded out.
- `public/sequences/turn-*`: 48 frames of the ring turning to face the camera,
  with `strip-*` (the touch strip). The whole ring is in frame, with room
  around it.
- `public/sequences/open-wide`, `open-tall`: the ring coming apart, across the
  screen (48 frames) and upright for phones (36 frames).
- `app/home/geometry.json`: exported with the frames. It holds the camera
  matrices that place the fingertip and the opening of the ring, the outline
  of each lens, and the position of each part. Replace it whenever the frames
  are rendered again.
- `public/images/studio-<finish>-*`: each finish in a set of its own metal.
  `studio-lineup-*` has all four. `circuit-dark-*` is the circuit around its
  battery, and `ring-above-*` the ring at the end of the home page.
- `public/images/night-street`, `dusk-park`, `blue-riverside`, and
  `glasses-frame`: what the wearer sees, on the home page and in the demo.
- `synoring-<finish>-*`: the earlier transparent renders. Only structured data
  and the image sitemap use them.

`app/product-visual.tsx` maps the pictures to finishes and pages. The home page
and the store share the chosen finish through `useFinish`
(`app/store/use-finish.ts`), which keeps it for the visit. To add a finish, add
it to `app/store/product.ts` and render its studio picture.

The store's specifications open with three orthographic views
(`synoring-view-*`). They share one camera scale, so the 8 mm band-width line
in `app/pages.css` is placed as a percentage of the source frame. Measure it
again if the views are re-rendered. Inner and outer diameter follow ring size,
so they are not dimensioned.

## AR experience

`app/ar-experience.tsx` contains the full-viewport modal and three simulated
scenes: music, reading, and navigation. It renders a smart-glasses display:
white type on dark glass (`--hud` tokens in `app/ar-experience.css`) over an
evening scene from `app/world-scenes.tsx`: a street for music, a park for
reading, and a riverside for navigation. `app/gesture-input.mjs` holds circle
recognition and scene state, with focused tests in `tests/gesture-input.test.mjs`.

- Move the pointer to move the ring cursor; click to select.
- Wheel/trackpad scrolling simulates touch gliding. On a phone, swipe vertically.
- Draw a near-complete clockwise/counterclockwise circle to increase/decrease
  volume, text size, or map zoom. The rotation buttons provide an alternative.
- Press and hold a blank part of the view; the circular cursor fills its outer
  ring over 650 ms and then opens the app launcher. Tap outside the launcher
  or use Back to view to return.
- Keyboard: focus the view, use Up/Down to glide, Left/Right to rotate, Enter
  to select, H for apps, and Escape to close.

Playback is visual and silent. The route is fictional. The demo requests no
hardware, camera, audio, location, or browser fullscreen permissions.
Closing it restores page scrolling and focus to Try it.

## Languages

The site is in English and Simplified Chinese. English keeps its plain URLs
(`/store`); Chinese lives under `/zh` (`/zh/store`). The pages are in
`app/[lang]/`, and `next.config.ts` rewrites the English URLs onto
`/en/...` (`/en` itself redirects back). The language switch sits left of
"Pre-order" in the navigation bar, and inside the menu on narrow
phones; it links to the same page in the other language.

All copy lives in `app/copy/`, one module per page plus `site.ts` for the
navigation, footer, forms, and product data. Each module holds the English
and the Chinese side by side, and the Chinese must have the English one's
shape, so a missing string fails the type check. Client components get
their copy as props, so a page only ships its own language. Signups record
the language they were made in, shown in the mailing list.

The marketing dashboard, `/bp`, and `/unsubscribe` stay in English. They
live in `app/(tools)/`, which has its own root layout. Share images are still
English in both languages.

## Analytics

Visits are measured with OpenPanel, self-hosted at
[op.synoring.ai](https://op.synoring.ai). `app/analytics.tsx` loads its
script on the public site only (not `/marketing` or `/bp`), and only in
production, so previews and local runs never count. It records page views,
outgoing links, and three events: `preorder_open` (the review opens, with
finish and quantity), `preorder_request` (a pre-order is sent, with finish,
quantity, and value), and `waitlist_join`. OpenPanel is cookieless. The
client ID in the code is public; the project accepts browser events only
from synoring.ai, so no secret is needed on the site.

## X Ads conversions

Each pre-order request is reported to X Ads as a conversion (pixel `rgxw1`,
event `tw-rgxw1-rgxwh`) through X's Conversion API, server to server, after
the response so the form never waits on it. The event carries the SHA-256
hash of the email, the visitor's IP address and user agent, the finish,
quantity, and value ($99 each, USD). When a visitor arrives from an X ad, the
`?twclid=` click ID is kept in a first-party `twclid` cookie for 30 days and
sent too, so the pre-order is credited to the ad. Requests from browsers that
send Global Privacy Control (`Sec-GPC: 1`) are not reported. The code is in
`app/x-conversions.mjs` and `app/x-click-id.mjs`.

Setup: X Ads → Tools → Events Manager → Install Pixel → Manual → Conversion
API → Generate access token. Add it as `X_PIXEL_TOKEN` in Vercel and
redeploy. Only production reports conversions; previews and local runs
never do, even with the token set. Failures are logged and never affect the
pre-order.

## Site pages

- `/`: product story, interactive preview, technology, integration direction, and development stages.
- `/demo`: full AR experience with gesture and scene guides.
- `/developers`: proposed integration flow, example mappings, and pilot enquiry.
- `/store`: four-finish product gallery, $99 pre-order pricing ($129 regular), quantity selection, email enquiry review, and grouped technical specifications.
- `/about`: product rationale, design principles, development, and contact.
- `/marketing`: password-protected mailing list and email dashboard (not indexed).

Shared navigation and footer live in `app/site-components.tsx`; route metadata
and links are in `app/site.ts`, and the languages in `app/i18n.ts`. The editorial layouts are in `app/pages.css`.
The waitlist and pre-order requests are stored by `/api/waitlist` (see
Waitlist below). Developer pilot and general contact links open a prefilled
email; there is no SDK download.

### Store pre-orders

The first generation is sold as Syno Ring R1, estimated to ship in Q1 2027
with free shipping within the US (other regions pay shipping). A sizing kit
ships first; once the size is confirmed, the ring ships with its charger
(full charge in about 1.5 hours).

`app/store/product.ts` defines the four finishes, $99 USD pre-order price,
and $129 USD regular price.
The Pre-order button opens a review with the selected finish, quantity,
savings, and subtotal. Request pre-order adds the email to the waitlist with
the chosen finish and quantity; no payment is collected. Unknown hardware details
remain marked as to be announced in the specifications table.
