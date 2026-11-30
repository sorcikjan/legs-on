import Link from "next/link";
import { Cover, TopicTag, type ArticleWithSource } from "@/components/ArticleCard";
import { SiteImage } from "@/components/SiteImage";

/**
 * PROTOTYPY sekce Články na homepage (Jan vybírá, 2026-11-30). Po výběru se vítěz přesune
 * do ArticleCard / app/(web)/page.tsx a tenhle soubor i /prototyp se smažou.
 */

const more = (
  <Link href="/clanky" className="eyebrow py-2 text-[15px]">
    Všechny články →
  </Link>
);

function Heading({ children, light = false }: { children: React.ReactNode; light?: boolean }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4 md:mb-10">
      <div>
        <h2 className="display m-0 text-[44px] leading-[1.16] md:text-[72px]">Články</h2>
        <p className={`m-0 mt-1.5 max-w-[520px] text-[15px] md:text-[17px] ${light ? "text-on-dark-muted" : "text-muted"}`}>
          {children}
        </p>
      </div>
      {more}
    </div>
  );
}

/** A · Titulní strana: hlavní článek s titulkem přes fotku, vedle očíslované titulky bez obrázků. */
export function FrontPage({ articles }: { articles: ArticleWithSource[] }) {
  const [lead, ...rest] = articles;
  if (!lead) return null;
  return (
    <section className="bg-bg-light">
      <div className="wrap py-14 md:py-28">
        <Heading>Rozbory, příběhy a zákulisí cyklistiky. Čtení na pět minut.</Heading>
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:gap-12">
          <Link
            href={`/clanky/${lead.slug}`}
            className="group on-dark relative block min-h-[420px] overflow-hidden bg-ink text-bg no-underline md:min-h-[560px]"
          >
            <div className="absolute inset-0">
              <Cover article={lead} sizes="(min-width: 1024px) 760px, 100vw" className="h-full w-full" />
            </div>
            <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/60 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 flex flex-col gap-3 p-6 md:p-10">
              <p className="m-0 flex items-center gap-2.5 text-[13px] text-on-dark-muted">
                <TopicTag topic={lead.topic} dark /> {lead.minutes} min čtení
              </p>
              <h3 className="display m-0 text-[34px] leading-[1.16] md:text-[52px]">{lead.title}</h3>
              <p className="m-0 hidden max-w-[560px] text-on-dark-muted md:block">{lead.perex}</p>
            </div>
          </Link>
          <ol className="m-0 flex list-none flex-col p-0">
            {rest.slice(0, 4).map((a, i) => (
              <li key={a.slug} className="border-t-[1.5px] border-ink last:border-b-[1.5px]">
                <Link href={`/clanky/${a.slug}`} className="group flex gap-5 py-5 no-underline">
                  <span className="display text-[44px] leading-none text-accent">{i + 2}</span>
                  <span className="flex min-w-0 flex-col gap-2">
                    <span className="flex items-center gap-2.5 text-[13px] text-muted">
                      <TopicTag topic={a.topic} /> {a.minutes} min
                    </span>
                    <span className="display text-[22px] leading-[1.16] group-hover:underline md:text-[24px]">{a.title}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

/** B · Pás karet: vodorovně posuvné vysoké karty, fotka přes celou plochu, titulek dole. */
export function CardStrip({ articles }: { articles: ArticleWithSource[] }) {
  return (
    <section className="bg-bg-light">
      <div className="wrap pb-6 pt-14 md:pt-28">
        <Heading>Rozbory, příběhy a zákulisí cyklistiky. Posuň si to.</Heading>
      </div>
      <div
        className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-14 [--pad:16px] [scrollbar-width:none] md:gap-6 md:pb-28 md:[--pad:32px]"
        // Karty začínají v ose obsahu stránky (jako .wrap: max 1320 px + okraj), pás ale běží až k okraji okna.
        style={{
          paddingInline: "calc(max(0px, (100vw - 1320px) / 2) + var(--pad))",
          scrollPaddingInline: "calc(max(0px, (100vw - 1320px) / 2) + var(--pad))",
        }}
      >
        {articles.slice(0, 6).map((a) => (
          <Link
            key={a.slug}
            href={`/clanky/${a.slug}`}
            className="group on-dark relative block aspect-[4/5] w-[78vw] flex-none snap-start overflow-hidden bg-ink text-bg no-underline sm:w-[340px] md:w-[380px]"
          >
            <div className="absolute inset-0">
              <Cover article={a} sizes="380px" className="h-full w-full" />
            </div>
            <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/40 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 flex flex-col gap-3 p-5 md:p-6">
              <TopicTag topic={a.topic} className="self-start" dark />
              <h3 className="display m-0 text-[26px] leading-[1.16] md:text-[30px]">{a.title}</h3>
              <p className="m-0 text-[13px] text-on-dark-subtle">{a.minutes} min čtení</p>
            </div>
          </Link>
        ))}
        <Link
          href="/clanky"
          className="display flex aspect-[4/5] w-[60vw] flex-none snap-start items-center justify-center bg-accent text-[36px] leading-[1.16] text-ink no-underline sm:w-[260px]"
        >
          Všechny
          <br />
          články →
        </Link>
      </div>
    </section>
  );
}

/** C · Mozaika na tmavém pozadí: dlaždice různé velikosti, jedna jen typografická. */
export function Mosaic({ articles }: { articles: ArticleWithSource[] }) {
  const [a, b, c, d, e] = articles;
  if (!a) return null;
  const tile = (x: ArticleWithSource | undefined, cls: string, big = false) =>
    x && (
      <Link
        key={x.slug}
        href={`/clanky/${x.slug}`}
        className={`group relative block min-h-[260px] overflow-hidden bg-[#1d1c1a] text-bg no-underline ${cls}`}
      >
        <div className="absolute inset-0 opacity-85 transition-opacity group-hover:opacity-100">
          <Cover article={x} sizes={big ? "760px" : "400px"} className="h-full w-full" />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-ink to-transparent" />
        <div className="absolute inset-x-0 bottom-0 flex flex-col gap-2.5 p-5 md:p-7">
          <TopicTag topic={x.topic} className="self-start" dark />
          <h3 className={`display m-0 leading-[1.16] ${big ? "text-[32px] md:text-[48px]" : "text-[24px] md:text-[26px]"}`}>
            {x.title}
          </h3>
        </div>
      </Link>
    );
  return (
    <section className="on-dark bg-ink text-bg">
      <div className="wrap py-14 md:py-28">
        <Heading light>Rozbory, příběhy a zákulisí cyklistiky.</Heading>
        <div className="grid gap-3 md:grid-cols-4 md:grid-rows-[300px_300px] md:gap-4">
          {tile(a, "md:col-span-2 md:row-span-2", true)}
          {tile(b, "md:col-span-2")}
          {c && (
            <Link
              href={`/clanky/${c.slug}`}
              className="group flex min-h-[260px] flex-col justify-between gap-4 bg-accent p-5 text-ink no-underline md:p-7"
            >
              <TopicTag topic={c.topic} className="self-start" />
              <h3 className="display m-0 text-[26px] leading-[1.16] group-hover:underline">{c.title}</h3>
              <p className="m-0 text-[13px]">{c.minutes} min čtení →</p>
            </Link>
          )}
          {tile(d, "")}
        </div>
        {e && (
          <Link
            href={`/clanky/${e.slug}`}
            className="mt-3 flex items-center gap-4 border-t border-dark-line pt-5 text-bg no-underline md:mt-4"
          >
            {e.cover && (
              <span className="relative block size-14 flex-none overflow-hidden">
                <SiteImage src={e.cover.src} alt="" fill sizes="56px" className="object-cover" />
              </span>
            )}
            <span className="display text-[22px] leading-[1.16]">{e.title}</span>
          </Link>
        )}
      </div>
    </section>
  );
}
