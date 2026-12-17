import { api, img } from "../api/tmdb";
import { useAsync } from "../hooks/useAsync";

const GROUPS = [
  ["flatrate", "Stream"],
  ["rent", "Rent"],
  ["buy", "Buy"],
];

// Legal places to watch a title (data from TMDB, powered by JustWatch).
const WhereToWatch = ({ id, mediaType }) => {
  const { data, loading } = useAsync(() => api.watchProviders(id, mediaType), `wtw-${mediaType}-${id}`);
  if (loading) return null;

  return (
    <section className="max-w-7xl mx-auto px-5 sm:px-10 lg:px-16 py-8 text-left">
      <h2 className="text-2xl font-bold mb-1">Where to watch</h2>
      {!data ? (
        <p className="text-sm text-gray-400">No streaming services are listed for this title in your region yet.</p>
      ) : (
        <>
          <p className="text-xs text-gray-500 mb-4">Availability in {data.region}</p>
          <div className="grid gap-4">
            {GROUPS.filter(([k]) => data[k]?.length).map(([key, label]) => (
              <div key={key} className="flex flex-wrap items-center gap-3">
                <span className="w-16 text-sm text-gray-400">{label}</span>
                {data[key].map((p) => (
                  <a
                    key={p.provider_id}
                    href={data.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={p.provider_name}
                    className="flex items-center gap-2 pr-3 rounded-xl bg-white/5 hover:bg-white/10 transition-colors"
                  >
                    <img src={img(p.logo_path, "w92")} alt="" loading="lazy" className="w-10 h-10 rounded-xl" />
                    <span className="text-sm">{p.provider_name}</span>
                  </a>
                ))}
              </div>
            ))}
          </div>
        </>
      )}
      <p className="text-[11px] text-gray-600 mt-4">Streaming data by JustWatch via TMDB.</p>
    </section>
  );
};

export default WhereToWatch;
