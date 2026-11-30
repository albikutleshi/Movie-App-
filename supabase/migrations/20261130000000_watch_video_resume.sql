-- Store resume details only for approved trailer sources.
alter table public.watch_history
  add column video_provider text,
  add column video_key text,
  add column playback_position_seconds double precision not null default 0,
  add column duration_seconds double precision not null default 0,
  add constraint watch_history_video_provider_check
    check (video_provider is null or video_provider = 'youtube'),
  add constraint watch_history_video_key_check
    check (video_key is null or video_key ~ '^[A-Za-z0-9_-]{11}$'),
  add constraint watch_history_video_source_pair_check
    check ((video_provider is null) = (video_key is null)),
  add constraint watch_history_playback_position_check
    check (playback_position_seconds >= 0 and duration_seconds >= 0 and playback_position_seconds <= duration_seconds);

create or replace view public.continue_watching with (security_invoker = true) as
  select * from public.watch_history
  where not completed
    and progress >= 0.02
    and progress < 0.95
    and video_provider = 'youtube'
    and video_key is not null
    and duration_seconds > 0
    and playback_position_seconds > 0
  order by last_watched_at desc;
