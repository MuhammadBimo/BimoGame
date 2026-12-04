-- BimoGame: FlippyCards online + timer giliran.
-- Jalankan SEKALI di SQL Editor, setelah dua migration sebelumnya.
--
-- Aturan sama dengan src/games/flippycards/engine.js. Bila aturan diubah, ubah keduanya.
-- Permainan prototipe lama yang masih tersimpan dihentikan dan roomnya kembali ke lobby.
--
-- Kode kartu: "<warna>:<jenis>:<salinan>"
--   warna : r, y, g, b, x (spesial)
--   jenis : 0..9, skip, reverse, draw2, shift, burst, swap

begin;

-- ---------------------------------------------------------------- skema

delete from private.games;
delete from private.hands;

alter table public.rooms drop constraint rooms_game_id_check;
update public.rooms set game_id = 'flippycards' where game_id = 'kartu-jeli';
alter table public.rooms
  add constraint rooms_game_id_check check (game_id in ('flippycards', 'chess', 'undercover')),
  add column turn_seconds smallint not null default 30 check (turn_seconds in (15, 30, 45, 60));
update public.rooms set status = 'lobby', version = version + 1 where status <> 'lobby';

alter table public.room_players add column look smallint not null default 0 check (look between 0 and 9);
update public.room_players set look = seat;

alter table private.games
  add column deadline   timestamptz,
  add column theme_seed int not null default 0,
  add column last_play  text[] not null default '{}',
  add column swap       jsonb,
  add column turns      int not null default 0,
  add column thrown     int not null default 0;

drop function public.play_cards(text, text[], text);
drop function public.call_jeli(text);
drop function public.catch_jeli(text, uuid);
drop function public.skip_offline(text);

-- ---------------------------------------------------------------- pembantu

-- karakter jelly: tiap pemain baru mendapat yang belum dipakai
create function private.assign_look()
returns trigger language plpgsql set search_path = '' as $$
begin
  select min(n) into new.look from generate_series(0, 9) n
  where n not in (select look from public.room_players where room_id = new.room_id);
  new.look := coalesce(new.look, new.seat);
  return new;
end $$;

create trigger room_players_look
  before insert on public.room_players
  for each row execute function private.assign_look();

-- 114 kartu
create or replace function private.new_deck()
returns text[] language sql set search_path = '' as $$
  select array_agg(card) from (
    select c || ':' || k || ':' || n as card
    from unnest(array['r','y','g','b']) c,
         unnest(array['0','1','2','3','4','5','6','7','8','9','skip','reverse','draw2']) k,
         generate_series(1, 2) n
    union all
    select 'x:' || k || ':' || n from unnest(array['shift','burst']) k, generate_series(1, 4) n
    union all
    select 'x:swap:' || n from generate_series(1, 2) n
  ) d;
$$;

create function private.playable(p_card text, p_top text, p_color text)
returns boolean language sql immutable set search_path = '' as $$
  select split_part(p_card, ':', 1) = 'x'
      or split_part(p_card, ':', 1) = p_color
      or (split_part(p_top, ':', 1) <> 'x' and split_part(p_card, ':', 2) = split_part(p_top, ':', 2));
$$;

-- Boleh teriak FLIP: tinggal 1, atau giliranmu dan bisa menyisakan paling banyak 1.
create function private.can_call(p_room uuid, p_user uuid)
returns boolean language plpgsql stable set search_path = '' as $$
declare
  g private.games;
  held text[];
begin
  select * into g from private.games where room_id = p_room;
  select cards into held from private.hands where room_id = p_room and user_id = p_user;
  if g.room_id is null or held is null or g.winner is not null or p_user = any (g.called) then
    return false;
  end if;
  if cardinality(held) = 1 then return true; end if;
  if g.turn_user is distinct from p_user then return false; end if;
  return exists (
    select 1 from unnest(held) c
    where split_part(c, ':', 2) <> 'swap'
      and private.playable(c, g.discard[cardinality(g.discard)], g.suit)
      and cardinality(held) - case
            when split_part(c, ':', 2) ~ '^[0-9]$'
              then (select count(*) from unnest(held) o where split_part(o, ':', 2) = split_part(c, ':', 2))
            else 1
          end <= 1
  );
end $$;

-- Pindah giliran dan mulai hitung mundur.
create function private.set_turn(p_room uuid, p_user uuid, p_extra int default 0)
returns void language sql set search_path = '' as $$
  update private.games g
     set turn_user = p_user,
         drawn_card = null,
         deadline = now() + make_interval(secs => r.turn_seconds + p_extra)
    from public.rooms r
   where g.room_id = p_room and r.id = p_room;
$$;

create or replace function private.finish(p_room uuid, p_winner uuid)
returns void language plpgsql set search_path = '' as $$
begin
  update private.games
     set winner = p_winner, turn_user = null, drawn_card = null, deadline = null,
         log = private.nick(p_room, p_winner) || ' menang!'
   where room_id = p_room;
  update public.rooms set status = 'finished' where id = p_room;
  update public.room_players set is_ready = false where room_id = p_room;
end $$;

create or replace function private.remove_player(p_room uuid, p_user uuid)
returns void language plpgsql set search_path = '' as $$
declare
  r public.rooms;
  g private.games;
  held text[];
begin
  select * into r from public.rooms where id = p_room;
  select * into g from private.games where room_id = p_room;
  select cards into held from private.hands where room_id = p_room and user_id = p_user;

  if r.status = 'playing' and held is not null then
    if g.turn_user = p_user then
      perform private.set_turn(p_room, private.next_player(p_room, p_user, g.direction, 1));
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

  if r.status = 'playing' and (select count(*) from private.hands where room_id = p_room) = 1 then
    perform private.finish(p_room, (select user_id from private.hands where room_id = p_room));
  end if;

  perform private.bump(p_room);
end $$;

-- ---------------------------------------------------------------- lobby

create or replace function public.create_room(p_nickname text, p_game text default 'flippycards')
returns text language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_user();
  name text := private.clean_nickname(p_nickname);
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  new_code text;
  new_id uuid;
begin
  if p_game <> 'flippycards' then raise exception 'Game ini belum tersedia.'; end if;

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

create function public.set_turn_seconds(p_code text, p_seconds int)
returns void language plpgsql security definer set search_path = '' as $$
declare r public.rooms := private.lock_room(p_code);
begin
  if r.host_id <> auth.uid() then raise exception 'Hanya host yang bisa mengatur timer.'; end if;
  if r.status = 'playing' then raise exception 'Permainan sedang berjalan.'; end if;
  if p_seconds not in (15, 30, 45, 60) then raise exception 'Durasi tidak tersedia.'; end if;
  update public.rooms set turn_seconds = p_seconds, version = version + 1 where id = r.id;
end $$;

create function public.set_look(p_code text, p_look int)
returns void language plpgsql security definer set search_path = '' as $$
declare r public.rooms := private.lock_room(p_code);
begin
  if r.status = 'playing' then raise exception 'Permainan sedang berjalan.'; end if;
  if p_look not between 0 and 9 then raise exception 'Karakter tidak tersedia.'; end if;
  if exists (
    select 1 from public.room_players
    where room_id = r.id and look = p_look and user_id <> auth.uid()
  ) then
    raise exception 'Karakter itu sudah dipakai.';
  end if;
  update public.room_players set look = p_look where room_id = r.id and user_id = auth.uid();
  perform private.bump(r.id);
end $$;

-- Mulai pertama kali (semua harus siap) atau rematch langsung oleh host.
create or replace function public.start_game(p_code text)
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
  if r.status = 'lobby' and exists (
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
    insert into private.hands (room_id, user_id, cards) values (r.id, player.user_id, deck[1 : 7]);
    deck := deck[8 : cardinality(deck)];
  end loop;

  select i into top_index from generate_subscripts(deck, 1) i
  where split_part(deck[i], ':', 2) ~ '^[0-9]$'
  order by i limit 1;
  top_card := deck[top_index];
  deck := deck[1 : top_index - 1] || deck[top_index + 1 : cardinality(deck)];

  select user_id into first_user from public.room_players
  where room_id = r.id order by seat offset ((next_round - 1) % total) limit 1;

  insert into private.games (room_id, draw_pile, discard, suit, turn_user, round, log, theme_seed, deadline)
  values (r.id, deck, array[top_card], split_part(top_card, ':', 1), first_user, next_round,
          'Ronde ' || next_round || ' dimulai.', floor(random() * 4)::int,
          -- tambahan 10 detik untuk animasi pembukaan
          now() + make_interval(secs => r.turn_seconds + 10));

  update public.rooms set status = 'playing' where id = r.id;
  perform private.bump(r.id);
end $$;

-- ---------------------------------------------------------------- permainan

create function public.play_cards(p_code text, p_cards text[], p_color text default null, p_target uuid default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  r public.rooms := private.lock_room(p_code);
  g private.games := private.require_turn(r);
  n int := coalesce(cardinality(p_cards), 0);
  held text[];
  theirs text[];
  last_card text;
  card_color text;
  kind text;
  card text;
  swapping boolean;
  victim uuid;
  leader record;
  leaders text;
  fewest int;
  steps int := 1;
  extra int := 0;
  new_direction int := g.direction;
  message text;
  total int;
begin
  if g.deadline is not null and now() > g.deadline + interval '2 seconds' then
    raise exception 'Waktu habis.';
  end if;
  if n < 1 then raise exception 'Pilih kartu dulu.'; end if;
  if (select count(distinct c) from unnest(p_cards) c) <> n then raise exception 'Kartu ganda.'; end if;

  select cards into held from private.hands where room_id = r.id and user_id = uid;
  if not (held @> p_cards) then raise exception 'Kartu itu tidak ada di tanganmu.'; end if;

  last_card := p_cards[n];
  card_color := split_part(last_card, ':', 1);
  kind := split_part(last_card, ':', 2);

  if n > 1 and (
    kind !~ '^[0-9]$'
    or exists (select 1 from unnest(p_cards) c where split_part(c, ':', 2) <> kind)
  ) then
    raise exception 'Combo hanya untuk angka yang sama.';
  end if;
  if g.drawn_card is not null and not (g.drawn_card = any (p_cards)) then
    raise exception 'Hanya kartu yang baru diambil yang boleh dimainkan.';
  end if;
  if not private.playable(last_card, g.discard[cardinality(g.discard)], g.suit) then
    raise exception 'Kartu itu tidak cocok.';
  end if;

  swapping := kind = 'swap';
  if card_color = 'x' and not swapping and (p_color is null or p_color not in ('r', 'y', 'g', 'b')) then
    raise exception 'Pilih warna dulu.';
  end if;
  if swapping and (p_target is null or p_target = uid or not exists (
    select 1 from private.hands where room_id = r.id and user_id = p_target
  )) then
    raise exception 'Pilih lawan dulu.';
  end if;

  foreach card in array p_cards loop
    held := array_remove(held, card);
  end loop;
  update private.hands set cards = held where room_id = r.id and user_id = uid;
  update private.games
     set discard = discard || p_cards,
         last_play = p_cards,
         suit = case when swapping then suit when card_color = 'x' then p_color else card_color end,
         drawn_card = null,
         thrown = thrown + n,
         turns = turns + 1,
         called = case when cardinality(held) = 1 then called else array_remove(called, uid) end
   where room_id = r.id;

  if cardinality(held) = 0 then
    perform private.finish(r.id, uid);
    perform private.bump(r.id);
    return;
  end if;

  select count(*) into total from private.hands where room_id = r.id;
  message := private.nick(r.id, uid)
             || case when n > 1 then ' combo ' || n || ' kartu!' else ' membuang satu kartu.' end;

  if kind = 'skip' then
    message := private.nick(r.id, private.next_player(r.id, uid, new_direction, 1)) || ' dilewati.';
    steps := 2;
  elsif kind = 'reverse' then
    new_direction := -new_direction;
    if total = 2 then steps := 2; end if;
    message := 'Arah giliran berbalik.';
  elsif kind = 'draw2' then
    victim := private.next_player(r.id, uid, new_direction, 1);
    perform private.draw(r.id, victim, 2);
    steps := 2;
    message := private.nick(r.id, victim) || ' mengambil 2 kartu.';
  elsif swapping then
    select cards into theirs from private.hands where room_id = r.id and user_id = p_target;
    update private.hands set cards = theirs where room_id = r.id and user_id = uid;
    update private.hands set cards = held where room_id = r.id and user_id = p_target;
    update private.games
       set called = array_remove(array_remove(called, uid), p_target),
           swap = jsonb_build_object('from', uid, 'to', p_target, 'id', turns)
     where room_id = r.id;
    perform private.draw(r.id, uid, 1);
    perform private.draw(r.id, p_target, 1);
    extra := 6; -- waktu untuk animasinya
    message := 'JELLY SWAP! ' || private.nick(r.id, uid) || ' menukar kartu dengan '
               || private.nick(r.id, p_target) || '.';
  elsif kind = 'shift' then
    message := private.nick(r.id, uid) || ' mengganti warna.';
  elsif kind = 'burst' then
    select min(cardinality(cards)) into fewest from private.hands where room_id = r.id and user_id <> uid;
    for leader in
      select h.user_id, p.nickname
      from private.hands h
      join public.room_players p on p.room_id = h.room_id and p.user_id = h.user_id
      where h.room_id = r.id and h.user_id <> uid and cardinality(h.cards) = fewest
      order by p.seat
    loop
      perform private.draw(r.id, leader.user_id, 2);
      leaders := concat_ws(', ', leaders, leader.nickname);
    end loop;
    message := 'Color Burst! ' || leaders || ' mengambil 2.';
  end if;

  update private.games set direction = new_direction, log = message where room_id = r.id;
  perform private.set_turn(r.id, private.next_player(r.id, uid, new_direction, steps), extra);
  perform private.bump(r.id);
end $$;

create or replace function public.draw_card(p_code text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  r public.rooms := private.lock_room(p_code);
  g private.games := private.require_turn(r);
  card text;
  now_state private.games;
begin
  if g.deadline is not null and now() > g.deadline + interval '2 seconds' then
    raise exception 'Waktu habis.';
  end if;
  if g.drawn_card is not null then raise exception 'Kamu sudah mengambil kartu.'; end if;
  card := private.draw(r.id, uid, 1);
  update private.games set turns = turns + 1 where room_id = r.id;
  select * into now_state from private.games where room_id = r.id;

  if card is not null and private.playable(card, now_state.discard[cardinality(now_state.discard)], now_state.suit) then
    update private.games
       set drawn_card = card, log = private.nick(r.id, uid) || ' mengambil kartu.'
     where room_id = r.id;
  else
    update private.games
       set log = private.nick(r.id, uid) || ' mengambil kartu dan lewat.'
     where room_id = r.id;
    perform private.set_turn(r.id, private.next_player(r.id, uid, g.direction, 1));
  end if;
  perform private.bump(r.id);
end $$;

create or replace function public.pass_turn(p_code text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  r public.rooms := private.lock_room(p_code);
  g private.games := private.require_turn(r);
begin
  if g.drawn_card is null then raise exception 'Ambil kartu dulu.'; end if;
  update private.games set log = private.nick(r.id, uid) || ' lewat.' where room_id = r.id;
  perform private.set_turn(r.id, private.next_player(r.id, uid, g.direction, 1));
  perform private.bump(r.id);
end $$;

-- Siapa pun di room boleh memanggil; server yang memutuskan waktunya sudah habis atau belum.
-- Tindakan otomatis: ambil 1 (bila belum mengambil), lalu giliran pindah.
create function public.timeout_turn(p_code text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  r public.rooms := private.lock_room(p_code);
  g private.games;
begin
  select * into g from private.games where room_id = r.id;
  if r.status <> 'playing' or g.deadline is null or now() < g.deadline then return; end if;
  if g.drawn_card is null then perform private.draw(r.id, g.turn_user, 1); end if;
  update private.games
     set turns = turns + 1,
         log = 'Waktu habis! Giliran ' || private.nick(r.id, g.turn_user) || ' lewat.'
   where room_id = r.id;
  perform private.set_turn(r.id, private.next_player(r.id, g.turn_user, g.direction, 1));
  perform private.bump(r.id);
end $$;

create function public.call_flip(p_code text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  r public.rooms := private.lock_room(p_code);
begin
  if r.status <> 'playing' or not private.can_call(r.id, uid) then
    raise exception 'Belum waktunya teriak FLIP.';
  end if;
  update private.games
     set called = array_append(called, uid), log = private.nick(r.id, uid) || ' teriak FLIP!'
   where room_id = r.id;
  perform private.bump(r.id);
end $$;

create function public.catch_flip(p_code text, p_target uuid)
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
    raise exception 'Terlambat.';
  end if;
  perform private.draw(r.id, p_target, 2);
  update private.games
     set log = private.nick(r.id, p_target) || ' lupa teriak FLIP: ambil 2.'
   where room_id = r.id;
  perform private.bump(r.id);
end $$;

-- ---------------------------------------------------------------- baca

create or replace function public.get_room(p_code text)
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
    'serverNow', now(),
    'room', jsonb_build_object(
      'id', r.id, 'code', r.code, 'status', r.status, 'hostId', r.host_id,
      'gameId', r.game_id, 'maxPlayers', r.max_players, 'turnSeconds', r.turn_seconds),
    'players', (
      select jsonb_agg(jsonb_build_object(
        'id', p.user_id,
        'nickname', p.nickname,
        'seat', p.seat,
        'look', p.look,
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

  return result || jsonb_build_object('canCall', private.can_call(r.id, uid), 'game', jsonb_build_object(
    'top', g.discard[cardinality(g.discard)],
    'color', g.suit,
    'turn', g.turn_user,
    'direction', g.direction,
    'drawCount', cardinality(g.draw_pile),
    'drawnCard', case when g.turn_user = uid then g.drawn_card end,
    'winner', g.winner,
    'round', g.round,
    'log', g.log,
    'lastPlay', to_jsonb(g.last_play),
    'swap', g.swap,
    'themeSeed', g.theme_seed,
    'turns', g.turns,
    'thrown', g.thrown,
    'deadline', g.deadline,
    'hand', coalesce(
      (select to_jsonb(cards) from private.hands where room_id = r.id and user_id = uid),
      '[]'::jsonb)
  ));
end $$;

-- ---------------------------------------------------------------- hak akses

revoke all on all functions in schema private from public, anon, authenticated;
grant execute on function private.is_room_member(uuid) to authenticated;

do $$
declare fn text;
begin
  foreach fn in array array[
    'create_room(text, text)', 'join_room(text, text)', 'get_room(text)',
    'set_ready(text, boolean)', 'set_turn_seconds(text, integer)', 'set_look(text, integer)',
    'start_game(text)', 'play_cards(text, text[], text, uuid)', 'draw_card(text)',
    'pass_turn(text)', 'timeout_turn(text)', 'call_flip(text)', 'catch_flip(text, uuid)',
    'leave_room(text)', 'kick_player(text, uuid)', 'claim_host(text)', 'back_to_lobby(text)'
  ] loop
    execute 'revoke all on function public.' || fn || ' from public, anon';
    execute 'grant execute on function public.' || fn || ' to authenticated';
  end loop;
end $$;

commit;
