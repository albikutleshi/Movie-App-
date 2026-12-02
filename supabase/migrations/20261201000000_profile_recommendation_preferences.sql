-- Genre choices and setup completion are stored per MovieFlix profile.
create table public.profile_preferences (
  profile_id       uuid primary key references public.profiles (id) on delete cascade,
  favorite_genres  integer[] not null default '{}'
    check (
      cardinality(favorite_genres) <= 9
      and favorite_genres <@ array[28, 35, 27, 10749, 53, 12, 16, 878, 18]::integer[]
    ),
  setup_completed  boolean not null default false
);

alter table public.profile_preferences enable row level security;

create policy profile_preferences_owner_all on public.profile_preferences
  for all to authenticated
  using (
    public.is_active()
    and exists (
      select 1 from public.profiles p
      where p.id = profile_preferences.profile_id
        and p.account_id = auth.uid()
    )
  )
  with check (
    public.is_active()
    and exists (
      select 1 from public.profiles p
      where p.id = profile_preferences.profile_id
        and p.account_id = auth.uid()
    )
  );

revoke all on public.profile_preferences from public, anon, authenticated;
grant select, insert, update, delete on public.profile_preferences to authenticated;
