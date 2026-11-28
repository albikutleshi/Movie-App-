-- MOVIEFLIX backend schema. Run once in the Supabase SQL Editor (or `supabase db push`).
-- Security model: Row Level Security on every table, explicit grants, admin checks in the database.

-- ============ TABLES ============

create table public.accounts (
  id            uuid primary key references auth.users (id) on delete cascade,
  email         text not null,
  display_name  text not null default '' check (char_length(display_name) <= 60),
  role          text not null default 'user' check (role in ('user', 'admin')),
  is_suspended  boolean not null default false,
  created_at    timestamptz not null default now()
);

create table public.profiles (
  id          uuid primary key default gen_random_uuid(),
  account_id  uuid not null references public.accounts (id) on delete cascade,
  name        text not null check (char_length(btrim(name)) between 1 and 16),
  avatar      smallint not null default 0 check (avatar between 0 and 5),
  created_at  timestamptz not null default now()
);
create index profiles_account_idx on public.profiles (account_id);

create table public.favorites (
  account_id     uuid not null references public.accounts (id) on delete cascade,
  tmdb_id        integer not null check (tmdb_id > 0),
  title          text not null check (char_length(title) between 1 and 300),
  poster_path    text check (char_length(poster_path) <= 200),
  backdrop_path  text check (char_length(backdrop_path) <= 200),
  release_date   text check (release_date ~ '^\d{4}-\d{2}-\d{2}$'),
  overview       text check (char_length(overview) <= 5000),
  vote_average   numeric(3, 1) check (vote_average between 0 and 10),
  created_at     timestamptz not null default now(),
  primary key (account_id, tmdb_id)
);

create table public.reminders (
  account_id    uuid not null references public.accounts (id) on delete cascade,
  tmdb_id       integer not null check (tmdb_id > 0),
  title         text not null check (char_length(title) between 1 and 300),
  poster_path   text check (char_length(poster_path) <= 200),
  release_date  text check (release_date ~ '^\d{4}-\d{2}-\d{2}$'),
  created_at    timestamptz not null default now(),
  primary key (account_id, tmdb_id)
);

-- Per-profile viewing history. Written by the future streaming player.
create table public.watch_history (
  id               uuid primary key default gen_random_uuid(),
  account_id       uuid not null references public.accounts (id) on delete cascade,
  profile_id       uuid not null references public.profiles (id) on delete cascade,
  tmdb_id          integer not null check (tmdb_id > 0),
  title            text not null check (char_length(title) between 1 and 300),
  poster_path      text check (char_length(poster_path) <= 200),
  backdrop_path    text check (char_length(backdrop_path) <= 200),
  progress         real not null default 0 check (progress between 0 and 1),
  completed        boolean not null default false,
  last_watched_at  timestamptz not null default now(),
  unique (profile_id, tmdb_id)
);
create index watch_history_profile_idx on public.watch_history (profile_id, last_watched_at desc);

-- "Continue Watching" = started but not finished. security_invoker keeps RLS in force.
create view public.continue_watching with (security_invoker = true) as
  select * from public.watch_history
  where not completed and progress >= 0.02 and progress < 0.95
  order by last_watched_at desc;

create table public.preferences (
  account_id         uuid primary key references public.accounts (id) on delete cascade,
  active_profile_id  uuid references public.profiles (id) on delete set null,
  favorite_genres    integer[] not null default '{}' check (cardinality(favorite_genres) <= 9),
  language           text not null default 'en' check (language ~ '^[a-z]{2}(-[A-Z]{2})?$'),
  updated_at         timestamptz not null default now()
);

-- Admin-curated overrides on top of TMDB data.
create table public.catalog_overrides (
  tmdb_id     integer primary key check (tmdb_id > 0),
  title       text not null check (char_length(title) between 1 and 300),
  status      text not null check (status in ('featured', 'hidden')),
  note        text check (char_length(note) <= 500),
  updated_by  uuid default auth.uid() references public.accounts (id) on delete set null,
  updated_at  timestamptz not null default now()
);

-- ============ HELPER FUNCTIONS ============

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.accounts a
    where a.id = auth.uid() and a.role = 'admin' and not a.is_suspended
  );
$$;

create function public.is_active() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.accounts a where a.id = auth.uid() and not a.is_suspended
  );
$$;

create function public.my_profile_count() returns integer
language sql stable security definer set search_path = '' as $$
  select count(*)::integer from public.profiles where account_id = auth.uid();
$$;

-- ============ TRIGGERS ============

-- New auth user -> account + first profile + preferences.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  full_name text := left(coalesce(new.raw_user_meta_data ->> 'name', ''), 60);
  pid uuid;
begin
  insert into public.accounts (id, email, display_name) values (new.id, new.email, full_name);
  insert into public.profiles (account_id, name)
    values (new.id, coalesce(nullif(btrim(left(split_part(full_name, ' ', 1), 16)), ''), 'Me'))
    returning id into pid;
  insert into public.preferences (account_id, active_profile_id) values (new.id, pid);
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users for each row execute function public.handle_new_user();

create function public.sync_account_email() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.accounts set email = new.email where id = new.id;
  return new;
end $$;

create trigger on_auth_user_email_changed
  after update of email on auth.users for each row execute function public.sync_account_email();

create function public.limit_profiles() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.profiles where account_id = new.account_id) >= 5 then
    raise exception 'A maximum of 5 profiles is allowed' using errcode = '23514';
  end if;
  return new;
end $$;

create trigger profiles_limit before insert on public.profiles
  for each row execute function public.limit_profiles();

create function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end $$;

create trigger preferences_touch before update on public.preferences
  for each row execute function public.touch_updated_at();

create trigger catalog_touch before update on public.catalog_overrides
  for each row execute function public.touch_updated_at();

-- ============ ADMIN RPCs (authorization checked inside the database) ============

create function public.admin_stats() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'total_users',      (select count(*) from public.accounts),
    'new_users_7d',     (select count(*) from public.accounts where created_at > now() - interval '7 days'),
    'admins',           (select count(*) from public.accounts where role = 'admin'),
    'suspended',        (select count(*) from public.accounts where is_suspended),
    'total_profiles',   (select count(*) from public.profiles),
    'total_favorites',  (select count(*) from public.favorites),
    'total_reminders',  (select count(*) from public.reminders),
    'watch_events',     (select count(*) from public.watch_history),
    'top_favorites',    (select coalesce(jsonb_agg(t), '[]'::jsonb) from (
                           select tmdb_id, max(title) as title, count(*) as saves
                           from public.favorites group by tmdb_id order by saves desc limit 5) t)
  );
end $$;

create function public.admin_set_role(target uuid, new_role text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  if new_role not in ('user', 'admin') then
    raise exception 'invalid role' using errcode = '22023';
  end if;
  if target = auth.uid() then
    raise exception 'you cannot change your own role' using errcode = '42501';
  end if;
  update public.accounts set role = new_role where id = target;
end $$;

create function public.admin_set_suspended(target uuid, suspended boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  if target = auth.uid() then
    raise exception 'you cannot suspend yourself' using errcode = '42501';
  end if;
  update public.accounts set is_suspended = suspended where id = target;
end $$;

-- ============ ROW LEVEL SECURITY ============

alter table public.accounts           enable row level security;
alter table public.profiles           enable row level security;
alter table public.favorites          enable row level security;
alter table public.reminders          enable row level security;
alter table public.watch_history      enable row level security;
alter table public.preferences        enable row level security;
alter table public.catalog_overrides  enable row level security;

-- accounts: read own (or all, for admins). Users may only edit display_name (column grant below).
create policy accounts_select_own   on public.accounts for select to authenticated using (id = auth.uid());
create policy accounts_select_admin on public.accounts for select to authenticated using (public.is_admin());
create policy accounts_update_own   on public.accounts for update to authenticated
  using (id = auth.uid() and public.is_active()) with check (id = auth.uid());

-- profiles
create policy profiles_select on public.profiles for select to authenticated
  using (account_id = auth.uid() and public.is_active());
create policy profiles_insert on public.profiles for insert to authenticated
  with check (account_id = auth.uid() and public.is_active());
create policy profiles_update on public.profiles for update to authenticated
  using (account_id = auth.uid() and public.is_active()) with check (account_id = auth.uid());
create policy profiles_delete on public.profiles for delete to authenticated
  using (account_id = auth.uid() and public.is_active() and public.my_profile_count() > 1);

-- favorites / reminders: own rows only
create policy favorites_all on public.favorites for all to authenticated
  using (account_id = auth.uid() and public.is_active())
  with check (account_id = auth.uid() and public.is_active());
create policy reminders_all on public.reminders for all to authenticated
  using (account_id = auth.uid() and public.is_active())
  with check (account_id = auth.uid() and public.is_active());

-- watch history: own rows, and the profile must belong to the same account
create policy watch_history_all on public.watch_history for all to authenticated
  using (account_id = auth.uid() and public.is_active())
  with check (
    account_id = auth.uid() and public.is_active()
    and exists (select 1 from public.profiles p where p.id = profile_id and p.account_id = auth.uid())
  );

-- preferences: own row; active profile must be one of the user's own
create policy preferences_all on public.preferences for all to authenticated
  using (account_id = auth.uid() and public.is_active())
  with check (
    account_id = auth.uid() and public.is_active()
    and (active_profile_id is null
         or exists (select 1 from public.profiles p where p.id = active_profile_id and p.account_id = auth.uid()))
  );

-- catalog overrides: everyone signed in can read, only admins can write
create policy catalog_select on public.catalog_overrides for select to authenticated using (true);
create policy catalog_write  on public.catalog_overrides for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ============ GRANTS (least privilege; anon gets nothing) ============

revoke all on all tables    in schema public from anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;

grant select on public.accounts to authenticated;
grant update (display_name) on public.accounts to authenticated;  -- role / is_suspended cannot be edited directly
grant select, insert, update, delete on public.profiles, public.favorites, public.reminders,
  public.watch_history, public.preferences to authenticated;
grant select on public.continue_watching to authenticated;
grant select, insert, update, delete on public.catalog_overrides to authenticated;

grant execute on function public.is_admin(), public.is_active(), public.my_profile_count(),
  public.admin_stats(), public.admin_set_role(uuid, text), public.admin_set_suspended(uuid, boolean)
  to authenticated;
