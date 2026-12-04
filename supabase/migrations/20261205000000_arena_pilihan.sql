-- BimoGame: pilihan arena FlippyCards dan batas jumlah pemain per room.
-- Jalankan SEKALI di SQL Editor, setelah migration sebelumnya. Hanya menambah; data lama tetap.

begin;

alter table public.rooms
  add column arena text not null default 'sakura'
    check (arena in ('sakura', 'frozen', 'neon', 'royal', 'tropical', 'haunted'));

-- Host memilih arena. 'random' diundi di server, jadi semua pemain mendapat arena yang sama.
create function public.set_arena(p_code text, p_arena text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  r public.rooms := private.lock_room(p_code);
  options constant text[] := array['sakura', 'frozen', 'neon', 'royal', 'tropical', 'haunted'];
  chosen text := p_arena;
begin
  if r.host_id <> auth.uid() then raise exception 'Hanya host yang bisa memilih arena.'; end if;
  if r.status = 'playing' then raise exception 'Permainan sedang berjalan.'; end if;
  if chosen = 'random' then
    chosen := options[1 + floor(random() * cardinality(options))::int];
  end if;
  if not (chosen = any (options)) then raise exception 'Arena tidak tersedia.'; end if;
  update public.rooms set arena = chosen, version = version + 1 where id = r.id;
  return chosen;
end $$;

create function public.set_max_players(p_code text, p_max int)
returns void language plpgsql security definer set search_path = '' as $$
declare r public.rooms := private.lock_room(p_code);
begin
  if r.host_id <> auth.uid() then raise exception 'Hanya host yang bisa mengatur jumlah pemain.'; end if;
  if r.status = 'playing' then raise exception 'Permainan sedang berjalan.'; end if;
  if p_max not between 2 and 10 then raise exception 'Jumlah pemain 2 sampai 10.'; end if;
  if p_max < (select count(*) from public.room_players where room_id = r.id) then
    raise exception 'Sudah ada lebih banyak pemain di room.';
  end if;
  update public.rooms set max_players = p_max, version = version + 1 where id = r.id;
end $$;

-- get_room sama seperti sebelumnya, ditambah 'arena'.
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
      'gameId', r.game_id, 'maxPlayers', r.max_players, 'turnSeconds', r.turn_seconds, 'arena', r.arena),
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

do $$
declare fn text;
begin
  foreach fn in array array['set_arena(text, text)', 'set_max_players(text, integer)', 'get_room(text)'] loop
    execute 'revoke all on function public.' || fn || ' from public, anon';
    execute 'grant execute on function public.' || fn || ' to authenticated';
  end loop;
end $$;

commit;
