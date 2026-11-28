import { GENRES } from "../api/tmdb";
import { navigate } from "../lib/router";

const CategoryChips = ({ active }) => (
  <div className="flex gap-2 overflow-x-auto nf-row py-2 w-full">
    {GENRES.map((g) => (
      <button
        key={g.key}
        onClick={() => navigate(`/category/${g.key}`)}
        className={`shrink-0 px-4 py-1.5 rounded-full text-sm border transition-colors ${
          active === g.key
            ? "bg-[#e50914] border-[#e50914] text-white"
            : "border-white/30 text-gray-300 hover:border-white hover:text-white"
        }`}
      >
        {g.name}
      </button>
    ))}
  </div>
);

export default CategoryChips;
