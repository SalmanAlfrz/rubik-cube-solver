<!-- PRD versi 1 dari BikinPakeAI. File ini ditimpa oleh `npx @bikinpakeai/cli plan pull`: ubah PRD di BikinPakeAI, bukan di sini. -->

# PRD — Project Requirements Document

## 1. Overview

**Masalah yang diselesaikan**
Banyak orang ingin bisa menyelesaikan Rubik's Cube tapi terhambat tiga hal: (1) tidak tahu urutan langkahnya, (2) aplikasi pemindai kamera sering salah membaca warna karena pencahayaan, dan (3) materi belajar serta alat bermain kubus tersebar di banyak aplikasi/situs terpisah — biasanya hanya bisa diakses lewat aplikasi mobile.

**Tujuan utama aplikasi**
Membangun satu website Rubik's Cube yang lengkap dan ramah pemula, di mana pengguna bisa:

1. Memasukkan kondisi kubus dengan **memilih warna sendiri di tiap sisi** (cara paling andal, tanpa bergantung kamera), lalu langsung mendapat **langkah solusi bertahap** yang divisualkan dalam kubus 3D yang bisa diputar.
2. **Belajar menyelesaikan kubus dari nol** lewat ruang akademi/tutor di situs yang sama.
3. **Bermain dan bereksperimen** dengan pola-pola kustom kubus (custom cube pattern), seperti pada aplikasi mobile populer.

Perbedaan dengan situs sejenis: gabungan **solver 3D + input warna manual yang nyaman + akademi belajar + perpustakaan pola**, semuanya dalam satu web app yang bisa diakses dari desktop maupun ponsel.

**Strategi rilis**
Versi pertama sengaja dibuat fokus agar cepat jadi dan benar-benar berguna: **kubus 3x3, input warna manual, langkah solusi 3D, dan materi belajar dasar**. Fitur kamera, ukuran kubus lain, dan pola kustom menyusul di fase berikutnya (lihat bagian Core Features).

---

## 2. Requirements

### Persyaratan Fungsional

| Kode | Persyaratan |
|------|-------------|
| FR-01 | Pengguna dapat memilih warna untuk **setiap stiker** pada 6 sisi kubus 3x3 melalui palet 6 warna (putih, kuning, merah, oranye, biru, hijau). |
| FR-02 | Sistem **memvalidasi** kondisi kubus sebelum menghitung: 9 stiker per warna, warna tengah (center) tiap sisi dijadikan acuan tetap. |
| FR-03 | Jika kondisi kubus **mustahil diselesaikan** (misal tertukar satu pasang stiker), sistem memberi peringatan jelas dan menunjuk sisi mana yang perlu diperiksa ulang — bukan sekadar error. |
| FR-04 | Sistem menghasilkan **daftar langkah solusi** yang dapat diikuti pemula, ditampilkan sebagai teks notasi (mis. R, U', F2) **dan** animasi kubus 3D per langkah. |
| FR-05 | Pengguna bisa mengontrol pemutaran langkah: maju, mundur, ulang, atur kecepatan. |
| FR-06 | Tersedia **Akademi/Tutor**: materi belajar bertahap (pengenalan notasi, layer, metode pemula / beginner's method) yang bisa dibaca langsung dan dipraktikkan di kubus 3D. |
| FR-07 | Materi belajar memiliki penanda kemajuan (selesai/belum) untuk pengguna yang login. |
| FR-08 | Hasil solusi dapat disimpan sebagai riwayat (opsional, untuk pengguna login) sehingga bisa dibuka kembali. |
| FR-09 | *(Fase 2)* Pengguna dapat memindai sisi kubus dengan **kamera webcam**, dengan panduan pengambilan gambar dan **koreksi manual** bila warna terbaca salah. |
| FR-10 | *(Fase 2)* Tersedia **perpustakaan pola kustom kubus**: pengguna memilih pola, melihat pratinjau 3D, mendapatkan algoritma, dan bisa menerapkannya dari kondisi kubus selesai. |
| FR-11 | *(Fase 2–3)* Dukungan ukuran kubus selain 3x3 (2x2, lalu 4x4 dan seterusnya). |
| FR-12 | *(Fase 3)* Timer speedcubing 3D beserta riwayat waktu penyelesaian. |

### Persyaratan Non-Fungsional

1. **Akurasi**: solusi yang diberikan harus valid dan dapat diikuti hingga kubus selesai; panjang solusi 3x3 dijaga tetap pendek (target ≤ 20 gerakan).
2. **Kecepatan**: proses hitung solusi 3x3 selesai dalam hitungan detik (target < 2 detik pada server normal); tampilan 3D tetap mulus saat diputar.
3. **Kemudahan pemakaian**: alur isi-warna harus bisa dipahami tanpa tutorial, dan tampilan langkah mudah diikuti oleh orang yang belum tahu notasi kubus.
4. **Responsif**: nyaman dipakai di ponsel maupun desktop.
5. **Ramah aksesibilitas**: informasi tidak hanya bergantung pada warna (setiap warna punya label/nama).
6. **Bahasa**: antarmuka berbahasa Indonesia sebagai default.
7. **Konsistensi lingkungan**: seluruh aplikasi berjalan lewat Docker (app + database) agar deploy dan pengembangan seragam.
8. **Tidak ada fitur wajib yang bergantung pada kamera** — solver manual harus selalu berfungsi penuh.

### Batasan & Di Luar Cakupan Fase 1

- Stack teknologi dikunci (lihat bagian Tech Stack), tidak boleh diganti.
- Fase 1 **hanya** untuk kubus 3x3; kamera, pola kustom, ukuran lain, dan timer direncanakan di fase lanjutan.
- Tidak membangun fitur komunitas (komentar, unggah pola pengguna, turnamen) — di luar cakupan rencana ini.

---

## 3. Core Features

### Fase 1 — Rilis Pertama (Fokus: 3x3, input warna manual + belajar dasar)

1. **Input Warna Manual per Sisi**
   Antarmuka untuk mengisi 9 stiker pada masing-masing 6 sisi, dengan panduan urutan pengisian, palet 6 warna, dan penanda warna tengah sebagai acuan sehingga pengguna tidak bingung menentukan orientasi sisi.

2. **Validasi Kondisi Kubus**
   Pemeriksaan otomatis sebelum menghitung: jumlah 9 stiker per warna, warna center tetap, dan deteksi kondisi yang tidak mungkin diselesaikan, lengkap dengan petunjuk perbaikan.

3. **Tampilan Kubus 3D Interaktif**
   Kubus digambar di browser dan bisa diputar, dizoom, serta diperbesar — berfungsi sebagai "cermin" kondisi kubus asli di tangan pengguna.

4. **Solver 3x3 Langkah Bertahap**
   Menghasilkan daftar gerakan solusi yang terurut, dijaga tetap pendek, ditampilkan sebagai instruksi teks (notasi standar) sekaligus diilustrasikan pada kubus 3D.

5. **Pemutar Langkah (Step Player)**
   Kontrol maju/mundur, putar ulang, lompat ke langkah tertentu, dan atur kecepatan animasi agar pengguna bisa mengikuti dengan kubus fisiknya sendiri.

6. **Akademi / Tutor Belajar Kubus**
   Materi terstruktur untuk pemula: mengenal bagian kubus, notasi gerakan, konsep layer, hingga panduan metode pemula langkah demi langkah — bisa dibaca di situs dan langsung dipraktikkan pada kubus 3D.

7. **Kemajuan Belajar**
   Penanda materi yang sudah/belum diselesaikan bagi pengguna yang login (tanpa login pun semua materi tetap bisa dibaca).

8. **Riwayat Solusi (Pendukung)**
   Menyimpan kondisi kubus dan solusi yang pernah dicari agar bisa dibuka kembali, serta menjadi dasar fitur lanjutan (bagikan solusi, statistik).

### Fase 2 — Perluasan

9. **Pemindai Kamera 3x3**
   Ambil gambar tiap sisi dengan webcam, sistem mengenali warna, lalu **selalu menyediakan koreksi manual** per stiker sebagai pengaman dari kesalahan baca.

10. **Perpustakaan Pola Kustom Kubus**
    Koleksi pola (mis. pola checkerboard, titik, huruf) yang bisa dipilih, dilihat pratinjaunya sebagai kubus 3D, dan dilengkapi algoritma untuk membuat pola tersebut dari kondisi kubus selesai.

11. **Dukungan Kubus 2x2**
    Menambah ukuran kubus kedua dengan pendekatan input warna yang sama.

### Fase 3 — Skala Lanjutan

12. **Ukuran Kubus Lebih Besar (4x4, 5x5, dst.)**
    Memperluas solver dan input warna ke ukuran yang lebih kompleks sesuai minat pengguna.

13. **Timer 3D & Riwayat Waktu**
    Pencatat waktu penyelesaian bergaya speedcubing dengan visual kubus 3D dan riwayat hasil untuk mengukur kemajuan.

---

## 4. User Flow

### Alur A — Menyelesaikan Kubus (Fase 1, alur utama)

1. Pengguna membuka website dan langsung melihat pilihan utama: **Isi Warna Kubus**, **Belajar**, (dan di Fase 2: **Scan Kamera**, **Pola**).
2. Pengguna memilih "Isi Warna" → tampil kubus 3D kosong dan panduan mengisi satu sisi demi satu sisi.
3. Untuk tiap sisi, pengguna mengetuk stiker lalu memilih warna; warna tengah sudah ditetapkan sebagai acuan.
4. Sistem menampilkan indikator kelengkapan (mis. "4 dari 6 sisi selesai") dan memberi tahu bila ada warna yang jumlahnya tidak 9.
5. Setelah semua sisi terisi, pengguna menekan **"Selesaikan"**.
6. Sistem memeriksa kondisi kubus:
   - **Valid** → daftar langkah solusi muncul, kubus 3D mulai memperagakan langkah pertama.
   - **Tidak valid** → muncul peringatan dan petunjuk sisi/stiker mana yang perlu dikoreksi; pengguna kembali ke langkah 3.
7. Pengguna mengikuti langkah satu per satu: bisa dijeda, dimundurkan, diulang, atau dipercepat, sambil memutar tampilan 3D untuk melihat sisi yang terhalang.
8. Setelah langkah terakhir, kubus ditampilkan dalam kondisi selesai — pengguna bisa memilih "Cari solusi lain", "Simpan riwayat" (bila login), atau masuk ke materi belajar.

### Alur B — Belajar dari Nol (Fase 1)

1. Pengguna membuka menu **Belajar** → melihat daftar materi berurutan dari level paling dasar.
2. Pengguna memilih materi → membaca penjelasan singkat dan ilustrasi gerakan.
3. Pengguna menekan contoh gerakan → kubus 3D memperagakan gerakan tersebut agar mudah ditiru pada kubus fisik.
4. Setelah selesai, pengguna menandai materi sebagai selesai; status tersimpan bila login.
5. Di akhir jalur pemula, pengguna diarahkan untuk mencoba solver dengan kubusnya sendiri.

### Alur C — Pola Kustom (Fase 2)

1. Pengguna membuka **Pola** → menelusuri galeri pola berdasarkan kategori/tingkat kesulitan.
2. Pengguna memilih pola → melihat pratinjau 3D pola tersebut dan algoritma yang dibutuhkan.
3. Pengguna menekan "Peragakan" untuk melihat langkah pembuatan pola dari kondisi kubus selesai, lalu mempraktikkannya.

### Alur D — Pemindaian Kamera (Fase 2)

1. Pengguna memilih **Scan Kamera** → diberi panduan memegang kubus dan pencahayaan.
2. Untuk tiap sisi, pengguna mengarahkan kamera → sistem menebak warna tiap stiker.
3. Pengguna **memeriksa dan mengoreksi** stiker yang salah warna sebelum lanjut.
4. Setelah 6 sisi, alur menyambung ke Alur A langkah 5–8.

---

## 5. Architecture

### Gambaran Umum

Aplikasi dibangun sebagai satu proyek **Next.js** yang melayani antarmuka sekaligus API (backend Node.js), dengan **PostgreSQL** sebagai basis data, seluruhnya dijalankan lewat **Docker**.

- **Lapisan tampilan (Frontend)**: halaman Next.js + komponen UI, berisi editor warna 6 sisi, kubus 3D (WebGL), pemutar langkah, halaman akademi, dan galeri pola. Validasi ringan (jumlah stiker, kelengkapan sisi) dilakukan di sisi pengguna agar responsif.
- **Lapisan API (Backend Node.js)**: endpoint utama `POST /api/solve`, endpoint materi belajar, pola, riwayat, dan progres. Bertanggung jawab atas validasi resmi, pemanggilan mesin solver, serta penyimpanan.
- **Mesin Solver (Solver Engine)**: modul terpisah di sisi server berisi algoritma penyelesaian kubus (pendekatan dua fase / Kociemba) untuk kubus 3x3. Karena bersifat modul mandiri, penambahan ukuran kubus lain di fase berikutnya cukup menambah modul baru tanpa mengubah tampilan. Untuk kondisi kubus yang sangat berat, perhitungan dapat dipindahkan ke proses latar agar halaman tetap responsif.
- **Lapisan data**: PostgreSQL menyimpan riwayat solusi, materi belajar, progres pengguna, dan koleksi pola (lihat bagian Database Schema). Data materi dan pola diisi sebagai data awal (seed), bukan dibuat pengguna.
- **Autentikasi**: memakai fondasi autentikasi yang sudah tersedia di template, dimanfaatkan untuk menyimpan riwayat dan progres belajar.

### Diagram Alur Utama (Fase 1)

```mermaid
sequenceDiagram
    actor U as Pengguna
    participant FE as Frontend Next.js (UI + Kubus 3D)
    participant BE as Backend Node.js (API)
    participant SOL as Mesin Solver 3x3
    participant DB as PostgreSQL

    U->>FE: Pilih warna tiap sisi (Fase 2: bisa dari kamera)
    FE->>FE: Cek kelengkapan & jumlah 9 stiker per warna
    FE->>BE: POST /api/solve (kondisi kubus)
    BE->>SOL: Kirim kondisi terurut
    SOL->>SOL: Validasi kondisi & kemungkinan penyelesaian
    alt Kondisi valid
        SOL-->>BE: Daftar langkah (target <= 20 gerakan)
        BE->>DB: Simpan solusi & riwayat (opsional, bila login)
        BE-->>FE: Hasil: langkah + detail per gerakan
        FE-->>U: Animasi 3D langkah demi langkah + kontrol pemutar
    else Kondisi tidak mungkin diselesaikan
        SOL-->>BE: Status tidak valid + sisi bermasalah
        BE-->>FE: Peringatan + petunjuk koreksi
        FE-->>U: Tandai stiker/sisi yang perlu diperiksa ulang
    end

    U->>FE: Buka Akademi / Pola (fase 2)
    FE->>BE: GET /api/lessons | /api/patterns
    BE->>DB: Ambil materi / pola
    DB-->>BE: Data materi / pola
    BE-->>FE: Konten + algoritma
    FE-->>U: Tampilkan materi / pratinjau pola 3D
```

---

## 6. Database Schema

Catatan: tabel pengguna (`users`) beserta tabel sesi autentikasi sudah disediakan oleh fondasi template — di bawah ini hanya dirinci bagian yang dipakai dan tabel baru yang ditambahkan.

### Tabel `users`

| Kolom | Tipe | Kegunaan |
|-------|------|----------|
| id | uuid (PK) | Identitas pengguna |
| name | text | Nama tampilan |
| email | text (unik) | Alamat email untuk login |
| role | varchar | Peran: `user` atau `admin` (admin mengelola materi & pola) |
| created_at | timestamptz | Waktu pendaftaran |

### Tabel `solves`

| Kolom | Tipe | Kegunaan |
|-------|------|----------|
| id | uuid (PK) | Identitas catatan solusi |
| user_id | uuid (FK → users.id, boleh kosong) | Pemilik riwayat; kosong untuk pengguna tanpa login |
| cube_size | varchar | Ukuran kubus, mis. `3x3` |
| input_mode | varchar | Cara input: `manual` atau `camera` |
| cube_state | text | Kondisi awal kubus (enam sisi, 9 stiker per sisi) |
| solution_moves | text | Urutan langkah solusi dalam notasi gerakan |
| move_count | integer | Jumlah gerakan (untuk statistik & kualitas solusi) |
| solver_version | varchar | Versi mesin solver yang dipakai |
| created_at | timestamptz | Waktu solusi dibuat |

### Tabel `lessons`

| Kolom | Tipe | Kegunaan |
|-------|------|----------|
| id | uuid (PK) | Identitas materi |
| slug | varchar (unik) | Alamat ramah untuk URL materi |
| title | text | Judul materi |
| level | varchar | Tingkat: `dasar`, `menengah`, `lanjut` |
| summary | text | Ringkasan singkat untuk daftar materi |
| content | text | Isi materi (format teks terstruktur) |
| order_index | integer | Urutan tampil dalam jalur belajar |
| estimated_minutes | integer | Perkiraan waktu belajar |
| is_published | boolean | Status tayang |
| created_at | timestamptz | Waktu dibuat |

### Tabel `lesson_progress`

| Kolom | Tipe | Kegunaan |
|-------|------|----------|
| id | uuid (PK) | Identitas catatan progres |
| user_id | uuid (FK → users.id) | Pengguna yang belajar |
| lesson_id | uuid (FK → lessons.id) | Materi yang dipelajari |
| status | varchar | `belum`, `sedang`, atau `selesai` |
| completed_at | timestamptz (boleh kosong) | Waktu materi diselesaikan |

Kombinasi `user_id` + `lesson_id` bersifat unik (satu catatan per pengguna per materi).

### Tabel `patterns`

| Kolom | Tipe | Kegunaan |
|-------|------|----------|
| id | uuid (PK) | Identitas pola |
| slug | varchar (unik) | Alamat ramah untuk URL pola |
| name | text | Nama pola, mis. "Checkerboard" |
| category | varchar | Kategori pola (geometris, huruf, gambar, dll.) |
| cube_size | varchar | Ukuran kubus yang berlaku, mis. `3x3` |
| difficulty | varchar | Tingkat kesulitan pola |
| description | text | Penjelasan pola |
| algorithm | text | Urutan gerakan untuk membuat pola |
| preview_state | text | Kondisi kubus hasil pola (untuk pratinjau 3D) |
| order_index | integer | Urutan tampil di galeri |
| created_by | uuid (FK → users.id, boleh kosong) | Admin pembuat/pengelola pola |
| created_at | timestamptz | Waktu dibuat |

### Diagram Relasi

```mermaid
erDiagram
    USERS {
        uuid id PK
        text name
        text email
        varchar role
        timestamptz created_at
    }
    SOLVES {
        uuid id PK
        uuid user_id FK
        varchar cube_size
        varchar input_mode
        text cube_state
        text solution_moves
        integer move_count
        varchar solver_version
        timestamptz created_at
    }
    LESSONS {
        uuid id PK
        varchar slug
        text title
        varchar level
        text summary
        text content
        integer order_index
        integer estimated_minutes
        boolean is_published
        timestamptz created_at
    }
    LESSON_PROGRESS {
        uuid id PK
        uuid user_id FK
        uuid lesson_id FK
        varchar status
        timestamptz completed_at
    }
    PATTERNS {
        uuid id PK
        varchar slug
        text name
        varchar category
        varchar cube_size
        varchar difficulty
        text description
        text algorithm
        text preview_state
        integer order_index
        uuid created_by FK
        timestamptz created_at
    }

    USERS ||--o{ SOLVES : "mencatat solusi"
    USERS ||--o{ LESSON_PROGRESS : "memiliki progres"
    USERS ||--o{ PATTERNS : "dibuat oleh admin"
    LESSONS ||--o{ LESSON_PROGRESS : "dilengkapi progres"
```

---

## 7. Tech Stack

**Fondasi proyek**
Proyek dimulai dari template **"Starter Next JS" v0.1.0 (NgodingPakeAI)** — codebase siap pakai yang sudah berjalan dengan stack: **Frontend Next.js, Backend Node.js, Database PostgreSQL, dan deployment Docker**. Setup awal (framework, koneksi database, autentikasi, dan struktur proyek) **sudah tersedia**, sehingga pekerjaan implementasi langsung terfokus menambah fitur di atasnya. Stack ini dikunci dan tidak diganti.

**Rincian stack**

| Lapisan | Teknologi | Peran & Alasan |
|---------|-----------|----------------|
| Frontend | **Next.js** (App Router) | Kerangka antarmuka seluruh halaman: solver, akademi, galeri pola. Sudah tersedia dari template. |
| Styling & UI | **Tailwind CSS + shadcn/ui** | Komponen UI konsisten dan cepat dibangun, termasuk palet warna dan panel langkah solusi. |
| Visual kubus 3D | **Three.js via React Three Fiber** | Menggambar kubus 3D yang dapat diputar di browser, sekaligus menganimasikan tiap gerakan. |
| Backend | **Node.js** (API di dalam proyek Next.js) | Endpoint solver, materi, pola, dan riwayat; sudah menjadi bagian dari template. |
| Mesin Solver | **Modul algoritma penyelesaian kubus 3x3 (pendekatan Kociemba dua fase) berbahasa TypeScript** | Menghasilkan solusi pendek dan cepat; dipisahkan sebagai modul agar ukuran kubus lain dapat ditambahkan kemudian. |
| Validasi data | **Zod** | Memeriksa format kondisi kubus dan masukan lain sebelum diproses. |
| Database | **PostgreSQL** | Menyimpan riwayat solusi, materi belajar, progres, dan koleksi pola. Sudah tersedia dari template. |
| Akses data | **Drizzle ORM** | Definisi skema dan query yang aman dan mudah dirawat di atas PostgreSQL. |
| Autentikasi | **Fondasi autentikasi template (Better Auth)** | Dipakai apa adanya untuk login pengguna, mendukung fitur riwayat dan progres belajar. |
| Deployment | **Docker (Compose untuk aplikasi + PostgreSQL)** | Menjalankan seluruh sistem secara seragam di lokal maupun server. Sudah tersedia dari template. |

**Prinsip implementasi**
Karena fondasi (framework, database, autentikasi, dan Docker) sudah berjalan, tim cukup: (1) menyiapkan skema tabel baru untuk solusi, materi, progres, dan pola, (2) menambahkan modul mesin solver 3x3, (3) membangun komponen kubus 3D dan editor warna manual, lalu (4) menambahkan halaman akademi. Fitur fase lanjutan (kamera, pola, ukuran kubus lain, timer) dirancang sebagai penambahan modul di atas struktur yang sama tanpa mengubah fondasi.
