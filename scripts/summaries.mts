/**
 * Automatická shrnutí dílů „V tomto díle uslyšíte“ (GitHub Action .github/workflows/denne.yml).
 *
 * 1. Z webu si vezme díly bez shrnutí (GET /api/admin/summaries).
 * 2. Z audia vezme prvních 30 minut (= ukázka zdarma na platformách), ffmpeg je rozdělí na 10min kusy.
 * 3. OpenAI (whisper-1) je přepíše i s časy, Claude z přepisu udělá 4–6 bodů s časem, kdy téma začne.
 * 4. Uloží body a přepis na web (POST /api/admin/summaries). Díl s ručním shrnutím se nepřepíše.
 *
 * Spuštění: node scripts/summaries.mts [limit]  (Node 23.6+, typy se jen odstraní)
 * Prostředí: SITE_URL, ADMIN_TOKEN, OPENAI_API_KEY, ANTHROPIC_API_KEY.
 */
import Anthropic from "@anthropic-ai/sdk";
import { execFile } from "node:child_process";
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";

const run = promisify(execFile);
const SITE = (process.env.SITE_URL ?? "https://legs-on.sorcikjan.workers.dev").replace(/\/$/, "");
const TOKEN = process.env.ADMIN_TOKEN ?? "";
const OPENAI_KEY = process.env.OPENAI_API_KEY ?? "";
const LIMIT = Number(process.argv[2] ?? process.env.LIMIT ?? 10);
const CONCURRENCY = 3;
const PREVIEW_SECONDS = 30 * 60; // FREE_PREVIEW_MIN v lib/site.ts
const CHUNK_SECONDS = 10 * 60;
const MODEL = "claude-opus-5-5";

type Episode = {
  guid: string;
  slug: string;
  title: string;
  series: string;
  num: number | null;
  description: string | null;
  audio_url: string;
};
type Segment = { start: number; text: string };

const anthropic = new Anthropic();

async function api(pathname: string, init?: RequestInit) {
  const res = await fetch(`${SITE}${pathname}`, {
    ...init,
    headers: { authorization: `Bearer ${TOKEN}`, "content-type": "application/json", ...init?.headers },
  });
  if (!res.ok) throw new Error(`${pathname}: HTTP ${res.status} ${await res.text()}`);
  return res.json();
}

/** Prvních 30 minut, mono 16 kHz 32 kb/s (10 min ≈ 2,4 MB, pod limitem 25 MB), po 10 minutách. */
async function cutPreview(url: string, dir: string): Promise<string[]> {
  await run(
    "ffmpeg",
    [
      "-hide_banner",
      "-loglevel",
      "error",
      "-t",
      String(PREVIEW_SECONDS),
      "-i",
      url,
      "-ac",
      "1",
      "-ar",
      "16000",
      "-b:a",
      "32k",
      "-f",
      "segment",
      "-segment_time",
      String(CHUNK_SECONDS),
      path.join(dir, "part%02d.mp3"),
    ],
    { timeout: 10 * 60_000 },
  );
  return (await readdir(dir))
    .filter((f) => f.startsWith("part"))
    .sort()
    .map((f) => path.join(dir, f));
}

/** Přepis jednoho kusu s časy úseků (whisper-1, verbose_json); časy posunuté o začátek kusu. */
async function transcribe(file: string, offset: number, prompt: string): Promise<Segment[]> {
  const form = new FormData();
  form.set("file", new Blob([await readFile(file)], { type: "audio/mpeg" }), path.basename(file));
  form.set("model", "whisper-1");
  form.set("language", "cs");
  form.set("response_format", "verbose_json");
  form.append("timestamp_granularities[]", "segment");
  form.set("prompt", prompt);
  for (let attempt = 1; ; attempt++) {
    const res = await fetch("https://api.openai.com/v1/audio/transcriptions", {
      method: "POST",
      headers: { authorization: `Bearer ${OPENAI_KEY}` },
      body: form,
    });
    if (res.ok) {
      const { segments = [] } = (await res.json()) as { segments?: { start: number; text: string }[] };
      return segments.map((x) => ({ start: Math.round(offset + x.start), text: x.text.trim() })).filter((x) => x.text);
    }
    if (attempt >= 3 || (res.status < 500 && res.status !== 429))
      throw new Error(`OpenAI: HTTP ${res.status} ${await res.text()}`);
    await new Promise((r) => setTimeout(r, attempt * 5000));
  }
}

const clock = (sec: number) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;

const SYSTEM = `Píšeš krátká shrnutí dílů českého cyklistického podcastu LEGS:ON (Petr a Honza; formáty Rozhovor, Espresso o dění v pelotonu, Příběhy pelotonu, Speciál).
Dostaneš přepis prvních zhruba 30 minut dílu. Na webu z něj bude seznam „V tomto díle uslyšíte“ a pod ním upoutávka, že další témata jsou v plné verzi pro předplatitele.

Napiš 4 až 6 bodů:
- Každý bod je jedna věcná věta v češtině, nejvýš 20 slov, bez tečky na konci.
- Začni rovnou tématem, ne frází typu „V díle se mluví o“, „Hosté probírají“ nebo „Dozvíte se“.
- Buď konkrétní: jména jezdců, týmů, závodů, čísla, příhody. Nic si nedomýšlej, piš jen to, co v přepisu opravdu zazní.
- Přepis je strojový a jména v něm můžou být zkomolená. Správný pravopis jmen ber z názvu a popisu dílu; když si jméno nejde ověřit, vynech ho.
- Body seřaď podle toho, jak v dílu zazní. U každého bodu uveď start_s: čas v sekundách (podle značek [m:ss] v přepisu), kdy se o tématu začne mluvit. Posluchač na bod klikne a díl se pustí od toho místa, tak raději o pár sekund dřív než pozdě.
- Nezmiňuj ukázku, předplatné, reklamu, partnery ani úvodní pozdravy.`;

const SCHEMA = {
  type: "object",
  properties: {
    points: {
      type: "array",
      items: {
        type: "object",
        properties: { start_s: { type: "integer" }, text: { type: "string" } },
        required: ["start_s", "text"],
        additionalProperties: false,
      },
    },
  },
  required: ["points"],
  additionalProperties: false,
} as const;

type Point = { start: number; label: string };

async function summarize(ep: Episode, transcript: string, maxStart: number): Promise<Point[]> {
  const response = await anthropic.beta.messages.create({
    model: MODEL,
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "medium", format: { type: "json_schema", schema: SCHEMA } },
    system: SYSTEM,
    messages: [
      {
        role: "user",
        content: `Název dílu: ${ep.title}\nFormát: ${ep.series}${ep.num ? ` #${ep.num}` : ""}\nPopis dílu z podcastové aplikace:\n${ep.description ?? "(bez popisu)"}\n\n<prepis>\n${transcript}\n</prepis>`,
      },
    ],
  });
  if (response.stop_reason === "refusal") throw new Error(`Claude odmítl (${response.stop_details?.category ?? "?"})`);
  if (response.stop_reason === "max_tokens") throw new Error("Claude: max_tokens");
  const text = response.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
  const points = (JSON.parse(text) as { points: { start_s: number; text: string }[] }).points
    .map((p) => ({ start: Math.max(0, Math.min(maxStart, Math.round(p.start_s))), label: p.text.trim().replace(/\.$/, "") }))
    .filter((p) => p.label)
    .sort((a, b) => a.start - b.start);
  if (points.length < 2) throw new Error(`Claude vrátil ${points.length} bodů`);
  return points.slice(0, 6);
}

async function processEpisode(ep: Episode) {
  const dir = await mkdtemp(path.join(tmpdir(), "legson-"));
  try {
    const parts = await cutPreview(ep.audio_url, dir);
    if (!parts.length) throw new Error("ffmpeg nevytvořil žádné audio");
    // Kontext pro přepis: jména z názvu a popisu, ať je OpenAI napíše správně.
    const prompt = `Cyklistický podcast LEGS:ON. ${ep.title}. ${(ep.description ?? "").slice(0, 600)}`;
    const transcript = (await Promise.all(parts.map((p, i) => transcribe(p, i * CHUNK_SECONDS, prompt)))).flat();
    if (!transcript.length) throw new Error("přepis je prázdný");
    const summary = await summarize(
      ep,
      transcript.map((x) => `[${clock(x.start)}] ${x.text}`).join("\n"),
      transcript[transcript.length - 1].start,
    );
    const saved = await api("/api/admin/summaries", {
      method: "POST",
      body: JSON.stringify({ guid: ep.guid, summary, transcript, model: MODEL }),
    });
    console.log(`✓ ${ep.slug}: ${summary.length} bodů${saved.skipped ? " (přeskočeno, mezitím ručně vyplněno)" : ""}`);
    return true;
  } catch (error) {
    console.error(`✗ ${ep.slug}: ${error instanceof Error ? error.message : error}`);
    return false;
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

async function main() {
  for (const [name, value] of Object.entries({
    ADMIN_TOKEN: TOKEN,
    OPENAI_API_KEY: OPENAI_KEY,
    ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY,
  })) {
    if (!value) throw new Error(`Chybí ${name}`);
  }
  const { episodes } = (await api(`/api/admin/summaries?limit=${LIMIT}`)) as { episodes: Episode[] };
  console.log(`Dílů bez shrnutí: ${episodes.length} (limit ${LIMIT})`);
  const queue = [...episodes];
  let ok = 0;
  let failed = 0;
  await Promise.all(
    Array.from({ length: CONCURRENCY }, async () => {
      for (let ep = queue.shift(); ep; ep = queue.shift()) {
        if (await processEpisode(ep)) ok++;
        else failed++;
      }
    }),
  );
  console.log(`Hotovo: ${ok} uloženo, ${failed} chyb.`);
  if (failed && !ok) process.exit(1);
}

await main();
