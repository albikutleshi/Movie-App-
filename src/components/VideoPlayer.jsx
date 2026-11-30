import { useEffect, useRef, useState } from "react";

let youtubeApiPromise;

const loadYoutubeApi = () => {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (youtubeApiPromise) return youtubeApiPromise;

  youtubeApiPromise = new Promise((resolve, reject) => {
    const previousCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previousCallback?.();
      resolve(window.YT);
    };
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.async = true;
    script.onerror = () => reject(new Error("YouTube trailer player could not be loaded."));
    document.head.appendChild(script);
  }).catch((error) => {
    youtubeApiPromise = null;
    throw error;
  });

  return youtubeApiPromise;
};

const VideoPlayer = ({ videoKey, initialPosition = 0, onProgress, onUnavailable }) => {
  const mountRef = useRef(null);
  const playerRef = useRef(null);
  const progressRef = useRef(onProgress);
  const unavailableRef = useRef(onUnavailable);
  const [status, setStatus] = useState("loading");
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    progressRef.current = onProgress;
    unavailableRef.current = onUnavailable;
  }, [onProgress, onUnavailable]);

  useEffect(() => {
    let disposed = false;
    let interval;

    const markUnavailable = () => {
      if (disposed) return;
      setStatus("unavailable");
      unavailableRef.current?.();
    };

    const savePosition = async (player) => {
      if (!player?.getCurrentTime || !player?.getDuration) return;
      const duration = Number(player.getDuration()) || 0;
      if (duration <= 0) return;
      const position = Math.min(duration, Math.max(0, Number(player.getCurrentTime()) || 0));
      try {
        await progressRef.current?.({
          video_provider: "youtube",
          video_key: videoKey,
          playback_position_seconds: position,
          duration_seconds: duration,
        });
        if (!disposed) setSaveError("");
      } catch (error) {
        if (!disposed) setSaveError(`Playback continues, but progress could not be saved: ${error.message}`);
      }
    };

    const initialize = async () => {
      try {
        const YT = await loadYoutubeApi();
        if (disposed || !mountRef.current) return;
        playerRef.current = new YT.Player(mountRef.current, {
          width: "100%",
          height: "100%",
          videoId: videoKey,
          playerVars: {
            autoplay: 1,
            controls: 1,
            enablejsapi: 1,
            origin: window.location.origin,
            rel: 0,
          },
          events: {
            onReady: ({ target }) => {
              if (initialPosition > 0) target.seekTo(initialPosition, true);
              target.playVideo();
              setStatus("ready");
            },
            onStateChange: ({ data, target }) => {
              if (data === YT.PlayerState.PLAYING) {
                setStatus("playing");
                clearInterval(interval);
                interval = setInterval(() => void savePosition(target), 10000);
              } else if (data === YT.PlayerState.PAUSED) {
                setStatus("paused");
                void savePosition(target);
              } else if (data === YT.PlayerState.ENDED) {
                setStatus("ended");
                void savePosition(target);
              }
            },
            onError: markUnavailable,
          },
        });
      } catch (error) {
        if (!disposed) {
          setSaveError(error.message);
          markUnavailable();
        }
      }
    };

    void initialize();
    return () => {
      disposed = true;
      clearInterval(interval);
      void savePosition(playerRef.current);
      playerRef.current?.destroy();
      playerRef.current = null;
    };
  }, [initialPosition, videoKey]);

  return (
    <div className="w-full">
      <div className="relative aspect-video overflow-hidden rounded-xl bg-black shadow-2xl ring-1 ring-white/10">
        <div ref={mountRef} className="absolute inset-0" />
        {status === "loading" && (
          <div className="absolute inset-0 grid place-items-center bg-[#111] text-sm text-gray-300">
            Loading official trailer…
          </div>
        )}
      </div>
      {saveError && <p role="status" className="mt-3 text-sm text-amber-200">{saveError}</p>}
    </div>
  );
};

export default VideoPlayer;
