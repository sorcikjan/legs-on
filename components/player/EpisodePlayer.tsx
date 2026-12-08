"use client";

import { LockIcon, PauseIcon, PlayIcon } from "@/components/icons";
import { SubscribeLink } from "@/components/TrackedLink";
import { clock } from "@/lib/format";
import { usePlayer, type PlayableEpisode } from "./PlayerProvider";

/** Velký přehrávač v hlavičce detailu dílu. */
export function EpisodePlayer({ episode }: { episode: PlayableEpisode }) {
  const { toggle, isCurrent, playing, time, duration, seek } = usePlayer();
  const current = isCurrent(episode.slug);
  const active = current && playing;
  const total = current && duration ? duration : episode.minutes * 60;
  const now = current ? time : 0;
  const progress = total ? Math.min(100, (now / total) * 100) : 0;
  // Na platformách je zdarma jen ukázka: když doběhne, nabídni celý díl.
  const previewEnded = current && !playing && duration > 0 && time >= duration - 2;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={() => toggle(episode)}
          aria-label={active ? "Pozastavit" : `Přehrát ${episode.series.toLowerCase()}`}
          className="flex h-16 w-16 flex-none cursor-pointer items-center justify-center rounded-full border-0 bg-accent text-ink"
        >
          {active ? <PauseIcon size={24} /> : <PlayIcon size={24} />}
        </button>
        <div className="min-w-0 flex-[1_1_220px]">
          <div className="relative h-1 bg-dark-line">
            <div className="h-1 bg-bg" style={{ width: `${progress}%` }} />
            <input
              type="range"
              min={0}
              max={Math.max(1, Math.round(total))}
              value={Math.round(now)}
              disabled={!current}
              onChange={(e) => seek(Number(e.target.value))}
              aria-label="Posun v dílu"
              className="absolute inset-x-0 -top-2 h-5 w-full cursor-pointer opacity-0 disabled:cursor-default"
            />
          </div>
          <div className="mt-2 flex justify-between text-[13px] text-on-dark-subtle">
            <span>{clock(now)}</span>
            <span>{clock(total)}</span>
          </div>
        </div>
      </div>
      {previewEnded && (
        <div className="flex flex-wrap items-center justify-between gap-3 border border-accent p-4">
          <p className="m-0 text-[15px]">Tady ukázka končí. Celý díl si poslechneš s předplatným.</p>
          <SubscribeLink placement="dil-preview-end" className="btn btn-accent px-5 py-3 text-sm">
            Poslechnout celý díl
          </SubscribeLink>
        </div>
      )}
    </div>
  );
}

/** Kapitoly – kliknutí přeskočí na čas (seek). */
export function Chapters({
  episode,
  chapters,
}: {
  episode: PlayableEpisode;
  chapters: { start: number | null; label: string }[];
}) {
  const { play } = usePlayer();
  return (
    <div className="border-t-[1.5px] border-ink">
      {chapters.map((c, i) => (
        <button
          key={i}
          type="button"
          disabled={c.start === null}
          onClick={() => c.start !== null && play(episode, c.start)}
          className="flex min-h-11 w-full cursor-pointer items-baseline gap-6 border-0 border-b border-line bg-transparent py-4 text-left font-sans text-[17px] text-ink disabled:cursor-default"
        >
          <span className="w-16 flex-none font-semibold text-muted">{c.start === null ? "[mm:ss]" : clock(c.start)}</span>
          <span>{c.label}</span>
        </button>
      ))}
    </div>
  );
}

/**
 * „V kostce“: body z ukázky (AI, upravitelné v administraci). Klik na bod pustí díl od toho místa,
 * právě hrající téma se zvýrazní. Na konci zámek: zbytek dílu je pro předplatitele.
 */
export function SummaryBox({ episode, points }: { episode: PlayableEpisode; points: { start: number | null; label: string }[] }) {
  const { play, toggle, isCurrent, playing, time } = usePlayer();
  const current = isCurrent(episode.slug);
  const activeIndex = current ? points.findLastIndex((p) => p.start !== null && p.start <= time) : -1;

  return (
    <section aria-labelledby="v-kostce" className="border-l-4 border-accent bg-bg-light px-5 py-6 md:px-8 md:py-7">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="v-kostce" className="display m-0 text-[32px] leading-[1.16] md:text-[40px]">
          V tomto díle uslyšíte
        </h2>
        <p className="m-0 text-[13px] text-muted">✦ Shrnutí ukázky, připravila AI</p>
      </div>
      <ul className="m-0 mt-4 list-none p-0">
        {points.map((p, i) => {
          const active = i === activeIndex;
          const body = (
            <>
              <span
                className={`w-14 flex-none pt-px text-[14px] font-semibold tabular-nums ${active ? "text-ink" : "text-[#9A6236]"}`}
              >
                {p.start === null ? "•" : clock(p.start)}
              </span>
              <span className={active ? "font-semibold" : ""}>{p.label}</span>
              {p.start !== null && (
                <span
                  aria-hidden="true"
                  className={`ml-auto flex size-8 flex-none items-center justify-center rounded-full transition-colors ${
                    active && playing ? "bg-accent text-ink" : "text-muted group-hover:bg-accent group-hover:text-ink"
                  }`}
                >
                  {active && playing ? <PauseIcon size={12} /> : <PlayIcon size={12} />}
                </span>
              )}
            </>
          );
          return (
            <li key={i} className="border-b border-line last:border-0">
              {p.start === null ? (
                <div className="flex gap-3 py-3 md:text-[18px]">{body}</div>
              ) : (
                <button
                  type="button"
                  onClick={() => (active && playing ? toggle(episode) : play(episode, p.start!))}
                  aria-label={`Pustit od ${clock(p.start)}: ${p.label}`}
                  className={`group flex w-full cursor-pointer items-start gap-3 md:items-center border-0 bg-transparent py-3 text-left font-sans text-[17px] text-ink md:text-[18px] ${
                    active ? "" : "hover:text-ink"
                  }`}
                >
                  {body}
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <a
        href="#predplatne"
        className="group mt-2 flex items-center gap-3 border-t border-ink pt-4 text-[15px] no-underline md:text-[17px]"
      >
        <span className="flex size-8 flex-none items-center justify-center rounded-full bg-ink text-accent">
          <LockIcon size={14} />
        </span>
        <span>
          <strong className="font-semibold">A další témata v plné verzi.</strong>{" "}
          <span className="text-muted group-hover:text-ink group-hover:underline">Celý díl je pro předplatitele →</span>
        </span>
      </a>
    </section>
  );
}
