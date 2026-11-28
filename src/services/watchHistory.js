// Continue Watching. Real rows come from the backend (written by the future player).
// While there is none, clearly-labelled DEMO items are built from already-loaded movies.
const DEMO_PROGRESS = [0.72, 0.35, 0.9, 0.15, 0.55, 0.45];

export const buildContinueWatching = (movies = [], real = []) => {
  if (real.length > 0) return { items: real, isDemo: false };
  return {
    items: movies.slice(0, DEMO_PROGRESS.length).map((m, i) => ({ ...m, progress: DEMO_PROGRESS[i] })),
    isDemo: true,
  };
};
