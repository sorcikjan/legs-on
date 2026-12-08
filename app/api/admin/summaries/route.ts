import { revalidatePath } from "next/cache";
import { hasAdminToken, unauthorized } from "@/lib/admin-token";
import { getDb } from "@/lib/db";

/**
 * Automatická shrnutí dílů (scripts/summaries.mjs v GitHub Action).
 * GET: díly bez shrnutí, nejnovější první. POST: uloží body shrnutí a přepis ukázky.
 * Shrnutí jde rovnou na web; tvůrci ho můžou v administraci upravit. Díl, který už shrnutí má
 * (třeba ručně upravené), se nikdy nepřepíše.
 */
export async function GET(request: Request) {
  if (!hasAdminToken(request)) return unauthorized();
  const db = await getDb();
  if (!db) return Response.json({ error: "D1 není k dispozici" }, { status: 503 });
  const limit = Math.min(500, Math.max(1, Number(new URL(request.url).searchParams.get("limit")) || 10));
  const { results } = await db
    .prepare(
      `SELECT guid, slug, title, series, num, description, audio_url, duration_s FROM episodes
        WHERE summary_json IS NULL AND deleted_at IS NULL AND status = 'published'
        ORDER BY published_at DESC LIMIT ?`,
    )
    .bind(limit)
    .all();
  return Response.json({ episodes: results });
}

export async function POST(request: Request) {
  if (!hasAdminToken(request)) return unauthorized();
  const db = await getDb();
  if (!db) return Response.json({ error: "D1 není k dispozici" }, { status: 503 });
  const body = (await request.json().catch(() => null)) as {
    guid?: string;
    summary?: unknown;
    transcript?: unknown;
    model?: string;
  } | null;
  // Body: { start (sekundy od začátku dílu), label } nebo jen text.
  const summary = (Array.isArray(body?.summary) ? body.summary : [])
    .map((p) => {
      const o = (typeof p === "object" && p ? p : { label: p }) as { start?: unknown; label?: unknown };
      const start = typeof o.start === "number" && o.start >= 0 ? Math.round(o.start) : null;
      return { start, label: String(o.label ?? "").trim() };
    })
    .filter((p) => p.label)
    .slice(0, 8);
  if (!body?.guid || summary.length < 2) return Response.json({ error: "Chybí guid nebo aspoň 2 body." }, { status: 400 });

  const res = await db
    .prepare("UPDATE episodes SET summary_json = ?, updated_at = ? WHERE guid = ? AND summary_json IS NULL")
    .bind(JSON.stringify(summary), new Date().toISOString(), body.guid)
    .run();
  if (!res.meta.changes) return Response.json({ skipped: true });

  const statements = [
    db
      .prepare("INSERT INTO audit_log (actor, entity, entity_id, action, diff_json) VALUES ('llm', 'episode', ?, 'summary', ?)")
      .bind(body.guid, JSON.stringify({ summary, model: body.model ?? null })),
  ];
  if (Array.isArray(body.transcript) && body.transcript.length) {
    statements.push(
      db
        .prepare(
          `INSERT OR REPLACE INTO episode_transcripts (episode_guid, lang, source, segments_json) VALUES (?, 'cs', 'openai-preview', ?)`,
        )
        .bind(body.guid, JSON.stringify(body.transcript)),
    );
  }
  await db.batch(statements);
  revalidatePath("/", "layout");
  return Response.json({ saved: summary.length });
}
