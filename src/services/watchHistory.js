// Only entries backed by a real, approved trailer and recorded playback qualify.
export const buildContinueWatching = (history = []) => ({
  items: history.filter(
    (item) =>
      item.video_provider === "youtube" &&
      item.video_key &&
      item.duration_seconds > 0 &&
      item.playback_position_seconds > 0 &&
      !item.completed,
  ),
  isDemo: false,
});
