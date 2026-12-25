import type { ReactNode } from "react";
import { siteCopy } from "./copy/site";
import { Br, fill } from "./text";
import { languageOptions, localePath, type Lang } from "./i18n";
import { DemoVideo } from "./demo-video";
import { ArrowIcon, GitHubIcon, PlusIcon, XIcon } from "./icons";
import { FloatingHeader, MobileNavigation } from "./interactions";
import { LanguageOptions } from "./language-options";
import { navigation, site, type NavigationPath } from "./site";
import { breadcrumb, jsonLd } from "./structured-data";

export function Note({ lang, number }: { lang: Lang; number: number }) {
  return (
    <sup className="note-ref">
      <a
        href={`#product-note-${number}`}
        aria-label={fill(siteCopy[lang].noteLabel, { number })}
      >
        {number}
      </a>
    </sup>
  );
}

export function SiteHeader({
  lang,
  active = "/",
}: {
  lang: Lang;
  active?: NavigationPath;
}) {
  const copy = siteCopy[lang];
  const languageChoices = languageOptions(lang, active);
  return (
    <FloatingHeader>
      <a className="brand" href={localePath(lang, "/")} aria-label={copy.homeLabel}>
        <img
          className="brand-wordmark"
          src="/wordmark.svg"
          alt=""
          width="202"
          height="80"
        />
      </a>
      <nav className="desktop-navigation" aria-label={copy.mainNavigation}>
        {/* The wordmark leads home, and the store is the button on the right. */}
        {navigation.filter((href) => href !== "/" && href !== "/store").map((href) => (
          <a
            key={href}
            href={localePath(lang, href)}
            aria-current={active === href ? "page" : undefined}
          >
            {copy.navigation[href]}
          </a>
        ))}
      </nav>
      <div className="nav-actions">
        <div className="language-switch">
          <LanguageOptions options={languageChoices} />
        </div>
        <a
          className="button button-small button-solid"
          href={localePath(lang, "/store")}
          aria-current={active === "/store" ? "page" : undefined}
        >
          {copy.navigation["/store"]}
        </a>
        <MobileNavigation
          active={active}
          copy={copy.mobileNavigation}
          links={navigation.map((href) => [localePath(lang, href), copy.navigation[href], href])}
          languages={languageChoices}
        />
      </div>
    </FloatingHeader>
  );
}

export function SiteFooter({ lang }: { lang: Lang }) {
  const { footer } = siteCopy[lang];
  return (
    <footer className="footer content-width">
      <div className="footer-top">
        <div className="footer-brand">
          <a
            className="footer-wordmark"
            href={localePath(lang, "/")}
            aria-label={footer.backToTop}
          >
            <img src="/wordmark.svg" alt="" width="202" height="80" />
          </a>
          <p>{footer.tagline}</p>
          <div className="footer-social">
            {site.social.map((profile) => (
              <a
                key={profile.name}
                href={profile.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={fill(footer.social, { name: profile.name })}
              >
                {profile.id === "github" ? <GitHubIcon /> : <XIcon />}
              </a>
            ))}
          </div>
        </div>
        <div className="footer-link-groups">
          {footer.groups.map((group) => (
            <div key={group.title}>
              <h3>{group.title}</h3>
              {group.links.map(([href, label]) => (
                <a
                  key={href}
                  href={href.startsWith("/") ? localePath(lang, href) : href}
                >
                  {label}
                </a>
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="footer-bottom">
        <span>{footer.copyright}</span>
        <span>{footer.origin}</span>
      </div>
      <details className="product-notes" id="product-notes">
        <summary>
          {footer.notesTitle} <PlusIcon />
        </summary>
        <ol>
          {footer.notes.map((note, index) => (
            <li key={index} id={`product-note-${index + 1}`}>
              {note}
            </li>
          ))}
        </ol>
      </details>
    </footer>
  );
}

export function PageShell({
  lang,
  active,
  structuredData = [],
  children,
}: {
  lang: Lang;
  active: NavigationPath;
  /** schema.org items for this page; a breadcrumb is always added. */
  structuredData?: object[];
  children: ReactNode;
}) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd(...structuredData, breadcrumb(lang, active)),
        }}
      />
      <a className="skip-link" href="#main">
        {siteCopy[lang].skipLink}
      </a>
      <div className="site-frame" id="top">
        <SiteHeader lang={lang} active={active} />
        <main className="page" id="main">
          {children}
        </main>
        <SiteFooter lang={lang} />
      </div>
    </>
  );
}

export function ArrowLink({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <a className="arrow-link" href={href}>
      {children}
      <ArrowIcon />
    </a>
  );
}

/** Every inner page opens the same way: its heading and one paragraph,
    over a picture where the page has one. */
export function PageIntro({
  title,
  text,
  art,
  children,
}: {
  title: string;
  text: string;
  art?: {
    src: string;
    srcSet: string;
    width: number;
    height: number;
    alt: string;
    /** A photograph, edge to edge. Without it, the picture is a cut-out that
        stands whole above the words. */
    wide?: boolean;
  };
  children?: ReactNode;
}) {
  return (
    <section className={`page-intro gutter${art ? " has-art" : ""}`}>
      {art && (
        <img
          className={art.wide ? "is-wide" : undefined}
          src={art.src}
          srcSet={art.srcSet}
          sizes={art.wide ? "100vw" : "(max-width: 860px) 130vw, 60vw"}
          width={art.width}
          height={art.height}
          fetchPriority="high"
          alt={art.alt}
        />
      )}
      <h1>
        <Br text={title} />
      </h1>
      <div>
        <p>{text}</p>
        {children}
      </div>
    </section>
  );
}

/** Every section opens the same way: a heading and at most one paragraph. */
export function SectionHead({
  id,
  title,
  children,
}: {
  id?: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="section-head">
      <h2 id={id}>
        <Br text={title} />
      </h2>
      {children && <p>{children}</p>}
    </div>
  );
}

/** Short points side by side: a title and a sentence each. */
export function Columns({
  items,
}: {
  items: readonly { title: string; text: string; stage?: string }[];
}) {
  return (
    <ul className="columns">
      {items.map((item) => (
        <li key={item.title}>
          {item.stage && <span>{item.stage}</span>}
          <h3>{item.title}</h3>
          <p>{item.text}</p>
        </li>
      ))}
    </ul>
  );
}

/** The four gestures and how to make them in the browser. */
export function GestureList({
  items,
}: {
  items: readonly { id: string; name: string; text: string }[];
}) {
  return (
    <ul className="gesture-row">
      {items.map((gesture) => (
        <li key={gesture.id}>
          <h3>{gesture.name}</h3>
          <p>{gesture.text}</p>
        </li>
      ))}
    </ul>
  );
}

/** Screen recordings from the glasses, side by side. Playback starts where
    something is already on the display. */
export function Recordings({
  videos,
}: {
  videos: readonly { title: string; text: string }[];
}) {
  return (
    <div className="recordings-pair">
      {recordings.map(({ file, start }, index) => (
        <figure key={file}>
          <DemoVideo
            src={`/videos/${file}.mp4`}
            poster={`/videos/${file}.webp`}
            start={start}
            label={videos[index].title}
          />
          <figcaption>
            <h3>{videos[index].title}</h3>
            <p>{videos[index].text}</p>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}
const recordings = [
  { file: "demo-browse", start: 15 },
  { file: "demo-assistant", start: 16 },
];
