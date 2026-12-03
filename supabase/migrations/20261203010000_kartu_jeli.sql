-- BimoGame: lobby + permainan Ludes (server-side).
-- Jalankan SEKALI, setelah 20261203000000_rooms_init.sql.
--
-- Semua aturan dijalankan di sini. Browser hanya memanggil fungsi (RPC).
-- Tumpukan dan kartu tangan disimpan di schema "private" yang tidak diekspos API.
--
-- Kode kartu: "<rasa>:<jenis>:<salinan>"
--   rasa  : s (sakura), o (ombak), d (daun), p (prem), x (bebas)
--   jenis : 1..8, tidur, putar, tambah, pelangi, ciprat

begin;

alter table public.rooms add column version bigint not null default 0;

create table private.games (
  room_id    uuid primary key references public.rooms (id) on delete cascade,
  draw_pile  text[] not null,
  discard    text[] not null,           -- elemen terakhir = kartu teratas
  suit       text not null,             -- rasa yang sedang berlaku
  turn_user  uuid,
  direction  int not null default 1,
  drawn_card text,                      -- kartu yang baru diambil pada giliran ini
  called     uuid[] not null default '{}',
  winner     uuid,
  round      int not null default 1,
  log        text not null default ''
);

create table private.hands (
  room_id uuid not null,
  user_id uuid not null,
  cards   text[] not null default '{}',
  primary key (room_id, user_id),
  foreign key (room_id, user_id)
    references public.room_players (room_id, user_id) on delete cascade
);

-- RLS aktif tanpa policy: tidak ada akses langsung sama sekali.
alter table private.games enable row level security;
alter table private.hands enable row level security;
revoke all on private.games, private.hands from public, anon, authenticated;

-- ---------------------------------------------------------------- pembantu

create function private.require_user()
returns uuid language plpgsql set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'Sesi tidak ditemukan. Muat ulang halaman.'; end if;
  return uid;
end $$;

create function private.clean_nickname(p_nickname text)
returns text language plpgsql set search_path = '' as $$
declare name text := btrim(coalesce(p_nickname, ''));
begin
  if char_length(name) not between 1 and 20 then
    raise exception 'Nama panggilan harus 1 sampai 20 karakter.';
  end if;
  return name;
end $$;

-- Kunci baris room supaya aksi bersamaan diproses satu per satu.
create function private.lock_room(p_code text)
returns public.rooms language plpgsql set search_path = '' as $$
declare
  uid uuid := private.require_user();
  r public.rooms;
begin
  select * into r from public.rooms where code = upper(btrim(p_code)) for update;
  if r.id is null or not exists (
    select 1 from public.room_players where room_id = r.id and user_id = uid
  ) then
    raise exception 'Kamu tidak ada di room ini.';
  end if;
  return r;
end $$;

create function private.bump(p_room uuid)
returns void language sql set search_path = '' as $$
  update public.rooms set version = version + 1 where id = p_room;
$$;

create function private.shuffle(p_cards text[])
returns text[] language sql volatile set search_path = '' as $$
  select coalesce(array_agg(c order by gen_random_uuid()), '{}') from unnest(p_cards) as c;
$$;

-- 96 kartu
create function private.new_deck()
returns text[] language sql set search_path = '' as $$
  select array_agg(card) from (
    select s || ':' || k || ':' || n as card
    from unnest(array['s','o','d','p']) s,
         unnest(array['1','2','3','4','5','6','7','8','tidur','putar','tambah']) k,
         generate_series(1, 2) n
    union all
    select 'x:' || k || ':' || n
    from unnest(array['pelangi','ciprat']) k, generate_series(1, 4) n
  ) d;
$$;

create function private.nick(p_room uuid, p_user uuid)
returns text language sql stable set search_path = '' as $$
  select nickname from public.room_players where room_id = p_room and user_id = p_user;
$$;

-- Pemain ke-p_steps setelah p_from menurut kursi dan arah.
create function private.next_player(p_room uuid, p_from uuid, p_direction int, p_steps int)
returns uuid language plpgsql stable set search_path = '' as $$
declare
  ids uuid[];
  total int;
  idx int;
begin
  select array_agg(p.user_id order by p.seat) into ids
  from public.room_players p
  join private.hands h on h.room_id = p.room_id and h.user_id = p.user_id
  where p.room_id = p_room;
  total := cardinality(ids);
  idx := array_position(ids, p_from) - 1;
  return ids[(((idx + p_direction * p_steps) % total) + total) % total + 1];
end $$;

-- Ambil kartu. Bila tumpukan habis, buangan (kecuali kartu teratas) dikocok ulang.
create function private.draw(p_room uuid, p_user uuid, p_count int)
returns text language plpgsql set search_path = '' as $$
declare
  g private.games;
  card text;
begin
  for i in 1..p_count loop
    select * into g from private.games where room_id = p_room;
    if cardinality(g.draw_pile) = 0 then
      exit when cardinality(g.discard) <= 1;
      g.draw_pile := private.shuffle(g.discard[1 : cardinality(g.discard) - 1]);
      g.discard := array[g.discard[cardinality(g.discard)]];
    end if;
    card := g.draw_pile[1];
    update private.games
       set draw_pile = g.draw_pile[2 : cardinality(g.draw_pile)],
           discard = g.discard,
           called = array_remove(called, p_user)
     where room_id = p_room;
    update private.hands set cards = cards || card
     where room_id = p_room and user_id = p_user;
  end loop;
  return card;
end $$;

create function private.finish(p_room uuid, p_winner uuid)
returns void language plpgsql set search_path = '' as $$
begin
  update private.games
     set winner = p_winner, turn_user = null, drawn_card = null,
         log = private.nick(p_room, p_winner) || ' menang!'
   where room_id = p_room;
  update public.rooms set status = 'finished' where id = p_room;
  update public.room_players set is_ready = false where room_id = p_room;
end $$;

create function private.require_turn(p_room public.rooms)
returns private.games language plpgsql set search_path = '' as $$
declare g private.games;
begin
  select * into g from private.games where room_id = p_room.id;
  if p_room.status <> 'playing' then raise exception 'Permainan tidak sedang berjalan.'; end if;
  if g.turn_user is distinct from auth.uid() then raise exception 'Belum giliranmu.'; end if;
  return g;
end $$;

create function private.remove_player(p_room uuid, p_user uuid)
returns void language plpgsql set search_path = '' as $$
declare
  r public.rooms;
  g private.games;
  held text[];
  remaining int;
begin
  select * into r from public.rooms where id = p_room;
  select * into g from private.games where room_id = p_room;
  select cards into held from private.hands where room_id = p_room and user_id = p_user;

  if r.status = 'playing' and held is not null then
    if g.turn_user = p_user then
      update private.games
         set turn_user = private.next_player(p_room, p_user, g.direction, 1), drawn_card = null
       where room_id = p_room;
    end if;
    -- kartunya kembali ke tumpukan ambil
    update private.games
       set draw_pile = private.shuffle(draw_pile || held),
           called = array_remove(called, p_user),
           log = private.nick(p_room, p_user) || ' keluar dari permainan.'
     where room_id = p_room;
  end if;

  delete from public.room_players where room_id = p_room and user_id = p_user;

  if not exists (select 1 from public.room_players where room_id = p_room) then
    delete from public.rooms where id = p_room;
    return;
  end if;

  if r.host_id = p_user then
    update public.rooms set host_id = (
      select user_id from public.room_players where room_id = p_room order by seat limit 1
    ) where id = p_room;
  end if;

  if r.status = 'playing' then
    select count(*) into remaining from private.hands where room_id = p_room;
    if remaining = 1 then
      perform private.finish(p_room, (select user_id from private.hands where room_id = p_room));
    end if;
  end if;

  perform private.bump(p_room);
end $$;

-- ---------------------------------------------------------------- lobby

create function public.create_room(p_nickname text, p_game text default 'kartu-jeli')
returns text language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_user();
  name text := private.clean_nickname(p_nickname);
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  new_code text;
  new_id uuid;
begin
  if p_game <> 'kartu-jeli' then raise exception 'Game ini belum tersedia.'; end if;

  -- bersihkan room yang ditinggalkan
  delete from public.rooms where updated_at < now() - interval '24 hours';

  if (select count(*) from public.rooms where host_id = uid) >= 5 then
    raise exception 'Terlalu banyak room aktif. Keluar dari room lama dulu.';
  end if;

  loop
    select string_agg(substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1), '')
      into new_code from generate_series(1, 6);
    insert into public.rooms (code, game_id, host_id)
    values (new_code, p_game, uid)
    on conflict (code) do nothing
    returning id into new_id;
    exit when new_id is not null;
  end loop;

  insert into public.room_players (room_id, user_id, nickname, seat)
  values (new_id, uid, name, 0);
  return new_code;
end $$;

create function public.join_room(p_code text, p_nickname text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_user();
  name text := private.clean_nickname(p_nickname);
  r public.rooms;
  free_seat int;
begin
  select * into r from public.rooms where code = upper(btrim(p_code)) for update;
  if r.id is null then raise exception 'Room dengan kode itu tidak ditemukan.'; end if;

  -- sudah anggota: ini reconnect
  if exists (select 1 from public.room_players where room_id = r.id and user_id = uid) then
    return r.code;
  end if;

  if r.status = 'playing' then raise exception 'Permainan sudah dimulai.'; end if;
  if (select count(*) from public.room_players where room_id = r.id) >= r.max_players then
    raise exception 'Room sudah penuh.';
  end if;

  select min(s) into free_seat from generate_series(0, 9) s
  where s not in (select seat from public.room_players where room_id = r.id);

  insert into public.room_players (room_id, user_id, nickname, seat)
  values (r.id, uid, name, free_seat);
  perform private.bump(r.id);
  return r.code;
end $$;

-- Satu-satunya jalur baca. Sekaligus heartbeat untuk status online.
create function public.get_room(p_code text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_user();
  r public.rooms;
  g private.games;
  result jsonb;
begin
  select * into r from public.rooms where code = upper(btrim(p_code)) for share;
  if r.id is null then return jsonb_build_object('exists', false, 'member', false); end if;

  update public.room_players set last_seen_at = now() where room_id = r.id and user_id = uid;
  if not found then
    return jsonb_build_object('exists', true, 'member', false, 'status', r.status);
  end if;

  select jsonb_build_object(
    'exists', true,
    'member', true,
    'you', uid,
    'room', jsonb_build_object(
      'id', r.id, 'code', r.code, 'status', r.status, 'hostId', r.host_id,
      'gameId', r.game_id, 'maxPlayers', r.max_players),
    'players', (
      select jsonb_agg(jsonb_build_object(
        'id', p.user_id,
        'nickname', p.nickname,
        'seat', p.seat,
        'ready', p.is_ready,
        'online', p.last_seen_at > now() - interval '45 seconds',
        'cardCount', cardinality(h.cards),
        'called', coalesce(p.user_id = any (gm.called), false)
      ) order by p.seat)
      from public.room_players p
      left join private.hands h on h.room_id = p.room_id and h.user_id = p.user_id
      left join private.games gm on gm.room_id = p.room_id
      where p.room_id = r.id)
  ) into result;

  select * into g from private.games where room_id = r.id;
  if g.room_id is null or r.status = 'lobby' then
    return result || jsonb_build_object('game', null);
  end if;

  return result || jsonb_build_object('game', jsonb_build_object(
    'top', g.discard[cardinality(g.discard)],
    'suit', g.suit,
    'turn', g.turn_user,
    'direction', g.direction,
    'drawCount', cardinality(g.draw_pile),
    'drawnCard', case when g.turn_user = uid then g.drawn_card end,
    'winner', g.winner,
    'round', g.round,
    'log', g.log,
    'hand', coalesce(
      (select to_jsonb(cards) from private.hands where room_id = r.id and user_id = uid),
      '[]'::jsonb)
  ));
end $$;

create function public.set_ready(p_code text, p_ready boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare r public.rooms := private.lock_room(p_code);
begin
  if r.status = 'playing' then raise exception 'Permainan sedang berjalan.'; end if;
  update public.room_players set is_ready = p_ready where room_id = r.id and user_id = auth.uid();
  perform private.bump(r.id);
end $$;

-- Dipakai untuk mulai pertama kali dan rematch.
create function public.start_game(p_code text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  r public.rooms := private.lock_room(p_code);
  deck text[];
  top_card text;
  top_index int;
  player record;
  total int;
  next_round int;
  first_user uuid;
begin
  if r.host_id <> auth.uid() then raise exception 'Hanya host yang bisa memulai.'; end if;
  if r.status = 'playing' then raise exception 'Permainan sudah berjalan.'; end if;

  select count(*) into total from public.room_players where room_id = r.id;
  if total < 2 then raise exception 'Butuh minimal 2 pemain.'; end if;
  if exists (
    select 1 from public.room_players
    where room_id = r.id and user_id <> r.host_id and not is_ready
  ) then
    raise exception 'Semua pemain harus siap dulu.';
  end if;

  select coalesce(max(round), 0) + 1 into next_round from private.games where room_id = r.id;
  delete from private.games where room_id = r.id;
  delete from private.hands where room_id = r.id;

  deck := private.shuffle(private.new_deck());
  for player in select user_id from public.room_players where room_id = r.id order by seat loop
    insert into private.hands (room_id, user_id, cards) values (r.id, player.user_id, deck[1 : 6]);
    deck := deck[7 : cardinality(deck)];
  end loop;

  -- kartu pembuka selalu kartu angka
  select i into top_index from generate_subscripts(deck, 1) i
  where split_part(deck[i], ':', 2) in ('1','2','3','4','5','6','7','8')
  order by i limit 1;
  top_card := deck[top_index];
  deck := deck[1 : top_index - 1] || deck[top_index + 1 : cardinality(deck)];

  -- giliran pertama bergeser tiap ronde
  select user_id into first_user from public.room_players
  where room_id = r.id order by seat offset ((next_round - 1) % total) limit 1;

  insert into private.games (room_id, draw_pile, discard, suit, turn_user, round, log)
  values (r.id, deck, array[top_card], split_part(top_card, ':', 1), first_user, next_round,
          'Ronde ' || next_round || ' dimulai.');

  update public.rooms set status = 'playing' where id = r.id;
  perform private.bump(r.id);
end $$;

-- ---------------------------------------------------------------- permainan

-- p_cards: 1 kartu, atau 2 kartu angka kembar identik.
create function public.play_cards(p_code text, p_cards text[], p_suit text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  r public.rooms := private.lock_room(p_code);
  g private.games := private.require_turn(r);
  held text[];
  card text;
  card_suit text;
  kind text;
  top_card text;
  victim uuid;
  other record;
  steps int := 1;
  new_direction int;
  message text;
  total int;
begin
  if p_cards is null or cardinality(p_cards) not between 1 and 2 then
    raise exception 'Pilih satu kartu, atau sepasang kartu kembar.';
  end if;

  select cards into held from private.hands where room_id = r.id and user_id = uid;
  card := p_cards[1];
  if not (held @> p_cards) then raise exception 'Kartu itu tidak ada di tanganmu.'; end if;

  card_suit := split_part(card, ':', 1);
  kind := split_part(card, ':', 2);

  if cardinality(p_cards) = 2 then
    if p_cards[2] = card
       or split_part(p_cards[2], ':', 1) <> card_suit
       or split_part(p_cards[2], ':', 2) <> kind
       or kind not in ('1','2','3','4','5','6','7','8') then
      raise exception 'Hanya kartu angka kembar (rasa dan angka sama) yang bisa dimainkan berdua.';
    end if;
  end if;

  if g.drawn_card is not null and not (g.drawn_card = any (p_cards)) then
    raise exception 'Setelah mengambil, hanya kartu itu yang boleh dimainkan.';
  end if;

  top_card := g.discard[cardinality(g.discard)];
  if not (
    card_suit = 'x'
    or card_suit = g.suit
    or (split_part(top_card, ':', 1) <> 'x' and kind = split_part(top_card, ':', 2))
  ) then
    raise exception 'Kartu itu tidak cocok.';
  end if;

  if card_suit = 'x' and (p_suit is null or p_suit not in ('s','o','d','p')) then
    raise exception 'Pilih rasa dulu.';
  end if;

  foreach card in array p_cards loop
    held := array_remove(held, card);
  end loop;
  update private.hands set cards = held where room_id = r.id and user_id = uid;
  update private.games
     set discard = discard || p_cards,
         suit = case when card_suit = 'x' then p_suit else card_suit end,
         drawn_card = null
   where room_id = r.id;

  if cardinality(held) <> 1 then
    update private.games set called = array_remove(called, uid) where room_id = r.id;
  end if;

  if cardinality(held) = 0 then
    perform private.finish(r.id, uid);
    perform private.bump(r.id);
    return;
  end if;

  select count(*) into total from private.hands where room_id = r.id;
  new_direction := g.direction;
  message := private.nick(r.id, uid) || ' membuang '
             || case when cardinality(p_cards) = 2 then 'sepasang kartu kembar.' else 'satu kartu.' end;

  if kind = 'tidur' then
    victim := private.next_player(r.id, uid, new_direction, 1);
    steps := 2;
    message := private.nick(r.id, victim) || ' tertidur dan dilewati.';
  elsif kind = 'putar' then
    new_direction := -new_direction;
    -- berdua: putar berarti main lagi
    if total = 2 then steps := 2; end if;
    message := 'Arah giliran berbalik.';
  elsif kind = 'tambah' then
    victim := private.next_player(r.id, uid, new_direction, 1);
    perform private.draw(r.id, victim, 2);
    steps := 2;
    message := private.nick(r.id, victim) || ' mengambil 2 kartu.';
  elsif kind = 'ciprat' then
    for other in select user_id from private.hands where room_id = r.id and user_id <> uid loop
      perform private.draw(r.id, other.user_id, 1);
    end loop;
    message := private.nick(r.id, uid) || ' menciprat semua orang: ambil 1 kartu!';
  elsif kind = 'pelangi' then
    message := private.nick(r.id, uid) || ' mengganti rasa.';
  end if;

  update private.games
     set direction = new_direction,
         turn_user = private.next_player(r.id, uid, new_direction, steps),
         log = message
   where room_id = r.id;
  perform private.bump(r.id);
end $$;

create function public.draw_card(p_code text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  r public.rooms := private.lock_room(p_code);
  g private.games := private.require_turn(r);
  card text;
begin
  if g.drawn_card is not null then raise exception 'Kamu sudah mengambil kartu.'; end if;
  card := private.draw(r.id, uid, 1);
  if card is null then
    -- tidak ada kartu tersisa sama sekali: lewati giliran
    update private.games
       set turn_user = private.next_player(r.id, uid, g.direction, 1),
           log = 'Tumpukan kosong, giliran dilewati.'
     where room_id = r.id;
  else
    update private.games
       set drawn_card = card, log = private.nick(r.id, uid) || ' mengambil kartu.'
     where room_id = r.id;
  end if;
  perform private.bump(r.id);
end $$;

create function public.pass_turn(p_code text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  r public.rooms := private.lock_room(p_code);
  g private.games := private.require_turn(r);
begin
  if g.drawn_card is null then raise exception 'Ambil kartu dulu sebelum lewat.'; end if;
  update private.games
     set drawn_card = null,
         turn_user = private.next_player(r.id, uid, g.direction, 1),
         log = private.nick(r.id, uid) || ' lewat.'
   where room_id = r.id;
  perform private.bump(r.id);
end $$;

-- Teriak "Tipis!" saat kartu tinggal 1 (atau 2 pada giliran sendiri).
create function public.call_jeli(p_code text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  r public.rooms := private.lock_room(p_code);
  g private.games;
  held int;
begin
  select * into g from private.games where room_id = r.id;
  select cardinality(cards) into held from private.hands where room_id = r.id and user_id = uid;
  if r.status <> 'playing' or held is null
     or not (held = 1 or (held = 2 and g.turn_user = uid)) then
    raise exception 'Belum waktunya teriak Tipis.';
  end if;
  update private.games
     set called = array_append(array_remove(called, uid), uid),
         log = private.nick(r.id, uid) || ' teriak TIPIS!'
   where room_id = r.id;
  perform private.bump(r.id);
end $$;

create function public.catch_jeli(p_code text, p_target uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  r public.rooms := private.lock_room(p_code);
  g private.games;
  held int;
begin
  select * into g from private.games where room_id = r.id;
  select cardinality(cards) into held from private.hands where room_id = r.id and user_id = p_target;
  if r.status <> 'playing' or p_target = auth.uid() or held is distinct from 1
     or p_target = any (g.called) then
    raise exception 'Terlambat, tidak bisa ditangkap.';
  end if;
  perform private.draw(r.id, p_target, 2);
  update private.games
     set log = private.nick(r.id, p_target) || ' lupa teriak Tipis: ambil 2 kartu.'
   where room_id = r.id;
  perform private.bump(r.id);
end $$;

-- Pemain yang giliran tapi terputus lebih dari 45 detik boleh dilewati.
create function public.skip_offline(p_code text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  r public.rooms := private.lock_room(p_code);
  g private.games;
begin
  select * into g from private.games where room_id = r.id;
  if r.status <> 'playing' or exists (
    select 1 from public.room_players
    where room_id = r.id and user_id = g.turn_user
      and last_seen_at > now() - interval '45 seconds'
  ) then
    raise exception 'Pemain itu masih terhubung.';
  end if;
  if g.drawn_card is null then perform private.draw(r.id, g.turn_user, 1); end if;
  update private.games
     set drawn_card = null,
         turn_user = private.next_player(r.id, g.turn_user, g.direction, 1),
         log = private.nick(r.id, g.turn_user) || ' terputus, giliran dilewati.'
   where room_id = r.id;
  perform private.bump(r.id);
end $$;

-- ---------------------------------------------------------------- kontrol room

create function public.leave_room(p_code text)
returns void language plpgsql security definer set search_path = '' as $$
declare r public.rooms := private.lock_room(p_code);
begin
  perform private.remove_player(r.id, auth.uid());
end $$;

create function public.kick_player(p_code text, p_target uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare r public.rooms := private.lock_room(p_code);
begin
  if r.host_id <> auth.uid() then raise exception 'Hanya host yang bisa mengeluarkan pemain.'; end if;
  if p_target = auth.uid() then raise exception 'Tidak bisa mengeluarkan diri sendiri.'; end if;
  if not exists (select 1 from public.room_players where room_id = r.id and user_id = p_target) then
    raise exception 'Pemain tidak ditemukan.';
  end if;
  perform private.remove_player(r.id, p_target);
end $$;

create function public.claim_host(p_code text)
returns void language plpgsql security definer set search_path = '' as $$
declare r public.rooms := private.lock_room(p_code);
begin
  if exists (
    select 1 from public.room_players
    where room_id = r.id and user_id = r.host_id
      and last_seen_at > now() - interval '45 seconds'
  ) then
    raise exception 'Host masih terhubung.';
  end if;
  update public.rooms set host_id = auth.uid() where id = r.id;
  perform private.bump(r.id);
end $$;

create function public.back_to_lobby(p_code text)
returns void language plpgsql security definer set search_path = '' as $$
declare r public.rooms := private.lock_room(p_code);
begin
  if r.host_id <> auth.uid() then raise exception 'Hanya host yang bisa menghentikan permainan.'; end if;
  update public.rooms set status = 'lobby' where id = r.id;
  update public.room_players set is_ready = false where room_id = r.id;
  perform private.bump(r.id);
end $$;

-- ---------------------------------------------------------------- hak akses

revoke all on all functions in schema private from public, anon, authenticated;
-- dipakai oleh policy RLS
grant execute on function private.is_room_member(uuid) to authenticated;

do $$
declare fn text;
begin
  foreach fn in array array[
    'create_room(text, text)', 'join_room(text, text)', 'get_room(text)',
    'set_ready(text, boolean)', 'start_game(text)', 'play_cards(text, text[], text)',
    'draw_card(text)', 'pass_turn(text)', 'call_jeli(text)', 'catch_jeli(text, uuid)',
    'skip_offline(text)', 'leave_room(text)', 'kick_player(text, uuid)',
    'claim_host(text)', 'back_to_lobby(text)'
  ] loop
    execute 'revoke all on function public.' || fn || ' from public, anon';
    execute 'grant execute on function public.' || fn || ' to authenticated';
  end loop;

  -- sinyal realtime: klien cukup memantau perubahan rooms.version
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.rooms;
  end if;
end $$;

commit;
