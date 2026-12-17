import { useRef, useState } from "react";
import { api, img } from "../api/tmdb";
import VideoPlayer from "./VideoPlayer";
import { formatDate } from "../lib/format";
import { useAsync } from "../hooks/useAsync";

const shortDate = (d) => new Date(d + "T00:00:00").toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });

// Netflix/Prime-style episode browser: season tabs + a numbered episode list.
const SeasonsEpisodes = ({ seriesId, seasons = [], fallbackTrailer = null }) => {
  const list = seasons.filter((s) => s.season_number > 0 && s.episode_count > 0);
  const [selected, setSelected] = useState(list[0]?.season_number ?? null);
  const [open, setOpen] = useState(null);
  const [showTrailer, setShowTrailer] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [atEnd, setAtEnd] = useState(false);
  const scroller = useRef(null);
  const [brokenKey, setBrokenKey] = useState(null);
  const { data, loading, error } = useAsync(
    () => (selected == null ? Promise.resolve(null) : api.season(seriesId, selected)),
    `season-${seriesId}-${selected}`,
  );

  const videos = useAsync(
    () => (selected == null ? Promise.resolve(null) : api.seasonVideos(seriesId, selected)),
    `season-videos-${seriesId}-${selected}`,
  );
  const ownTrailer = (videos.data?.results ?? [])
    .filter((v) => v.site === "YouTube" && v.type === "Trailer" && v.official === true && /^[A-Za-z0-9_-]{11}$/.test(v.key ?? ""))
    .sort((a, b) => (b.published_at ?? "").localeCompare(a.published_at ?? ""))[0];
  const trailer = ownTrailer ?? fallbackTrailer;
  const isFallback = !ownTrailer && Boolean(fallbackTrailer);
  const canPlay = Boolean(trailer && brokenKey !== trailer.key);

  if (list.length === 0) return null;
  const episodes = data?.episodes ?? [];
  const scrollable = episodes.length > 5;
  const current = list.find((s) => s.season_number === selected);
  const pick = (n) => {
    setSelected(n);
    setOpen(null);
    setShowTrailer(false);
    setExpanded(false);
    setAtEnd(false);
    scroller.current?.scrollTo({ top: 0 });
  };
  const onScroll = (e) => {
    const el = e.currentTarget;
    setAtEnd(el.scrollTop + el.clientHeight >= el.scrollHeight - 8);
  };

  return (
    <section className="max-w-7xl mx-auto px-5 sm:px-10 lg:px-16 py-10 text-left">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-5">
        <div>
          <p className="catalog-eyebrow mb-1">EPISODES</p>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">{current?.name || `Season ${selected}`}</h2>
          <p className="text-sm text-gray-400 mt-1">
            {current?.episode_count} episodes
            {current?.air_date ? ` · ${current.air_date.slice(0, 4)}` : ""}
          </p>
        </div>
        {list.length > 6 && (
          <select
            aria-label="Select season"
            value={selected ?? ""}
            onChange={(e) => pick(Number(e.target.value))}
            className="bg-[#20252a] border border-white/15 rounded-lg px-3 py-2 text-sm"
          >
            {list.map((s) => (
              <option key={s.id} value={s.season_number}>{s.name || `Season ${s.season_number}`}</option>
            ))}
          </select>
        )}
      </div>

      {list.length <= 6 && (
        <div role="tablist" aria-label="Seasons" className="flex gap-2 overflow-x-auto pb-3 mb-4 nf-row">
          {list.map((s) => {
            const active = s.season_number === selected;
            return (
              <button
                key={s.id}
                role="tab"
                aria-selected={active}
                onClick={() => pick(s.season_number)}
                className={`shrink-0 px-4 py-2 rounded-full text-sm font-medium border transition-colors ${
                  active ? "bg-white text-black border-white" : "bg-white/5 text-gray-200 border-white/15 hover:bg-white/15"
                }`}
              >
                Season {s.season_number}
              </button>
            );
          })}
        </div>
      )}

      <div className="mb-5">
        {canPlay ? (
          <button className="btn catalog-cta px-5" onClick={() => setShowTrailer((v) => !v)}>
            {showTrailer ? "Close trailer" : isFallback ? "▶ Play series trailer" : `▶ Play Season ${selected} trailer`}
          </button>
        ) : (
          !videos.loading && <p className="text-sm text-gray-500">No trailer listed for this season.</p>
        )}
        {showTrailer && canPlay && (
          <div className="mt-4">
            <VideoPlayer key={trailer.key} videoKey={trailer.key} onUnavailable={() => setBrokenKey(trailer.key)} />
          </div>
        )}
      </div>

      {current?.overview && <p className="text-sm text-gray-300 max-w-3xl mb-5 leading-relaxed">{current.overview}</p>}

      {loading && (
        <div className="grid gap-3">
          {[0, 1, 2].map((i) => <div key={i} className="h-28 rounded-xl nf-shimmer" />)}
        </div>
      )}
      {error && <p role="alert" className="text-sm text-red-300">Could not load this season.</p>}
      {!loading && !error && episodes.length === 0 && <p className="text-sm text-gray-400">No episodes listed yet.</p>}

      {!loading && !error && episodes.length > 0 && (
        <div className="relative rounded-2xl border border-white/10 bg-white/[0.02]">
          <div
            ref={scroller}
            onScroll={onScroll}
            tabIndex={0}
            aria-label={`${current?.name || "Season"} episodes`}
            className={`eps-scroll rounded-2xl ${scrollable && !expanded ? "max-h-[32rem] sm:max-h-[41rem] overflow-y-auto" : ""}`}
          >
        <ol className="divide-y divide-white/10">
          {episodes.map((ep) => {
            const expanded = open === ep.id;
            return (
              <li key={ep.id}>
                <button
                  onClick={() => setOpen(expanded ? null : ep.id)}
                  aria-expanded={expanded}
                  className="w-full flex items-center gap-3 sm:gap-6 py-3 sm:py-4 px-2 sm:px-4 text-left rounded-lg hover:bg-white/5 transition-colors"
                >
                  <span className="w-5 sm:w-10 text-center text-base sm:text-3xl font-light text-gray-400 shrink-0">{ep.episode_number}</span>
                  {img(ep.still_path, "w300") ? (
                    <img src={img(ep.still_path, "w300")} alt="" loading="lazy" className="w-24 sm:w-44 aspect-video object-cover rounded-lg shrink-0 ring-1 ring-white/10" />
                  ) : (
                    <div className="w-24 sm:w-44 aspect-video rounded-lg bg-[#20252a] shrink-0 grid place-items-center text-gray-600" aria-hidden="true">▶</div>
                  )}
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm sm:text-base font-semibold leading-snug line-clamp-2">{ep.name}</h3>
                    <p className="text-xs text-gray-500 mt-1">
                      {ep.air_date ? <><span className="sm:hidden">{shortDate(ep.air_date)}</span><span className="hidden sm:inline">{formatDate(ep.air_date)}</span></> : "Date TBA"}
                      {ep.runtime ? ` · ${ep.runtime}m` : ""}
                      {ep.vote_average > 0 && <span className="whitespace-nowrap"> · ★ {ep.vote_average.toFixed(1)}</span>}
                    </p>
                    {ep.overview && (
                      <p className={`text-xs sm:text-sm text-gray-300 mt-1 sm:mt-2 leading-relaxed ${open === ep.id ? "" : "line-clamp-1 sm:line-clamp-2"}`}>{ep.overview}</p>
                    )}
                  </div>
                </button>
              </li>
            );
          })}
        </ol>
          </div>
          {scrollable && !expanded && !atEnd && (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 rounded-b-2xl bg-gradient-to-t from-[#0b0d0f] to-transparent" />
          )}
        </div>
      )}
      {!loading && !error && scrollable && (
        <div className="mt-3 flex items-center justify-between gap-3 text-sm text-gray-400">
          <span>{expanded ? `All ${episodes.length} episodes` : `Scroll to see all ${episodes.length} episodes`}</span>
          <button
            className="text-[#e3ad69] hover:underline"
            onClick={() => {
              setExpanded((v) => !v);
              setAtEnd(false);
            }}
          >
            {expanded ? "Collapse list" : "Show all"}
          </button>
        </div>
      )}
    </section>
  );
};

export default SeasonsEpisodes;
