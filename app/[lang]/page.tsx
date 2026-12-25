import { homeCopy } from "../copy/home";
import { siteCopy } from "../copy/site";
import { storeCopy } from "../copy/store";
import { demoCopy } from "../copy/demo";
import { FinishShowcase } from "../home/finish-showcase";
import { RingDrawing } from "../home/ring-drawing";
import { Stage } from "../home/stage";
import { Teardown } from "../home/teardown";
import { localePath, pageLang, type PageProps } from "../i18n";
import { ArrowIcon, PlusIcon } from "../icons";
import { productMedia } from "../product-visual";
import {
  ArrowLink,
  Note,
  Recordings,
  SectionHead,
  SiteFooter,
  SiteHeader,
} from "../site-components";
import { jsonLd, organization, product, website } from "../structured-data";
import { Br, Phrases } from "../text";
import { WaitlistSignup } from "../waitlist-form";

export default async function Home({ params }: PageProps) {
  const lang = await pageLang(params);
  const copy = homeCopy[lang];
  const shared = siteCopy[lang];
  const store = storeCopy[lang];
  const recordings = demoCopy[lang].recordings.videos;
  const path = (to: string) => localePath(lang, to);
  const preorder = shared.navigation["/store"];
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd(website(lang), organization, product(lang)),
        }}
      />
      <a className="skip-link" href="#main">
        {shared.skipLink}
      </a>
      <div className="site-frame" id="top">
        <SiteHeader lang={lang} />
        <main id="main">
          <Stage
            items={copy.gestures.items}
            hud={copy.gestures.hud}
            title={copy.gestures.title}
            labels={{
              gestures: copy.gestures.label,
              play: copy.gestures.play,
              pause: copy.gestures.pause,
            }}
          >
            <div>
              <a className="hero-news" href="https://wacv27seai.synoring.ai/">
                {copy.news}
                <span>{copy.newsDate}</span>
                <ArrowIcon />
              </a>
              <h1 id="hero-title">
                <Phrases text={copy.hero.title} />
              </h1>
            </div>
            <div className="opening-offer">
              <p>
                <Phrases text={copy.hero.text} />
              </p>
              <div className="actions">
                <a className="button button-solid" href={path("/store")}>
                  {preorder}
                </a>
                <a className="button button-outline" href={path("/demo")}>
                  {copy.hero.demo}
                </a>
              </div>
              <p className="small">
                {copy.hero.note}
                <Note lang={lang} number={4} />
              </p>
            </div>
          </Stage>

          <section className="recordings section gutter" aria-labelledby="recordings-title">
            <SectionHead id="recordings-title" title={copy.recordings.title}>
              {copy.recordings.text}
            </SectionHead>
            <Recordings videos={recordings} />
            <ArrowLink href={path("/demo")}>{copy.recordings.link}</ArrowLink>
          </section>

          <section className="build section gutter" id="build" aria-labelledby="build-title">
            <SectionHead id="build-title" title={copy.build.title}>
              {copy.build.text}
            </SectionHead>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th scope="col">{copy.build.gesture}</th>
                    {copy.build.apps.map((app) => (
                      <th scope="col" key={app}>
                        {app}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {copy.build.rows.map(([gesture, ...actions]) => (
                    <tr key={gesture}>
                      <th scope="row">{gesture}</th>
                      {actions.map((action, index) => (
                        <td key={copy.build.apps[index]} data-app={copy.build.apps[index]}>
                          {action}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ArrowLink href={path("/developers")}>{copy.build.link}</ArrowLink>
          </section>

          <section className="worn" id="why" aria-labelledby="why-title">
            <img
              src={productMedia.worn.src}
              srcSet={productMedia.worn.srcSet}
              sizes="(max-width: 760px) 190vh, 100vw"
              width={productMedia.worn.width}
              height={productMedia.worn.height}
              loading="lazy"
              decoding="async"
              alt={copy.why.alt}
            />
            <div className="worn-copy gutter">
              <h2 id="why-title">
                <Br text={copy.why.title} />
              </h2>
              <div>
                <p>{copy.why.text}</p>
                <ArrowLink href={path("/about")}>{copy.why.link}</ArrowLink>
              </div>
            </div>
          </section>

          <section id="inside" aria-labelledby="inside-title">
            <Teardown layers={store.inside.layers} alt={store.inside.alt}>
              <h2 id="inside-title">
                <Br text={copy.inside.title} />
              </h2>
              <p>{copy.inside.text}</p>
            </Teardown>
          </section>

          <section className="facts section gutter" id="ring" aria-labelledby="ring-title">
            <SectionHead id="ring-title" title={copy.ring.title}>
              {copy.ring.text}
              <Note lang={lang} number={3} />
            </SectionHead>
            <figure>
              <RingDrawing copy={copy.ring.drawing} />
            </figure>
            <dl>
              {copy.ring.specs.map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            <ArrowLink href={path("/store#specifications")}>{copy.ring.link}</ArrowLink>
          </section>

          <section className="section gutter" id="preorder" aria-labelledby="preorder-title">
            <SectionHead id="preorder-title" title={copy.preorder.title}>
              {copy.preorder.text}
              <Note lang={lang} number={1} />
            </SectionHead>
            <FinishShowcase
              names={shared.finishes}
              alt={shared.renderAlt}
              legend={copy.preorder.choose}
            >
              <span className="small">{copy.preorder.note}</span>
              <a className="button button-solid" href={path("/store")}>
                {preorder}
              </a>
            </FinishShowcase>
          </section>

          <section className="section split gutter" id="faq" aria-labelledby="faq-title">
            <SectionHead id="faq-title" title={copy.faq.title} />
            <div className="faq-list">
              <details id="progress">
                <summary>
                  {copy.faq.shipping.question} <PlusIcon />
                </summary>
                <p>
                  {copy.faq.shipping.answer}
                  <Note lang={lang} number={2} />
                </p>
              </details>
              <details>
                <summary>
                  {copy.faq.regions.question} <PlusIcon />
                </summary>
                <p>
                  {copy.faq.regions.answer}{" "}
                  <a href="#updates">{copy.faq.regions.link}</a>
                </p>
              </details>
              <details>
                <summary>
                  {copy.faq.compatibility.question} <PlusIcon />
                </summary>
                <p>{copy.faq.compatibility.answer}</p>
              </details>
              <details>
                <summary>
                  {copy.faq.payment.question} <PlusIcon />
                </summary>
                <p>{copy.faq.payment.answer}</p>
              </details>
              <details>
                <summary>
                  {copy.faq.developers.question} <PlusIcon />
                </summary>
                <p>
                  {copy.faq.developers.answer}{" "}
                  <a href={path("/developers")}>{copy.faq.developers.link}</a>
                </p>
              </details>
            </div>
          </section>

          <section
            className="updates section gutter"
            id="updates"
            aria-labelledby="updates-title"
          >
            <div>
              <h2 id="updates-title">
                <Br text={copy.updates.title} />
              </h2>
              <p>{copy.updates.text}</p>
              <WaitlistSignup lang={lang} copy={shared.waitlist} />
            </div>
            <img
              src="/images/ring-above-560.webp"
              srcSet="/images/ring-above-560.webp 560w, /images/ring-above-1000.webp 1000w"
              sizes="(max-width: 860px) 72vw, 440px"
              width="1000"
              height="1000"
              loading="lazy"
              decoding="async"
              alt=""
            />
          </section>
        </main>
        <SiteFooter lang={lang} />
      </div>
    </>
  );
}
