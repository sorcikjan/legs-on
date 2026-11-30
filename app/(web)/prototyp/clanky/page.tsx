import type { Metadata } from "next";
import { CardStrip, FrontPage, Magazine, Mosaic } from "@/components/ArticlesPrototypes";
import { withSource } from "@/components/ArticleCard";
import { getArticles, getGuests } from "@/lib/content";
import { getEpisodes } from "@/lib/episodes";

/** Dočasné: návrhy sekce Články na homepage. Po výběru smazat (i components/ArticlesPrototypes.tsx). */
export const revalidate = 900;
export const metadata: Metadata = { title: "Prototypy článků", robots: { index: false, follow: false } };

function Label({ id, name, text }: { id: string; name: string; text: string }) {
  return (
    <div id={id} className="wrap scroll-mt-4 border-t-4 border-accent pb-4 pt-8">
      <p className="display m-0 text-[32px] leading-[1.16] md:text-[40px]">{name}</p>
      <p className="m-0 mt-1 max-w-[640px] text-muted">{text}</p>
    </div>
  );
}

export default async function ArticlesPrototypes() {
  const [articles, guests, episodes] = await Promise.all([getArticles(), getGuests(), getEpisodes()]);
  const all = withSource(articles, guests, episodes);
  const picked = all.filter((a) => a.featured > 0).sort((a, b) => a.featured - b.featured);
  const list = [...picked, ...all.filter((a) => !picked.includes(a))];
  return (
    <>
      <nav className="wrap flex flex-wrap gap-3 pb-6 pt-2">
        <a href="#d" className="pill">
          D · Magazín
        </a>
        <a href="#a" className="pill">
          A · Titulní strana
        </a>
        <a href="#b" className="pill">
          B · Pás karet
        </a>
        <a href="#c" className="pill">
          C · Mozaika
        </a>
      </nav>
      <Label
        id="d"
        name="D · Magazín"
        text="Podle welovecycling.com: nahoře 1 velký a 2 menší články s titulkem přes fotku, pod tím řádky s náhledem a perexem. Titulky běžným tučným písmem."
      />
      <Magazine articles={list} />
      <Label
        id="a"
        name="A · Titulní strana"
        text="Jeden velký článek s titulkem přes fotku, vedle očíslované titulky bez obrázků. Působí jako přední strana novin."
      />
      <FrontPage articles={list} />
      <Label
        id="b"
        name="B · Pás karet"
        text="Vysoké karty s fotkou přes celou plochu, posouvají se do strany (na mobilu prstem). Na konci karta „Všechny články“."
      />
      <CardStrip articles={list} />
      <Label
        id="c"
        name="C · Mozaika"
        text="Tmavá sekce s dlaždicemi různé velikosti, jedna jen barevná s velkým titulkem. Odliší se od světlých sekcí kolem."
      />
      <Mosaic articles={list} />
    </>
  );
}
