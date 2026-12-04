-- BimoGame: Chess online (room 2 pemain).
-- Jalankan SEKALI di SQL Editor, setelah 20261206000000_arena_undian.sql.
--
-- Migration ini HANYA MENAMBAH: tabel private.chess_games dan fungsi chess_* / cg_*.
-- Tabel, kolom, dan fungsi FlippyCards tidak diubah.
--
-- Semua langkah diperiksa di server dengan aturan catur lengkap (fungsi private.cg_*),
-- meniru chess.js di klien: langkah legal, skak, skakmat, pat, rokade, en passant, promosi,
-- bahan tidak cukup, pengulangan tiga kali, aturan 50 langkah, dan jam catur.
--
-- Papan: teks 64 karakter, indeks 0 = a8 ... 63 = h1. '.' = kosong,
-- huruf besar = putih (PNBRQK), huruf kecil = hitam.
-- Langkah disimpan sebagai UCI: e2e4, e7e8q (promosi), e1g1 (rokade).

begin;

-- ---------------------------------------------------------------- skema

create table private.chess_games (
  room_id      uuid primary key references public.rooms (id) on delete cascade,
  time_id      text not null default 'rapid' check (time_id in ('casual', 'rapid', 'blitz', 'bullet')),
  host_color   text not null default 'w' check (host_color in ('w', 'b', 'r')),
  white        uuid,
  black        uuid,
  board        text not null default 'rnbqkbnrpppppppp................................PPPPPPPPRNBQKBNR'
               check (char_length(board) = 64),
  turn         text not null default 'w' check (turn in ('w', 'b')),
  castling     text not null default 'KQkq',
  ep           smallint not null default -1,
  halfmove     int not null default 0,
  moves        text[] not null default '{}',
  positions    text[] not null default '{}',
  white_ms     bigint not null default 0,
  black_ms     bigint not null default 0,
  turn_started timestamptz, -- null: jam belum/tidak berjalan
  result       text check (result in ('w', 'b', 'draw')),
  reason       text,
  draw_offer   text check (draw_offer in ('w', 'b')),
  round        int not null default 0
);

alter table private.chess_games enable row level security;
revoke all on private.chess_games from public, anon, authenticated;

-- ---------------------------------------------------------------- aturan catur

create function private.cg_time(p_id text, out base_s int, out inc_s int)
language sql immutable set search_path = '' as $$
  select case p_id when 'rapid' then 600 when 'blitz' then 180 when 'bullet' then 60 else 0 end,
         case p_id when 'rapid' then 5 when 'blitz' then 2 else 0 end;
$$;

create function private.cg_color(p text)
returns text language sql immutable set search_path = '' as $$
  select case when p = '.' then null when p = upper(p) then 'w' else 'b' end;
$$;

create function private.cg_name(i int)
returns text language sql immutable set search_path = '' as $$
  select chr(97 + i % 8) || (8 - i / 8)::text;
$$;

create function private.cg_index(p_name text)
returns int language sql immutable set search_path = '' as $$
  select (8 - substr(p_name, 2, 1)::int) * 8 + (ascii(substr(p_name, 1, 1)) - 97);
$$;

-- Apakah petak sq diserang oleh warna by_color?
create function private.cg_attacked(b text, sq int, by_color text)
returns boolean language plpgsql immutable set search_path = '' as $$
declare
  r int := sq / 8;
  f int := sq % 8;
  knights constant int[] := array[-2,-1, -2,1, -1,-2, -1,2, 1,-2, 1,2, 2,-1, 2,1];
  kings constant int[] := array[-1,-1, -1,0, -1,1, 0,-1, 0,1, 1,-1, 1,0, 1,1];
  dirs constant int[] := array[-1,-1, -1,1, 1,-1, 1,1, -1,0, 1,0, 0,-1, 0,1];
  pawn text; knight text; bishop text; rook text; queen text; king text;
  pr int; rr int; ff int; i int; p text;
begin
  if by_color = 'w' then
    pawn := 'P'; knight := 'N'; bishop := 'B'; rook := 'R'; queen := 'Q'; king := 'K'; pr := r + 1;
  else
    pawn := 'p'; knight := 'n'; bishop := 'b'; rook := 'r'; queen := 'q'; king := 'k'; pr := r - 1;
  end if;

  if pr between 0 and 7 then
    if f > 0 and substr(b, pr * 8 + f, 1) = pawn then return true; end if;
    if f < 7 and substr(b, pr * 8 + f + 2, 1) = pawn then return true; end if;
  end if;

  for i in 0..7 loop
    rr := r + knights[i * 2 + 1]; ff := f + knights[i * 2 + 2];
    if rr between 0 and 7 and ff between 0 and 7 and substr(b, rr * 8 + ff + 1, 1) = knight then return true; end if;
    rr := r + kings[i * 2 + 1]; ff := f + kings[i * 2 + 2];
    if rr between 0 and 7 and ff between 0 and 7 and substr(b, rr * 8 + ff + 1, 1) = king then return true; end if;
  end loop;

  for i in 0..7 loop
    rr := r; ff := f;
    loop
      rr := rr + dirs[i * 2 + 1]; ff := ff + dirs[i * 2 + 2];
      exit when rr not between 0 and 7 or ff not between 0 and 7;
      p := substr(b, rr * 8 + ff + 1, 1);
      if p = queen or (i < 4 and p = bishop) or (i >= 4 and p = rook) then return true; end if;
      exit when p <> '.';
    end loop;
  end loop;
  return false;
end $$;

-- Papan setelah langkah (tanpa memeriksa legalitas).
create function private.cg_after(b text, fr int, t int, promo text, ep int)
returns text language plpgsql immutable set search_path = '' as $$
declare
  p text := substr(b, fr + 1, 1);
  kind text := lower(p);
begin
  -- en passant: pion lawan di sebelah dimakan
  if kind = 'p' and t = ep and fr % 8 <> t % 8 and substr(b, t + 1, 1) = '.' then
    b := overlay(b placing '.' from (fr / 8) * 8 + t % 8 + 1 for 1);
  end if;
  -- rokade: benteng ikut pindah
  if kind = 'k' and abs(t - fr) = 2 then
    if t = 62 then b := overlay(overlay(b placing '.' from 64 for 1) placing 'R' from 62 for 1);
    elsif t = 58 then b := overlay(overlay(b placing '.' from 57 for 1) placing 'R' from 60 for 1);
    elsif t = 6 then b := overlay(overlay(b placing '.' from 8 for 1) placing 'r' from 6 for 1);
    elsif t = 2 then b := overlay(overlay(b placing '.' from 1 for 1) placing 'r' from 4 for 1);
    end if;
  end if;
  -- promosi
  if kind = 'p' and t / 8 in (0, 7) then
    p := coalesce(nullif(promo, ''), 'q');
    p := case when substr(b, fr + 1, 1) = 'P' then upper(p) else lower(p) end;
  end if;
  b := overlay(b placing '.' from fr + 1 for 1);
  return overlay(b placing p from t + 1 for 1);
end $$;

-- Semua langkah legal (UCI) untuk side.
create function private.cg_moves(b text, side text, castling text, ep int)
returns setof text language plpgsql immutable set search_path = '' as $$
declare
  knights constant int[] := array[-2,-1, -2,1, -1,-2, -1,2, 1,-2, 1,2, 2,-1, 2,1];
  kings constant int[] := array[-1,-1, -1,0, -1,1, 0,-1, 0,1, 1,-1, 1,0, 1,1];
  dirs constant int[] := array[-1,-1, -1,1, 1,-1, 1,1, -1,0, 1,0, 0,-1, 0,1];
  enemy text := case when side = 'w' then 'b' else 'w' end;
  own_king text := case when side = 'w' then 'K' else 'k' end;
  froms int[] := '{}';
  tos int[] := '{}';
  i int; j int; r int; f int; rr int; ff int; t int; step int; d int; first_dir int; last_dir int;
  p text; kind text; target text; nb text; ksq int; promo text;
begin
  for i in 0..63 loop
    p := substr(b, i + 1, 1);
    continue when p = '.' or private.cg_color(p) <> side;
    r := i / 8; f := i % 8; kind := lower(p);

    if kind = 'p' then
      step := case when side = 'w' then -1 else 1 end;
      rr := r + step;
      if rr between 0 and 7 then
        t := rr * 8 + f;
        if substr(b, t + 1, 1) = '.' then
          froms := froms || i; tos := tos || t;
          if r = (case when side = 'w' then 6 else 1 end) and substr(b, t + step * 8 + 1, 1) = '.' then
            froms := froms || i; tos := tos || (t + step * 8);
          end if;
        end if;
        for d in -1..1 by 2 loop
          ff := f + d;
          continue when ff not between 0 and 7;
          t := rr * 8 + ff;
          if private.cg_color(substr(b, t + 1, 1)) = enemy or t = ep then
            froms := froms || i; tos := tos || t;
          end if;
        end loop;
      end if;

    elsif kind in ('n', 'k') then
      for j in 0..7 loop
        if kind = 'n' then rr := r + knights[j * 2 + 1]; ff := f + knights[j * 2 + 2];
        else rr := r + kings[j * 2 + 1]; ff := f + kings[j * 2 + 2]; end if;
        continue when rr not between 0 and 7 or ff not between 0 and 7;
        t := rr * 8 + ff;
        if coalesce(private.cg_color(substr(b, t + 1, 1)), '') <> side then
          froms := froms || i; tos := tos || t;
        end if;
      end loop;

    else
      first_dir := case kind when 'r' then 4 else 0 end;
      last_dir := case kind when 'b' then 3 else 7 end;
      for j in first_dir..last_dir loop
        rr := r; ff := f;
        loop
          rr := rr + dirs[j * 2 + 1]; ff := ff + dirs[j * 2 + 2];
          exit when rr not between 0 and 7 or ff not between 0 and 7;
          t := rr * 8 + ff;
          target := substr(b, t + 1, 1);
          exit when private.cg_color(target) = side;
          froms := froms || i; tos := tos || t;
          exit when target <> '.';
        end loop;
      end loop;
    end if;
  end loop;

  -- rokade: raja tidak sedang diskak dan tidak melewati petak yang diserang
  if side = 'w' and substr(b, 61, 1) = 'K' and not private.cg_attacked(b, 60, 'b') then
    if strpos(castling, 'K') > 0 and substr(b, 64, 1) = 'R' and substr(b, 62, 2) = '..'
       and not private.cg_attacked(b, 61, 'b') and not private.cg_attacked(b, 62, 'b') then
      froms := froms || 60; tos := tos || 62;
    end if;
    if strpos(castling, 'Q') > 0 and substr(b, 57, 1) = 'R' and substr(b, 58, 3) = '...'
       and not private.cg_attacked(b, 59, 'b') and not private.cg_attacked(b, 58, 'b') then
      froms := froms || 60; tos := tos || 58;
    end if;
  elsif side = 'b' and substr(b, 5, 1) = 'k' and not private.cg_attacked(b, 4, 'w') then
    if strpos(castling, 'k') > 0 and substr(b, 8, 1) = 'r' and substr(b, 6, 2) = '..'
       and not private.cg_attacked(b, 5, 'w') and not private.cg_attacked(b, 6, 'w') then
      froms := froms || 4; tos := tos || 6;
    end if;
    if strpos(castling, 'q') > 0 and substr(b, 1, 1) = 'r' and substr(b, 2, 3) = '...'
       and not private.cg_attacked(b, 3, 'w') and not private.cg_attacked(b, 2, 'w') then
      froms := froms || 4; tos := tos || 2;
    end if;
  end if;

  -- buang langkah yang membuat raja sendiri terkena skak
  for j in 1..coalesce(array_length(froms, 1), 0) loop
    nb := private.cg_after(b, froms[j], tos[j], 'q', ep);
    ksq := strpos(nb, own_king) - 1;
    continue when private.cg_attacked(nb, ksq, enemy);
    if lower(substr(b, froms[j] + 1, 1)) = 'p' and tos[j] / 8 in (0, 7) then
      foreach promo in array array['q', 'r', 'b', 'n'] loop
        return next private.cg_name(froms[j]) || private.cg_name(tos[j]) || promo;
      end loop;
    else
      return next private.cg_name(froms[j]) || private.cg_name(tos[j]);
    end if;
  end loop;
end $$;

-- Sama dengan chess.js isInsufficientMaterial().
create function private.cg_insufficient(b text)
returns boolean language plpgsql immutable set search_path = '' as $$
declare
  n int := 0; bishops int := 0; knights int := 0; dark int := 0; i int; p text;
begin
  for i in 0..63 loop
    p := lower(substr(b, i + 1, 1));
    continue when p = '.';
    n := n + 1;
    if p = 'b' then bishops := bishops + 1; dark := dark + (i / 8 + i % 8) % 2;
    elsif p = 'n' then knights := knights + 1; end if;
  end loop;
  return n = 2
      or (n = 3 and (bishops = 1 or knights = 1))
      or (bishops > 0 and n = bishops + 2 and (dark = 0 or dark = bishops));
end $$;

-- Waktu habis: kalah, kecuali lawan tidak punya bahan untuk skakmat (sama dengan rules.js timeoutResult).
create function private.cg_timeout_result(b text, flagged text)
returns text language plpgsql immutable set search_path = '' as $$
declare
  winner text := case when flagged = 'w' then 'b' else 'w' end;
  left_pieces text := '';
  i int; p text;
begin
  for i in 0..63 loop
    p := substr(b, i + 1, 1);
    if p <> '.' and private.cg_color(p) = winner and lower(p) <> 'k' then left_pieces := left_pieces || lower(p); end if;
  end loop;
  if left_pieces = '' or left_pieces in ('n', 'b') then return 'draw'; end if;
  return winner;
end $$;

create function private.cg_key(b text, side text, castling text, ep int)
returns text language sql immutable set search_path = '' as $$
  select b || ' ' || side || ' ' || coalesce(nullif(castling, ''), '-') || ' ' || ep;
$$;

-- ---------------------------------------------------------------- pembantu permainan

create function private.chess_color(g private.chess_games, p_user uuid)
returns text language sql immutable set search_path = '' as $$
  select case when p_user = g.white then 'w' when p_user = g.black then 'b' end;
$$;

-- Sisa waktu pemain yang sedang jalan (ms), dihitung dari jam server.
create function private.chess_left(g private.chess_games)
returns bigint language sql stable set search_path = '' as $$
  select (case when g.turn = 'w' then g.white_ms else g.black_ms end)
       - coalesce((extract(epoch from (now() - g.turn_started)) * 1000)::bigint, 0);
$$;

create function private.chess_finish(p_room uuid, p_result text, p_reason text)
returns void language plpgsql set search_path = '' as $$
declare g private.chess_games;
begin
  select * into g from private.chess_games where room_id = p_room for update;
  if g.turn_started is not null and (private.cg_time(g.time_id)).base_s > 0 then
    if g.turn = 'w' then g.white_ms := greatest(0, private.chess_left(g));
    else g.black_ms := greatest(0, private.chess_left(g)); end if;
  end if;
  update private.chess_games
     set result = p_result, reason = p_reason, draw_offer = null, turn_started = null,
         white_ms = g.white_ms, black_ms = g.black_ms
   where room_id = p_room;
  update public.rooms set status = 'finished' where id = p_room;
  perform private.bump(p_room);
end $$;

-- Baris permainan untuk room chess yang sudah dikunci (private.lock_room).
create function private.chess_row(r public.rooms)
returns private.chess_games language plpgsql set search_path = '' as $$
declare g private.chess_games;
begin
  if r.game_id <> 'chess' then raise exception 'Ini bukan room Chess.'; end if;
  select * into g from private.chess_games where room_id = r.id for update;
  return g;
end $$;

create function private.chess_require_play(r public.rooms, me text)
returns void language plpgsql set search_path = '' as $$
begin
  if r.status <> 'playing' then raise exception 'Permainan tidak sedang berjalan.'; end if;
  if me is null then raise exception 'Kamu bukan pemain di permainan ini.'; end if;
end $$;

-- ---------------------------------------------------------------- lobby

create function public.chess_create(p_nickname text, p_time text default 'rapid', p_color text default 'w')
returns text language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_user();
  name text := private.clean_nickname(p_nickname);
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  new_code text;
  new_id uuid;
begin
  if p_time not in ('casual', 'rapid', 'blitz', 'bullet') then raise exception 'Pilihan waktu tidak tersedia.'; end if;
  if p_color not in ('w', 'b', 'r') then raise exception 'Pilihan warna tidak tersedia.'; end if;

  delete from public.rooms where updated_at < now() - interval '24 hours';
  if (select count(*) from public.rooms where host_id = uid) >= 5 then
    raise exception 'Terlalu banyak room aktif. Keluar dari room lama dulu.';
  end if;

  loop
    select string_agg(substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1), '')
      into new_code from generate_series(1, 6);
    insert into public.rooms (code, game_id, host_id, max_players)
    values (new_code, 'chess', uid, 2)
    on conflict (code) do nothing
    returning id into new_id;
    exit when new_id is not null;
  end loop;

  insert into public.room_players (room_id, user_id, nickname, seat) values (new_id, uid, name, 0);
  insert into private.chess_games (room_id, time_id, host_color) values (new_id, p_time, p_color);
  return new_code;
end $$;

create function public.chess_join(p_code text, p_nickname text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_user();
  name text := private.clean_nickname(p_nickname);
  r public.rooms;
begin
  select * into r from public.rooms where code = upper(btrim(p_code)) for update;
  if r.id is null then raise exception 'Room dengan kode itu tidak ditemukan.'; end if;
  if r.game_id <> 'chess' then raise exception 'Kode itu milik room FlippyCards, bukan Chess.'; end if;

  if exists (select 1 from public.room_players where room_id = r.id and user_id = uid) then
    return r.code; -- sudah anggota: reconnect
  end if;
  if r.status = 'playing' then raise exception 'Permainan sudah dimulai.'; end if;
  if (select count(*) from public.room_players where room_id = r.id) >= 2 then
    raise exception 'Room sudah penuh.';
  end if;

  insert into public.room_players (room_id, user_id, nickname, seat)
  values (r.id, uid, name, (select min(s) from generate_series(0, 1) s
                            where s not in (select seat from public.room_players where room_id = r.id)));
  perform private.bump(r.id);
  return r.code;
end $$;

create function public.chess_settings(p_code text, p_time text, p_color text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  r public.rooms := private.lock_room(p_code);
  g private.chess_games := private.chess_row(r);
  me text := private.chess_color(g, auth.uid());
begin
  if r.host_id <> auth.uid() then raise exception 'Hanya host yang bisa mengatur permainan.'; end if;
  if r.status = 'playing' then raise exception 'Permainan sedang berjalan.'; end if;
  if p_time not in ('casual', 'rapid', 'blitz', 'bullet') then raise exception 'Pilihan waktu tidak tersedia.'; end if;
  if p_color not in ('w', 'b', 'r') then raise exception 'Pilihan warna tidak tersedia.'; end if;
  update private.chess_games set time_id = p_time, host_color = p_color where room_id = r.id;
  perform private.bump(r.id);
end $$;

-- Mulai (host). Permainan ulang: warna ditukar bila pemainnya masih sama.
create function public.chess_start(p_code text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  r public.rooms := private.lock_room(p_code);
  g private.chess_games := private.chess_row(r);
  me text := private.chess_color(g, auth.uid());
  host uuid;
  guest uuid;
  w uuid;
  b uuid;
  base_ms bigint;
  start_board constant text := 'rnbqkbnrpppppppp................................PPPPPPPPRNBQKBNR';
begin
  if r.host_id <> auth.uid() then raise exception 'Hanya host yang bisa memulai.'; end if;
  if r.status = 'playing' then raise exception 'Permainan sudah berjalan.'; end if;
  if (select count(*) from public.room_players where room_id = r.id) < 2 then
    raise exception 'Tunggu lawan bergabung dulu.';
  end if;

  host := r.host_id;
  select user_id into guest from public.room_players where room_id = r.id and user_id <> host limit 1;

  if g.round > 0 and host in (g.white, g.black) and guest in (g.white, g.black) then
    w := g.black; b := g.white;
  elsif g.host_color = 'w' or (g.host_color = 'r' and random() < 0.5) then
    w := host; b := guest;
  else
    w := guest; b := host;
  end if;

  base_ms := (private.cg_time(g.time_id)).base_s * 1000;
  update private.chess_games
     set white = w, black = b, board = start_board, turn = 'w', castling = 'KQkq', ep = -1, halfmove = 0,
         moves = '{}', positions = array[private.cg_key(start_board, 'w', 'KQkq', -1)],
         white_ms = base_ms, black_ms = base_ms, turn_started = null,
         result = null, reason = null, draw_offer = null, round = round + 1
   where room_id = r.id;
  update public.rooms set status = 'playing' where id = r.id;
  perform private.bump(r.id);
end $$;

-- ---------------------------------------------------------------- permainan

-- p_ply: jumlah langkah yang dilihat klien; mencegah langkah ganda/kedaluwarsa.
-- Hasil: 'ok' atau 'timeout' (waktumu sudah habis sebelum melangkah).
create function public.chess_move(p_code text, p_move text, p_ply int)
returns text language plpgsql security definer set search_path = '' as $$
declare
  r public.rooms := private.lock_room(p_code);
  g private.chess_games := private.chess_row(r);
  me text := private.chess_color(g, auth.uid());
  inc_ms bigint;
  timed boolean;
  fr int; t int; promo text; piece text; captured text;
  nb text; nturn text; ncastling text; nep int := -1; nhalf int; key text;
  legal_count int; in_check boolean; left_ms bigint;
begin
  perform private.chess_require_play(r, me);
  if g.turn <> me then raise exception 'Bukan giliranmu.'; end if;
  if cardinality(g.moves) <> p_ply then raise exception 'Posisi sudah berubah. Papan dimuat ulang.'; end if;
  if p_move !~ '^[a-h][1-8][a-h][1-8][qrbn]?$' then raise exception 'Langkah tidak sah.'; end if;
  if not exists (select 1 from private.cg_moves(g.board, g.turn, g.castling, g.ep) m where m = p_move) then
    raise exception 'Langkah tidak sah.';
  end if;

  timed := (private.cg_time(g.time_id)).base_s > 0;
  inc_ms := (private.cg_time(g.time_id)).inc_s * 1000;
  if timed and g.turn_started is not null then
    left_ms := private.chess_left(g);
    if left_ms <= 0 then
      perform private.chess_finish(r.id, private.cg_timeout_result(g.board, g.turn), 'timeout');
      return 'timeout';
    end if;
    if g.turn = 'w' then g.white_ms := left_ms + inc_ms; else g.black_ms := left_ms + inc_ms; end if;
  end if;

  fr := private.cg_index(substr(p_move, 1, 2));
  t := private.cg_index(substr(p_move, 3, 2));
  promo := substr(p_move, 5, 1);
  piece := substr(g.board, fr + 1, 1);
  captured := substr(g.board, t + 1, 1);
  nb := private.cg_after(g.board, fr, t, promo, g.ep);
  nturn := case when g.turn = 'w' then 'b' else 'w' end;

  ncastling := g.castling;
  if piece = 'K' then ncastling := replace(replace(ncastling, 'K', ''), 'Q', ''); end if;
  if piece = 'k' then ncastling := replace(replace(ncastling, 'k', ''), 'q', ''); end if;
  if 63 in (fr, t) then ncastling := replace(ncastling, 'K', ''); end if;
  if 56 in (fr, t) then ncastling := replace(ncastling, 'Q', ''); end if;
  if 7 in (fr, t) then ncastling := replace(ncastling, 'k', ''); end if;
  if 0 in (fr, t) then ncastling := replace(ncastling, 'q', ''); end if;

  -- en passant hanya dicatat bila ada pion lawan di sebelahnya (sama dengan chess.js)
  if lower(piece) = 'p' and abs(t - fr) = 16 and (
       (t % 8 > 0 and substr(nb, t, 1) = case when nturn = 'w' then 'P' else 'p' end)
    or (t % 8 < 7 and substr(nb, t + 2, 1) = case when nturn = 'w' then 'P' else 'p' end)) then
    nep := (fr + t) / 2;
  end if;

  nhalf := case when lower(piece) = 'p' or captured <> '.' then 0 else g.halfmove + 1 end;
  key := private.cg_key(nb, nturn, ncastling, nep);

  update private.chess_games
     set board = nb, turn = nturn, castling = ncastling, ep = nep, halfmove = nhalf,
         moves = moves || p_move, positions = positions || key,
         white_ms = g.white_ms, black_ms = g.black_ms,
         turn_started = case when timed then now() end,
         draw_offer = null
   where room_id = r.id
  returning * into g;

  select count(*) into legal_count from private.cg_moves(nb, nturn, ncastling, nep);
  in_check := private.cg_attacked(nb, strpos(nb, case when nturn = 'w' then 'K' else 'k' end) - 1, me);

  if legal_count = 0 and in_check then perform private.chess_finish(r.id, me, 'checkmate');
  elsif legal_count = 0 then perform private.chess_finish(r.id, 'draw', 'stalemate');
  elsif private.cg_insufficient(nb) then perform private.chess_finish(r.id, 'draw', 'insufficient');
  elsif (select count(*) from unnest(g.positions) k where k = key) >= 3 then perform private.chess_finish(r.id, 'draw', 'repetition');
  elsif nhalf >= 100 then perform private.chess_finish(r.id, 'draw', 'fifty');
  else perform private.bump(r.id);
  end if;
  return 'ok';
end $$;

create function public.chess_resign(p_code text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  r public.rooms := private.lock_room(p_code);
  g private.chess_games := private.chess_row(r);
  me text := private.chess_color(g, auth.uid());
begin
  perform private.chess_require_play(r, me);
  perform private.chess_finish(r.id, case when me = 'w' then 'b' else 'w' end, 'resign');
end $$;

-- Tawarkan remis; bila lawan sudah menawarkan, ini berarti menerima.
create function public.chess_offer_draw(p_code text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  r public.rooms := private.lock_room(p_code);
  g private.chess_games := private.chess_row(r);
  me text := private.chess_color(g, auth.uid());
begin
  perform private.chess_require_play(r, me);
  if g.draw_offer is not null and g.draw_offer <> me then
    perform private.chess_finish(r.id, 'draw', 'agreement');
    return;
  end if;
  if cardinality(g.moves) < 2 then raise exception 'Remis bisa ditawarkan setelah langkah pertama.'; end if;
  update private.chess_games set draw_offer = me where room_id = r.id;
  perform private.bump(r.id);
end $$;

create function public.chess_answer_draw(p_code text, p_accept boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare
  r public.rooms := private.lock_room(p_code);
  g private.chess_games := private.chess_row(r);
  me text := private.chess_color(g, auth.uid());
begin
  perform private.chess_require_play(r, me);
  if g.draw_offer is null or g.draw_offer = me then raise exception 'Tidak ada tawaran remis.'; end if;
  if p_accept then
    perform private.chess_finish(r.id, 'draw', 'agreement');
  else
    update private.chess_games set draw_offer = null where room_id = r.id;
    perform private.bump(r.id);
  end if;
end $$;

-- Dipanggil klien saat jam menunjukkan 0; server memeriksa jamnya sendiri.
create function public.chess_claim_timeout(p_code text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  r public.rooms := private.lock_room(p_code);
  g private.chess_games := private.chess_row(r);
  me text := private.chess_color(g, auth.uid());
begin
  if r.status <> 'playing' or g.turn_started is null or (private.cg_time(g.time_id)).base_s = 0 then
    return false;
  end if;
  if private.chess_left(g) > 0 then return false; end if;
  perform private.chess_finish(r.id, private.cg_timeout_result(g.board, g.turn), 'timeout');
  return true;
end $$;

-- Lawan terputus lebih dari 60 detik: pemain yang tersisa boleh mengklaim menang.
create function public.chess_claim_abandon(p_code text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  r public.rooms := private.lock_room(p_code);
  g private.chess_games := private.chess_row(r);
  me text := private.chess_color(g, auth.uid());
  rival uuid;
begin
  perform private.chess_require_play(r, me);
  rival := case when me = 'w' then g.black else g.white end;
  if exists (select 1 from public.room_players
             where room_id = r.id and user_id = rival and last_seen_at > now() - interval '60 seconds') then
    raise exception 'Lawan masih tersambung.';
  end if;
  perform private.chess_finish(r.id, me, 'abandon');
end $$;

-- Keluar room. Bila sedang bermain, lawan menang.
create function public.chess_leave(p_code text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  r public.rooms := private.lock_room(p_code);
  g private.chess_games := private.chess_row(r);
  me text := private.chess_color(g, auth.uid());
begin
  if r.status = 'playing' and me is not null then
    perform private.chess_finish(r.id, case when me = 'w' then 'b' else 'w' end, 'abandon');
  end if;
  perform private.remove_player(r.id, auth.uid());
end $$;

-- Satu-satunya jalur baca. Sekaligus heartbeat untuk status online.
create function public.chess_get(p_code text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_user();
  r public.rooms;
  g private.chess_games;
begin
  select * into r from public.rooms where code = upper(btrim(p_code)) for share;
  if r.id is null then return jsonb_build_object('exists', false, 'member', false); end if;
  if r.game_id <> 'chess' then
    return jsonb_build_object('exists', true, 'member', false, 'gameId', r.game_id, 'status', r.status);
  end if;

  update public.room_players set last_seen_at = now() where room_id = r.id and user_id = uid;
  if not found then
    return jsonb_build_object('exists', true, 'member', false, 'gameId', r.game_id, 'status', r.status,
      'full', (select count(*) from public.room_players where room_id = r.id) >= 2);
  end if;

  select * into g from private.chess_games where room_id = r.id;
  return jsonb_build_object(
    'exists', true,
    'member', true,
    'you', uid,
    'serverNow', now(),
    'room', jsonb_build_object('id', r.id, 'code', r.code, 'status', r.status, 'hostId', r.host_id, 'gameId', r.game_id),
    'players', (
      select jsonb_agg(jsonb_build_object(
        'id', p.user_id, 'nickname', p.nickname, 'seat', p.seat,
        'online', p.last_seen_at > now() - interval '45 seconds') order by p.seat)
      from public.room_players p where p.room_id = r.id),
    'game', jsonb_build_object(
      'time', g.time_id,
      'hostColor', g.host_color,
      'round', g.round,
      'white', g.white,
      'black', g.black,
      'moves', to_jsonb(g.moves),
      'turn', g.turn,
      'whiteMs', g.white_ms,
      'blackMs', g.black_ms,
      'turnStarted', g.turn_started,
      'result', g.result,
      'reason', g.reason,
      'drawOffer', g.draw_offer));
end $$;

-- ---------------------------------------------------------------- hak akses

revoke all on all functions in schema private from public, anon, authenticated;
grant execute on function private.is_room_member(uuid) to authenticated;

do $$
declare fn text;
begin
  foreach fn in array array[
    'chess_create(text, text, text)', 'chess_join(text, text)', 'chess_settings(text, text, text)',
    'chess_start(text)', 'chess_move(text, text, int)', 'chess_resign(text)', 'chess_offer_draw(text)',
    'chess_answer_draw(text, boolean)', 'chess_claim_timeout(text)', 'chess_claim_abandon(text)',
    'chess_leave(text)', 'chess_get(text)'
  ] loop
    execute 'revoke all on function public.' || fn || ' from public, anon';
    execute 'grant execute on function public.' || fn || ' to authenticated';
  end loop;
end $$;

commit;
