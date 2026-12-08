import type { Metadata } from "next";
import { SiteImage } from "@/components/SiteImage";
import Link from "next/link";
import { Breadcrumbs } from "@/components/bits";
import { CtaBand } from "@/components/CtaBand";
import { EpisodeList } from "@/components/EpisodeRow";
import { LockIcon } from "@/components/icons";
import { ShareButtons } from "@/components/Interactive";
import { redirectOrNotFound } from "@/lib/redirects";
import { JsonLd } from "@/components/JsonLd";
import { Chapters, EpisodePlayer } from "@/components/player/EpisodePlayer";
import { SubscribeLink } from "@/components/TrackedLink";
import { getGuest } from "@/lib/content";
import { episodeTag, getEpisode, getEpisodes, playable, type Episode, type Series } from "@/lib/episodes";
import { longDate } from "@/lib/format";
import { podcastEpisodeLd } from "@/lib/jsonld";
import { BrandIcon } from "@/components/BrandIcon";
import { FREE_PREVIEW_MIN, PLATFORMS, PRICE, SUBSCRIPTION_PITCH } from "@/lib/site";

/**
 * Stránka dílu vede k předplatnému: na platformách je zdarma jen ukázka, celý díl je na Herohero.
 * Díl a článek jsou samostatné (ROZHODNUTI.md 2026-11-30), proto tu nejsou články.
 */
function Paywall({ episode }: { episode: Episode }) {
  return (
    <div id="predplatne" className="on-dark flex scroll-mt-6 flex-col gap-6 bg-ink p-7 text-bg md:p-10">
      <div className="flex items-center gap-4">
        <span className="flex size-12 flex-none items-center justify-center rounded-full bg-accent text-ink md:size-14">
          <LockIcon size={22} />
        </span>
        <p className="eyebrow m-0 text-[13px] tracking-[2px] text-accent">Zbytek dílu je zamčený</p>
      </div>
      <p className="display m-0 text-[40px] leading-[1.16] md:text-[56px]">
        {episode.series === "Espresso" ? "Dopij celé Espresso." : "Doposlouchej celý rozhovor."}
      </p>
      {/* Co je zdarma a co ne: ukázka (prvních FREE_PREVIEW_MIN minut) vs. zamčený zbytek. */}
      <div className="max-w-[640px]">
        <div aria-hidden="true" className="flex h-2.5 gap-1">
          <span className="w-[38%] bg-accent" />
          <span className="flex-1 bg-[repeating-linear-gradient(135deg,var(--dark-line)_0_6px,transparent_6px_12px)] outline outline-1 -outline-offset-1 outline-dark-line" />
        </div>
        <div className="mt-2.5 flex justify-between gap-4 text-sm">
          <span className="text-on-dark-muted">Prvních {FREE_PREVIEW_MIN} minut zdarma</span>
          <span className="flex items-center gap-1.5 font-medium text-accent">
            <LockIcon size={13} /> Celý díl s předplatným
          </span>
        </div>
      </div>
      <p className="m-0 max-w-[560px] text-on-dark-muted md:text-lg">{SUBSCRIPTION_PITCH}</p>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <SubscribeLink placement="dil-paywall" className="btn btn-accent gap-2.5 px-8 py-4 text-base">
          <LockIcon size={16} /> Odemknout za {PRICE} měsíčně
        </SubscribeLink>
        <span className="text-sm text-on-dark-subtle">Platba i poslech přes Herohero.</span>
      </div>
    </div>
  );
}

const SERIES_NAMES: Record<Series, string> = {
  Rozhovor: "Rozhovory",
  Espresso: "Espresso",
  Příběhy: "Příběhy pelotonu",
  Speciál: "Speciály",
};

/** Obsah je v D1: build ho nevidí, stránka se vyrenderuje při první návštěvě a drží v cache do revalidace. */
export function generateStaticParams() {
  return [];
}

export const revalidate = 900;

export async function generateMetadata({ params }: PageProps<"/dily/[slug]">): Promise<Metadata> {
  const episode = await getEpisode((await params).slug);
  if (!episode) return {};
  const title =
    episode.series === "Rozhovor" && episode.guest
      ? episode.guest === episode.title
        ? `${episode.guest} (rozhovor ${episode.label})`
        : `${episode.guest}: ${episode.title} (rozhovor ${episode.label})`
      : `${episodeTag(episode)}: ${episode.title}`;
  const description = episode.description.startsWith("[")
    ? `${episodeTag(episode)} podcastu LEGS:ON – ${episode.title} Poslechni si ukázku a zjisti, o čem díl je.`
    : episode.description;
  return {
    ...(episode.noindex && { robots: { index: false, follow: true } }),
    title,
    description,
    alternates: { canonical: `/dily/${episode.slug}` },
    openGraph: {
      type: "website",
      title,
      description,
      images: episode.image || episode.cover ? [(episode.image ?? episode.cover)!] : ["/images/picnic.jpg"],
    },
  };
}

export default async function EpisodePage({ params }: PageProps<"/dily/[slug]">) {
  const { slug } = await params;
  const [episode, episodes] = await Promise.all([getEpisode(slug), getEpisodes()]);
  if (!episode) return redirectOrNotFound(`/dily/${slug}`);

  const guest = episode.guestSlug ? await getGuest(episode.guestSlug) : undefined;
  const more = episodes.filter((e) => e.slug !== episode.slug).slice(0, 3);
  const isInterview = episode.series === "Rozhovor";
  const [firstName, ...rest] = (episode.guest ?? "").split(" ");
  const lastName = rest.join(" ");

  return (
    <>
      <JsonLd data={podcastEpisodeLd(episode)} />
      <Breadcrumbs
        className="wrap pb-4"
        items={[
          { name: "Díly", href: "/dily" },
          { name: SERIES_NAMES[episode.series], href: "/dily" },
          { name: episode.label || episode.title, href: `/dily/${episode.slug}` },
        ]}
      />

      {/* Hlavička s přehrávačem */}
      <section className="md:wrap">
        <div className="flex flex-wrap">
          <div className="flex min-w-0 flex-[1_1_360px] flex-col justify-between gap-6 bg-accent px-4 py-8 md:min-h-[560px] md:gap-10 md:p-10">
            <p className="eyebrow m-0 text-[13px] tracking-[2px] md:text-[15px]">
              {episodeTag(episode)} · {longDate(episode.date)}
            </p>
            <div>
              {isInterview && episode.guest ? (
                <>
                  <p className="display m-0 text-[28px] leading-[1.16] md:text-[40px]">Rozhovor s</p>
                  <p
                    className={`display m-0 text-[72px] leading-[1.16] ${
                      firstName.length > 5 ? "md:text-[clamp(56px,5.2vw,78px)]" : "md:text-[clamp(72px,7.5vw,112px)]"
                    }`}
                  >
                    {firstName}
                  </p>
                </>
              ) : (
                <p className="display m-0 text-[64px] leading-[1.16] md:text-[clamp(64px,6vw,96px)]">
                  {episode.series === "Příběhy" ? "Příběhy pelotonu" : episode.series}
                </p>
              )}
            </div>
          </div>

          <div className="on-dark flex min-w-0 flex-[999_1_560px] flex-col gap-7 bg-ink px-4 py-8 text-bg md:p-10">
            {episode.image ? (
              <SiteImage
                src={episode.image}
                alt={episode.guest ?? ""}
                width={760}
                height={600}
                priority
                sizes="380px"
                className={`block h-[240px] w-full max-w-[380px] self-center object-cover md:h-[300px] ${
                  isInterview ? "object-top" : ""
                }`}
              />
            ) : (
              episode.cover && (
                <SiteImage
                  src={episode.cover}
                  alt=""
                  width={760}
                  height={760}
                  priority
                  sizes="380px"
                  className="block h-auto w-full max-w-[380px] self-center"
                />
              )
            )}
            <div>
              {isInterview && lastName ? (
                <>
                  <h1 className="display m-0 text-[72px] leading-[1.16] md:text-[clamp(80px,9vw,136px)]">
                    <span aria-hidden="true">{lastName}.</span>
                    <span className="sr-only">
                      {episode.guest}: {episode.title}
                    </span>
                  </h1>
                  {episode.title !== episode.guest && <p className="m-0 mt-3 text-lg md:text-[22px]">{episode.title}</p>}
                </>
              ) : (
                <h1 className="display m-0 text-[40px] leading-[1.16] md:text-[clamp(40px,4.5vw,64px)]">{episode.title}</h1>
              )}
            </div>
            <EpisodePlayer episode={playable(episode)} />
            <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium uppercase tracking-[1px]">
              <span className="py-2 text-on-dark-subtle">Poslechni i na</span>
              {(
                [
                  ["spotify", "Spotify", PLATFORMS.spotify],
                  ["apple", "Apple", PLATFORMS.apple],
                  ["youtube", "YouTube", PLATFORMS.youtube],
                ] as const
              ).map(([brand, label, href]) => (
                <a key={brand} href={href} className="flex items-center gap-2 py-2 text-bg no-underline hover:text-accent">
                  <BrandIcon brand={brand} size={18} /> {label}
                </a>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="wrap flex flex-wrap gap-16 py-14 md:py-[88px]">
        <div className="flex min-w-0 flex-[999_1_640px] flex-col gap-14 md:gap-16">
          <div>
            <h2 className="display m-0 mb-4 text-[40px] leading-[1.16] md:text-5xl">O dílu</h2>
            <p className="m-0 max-w-[720px] md:text-[19px]">{episode.description}</p>
          </div>

          {episode.summary.length > 0 && (
            <div>
              <h2 className="display m-0 mb-5 text-[40px] leading-[1.16] md:text-5xl">V tomto díle uslyšíte</h2>
              <ul className="m-0 flex max-w-[720px] list-none flex-col gap-3 p-0 md:text-[19px]">
                {episode.summary.map((point) => (
                  <li key={point} className="flex gap-3.5">
                    <span aria-hidden="true" className="mt-[0.55em] size-2 flex-none bg-accent" />
                    {point}
                  </li>
                ))}
              </ul>
              {/* Body jsou z ukázky zdarma (prvních ~30 min); zbytek dílu je za předplatným. */}
              <a
                href="#predplatne"
                className="group mt-5 flex max-w-[720px] items-center gap-3.5 border-t border-line pt-5 no-underline md:text-[19px]"
              >
                <span className="flex size-9 flex-none items-center justify-center rounded-full bg-ink text-accent">
                  <LockIcon size={16} />
                </span>
                <span>
                  <strong className="font-semibold">A další témata v plné verzi.</strong>{" "}
                  <span className="text-muted group-hover:text-ink group-hover:underline">Celý díl je pro předplatitele →</span>
                </span>
              </a>
            </div>
          )}

          {episode.chapters.length > 0 && (
            <div>
              <h2 className="display m-0 mb-4 text-[40px] leading-[1.16] md:text-5xl">Kapitoly</h2>
              <Chapters episode={playable(episode)} chapters={episode.chapters} />
            </div>
          )}

          <Paywall episode={episode} />
        </div>

        <aside className="flex min-w-0 flex-[1_1_320px] flex-col gap-6">
          {guest && (
            <Link href={`/hoste/${guest.slug}`} className="flex items-center gap-5 bg-bg-light p-6 no-underline">
              {guest.photo && (
                <SiteImage
                  src={guest.photo}
                  alt=""
                  width={176}
                  height={208}
                  className="block h-[104px] w-[88px] flex-none object-cover object-top"
                />
              )}
              <div>
                <p className="eyebrow m-0 text-xs text-muted">Host</p>
                <p className="display m-0 mt-1 text-[28px] leading-[1.16]">{guest.name}</p>
                <p className="m-0 mt-1.5 text-sm">Profil a všechny díly →</p>
              </div>
            </Link>
          )}
          <div className="py-2">
            <p className="eyebrow m-0 mb-2">Sdílet díl</p>
            <ShareButtons path={`/dily/${episode.slug}`} title={episode.title} />
          </div>
        </aside>
      </section>

      <section className="bg-bg-light">
        <div className="wrap py-14 md:py-[88px]">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <h2 className="display m-0 text-[40px] leading-[1.16] md:text-[56px]">Další díly</h2>
            <Link href="/dily" className="eyebrow py-2 text-[15px]">
              Všechny díly →
            </Link>
          </div>
          <EpisodeList episodes={more} size="sm" />
        </div>
      </section>

      <CtaBand placement="dil-band" />
    </>
  );
}
