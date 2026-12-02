import { useState } from "react";
import { GENRES } from "../api/tmdb";

const GenrePreferences = ({
  initialGenres = [],
  onSave,
  onCancel,
  mode = "setup",
}) => {
  const [selected, setSelected] = useState(() => new Set(initialGenres));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const toggle = (id) => {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else if (next.size < GENRES.length) next.add(id);
      return next;
    });
  };

  const save = async (genres) => {
    setSaving(true);
    setError("");
    try {
      await onSave(genres);
    } catch (saveError) {
      setError(saveError.message || "Couldn't save your preferences. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className={`taste-panel ${mode === "setup" ? "taste-panel-setup" : "taste-panel-edit"} text-left`}>
      <div className="taste-panel-content">
        <p className="catalog-eyebrow mb-3">YOUR MOVIEFLIX PROFILE</p>
        <h1 className={mode === "setup" ? "text-3xl sm:text-5xl font-bold tracking-tight" : "text-2xl font-bold tracking-tight"}>
          What do you love watching?
        </h1>
        <p className="max-w-2xl text-sm sm:text-base text-gray-300 mt-3 mb-7 leading-relaxed">
          Choose a few genres to shape your For You picks. We’ll combine your taste with movies you’ve saved in My List.
        </p>

        <div role="group" aria-label="Favorite movie genres" className="taste-genre-grid">
          {GENRES.map((genre) => {
            const active = selected.has(genre.id);
            return (
              <button
                key={genre.id}
                type="button"
                aria-pressed={active}
                onClick={() => toggle(genre.id)}
                className={`taste-genre ${active ? "taste-genre-selected" : ""}`}
              >
                <span aria-hidden="true" className="taste-genre-mark">{active ? "✓" : "＋"}</span>
                <span>{genre.name}</span>
              </button>
            );
          })}
        </div>
        <p className="text-xs text-gray-400 mt-3">Choose up to {GENRES.length} genres. You can change these any time.</p>

        {error && <p role="alert" className="text-sm text-red-300 mt-4">{error}</p>}

        <div className="flex flex-wrap gap-3 mt-7">
          <button
            type="button"
            className="btn catalog-cta px-6"
            disabled={saving || selected.size === 0}
            onClick={() => void save([...selected])}
          >
            {saving ? "Saving…" : mode === "setup" ? "Continue" : "Save preferences"}
          </button>
          {mode === "setup" ? (
            <button type="button" className="btn nf-btn-ghost" disabled={saving} onClick={() => void save([])}>
              Skip for now
            </button>
          ) : (
            <button type="button" className="btn nf-btn-ghost" disabled={saving} onClick={onCancel}>
              Cancel
            </button>
          )}
        </div>
      </div>
    </section>
  );
};

export default GenrePreferences;
