import type { Metadata } from "next";
import { aboutCopy } from "../../copy/about";
import { siteCopy } from "../../copy/site";
import { pageLang, type PageProps } from "../../i18n";
import { productMedia } from "../../product-visual";
import { companyUrl, pageMetadata, site } from "../../site";
import { Columns, PageIntro, PageShell, SectionHead } from "../../site-components";

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const lang = await pageLang(params);
  const { title, description } = aboutCopy[lang];
  return pageMetadata(lang, title, description, "/about");
}

export default async function AboutPage({ params }: PageProps) {
  const lang = await pageLang(params);
  const copy = aboutCopy[lang];
  return (
    <PageShell lang={lang} active="/about">
      <PageIntro
        title={copy.hero.title}
        text={copy.hero.text}
        art={{ ...productMedia.lineup, alt: copy.hero.alt, wide: true }}
      />
      <section className="section content-width" aria-labelledby="principles-title">
        <SectionHead id="principles-title" title={copy.principles.title}>
          {copy.principles.text}
        </SectionHead>
        <Columns items={copy.principles.items} />
      </section>
      <section className="section content-width" id="development" aria-labelledby="development-title">
        <SectionHead id="development-title" title={copy.development.title}>
          {copy.development.text}
        </SectionHead>
        <Columns items={siteCopy[lang].developmentSteps} />
      </section>
      <section className="section split content-width" id="contact" aria-labelledby="contact-title">
        <SectionHead id="contact-title" title={copy.contact.title}>
          {copy.contact.text}
        </SectionHead>
        <dl className="rows">
          <div>
            <dt>{copy.contact.general}</dt>
            <dd>
              <a href={`mailto:${site.email}`}>{site.email}</a>
            </dd>
          </div>
          <div>
            <dt>{copy.contact.developers}</dt>
            <dd>
              <a href={siteCopy[lang].developerEmail}>{copy.contact.developersLink}</a>
            </dd>
          </div>
          <div>
            <dt>{copy.contact.company}</dt>
            <dd>
              <a href={companyUrl(lang)}>{copy.contact.companyLink}</a>
            </dd>
          </div>
        </dl>
      </section>
    </PageShell>
  );
}
