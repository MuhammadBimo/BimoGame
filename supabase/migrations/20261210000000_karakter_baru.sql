-- Empat karakter jelly baru di FlippyCards: Tai (10), Bebek (11), Ayam (12), Jerapah (13).
-- Jalankan SEKALI lewat Supabase Dashboard > SQL Editor.
-- Tidak menghapus data: batas nomor karakter hanya dilonggarkan dari 0–9 menjadi 0–13.

begin;

-- batasan lama (0–9) diganti dengan yang lebih lebar; isi kolom tidak berubah
alter table public.room_players drop constraint if exists room_players_look_check;
alter table public.room_players add constraint room_players_look_check check (look between 0 and 13);

create or replace function public.set_look(p_code text, p_look int)
returns void language plpgsql security definer set search_path = '' as $$
declare r public.rooms := private.lock_room(p_code);
begin
  if r.status = 'playing' then raise exception 'Permainan sedang berjalan.'; end if;
  if p_look not between 0 and 13 then raise exception 'Karakter tidak tersedia.'; end if;
  if exists (
    select 1 from public.room_players
    where room_id = r.id and look = p_look and user_id <> auth.uid()
  ) then
    raise exception 'Karakter itu sudah dipakai.';
  end if;
  update public.room_players set look = p_look where room_id = r.id and user_id = auth.uid();
  perform private.bump(r.id);
end $$;

commit;
