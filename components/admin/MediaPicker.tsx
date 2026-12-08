"use client";

import { useEffect, useRef, useState } from "react";
import { uploadMediaInline } from "@/app/admin/fotky/actions";
import { input } from "@/components/admin/ui";
import type { MediaOption } from "@/lib/admin/media";
import { LICENSES } from "@/lib/media-licenses";

/**
 * Výběr fotek v administraci: mřížka knihovny s hledáním a nahrání nové fotky přímo odsud.
 * Běží uvnitř formuláře článku, proto nahrávání není vnořený <form>, ale ruční FormData.
 */
export function MediaPicker({
  open,
  media,
  multiple = false,
  title,
  onClose,
  onPick,
  onUploaded,
}: {
  open: boolean;
  media: MediaOption[];
  multiple?: boolean;
  title: string;
  onClose: () => void;
  onPick: (items: MediaOption[]) => void;
  onUploaded: (item: MediaOption) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [tab, setTab] = useState<"library" | "upload">("library");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<number[]>([]);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) {
      setSelected([]);
      setQuery("");
      setTab(media.length ? "library" : "upload");
      d.showModal();
    }
    if (!open && d.open) d.close();
  }, [open, media.length]);

  const q = query.trim().toLowerCase();
  const shown = q ? media.filter((m) => `${m.label} ${m.alt} ${m.credit}`.toLowerCase().includes(q)) : media;
  const byId = new Map(media.map((m) => [m.id, m]));

  const toggle = (id: number) => {
    if (!multiple) return onPick([byId.get(id)!]);
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  };

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      onClick={(e) => e.target === dialog.current && onClose()}
      className="m-auto w-[min(960px,calc(100vw-32px))] max-h-[calc(100vh-48px)] border border-ink bg-bg-light p-0 backdrop:bg-ink/60"
    >
      <div className="flex max-h-[calc(100vh-48px)] flex-col">
        <div className="flex flex-wrap items-center gap-3 border-b border-line px-5 py-4">
          <p className="m-0 mr-auto font-display text-[28px] uppercase leading-[1.16]">{title}</p>
          <div className="flex gap-2">
            <button type="button" className="pill" aria-pressed={tab === "library"} onClick={() => setTab("library")}>
              Knihovna ({media.length})
            </button>
            <button type="button" className="pill" aria-pressed={tab === "upload"} onClick={() => setTab("upload")}>
              Nahrát novou
            </button>
          </div>
          <button type="button" onClick={onClose} aria-label="Zavřít" className="ml-2 px-2 text-[28px] leading-none">
            ×
          </button>
        </div>

        {tab === "library" ? (
          <>
            <div className="px-5 pt-4">
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Hledat podle popisu nebo autora…"
                className={input}
                autoFocus
              />
              <p className="m-0 mt-2 text-[13px] text-muted">
                {multiple ? "Klikni na jednu nebo víc fotek (víc fotek = galerie), pak „Vložit“." : "Klikni na fotku."} Fotky bez
                licence tu nejsou, doplň ji v sekci Fotky.
              </p>
            </div>
            <ul className="m-0 grid list-none grid-cols-3 gap-3 overflow-y-auto p-5 sm:grid-cols-4 md:grid-cols-5">
              {shown.map((m) => {
                const order = selected.indexOf(m.id);
                return (
                  <li key={m.id}>
                    <button
                      type="button"
                      onClick={() => toggle(m.id)}
                      className={`relative block w-full border-[3px] bg-white p-0 text-left ${order >= 0 ? "border-accent" : "border-transparent hover:border-line"}`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={m.thumb} alt="" loading="lazy" className="block aspect-square w-full bg-bg-muted object-cover" />
                      <span className="block truncate px-1.5 py-1 text-[12px]">{m.label}</span>
                      {order >= 0 && (
                        <span className="absolute right-1.5 top-1.5 flex size-7 items-center justify-center rounded-full bg-accent text-[14px] font-semibold">
                          {order + 1}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
              {shown.length === 0 && <li className="col-span-full text-muted">Nic nenalezeno.</li>}
            </ul>
            {multiple && (
              <div className="flex items-center justify-end gap-3 border-t border-line px-5 py-3">
                <span className="text-[14px] text-muted">
                  {selected.length === 0
                    ? "Nic nevybráno"
                    : selected.length === 1
                      ? "1 fotka"
                      : `${selected.length} fotek – vloží se jako galerie`}
                </span>
                <button
                  type="button"
                  disabled={!selected.length}
                  onClick={() => onPick(selected.map((id) => byId.get(id)!))}
                  className="btn btn-dark disabled:opacity-40"
                >
                  Vložit
                </button>
              </div>
            )}
          </>
        ) : (
          <UploadPanel
            onDone={(m) => {
              onUploaded(m);
              if (multiple) {
                setSelected((s) => [...s, m.id]);
                setTab("library");
              } else onPick([m]);
            }}
          />
        )}
      </div>
    </dialog>
  );
}

function UploadPanel({ onDone }: { onDone: (m: MediaOption) => void }) {
  const root = useRef<HTMLDivElement>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState("");

  async function submit() {
    const el = root.current!;
    const fd = new FormData();
    for (const field of el.querySelectorAll<HTMLInputElement | HTMLSelectElement>("[data-field]")) {
      if (field instanceof HTMLInputElement && field.type === "file") {
        if (field.files?.[0]) fd.set("file", field.files[0]);
      } else fd.set(field.name, field.value);
    }
    setBusy(true);
    setError("");
    try {
      const res = await uploadMediaInline(fd);
      if ("error" in res) setError(res.error);
      else onDone(res.media);
    } catch {
      setError("Nahrání se nepovedlo. Zkus to znovu, případně menší soubor.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div ref={root} className="grid gap-4 overflow-y-auto p-5 md:grid-cols-[240px_1fr]">
      <label className="flex aspect-square cursor-pointer items-center justify-center border-2 border-dashed border-line bg-white text-center text-[14px] text-muted">
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="" className="block h-full w-full object-cover" />
        ) : (
          <span className="px-4">Klikni a vyber fotku z počítače nebo telefonu</span>
        )}
        <input
          data-field
          type="file"
          name="file"
          accept="image/jpeg,image/png,image/webp,image/avif"
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files?.[0];
            setPreview(f ? URL.createObjectURL(f) : "");
          }}
        />
      </label>
      <div className="flex flex-col gap-3">
        <label className="flex flex-col gap-1 text-[13px] font-semibold uppercase tracking-wide text-muted">
          Co je na fotce (povinné)
          <input data-field name="alt" className={input} placeholder="Zdeněk Štybar v cíli závodu v Táboře" />
        </label>
        <label className="flex flex-col gap-1 text-[13px] font-semibold uppercase tracking-wide text-muted">
          Popisek pod fotkou (nepovinné)
          <input data-field name="caption" className={input} />
        </label>
        <label className="flex flex-col gap-1 text-[13px] font-semibold uppercase tracking-wide text-muted">
          Autor fotky
          <input data-field name="credit" className={input} placeholder="Foto: Jan Novák" />
        </label>
        <label className="flex flex-col gap-1 text-[13px] font-semibold uppercase tracking-wide text-muted">
          Licence (povinné)
          <select data-field name="license" defaultValue="" className={input}>
            <option value="" disabled>
              Vyber…
            </option>
            {Object.entries(LICENSES)
              .filter(([k]) => k !== "unknown")
              .map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
          </select>
        </label>
        {error && <p className="m-0 bg-accent-light px-3 py-2 text-[14px]">{error}</p>}
        <button type="button" onClick={submit} disabled={busy} className="btn btn-dark self-start disabled:opacity-50">
          {busy ? "Nahrávám…" : "Nahrát a použít"}
        </button>
        <p className="m-0 text-[13px] text-muted">JPG, PNG nebo WebP do 15 MB. Pro Google Discover aspoň 1200 px na šířku.</p>
      </div>
    </div>
  );
}
