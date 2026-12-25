import type { Metadata } from "next";
import { GestureExperience } from "../../ar-experience";
import { demoCopy } from "../../copy/demo";
import { pageLang, type PageProps } from "../../i18n";
import { pageMetadata } from "../../site";
import {
  GestureList,
  PageIntro,
  PageShell,
  Recordings,
  SectionHead,
} from "../../site-components";

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const lang = await pageLang(params);
  const { title, description } = demoCopy[lang];
  return pageMetadata(lang, title, description, "/demo");
}

export default async function DemoPage({ params }: PageProps) {
  const lang = await pageLang(params);
  const copy = demoCopy[lang];
  return (
    <PageShell lang={lang} active="/demo">
      <PageIntro {...copy.heading} />
      <section id="experience">
        <GestureExperience copy={copy.experience} />
      </section>
      <section className="section content-width" aria-labelledby="controls-title">
        <SectionHead id="controls-title" title={copy.guide.title}>
          {copy.guide.text}
        </SectionHead>
        <GestureList items={copy.guide.gestures} />
      </section>
      <section className="recordings section content-width" id="glasses" aria-labelledby="glasses-title">
        <SectionHead id="glasses-title" title={copy.recordings.title}>
          {copy.recordings.text}
        </SectionHead>
        <Recordings videos={copy.recordings.videos} />
      </section>
    </PageShell>
  );
}
