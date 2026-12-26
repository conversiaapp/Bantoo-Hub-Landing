# Bantoo Hub — Landing

Situs publik + area akun peserta untuk tiga kategori bisnis:

| Kategori | Halaman publik | Area peserta (login customer) |
| --- | --- | --- |
| Event | `/events`, `/events/:slug`, `/orders/:code`, `/lookup` | Tiket & pesanan |
| Kompetisi | `/competitions`, `/competitions/:slug`, `/registrations/:code` | Pendaftaran kompetisi |
| Edukasi | `/courses`, `/courses/:slug` | Kursus saya, jadwal kelas, tersimpan, ruang belajar `/learn/:courseId`, pembayaran `/learning/:number`, kuis `/quiz/:id` (+ `/study`, `/history`) |

Ditambah membership, FAQ, verifikasi sertifikat, profil, dan sesi perangkat.

- Satu akun untuk semua: siapa pun bisa login di sini (owner juga bisa jadi peserta
  di bisnis lain). Pengelola membuka dashboard lewat "Login pengelola"
  (`VITE_HUB_DASHBOARD_URL`).
- **Daftar bisnis** (`/daftar-bisnis`): buat akun owner + bisnis pertama (pilih tipe).
- **Pilih penyelenggara** (`/pilih-penyelenggara`): peserta yang terdaftar di lebih
  dari satu bisnis memilih setelah login; tab "Akun saya" mengikuti tipe bisnis dan
  daftar `/me/*` dikirim dengan `?business=<id>`.
- Kartu event/kompetisi/kursus menampilkan penyelenggara; kursus "khusus undangan"
  tidak tampil di katalog dan tidak bisa didaftar sendiri.
- Kuis: jawaban tersimpan setiap pindah soal (bisa dilanjutkan setelah refresh),
  timer mengikuti batas waktu dari server, kunci jawaban baru dikirim setelah
  submit (sesuai pengaturan kuis). Mode "Bank soal" menampilkan soal + pembahasan.

## Menjalankan

Dari root: `npm run dev` atau `npm run dev:landing` → `http://localhost:5180`.

| Variable | Fungsi |
| --- | --- |
| `VITE_HUB_API_BASE_URL` | Base URL Bantoo Hub API |
| `VITE_HUB_DASHBOARD_URL` | Halaman login dashboard pengelola |

Build: `npm run build` atau `npm run build:landing` dari root.