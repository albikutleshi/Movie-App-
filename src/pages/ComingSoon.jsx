import { api, img } from "../api/tmdb";
import { navigate } from "../lib/router";
import { countdown, formatDate } from "../lib/format";
import { useAsync } from "../hooks/useAsync";
import { useAppState } from "../state/useAppState";
import ErrorMessage from "../components/ErrorMessage";

const ComingSoon = () => {
  const { hasReminder, toggleReminder, showToast } = useAppState();
  const { data, loading, error } = useAsync(api.upcoming, "upcoming");
  const next = data?.find((m) => m.backdrop_path);

  const remind = (m) => {
    const on = !hasReminder(m.id);
    toggleReminder(m);
    showToast(on ? `We'll remind you when ${m.title} is out. Check the bell icon.` : "Reminder removed.");
  };

  return (
    <main className="min-h-screen text-left">
      <header
        className="relative h-[50vh] sm:h-[60vh] flex items-end bg-cover bg-center"
        style={next ? { backgroundImage: `url(${img(next.backdrop_path, "original")})` } : undefined}
      >
        <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/50 to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 h-40 bg-gradient-to-t from-[#141414] to-transparent" />
        <div className="relative z-10 px-4 sm:px-12 pb-12 max-w-2xl pw-rise">
          <p className="text-[#e50914] font-bold tracking-widest text-sm mb-2">COMING SOON</p>
          <h1 className="text-4xl sm:text-6xl font-extrabold mb-3">{next ? next.title : "Upcoming releases"}</h1>
          {next && (
            <>
              <p className="text-lg mb-2">{formatDate(next.release_date)} · {countdown(next.release_date)}</p>
              <p className="text-gray-300 line-clamp-3 mb-5">{next.overview}</p>
              <div className="flex gap-3">
                <button className="btn nf-btn-red" onClick={() => remind(next)}>
                  {hasReminder(next.id) ? "🔔 Reminder set" : "🔔 Remind me"}
                </button>
                <button className="btn nf-btn-ghost" onClick={() => navigate(`/movie/${next.id}`)}>More info</button>
              </div>
            </>
          )}
        </div>
      </header>

      <section className="px-4 sm:px-12 pb-16 -mt-4 relative z-10">
        <h2 className="text-2xl font-bold mb-4">Upcoming titles</h2>
        {error && <ErrorMessage message="Failed to load upcoming movies." />}
        {loading && <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">{Array.from({ length: 8 }, (_, i) => <div key={i} className="h-64 rounded-md nf-shimmer" />)}</div>}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {data?.map((m) => (
            <article key={m.id} className="nf-card flex gap-4 bg-[#1b1b1b] rounded-md overflow-hidden">
              <img
                src={img(m.poster_path, "w342")}
                alt={m.title}
                loading="lazy"
                decoding="async"
                className="w-28 sm:w-32 object-cover cursor-pointer"
                onClick={() => navigate(`/movie/${m.id}`)}
              />
              <div className="py-3 pr-3 flex flex-col">
                <h3 className="font-bold leading-tight mb-1 cursor-pointer hover:underline" onClick={() => navigate(`/movie/${m.id}`)}>{m.title}</h3>
                <p className="text-sm text-[#e50914] font-semibold">{countdown(m.release_date)}</p>
                <p className="text-xs text-gray-400 mb-2">{formatDate(m.release_date)}</p>
                <p className="text-sm text-gray-300 line-clamp-3 mb-3">{m.overview}</p>
                <button className={`btn btn-sm mt-auto self-start ${hasReminder(m.id) ? "nf-btn-ghost" : "nf-btn-red"}`} onClick={() => remind(m)}>
                  {hasReminder(m.id) ? "🔔 Reminder set" : "🔔 Remind me"}
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
};

export default ComingSoon;
