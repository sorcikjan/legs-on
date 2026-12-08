import { adminDb } from "@/lib/admin/db";
import { isUsable, mediaUrl, type MediaRow } from "@/lib/media";

export async function listMedia() {
  const db = await adminDb();
  const { results } = await db.prepare("SELECT * FROM media WHERE deleted_at IS NULL ORDER BY created_at DESC").all<MediaRow>();
  return results;
}

export type MediaOption = { id: number; url: string; thumb: string; label: string; alt: string; credit: string };

export const toOption = (m: MediaRow): MediaOption => ({
  id: m.id,
  url: mediaUrl(m),
  thumb: mediaUrl(m, { w: 320, ar: "1:1" }),
  label: m.caption || m.alt || `Fotka ${m.id}`,
  alt: m.alt ?? "",
  credit: m.credit ?? "",
});

/** Nabídka do polí „Fotka“ a výběru fotek: jen fotky, které se smějí použít. */
export async function mediaOptions() {
  return (await listMedia()).filter(isUsable).map(toOption);
}

export async function getMedia(id: number) {
  const db = await adminDb();
  return db.prepare("SELECT * FROM media WHERE id = ?").bind(id).first<MediaRow>();
}
