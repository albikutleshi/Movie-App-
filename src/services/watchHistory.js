// Viewing history. Real history will be written here by the future streaming
// player. Until then the list is empty and the UI shows clearly-labelled DEMO data.
const KEY = "movieflix_watch_history";

export const getRealHistory = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? [];
  } catch {
    return [];
  }
};

// Demo progress values, applied to movies we already loaded. Not real viewing data.
const DEMO_PROGRESS = [0.72, 0.35, 0.9, 0.15, 0.55, 0.45];

export const buildContinueWatching = (movies = []) => {
  const real = getRealHistory();
  if (real.length > 0) return { items: real, isDemo: false };
  return {
    items: movies.slice(0, DEMO_PROGRESS.length).map((m, i) => ({ ...m, progress: DEMO_PROGRESS[i] })),
    isDemo: true,
  };
};
