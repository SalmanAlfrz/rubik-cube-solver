# Rubik Cube Solver

Aplikasi web untuk menyelesaikan rubik, belajar caranya, dan mencoba pola.

**Coba langsung:** <https://rubik-cube-solver-three.vercel.app>

- **Solver** untuk 2x2, 3x3, 4x4, dan 5x5. Isi warna dengan mengetuk stiker atau lewat kamera, lalu ikuti langkahnya di rubik 3D.
- **Dua rumus untuk 3x3:** biasa, atau dengan M slice (lapis tengah) yang langkahnya sering lebih sedikit.
- **Belajar**: materi bertahap dengan peraga 3D. Progres tersimpan untuk pengguna yang masuk.
- **Pola**: galeri pola beserta cara membuatnya.
- **Timer**: latihan kecepatan dengan acakan otomatis, grafik, dan rekor.
- **Riwayat**: solusi dan waktu yang disimpan di akun.
- **Kelola**: admin menambah dan mengubah materi serta pola.
- **21 bahasa**: bahasa Indonesia dan 20 bahasa lain, dipilih lewat ikon bola dunia di kanan atas.

Semua fitur bisa dipakai tanpa akun. Akun hanya untuk menyimpan.

## Menjalankan di komputer sendiri

Butuh [Node.js](https://nodejs.org) 22.18 atau lebih baru.

```sh
npm run setup
npm run dev
```

Buka [localhost:3000](http://localhost:3000). Setup memasang paket, membuat kata sandi acak di `.env.local`, menyalakan PostgreSQL, membuat tabel, dan mengisi materi serta pola awal. Menjalankannya lagi tidak menghapus apa pun.

PostgreSQL berjalan di Docker kalau Docker terpasang. Kalau tidak, PostgreSQL portabel diunduh ke folder `.data/`. Punya server PostgreSQL sendiri? Isi `DATABASE_URL` di `.env.local` sebelum setup.

### Menjadi admin

Buat akun lewat aplikasinya dulu, lalu:

```sh
npm run role:set -- email-kamu@contoh.com admin
```

Menu Kelola muncul setelah halaman dimuat ulang.

## Menjalankan semuanya di Docker

```sh
docker compose --env-file .env.docker up -d --build
```

Isi `.env.docker` dan cara memperbaruinya ada di [docs/deployment.md](docs/deployment.md). Kamera di ponsel hanya diizinkan browser lewat https.

## Perintah

| Perintah                          | Gunanya                                                          |
| --------------------------------- | ---------------------------------------------------------------- |
| `npm run setup`                   | Menyiapkan semuanya di komputer baru                             |
| `npm run dev`                     | Menyalakan database dan aplikasi untuk pengembangan              |
| `npm run build` / `npm start`     | Membuat dan menjalankan versi produksi                           |
| `npm run check`                   | Lint, pemeriksaan tipe, dan tes                                  |
| `npm run test:e2e`                | Tes lewat browser; jalankan `npm run build` dulu                 |
| `npm run doctor`                  | Memeriksa pengaturan dan koneksi database                        |
| `npm run db:up` / `db:down`       | Menyalakan atau mematikan database; datanya tetap ada            |
| `npm run db:generate`             | Membuat migrasi setelah skema diubah                             |
| `npm run db:migrate`              | Menerapkan migrasi                                               |
| `npm run db:seed`                 | Menambah materi dan pola awal yang belum ada, tanpa mengubah isi |
| `npm run role:set -- email admin` | Memberi peran                                                    |
| `npm run db:studio`               | Melihat isi database                                             |

Tes memakai server PostgreSQL sementara, bukan database aplikasi. Tes browser perlu `npx playwright install chromium` satu kali.

## Isi proyek

Mulai dari [docs/architecture.md](docs/architecture.md) untuk susunan kode, cara kerja solver, dan cara menambah bahasa, dan [docs/backend.md](docs/backend.md) untuk daftar endpoint. Aplikasi ini dibangun di atas starter ngodingpakeai; lihat [LICENSE](LICENSE) dan [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## Kalau ada masalah

- **Database tidak tersambung:** jalankan `npm run doctor`, lalu ikuti sarannya.
- **Port 3000 terpakai:** `npm run dev` pindah sendiri ke port berikutnya, misalnya 3001. Buka alamat yang ditulisnya; tidak ada yang perlu diatur. Untuk `npm run start`, `BETTER_AUTH_URL` di `.env.local` harus sama persis dengan alamat yang dibuka, kalau tidak permintaan ditolak.
- **Kamera tidak muncul:** browser hanya mengizinkan kamera di localhost atau https. Mengisi warna manual selalu bisa.
