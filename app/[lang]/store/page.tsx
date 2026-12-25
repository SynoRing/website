import type { Metadata } from "next";
import { siteCopy } from "../../copy/site";
import { storeCopy } from "../../copy/store";
import { pageLang, type PageProps } from "../../i18n";
import { Teardown } from "../../home/teardown";
import { pageMetadata } from "../../site";
import { Columns, Note, PageShell, SectionHead } from "../../site-components";
import { PurchasePanel } from "../../store/purchase-panel";
import { product } from "../../structured-data";

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const lang = await pageLang(params);
  const { title, description } = storeCopy[lang];
  return pageMetadata(lang, title, description, "/store");
}

/* The V11 orthographic renders share one camera scale. The band dimension
   line is placed in percent of the 1800 px source, where the band spans
   652–1148 px (8 mm). Diameters follow ring size, so they are not marked. */
const views: {
  file: "front" | "side" | "top";
  dimension?: { className: string; value: string };
}[] = [
  { file: "front" },
  { file: "side", dimension: { className: "dimension-band", value: "8 mm" } },
  { file: "top" },
];

export default async function StorePage({ params }: PageProps) {
  const lang = await pageLang(params);
  const copy = storeCopy[lang];
  const shared = siteCopy[lang];
  const specs = copy.specifications;
  return (
    <PageShell lang={lang} active="/store" structuredData={[product(lang)]}>
      <PurchasePanel
        lang={lang}
        copy={{
          panel: copy.panel,
          review: copy.review,
          gallery: copy.gallery,
          finishes: shared.finishes,
          renderAlt: shared.renderAlt,
          circuitAlt: shared.circuitAlt,
          waitlist: shared.waitlist,
        }}
      />
      <section className="section content-width" aria-labelledby="steps-title">
        <SectionHead id="steps-title" title={copy.steps.title}>
          {copy.steps.text}
        </SectionHead>
        <Columns items={copy.steps.items} />
      </section>
      <section id="inside" aria-labelledby="inside-title">
        <Teardown layers={copy.inside.layers} alt={copy.inside.alt}>
          <h2 id="inside-title">{copy.inside.title}</h2>
          <p>
            {copy.inside.text}
            <Note lang={lang} number={3} />
          </p>
        </Teardown>
      </section>
      <section
        className="section content-width"
        id="specifications"
        aria-labelledby="specifications-title"
      >
        <SectionHead id="specifications-title" title={specs.title}>
          {specs.text}
        </SectionHead>
        <figure className="dimension-drawing">
          <div className="dimension-views">
            {views.map((view) => (
              <div className={`dimension-view view-${view.file}`} key={view.file}>
                <div className="dimension-art">
                  <img
                    src={`/images/synoring-view-${view.file}.webp`}
                    alt={specs.views[view.file].alt}
                    width="1000"
                    height="1000"
                    loading="lazy"
                    decoding="async"
                  />
                  {view.dimension && (
                    <span
                      className={`dimension-line ${view.dimension.className}`}
                      aria-hidden="true"
                    >
                      <span>{view.dimension.value}</span>
                    </span>
                  )}
                </div>
                <span className="dimension-label">{specs.views[view.file].label}</span>
              </div>
            ))}
          </div>
          <figcaption>{specs.caption}</figcaption>
        </figure>
        <div className="specification-groups">
          {specs.groups.map((group, index) => (
            <section
              className="split"
              key={group.title}
              aria-labelledby={`spec-group-${index}`}
            >
              <h3 id={`spec-group-${index}`}>{group.title}</h3>
              <dl className="rows">
                {group.rows.map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd
                      className={
                        value.startsWith(specs.pending) ? "spec-pending" : undefined
                      }
                    >
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
      </section>
    </PageShell>
  );
}
