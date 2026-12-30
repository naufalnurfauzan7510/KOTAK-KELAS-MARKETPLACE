# Cara online
1. supabase.com: New project. SQL Editor: tempel `supabase/schema.sql`, Run (sekali saja).
2. Authentication: biarkan "Confirm email" aktif; password minimal 8. Email bawaan Supabase sangat dibatasi, pasang SMTP sendiri sebelum dipakai banyak orang.
3. Upload branch ini ke GitHub, lalu vercel.com: Add New Project, Framework "Other".
4. Environment Variables: SUPABASE_URL dan SUPABASE_ANON_KEY (JANGAN service_role). Deploy.
5. Supabase, Authentication, URL Configuration: isi Site URL dengan alamat Vercel.
6. Setujui penjual: Table Editor, sellers, ubah `approved` jadi true (cek dulu orangnya).

Data lama di localStorage tidak ikut pindah.
