-- Main online wajib akun: tamu (login anonim) tidak bisa membuat atau bergabung ke room.
-- Lawan komputer tidak memakai server, jadi tetap bisa tanpa akun.
-- Jalankan SEKALI lewat Supabase Dashboard > SQL Editor. Hanya MENAMBAH (fungsi + trigger).
--
-- Semua jalur buat/gabung room (create_room, join_room, chess_create, chess_join) memasukkan baris ke
-- public.room_players, jadi satu trigger di sana menjaga semuanya. Pemain yang SUDAH duduk di room
-- tidak terpengaruh (trigger hanya untuk INSERT).

begin;

create or replace function private.require_account_for_room()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from auth.users u
    where u.id = new.user_id and not coalesce(u.is_anonymous, false)
  ) then
    raise exception 'Masuk atau daftar akun dulu untuk main online.';
  end if;
  return new;
end;
$$;

revoke all on function private.require_account_for_room() from public, anon, authenticated;

drop trigger if exists room_players_require_account on public.room_players;
create trigger room_players_require_account
  before insert on public.room_players
  for each row execute function private.require_account_for_room();

commit;
