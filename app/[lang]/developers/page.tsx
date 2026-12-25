import type { Metadata } from "next";
import { developersCopy } from "../../copy/developers";
import { siteCopy } from "../../copy/site";
import { DevicePanel } from "../../developers/device-panel";
import { localePath, pageLang, type PageProps } from "../../i18n";
import { GitHubIcon } from "../../icons";
import { circuitView } from "../../product-visual";
import { pageMetadata, site } from "../../site";
import {
  ArrowLink,
  Columns,
  PageIntro,
  PageShell,
  SectionHead,
} from "../../site-components";

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const lang = await pageLang(params);
  const { title, description } = developersCopy[lang];
  return pageMetadata(lang, title, description, "/developers");
}

export default async function DevelopersPage({ params }: PageProps) {
  const lang = await pageLang(params);
  const copy = developersCopy[lang];
  const { developerEmail } = siteCopy[lang];
  return (
    <PageShell lang={lang} active="/developers">
      <PageIntro
        title={copy.hero.title}
        text={copy.hero.text}
        art={{ ...circuitView, alt: siteCopy[lang].circuitAlt }}
      >
        <div className="actions">
          <a
            className="button button-dark"
            href={site.github}
            target="_blank"
            rel="noopener noreferrer"
          >
            <GitHubIcon />
            {copy.hero.github}
          </a>
          <ArrowLink href="#device-panel">{copy.hero.panel}</ArrowLink>
        </div>
      </PageIntro>
      <section className="section split content-width" id="status" aria-labelledby="status-title">
        <SectionHead id="status-title" title={copy.status.title}>
          {copy.status.text}
        </SectionHead>
        <Columns items={copy.status.items} />
      </section>
      <section className="section split content-width" id="mappings" aria-labelledby="mappings-title">
        <div>
          <SectionHead id="mappings-title" title={copy.mappings.title}>
            {copy.mappings.text}
          </SectionHead>
          <ArrowLink href={localePath(lang, "/demo")}>{copy.mappings.link}</ArrowLink>
        </div>
        <div className="table-wrap">
          <table>
            <caption className="sr-only">{copy.mappings.caption}</caption>
            <thead>
              <tr>
                <th>{copy.mappings.headers[0]}</th>
                <th>{copy.mappings.headers[1]}</th>
              </tr>
            </thead>
            <tbody>
              {copy.mappings.rows.map(([input, action]) => (
                <tr key={input}>
                  <th>{input}</th>
                  <td>{action}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="section content-width" id="device-panel" aria-labelledby="device-title">
        <SectionHead id="device-title" title={copy.panel.title}>
          {copy.panel.text}
        </SectionHead>
        <DevicePanel lang={lang} copy={copy.panel} />
      </section>
      <section className="section split content-width" id="pilots" aria-labelledby="pilots-title">
        <div>
          <SectionHead id="pilots-title" title={copy.pilot.title}>
            {copy.pilot.text}
          </SectionHead>
          <a className="button button-dark" href={developerEmail}>
            {copy.pilot.cta}
          </a>
        </div>
        <dl className="rows">
          {copy.pilot.questions.map(([label, question]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{question}</dd>
            </div>
          ))}
        </dl>
      </section>
    </PageShell>
  );
}
