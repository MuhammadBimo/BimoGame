# Akun user & admin

- **Lawan komputer**: tanpa akun.
- **Main online** (buat room & gabung room, FlippyCards maupun Chess): **wajib akun**. Tamu ditanya "Sudah punya akun?" → Masuk, atau "Belum?" → Daftar dulu, lalu dikembalikan ke halaman asalnya (`?lanjut=`).
  Dijaga juga di server: trigger di `public.room_players` menolak tamu (migration `20261209000000_room_wajib_akun.sql`). Pemain yang sudah duduk di room sebelum aturan ini tidak terpengaruh.
- Halaman: `/masuk` (masuk + lupa password), `/daftar`, `/reset-password`, `/akun`, `/admin`.
- Peran admin disimpan di server (`private.user_roles`). Semua aksi admin (`admin_overview`, `admin_close_room`, `admin_set_role`) memeriksa `private.is_admin()` di server; tampilan web hanya kenyamanan.
- Migration: `supabase/migrations/20261208000000_akun_admin.sql` (hanya menambah).

## Setup sekali di Supabase

1. **Jalankan migration** `20261208000000_akun_admin.sql` lalu `20261209000000_room_wajib_akun.sql` di SQL Editor (berurutan).
   Lalu di Authentication > Sign In / Providers > Email: pastikan **Allow new users to sign up** menyala dan **Confirm email dimatikan** (sementara, supaya daftar langsung jadi tanpa SMTP).
2. **Buat akun dummy**: Authentication > Users > Add user > Create new user.
   - `admin@gamabonte.test` dan `user@gamabonte.test`, password bebas (min. 8 karakter).
   - Centang **Auto Confirm User** (email palsu tidak bisa menerima email konfirmasi).
   - Jangan daftarkan email palsu lewat web: Supabase akan mencoba mengirim email ke alamat yang tidak ada.
3. **Jadikan admin pertama** (SQL Editor):

   ```sql
   insert into private.user_roles (user_id, role)
   select id, 'admin' from auth.users where email = 'admin@gamabonte.test'
   on conflict (user_id) do nothing;
   ```

   Admin berikutnya bisa diberi peran dari halaman `/admin`.
4. **Link reset password**: Authentication > URL Configuration.
   - Site URL: `https://muhammadbimogame.vercel.app`
   - Redirect URLs: `https://muhammadbimogame.vercel.app/reset-password` dan `http://localhost:5173/reset-password`

## Lupa password

`/masuk` > **Lupa password?** mengirim email berisi link ke `/reset-password`, lalu pemain membuat password baru.

- Akun dummy (`@gamabonte.test`) tidak bisa menerima email, jadi uji lupa password memakai akun dengan email asli.
- Pengirim email bawaan Supabase hanya mengirim ke email anggota tim project Supabase dan dibatasi beberapa email per jam. Untuk pemain umum, pasang SMTP sendiri (mis. Resend / Brevo) di Authentication > Emails > SMTP Settings.

## Pindah ke email asli

Buat akun dengan email sendiri (langkah 2, tanpa perlu dummy), jalankan langkah 3 dengan email itu, lalu hapus akun dummy di Authentication > Users bila sudah tidak dipakai.
