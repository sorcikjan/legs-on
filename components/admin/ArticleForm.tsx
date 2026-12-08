"use client";

import { useActionState, useRef, useState } from "react";
import { saveArticle, type FormState } from "@/app/admin/clanky/actions";
import { MediaPicker } from "@/components/admin/MediaPicker";
import { Field, input, Notice } from "@/components/admin/ui";
import type { AdminArticle } from "@/lib/admin/articles";
import type { MediaOption } from "@/lib/admin/media";

type Options = {
  media: MediaOption[];
  topics: { id: number; name: string }[];
  episodes: { guid: string; series: string; num: number | null; title: string; day: string }[];
  people: { id: number; name: string; published: number }[];
};

const episodeLabel = (e: Options["episodes"][number]) =>
  `${e.series}${e.num ? ` #${e.series === "Espresso" ? String(e.num).padStart(3, "0") : e.num}` : ""} · ${e.title} (${e.day})`;

export function ArticleForm({
  article,
  options,
  publishedAtLocal,
}: {
  article: AdminArticle | null;
  options: Options;
  publishedAtLocal: string;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveArticle, undefined);
  const a = article;
  const live = a?.status === "published";
  // Knihovna fotek se drží tady, aby fotka nahraná v jednom výběru byla hned i v druhém.
  const [media, setMedia] = useState(options.media);
  const addMedia = (m: MediaOption) => setMedia((list) => [m, ...list.filter((x) => x.id !== m.id)]);

  return (
    <form action={action} className="grid gap-8 lg:grid-cols-[1fr_320px]">
      {a && <input type="hidden" name="id" value={a.id} />}
      <div className="flex flex-col gap-5">
        {state?.error && <Notice kind="error">{state.error}</Notice>}
        <Field label="Titulek">
          <input name="title" required defaultValue={a?.title} className={`${input} text-[20px] font-semibold`} />
        </Field>
        <Field label="Perex" hint="Jedna až dvě věty pod titulkem. Ukazuje se i ve výpisech a v Googlu.">
          <textarea name="perex" rows={3} defaultValue={a?.perex ?? ""} className={input} />
        </Field>
        <BodyField defaultValue={a?.body_md ?? "\n\n::prehravac\n\n::predplatne"} media={media} onUploaded={addMedia} />
        <details className="border border-line bg-white p-4">
          <summary className="cursor-pointer font-semibold">SEO a pokročilé</summary>
          <div className="mt-4 flex flex-col gap-4">
            <Field label="Titulek pro Google" hint="Když je prázdný, použije se titulek.">
              <input name="seo_title" defaultValue={a?.seo_title ?? ""} className={input} />
            </Field>
            <Field label="Popis pro Google" hint="Když je prázdný, použije se perex.">
              <textarea name="seo_description" rows={2} defaultValue={a?.seo_description ?? ""} className={input} />
            </Field>
            <Field label="Doba čtení (min)" hint="Prázdné = spočítá se z textu.">
              <input name="minutes" type="number" min={1} defaultValue={a?.minutes ?? ""} className={`${input} w-28`} />
            </Field>
            <Field label="Na homepage" hint="Pořadí mezi vybranými články (1 = hlavní), 0 = ne.">
              <input name="featured" type="number" min={0} defaultValue={a?.featured ?? 0} className={`${input} w-28`} />
            </Field>
            <label className="flex items-center gap-2 text-[15px]">
              <input type="checkbox" name="noindex" defaultChecked={!!a?.noindex} /> Neindexovat v Googlu
            </label>
          </div>
        </details>
      </div>

      <aside className="flex flex-col gap-5">
        <div className="flex flex-col gap-2 border border-ink bg-white p-4">
          {a?.deleted_at ? null : live ? (
            <>
              <button name="intent" value="save" disabled={pending} className="btn btn-dark w-full">
                Uložit (změna hned na webu)
              </button>
              <label className="flex items-center gap-2 text-[14px]">
                <input type="checkbox" name="substantial" /> Podstatná úprava (ukázat „upraveno“)
              </label>
              <button name="intent" value="withdraw" disabled={pending} className="btn btn-outline w-full">
                Stáhnout z webu
              </button>
            </>
          ) : (
            <>
              <button name="intent" value="publish" disabled={pending} className="btn btn-dark w-full">
                Schválit a zveřejnit
              </button>
              <button name="intent" value="save" disabled={pending} className="btn btn-outline w-full">
                Uložit koncept
              </button>
            </>
          )}
          {a && !a.deleted_at && (
            <button
              name="intent"
              value="delete"
              disabled={pending}
              className="mt-2 text-left text-[14px] text-muted underline"
              onClick={(e) => !confirm("Smazat článek? Půjde obnovit.") && e.preventDefault()}
            >
              Smazat
            </button>
          )}
          {a?.deleted_at && (
            <button name="intent" value="restore" disabled={pending} className="btn btn-outline w-full">
              Obnovit
            </button>
          )}
        </div>

        <CoverField defaultUrl={a?.image_url ?? ""} defaultAlt={a?.image_alt ?? ""} media={media} onUploaded={addMedia} />
        <Field label="Zveřejnit od" hint="Prázdné = hned. Datum v budoucnu článek naplánuje.">
          <input name="published_at" type="datetime-local" defaultValue={publishedAtLocal} className={input} />
        </Field>
        <Field label="Adresa" hint={a ? undefined : "Prázdné = vytvoří se z titulku."}>
          <div className="flex items-center gap-1 text-[14px] text-muted">
            /clanky/
            <input name="slug" defaultValue={a?.slug ?? ""} className={input} pattern="[a-z0-9]+(-[a-z0-9]+)*" />
          </div>
        </Field>
        {live && (
          <label className="-mt-3 flex items-center gap-2 text-[13px] text-muted">
            <input type="checkbox" name="confirm_slug" /> Změnit adresu (stará bude přesměrovaná)
          </label>
        )}
        <Field label="Hlavní téma">
          <select name="primary_tag_id" defaultValue={a?.primary_tag_id ?? ""} className={input}>
            <option value="">—</option>
            {options.topics.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </Field>
        <fieldset className="m-0 flex flex-col gap-1 border-0 p-0">
          <legend className="mb-1.5 text-[13px] font-semibold uppercase tracking-wide text-muted">Další témata</legend>
          {options.topics.map((t) => (
            <label key={t.id} className="flex items-center gap-2 text-[15px]">
              <input type="checkbox" name="tag_ids" value={t.id} defaultChecked={a?.tag_ids.includes(t.id)} /> {t.name}
            </label>
          ))}
        </fieldset>
        <Field label="Díl" hint="Přehrávač v článku a odkaz „Z rozhovoru…“.">
          <select name="episode_guid" defaultValue={a?.episode_guid ?? ""} className={input}>
            <option value="">—</option>
            {options.episodes.map((e) => (
              <option key={e.guid} value={e.guid}>
                {episodeLabel(e)}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Hosté" hint="Cmd/Ctrl + klik pro víc hostů. * = profil není zveřejněný.">
          <select name="guest_ids" multiple size={8} defaultValue={a?.guest_ids.map(String)} className={input}>
            {options.people.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
                {p.published ? "" : " *"}
              </option>
            ))}
          </select>
        </Field>
      </aside>
    </form>
  );
}

/** Text článku: textové pole s tlačítkem, které vloží fotku nebo galerii na místo kurzoru. */
function BodyField({
  defaultValue,
  media,
  onUploaded,
}: {
  defaultValue: string;
  media: MediaOption[];
  onUploaded: (m: MediaOption) => void;
}) {
  const area = useRef<HTMLTextAreaElement>(null);
  const caret = useRef<number | null>(null);
  const [open, setOpen] = useState(false);

  function insert(items: MediaOption[]) {
    setOpen(false);
    const el = area.current;
    if (!el || !items.length) return;
    const line = items.length === 1 ? `::foto ${items[0].id}` : `::galerie ${items.map((m) => m.id).join(" ")}`;
    const at = caret.current ?? el.value.length;
    const before = el.value.slice(0, at).replace(/\s*$/, "");
    const after = el.value.slice(at).replace(/^\s*/, "");
    const block = `${before ? "\n\n" : ""}${line}${after ? "\n\n" : ""}`;
    el.value = `${before}${block}${after}`;
    const pos = before.length + block.length;
    el.focus();
    el.setSelectionRange(pos, pos);
  }

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <span className="text-[13px] font-semibold uppercase tracking-wide text-muted">Text</span>
        <button
          type="button"
          className="btn btn-outline min-h-0 px-3 py-1.5 text-[13px]"
          onClick={() => {
            caret.current = area.current?.selectionStart ?? null;
            setOpen(true);
          }}
        >
          + Vložit fotku
        </button>
      </div>
      <textarea
        ref={area}
        name="body_md"
        rows={22}
        defaultValue={defaultValue}
        className={`${input} font-mono text-[14px] leading-relaxed`}
      />
      <span className="text-[13px] text-muted">
        Odstavce odděl prázdným řádkem. <code>## Mezititulek</code>, citace <code>&gt; text</code> a pod ní{" "}
        <code>&gt; — autor</code>. Tlačítko „Vložit fotku“ přidá na místo kurzoru řádek <code>::foto 12</code> (víc fotek{" "}
        <code>::galerie 12 13 14</code>); vlastní popisek napiš za svislítko: <code>::foto 12 | Štybar v cíli</code>. Řádek{" "}
        <code>::prehravac</code> vloží přehrávač dílu, <code>::predplatne</code> pozvánku k předplatnému.
      </span>
      <MediaPicker
        open={open}
        multiple
        title="Vložit fotku do textu"
        media={media}
        onClose={() => setOpen(false)}
        onPick={insert}
        onUploaded={onUploaded}
      />
    </div>
  );
}

/** Úvodní fotka: náhled a výběr z knihovny místo psaní adresy. */
function CoverField({
  defaultUrl,
  defaultAlt,
  media,
  onUploaded,
}: {
  defaultUrl: string;
  defaultAlt: string;
  media: MediaOption[];
  onUploaded: (m: MediaOption) => void;
}) {
  const [url, setUrl] = useState(defaultUrl);
  const [alt, setAlt] = useState(defaultAlt);
  const [open, setOpen] = useState(false);
  const current = media.find((m) => m.url === url);
  const thumb = current?.thumb ?? (url.startsWith("/media/") ? `${url}?w=320&ar=1:1&admin=1` : url);

  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[13px] font-semibold uppercase tracking-wide text-muted">Úvodní fotka</span>
      <input type="hidden" name="image_url" value={url} />
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={thumb} alt="" className="block aspect-[3/2] w-full bg-bg-muted object-cover" />
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex aspect-[3/2] w-full items-center justify-center border-2 border-dashed border-line bg-white text-[14px] text-muted"
        >
          Bez fotky – na webu se ukáže fotka hosta nebo dílu
        </button>
      )}
      <div className="flex gap-2">
        <button type="button" className="btn btn-outline min-h-0 flex-1 px-3 py-2 text-[13px]" onClick={() => setOpen(true)}>
          {url ? "Změnit" : "Vybrat nebo nahrát"}
        </button>
        {url && (
          <button type="button" className="btn btn-outline min-h-0 px-3 py-2 text-[13px]" onClick={() => setUrl("")}>
            Odebrat
          </button>
        )}
      </div>
      <label className="mt-2 flex flex-col gap-1.5">
        <span className="text-[13px] font-semibold uppercase tracking-wide text-muted">Popis fotky (alt)</span>
        <input name="image_alt" value={alt} onChange={(e) => setAlt(e.target.value)} className={input} />
      </label>
      <MediaPicker
        open={open}
        title="Úvodní fotka článku"
        media={media}
        onClose={() => setOpen(false)}
        onPick={([m]) => {
          setOpen(false);
          setUrl(m.url);
          if (!alt) setAlt(m.alt || m.label);
        }}
        onUploaded={onUploaded}
      />
    </div>
  );
}
