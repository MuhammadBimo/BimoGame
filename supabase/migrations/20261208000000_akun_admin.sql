-- GamabonteGame (kode: BimoGame): akun email + peran admin.
-- Jalankan SEKALI lewat Supabase Dashboard > SQL Editor. Hanya MENAMBAH; tidak mengubah/menghapus tabel lama.
--
-- Prinsip:
--   - Peran disimpan di server (private.user_roles), tidak pernah dipercaya dari browser.
--   - Tabel peran tidak bisa dibaca/ditulis langsung oleh klien; semua lewat fungsi yang memeriksa is_admin().
--   - Admin PERTAMA ditetapkan pemilik lewat SQL Editor (lihat docs/AKUN.md), bukan dari web.

begin;

create table if not exists private.user_roles (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  role       text not null check (role in ('admin')),
  granted_by uuid references auth.users (id) on delete set null,
  granted_at timestamptz not null default now()
);

alter table private.user_roles enable row level security; -- tanpa policy: klien tidak bisa apa-apa
revoke all on private.user_roles from public, anon, authenticated;

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from private.user_roles r
    where r.user_id = (select auth.uid()) and r.role = 'admin'
  );
$$;

create or replace function private.require_admin()
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'Khusus admin.';
  end if;
end;
$$;

revoke all on function private.is_admin() from public;
revoke all on function private.require_admin() from public;
grant execute on function private.is_admin() to authenticated;
grant execute on function private.require_admin() to authenticated;

-- Info akun sendiri (peran). Email & status tamu sudah ada di sesi Supabase klien.
create or replace function public.my_account()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object('id', (select auth.uid()), 'isAdmin', private.is_admin());
$$;

-- Ringkasan untuk halaman admin: jumlah akun, room aktif, dan daftar akun terdaftar (bukan tamu).
create or replace function public.admin_overview()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  result jsonb;
begin
  perform private.require_admin();
  select jsonb_build_object(
    'serverNow', now(),
    'users', (
      select jsonb_build_object(
        'guests', count(*) filter (where u.is_anonymous),
        'registered', count(*) filter (where not u.is_anonymous)
      )
      from auth.users u
    ),
    'rooms', coalesce((
      select jsonb_agg(x order by x->>'updatedAt' desc)
      from (
        select jsonb_build_object(
          'code', r.code,
          'game', r.game_id,
          'status', r.status,
          'players', (select count(*) from public.room_players p where p.room_id = r.id),
          'host', (select p.nickname from public.room_players p where p.room_id = r.id and p.user_id = r.host_id),
          'createdAt', r.created_at,
          'updatedAt', r.updated_at
        ) as x
        from public.rooms r
        order by r.updated_at desc
        limit 200
      ) rows
    ), '[]'::jsonb),
    'accounts', coalesce((
      select jsonb_agg(x order by x->>'createdAt')
      from (
        select jsonb_build_object(
          'id', u.id,
          'email', u.email,
          'isAdmin', exists (select 1 from private.user_roles r where r.user_id = u.id and r.role = 'admin'),
          'isYou', u.id = (select auth.uid()),
          'createdAt', u.created_at,
          'lastSignInAt', u.last_sign_in_at
        ) as x
        from auth.users u
        where not u.is_anonymous
        order by u.created_at
        limit 200
      ) rows
    ), '[]'::jsonb)
  ) into result;
  return result;
end;
$$;

-- Tutup (hapus) room yang macet. Data permainan ikut terhapus lewat ON DELETE CASCADE.
create or replace function public.admin_close_room(p_code text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  delete from public.rooms where code = upper(btrim(p_code));
  if not found then
    raise exception 'Room tidak ditemukan.';
  end if;
end;
$$;

-- Beri / cabut peran admin untuk akun terdaftar (bukan tamu).
create or replace function public.admin_set_role(p_user uuid, p_admin boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  if not exists (select 1 from auth.users u where u.id = p_user and not u.is_anonymous) then
    raise exception 'Akun tidak ditemukan.';
  end if;
  if p_admin then
    insert into private.user_roles (user_id, role, granted_by)
    values (p_user, 'admin', (select auth.uid()))
    on conflict (user_id) do nothing;
  else
    -- jangan sampai tidak ada admin sama sekali / mengunci diri sendiri
    if p_user = (select auth.uid()) then
      raise exception 'Tidak bisa mencabut peran admin milikmu sendiri.';
    end if;
    delete from private.user_roles where user_id = p_user;
  end if;
end;
$$;

revoke all on function public.my_account() from public, anon;
revoke all on function public.admin_overview() from public, anon;
revoke all on function public.admin_close_room(text) from public, anon;
revoke all on function public.admin_set_role(uuid, boolean) from public, anon;
grant execute on function public.my_account() to authenticated;
grant execute on function public.admin_overview() to authenticated;
grant execute on function public.admin_close_room(text) to authenticated;
grant execute on function public.admin_set_role(uuid, boolean) to authenticated;

commit;
