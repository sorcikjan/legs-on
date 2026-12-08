"use client";

import { useState } from "react";
import { MediaPicker } from "@/components/admin/MediaPicker";
import type { MediaOption } from "@/lib/admin/media";

/**
 * Fotka dílu na webu. Bez ní web sám převezme obálku z podcastové aplikace (má v sobě název dílu).
 * Fotka bez textu vypadá na webu líp: na homepage jde přes celou plochu, na stránce dílu nad titulek.
 */
export function EpisodePhotoField({
  defaultUrl,
  cover,
  media: initial,
}: {
  defaultUrl: string;
  cover: string | null;
  media: MediaOption[];
}) {
  const [media, setMedia] = useState(initial);
  const [url, setUrl] = useState(defaultUrl);
  const [open, setOpen] = useState(false);
  const current = media.find((m) => m.url === url);
  const shown = url ? (current?.thumb ?? (url.startsWith("/media/") ? `${url}?w=320&ar=1:1&admin=1` : url)) : cover;

  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[13px] font-semibold uppercase tracking-wide text-muted">Obrázek na webu</span>
      <input type="hidden" name="image_url" value={url} />
      {shown && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={shown} alt="" className="block aspect-square w-full border border-line bg-bg-muted object-cover" />
      )}
      <p className="m-0 text-[13px] text-muted">
        {url
          ? "Vlastní fotka. Na webu se ukazuje místo obálky z aplikace."
          : "Obálka z podcastové aplikace (převzatá automaticky). Chcete hezčí web? Nahrajte fotku bez textu."}
      </p>
      <div className="flex gap-2">
        <button type="button" className="btn btn-outline min-h-0 flex-1 px-3 py-2 text-[13px]" onClick={() => setOpen(true)}>
          {url ? "Změnit fotku" : "Nahrát fotku pro web"}
        </button>
        {url && (
          <button type="button" className="btn btn-outline min-h-0 px-3 py-2 text-[13px]" onClick={() => setUrl("")}>
            Zpět na obálku
          </button>
        )}
      </div>
      <MediaPicker
        open={open}
        title="Fotka dílu pro web"
        media={media}
        onClose={() => setOpen(false)}
        onPick={([m]) => {
          setOpen(false);
          setUrl(m.url);
        }}
        onUploaded={(m) => setMedia((list) => [m, ...list])}
      />
    </div>
  );
}
