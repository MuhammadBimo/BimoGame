-- BimoGame: draf awal tabel room dan pemain + RLS.
-- Jalankan SEKALI lewat Supabase Dashboard > SQL Editor.
--
-- Prinsip: klien hanya boleh MEMBACA room yang ia ikuti.
-- Semua penulisan (buat/gabung room, ready, mulai) nanti lewat fungsi server.
-- Kartu pemain TIDAK disimpan di tabel-tabel ini.

begin;

create table public.rooms (
  id          uuid primary key default gen_random_uuid(),
  -- 6 karakter tanpa yang mirip (0/O, 1/I/L)
  code        text not null unique check (code ~ '^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$'),
  game_id     text not null check (game_id in ('kartu-jeli', 'chess', 'undercover')),
  host_id     uuid not null references auth.users (id) on delete cascade,
  status      text not null default 'lobby' check (status in ('lobby', 'playing', 'finished')),
  max_players smallint not null default 10 check (max_players between 2 and 10),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.room_players (
  room_id      uuid not null references public.rooms (id) on delete cascade,
  user_id      uuid not null references auth.users (id) on delete cascade,
  nickname     text not null check (char_length(btrim(nickname)) between 1 and 20),
  seat         smallint not null check (seat between 0 and 9),
  is_ready     boolean not null default false,
  joined_at    timestamptz not null default now(),
  last_seen_at timestamptz not null default now(), -- dipakai untuk reconnect
  primary key (room_id, user_id),
  unique (room_id, seat)
);

create index room_players_user_id_idx on public.room_players (user_id);
create index rooms_host_id_idx on public.rooms (host_id);

-- updated_at otomatis
create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger rooms_set_updated_at
  before update on public.rooms
  for each row execute function public.set_updated_at();

-- Cek keanggotaan. SECURITY DEFINER supaya policy room_players tidak rekursif.
-- Ditaruh di schema "private" yang tidak diekspos lewat API.
create schema if not exists private;

create function private.is_room_member(target_room uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.room_players p
    where p.room_id = target_room
      and p.user_id = (select auth.uid())
  );
$$;

revoke all on function private.is_room_member(uuid) from public;
grant usage on schema private to authenticated;
grant execute on function private.is_room_member(uuid) to authenticated;

-- RLS
alter table public.rooms enable row level security;
alter table public.room_players enable row level security;

-- Hak tabel: tanpa login tidak dapat apa-apa; yang login hanya SELECT.
revoke all on public.rooms, public.room_players from anon, authenticated;
grant select on public.rooms, public.room_players to authenticated;

create policy "anggota dapat melihat roomnya"
  on public.rooms for select
  to authenticated
  using (private.is_room_member(id));

create policy "anggota dapat melihat pemain seroom"
  on public.room_players for select
  to authenticated
  using (private.is_room_member(room_id));

-- Sengaja tidak ada policy INSERT / UPDATE / DELETE.

commit;
