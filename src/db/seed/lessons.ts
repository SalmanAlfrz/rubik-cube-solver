// Starting content for the Academy. `npm run db:seed` adds lessons that are not
// in the database yet and never overwrites edits made in the app.
export const lessonSeed = [
  {
    slug: "bagian-kubus",
    title: "Mengenal bagian kubus",
    level: "dasar",
    summary:
      "Pusat, tepi, dan sudut: tiga jenis keping yang perlu kamu bedakan.",
    estimatedMinutes: 4,
    content: `Kubus 3x3 terlihat seperti 54 stiker, padahal sebenarnya hanya ada 26 keping yang bisa kamu lihat. Kepingnya cuma tiga jenis. Tekan tombol di bawah untuk menyorotnya di kubus 3D.

:::peraga
judul: Pusat, satu stiker
sorot: pusat
tombol: Sorot pusat
Ada 6. Pusat tidak pernah berpindah tempat, jadi warnanya menentukan warna sisi itu. Sisi dengan pusat hijau akan selalu menjadi sisi hijau.
:::

:::peraga
judul: Tepi, dua stiker
sorot: tepi
tombol: Sorot tepi
Ada 12, masing-masing di antara dua sudut. Tepi hanya bisa menempati tempat tepi, tidak pernah menjadi sudut.
:::

:::peraga
judul: Sudut, tiga stiker
sorot: sudut
tombol: Sorot sudut
Ada 8, di setiap pojok kubus. Satu keping sudut selalu punya tiga warna yang berbeda.
:::

Warna yang berseberangan juga tetap: putih dengan kuning, hijau dengan biru, merah dengan oranye. Karena itu tidak ada keping yang punya putih dan kuning sekaligus.`,
  },
  {
    slug: "notasi",
    title: "Membaca notasi",
    level: "dasar",
    summary: "Arti R, U', dan F2, langsung dicoba di kubus 3D.",
    estimatedMinutes: 6,
    content: `Setiap gerakan ditulis dengan satu huruf dari nama sisi dalam bahasa Inggris. Huruf saja berarti seperempat putaran **searah jarum jam**, seolah kamu melihat sisi itu dari depan.

Tanda petik (') berarti **berlawanan arah**. Angka 2 berarti **setengah putaran**. Tekan ubin untuk melihat gerakannya.

:::notasi
:::

## Latihan pertama

Rangkaian ini akan sering kamu pakai. Kalau diulang enam kali pada kubus yang selesai, kubusnya kembali selesai. Coba buktikan.

:::peraga
gerakan: R U R' U'
ulang: 6
tombol: Peragakan enam kali
:::`,
  },
  {
    slug: "tiga-lapis",
    title: "Tiga lapis, satu urutan",
    level: "dasar",
    summary: "Kenapa kubus diselesaikan per lapis, bukan per sisi.",
    estimatedMinutes: 3,
    content: `Pemula sering menyelesaikan satu sisi penuh, lalu bingung karena sisi lain ikut rusak. Cara yang lebih mudah: bayangkan kubus sebagai tiga lapis yang ditumpuk, lalu selesaikan dari bawah ke atas.

:::peraga
judul: Lapis pertama, putih
pegang: z2
sorot: hanya-1
tombol: Sorot lapis pertama
Bukan hanya sisi putihnya. Warna di sekelilingnya juga harus cocok dengan pusat tiap sisi.
:::

:::peraga
judul: Lapis kedua
pegang: z2
sorot: hanya-2
tombol: Sorot lapis kedua
Pusatnya sudah benar sejak awal, jadi tinggal empat keping tepi.
:::

:::peraga
judul: Lapis ketiga, kuning
pegang: z2
sorot: hanya-3
tombol: Sorot lapis ketiga
Lapis paling hati-hati. Setiap rumusnya mengacak lapis bawah sebentar, lalu mengembalikannya.
:::

Mulai materi berikutnya, pegang kubus dengan **putih di bawah dan kuning di atas**. Kubus 3D di halaman ini sudah mengikuti posisi itu.`,
  },
  {
    slug: "palang-putih",
    title: "Palang putih",
    level: "menengah",
    summary: "Empat keping tepi putih sebagai pondasi.",
    estimatedMinutes: 12,
    content: `Tujuannya empat keping tepi putih mengelilingi pusat putih, dengan warna sampingnya cocok. Tidak ada rumus wajib di tahap ini. Cara termudah adalah lewat bentuk bunga.

## Buat bunga di sisi kuning

Kumpulkan empat stiker tepi putih di sekeliling pusat kuning. Abaikan dulu warna sampingnya dan abaikan semua sudut.

## Turunkan kelopaknya satu per satu

Putar lapis atas sampai warna samping kelopak sama dengan pusat di bawahnya. Setelah cocok, putar sisi itu setengah putaran.

:::peraga
pegang: z2
sorot: palang-putih
gerakan: U F2
tombol: Peragakan
U mencocokkan kelopak dengan pusat hijau, F2 menurunkannya ke sisi putih.
:::

Ulangi untuk tiga kelopak lain. Balikkan kubus: palang putih sudah jadi, dan tiap lengannya cocok dengan pusat di sampingnya.`,
  },
  {
    slug: "sudut-putih",
    title: "Sudut putih",
    level: "menengah",
    summary: "Lapis pertama selesai dengan satu rangkaian empat gerakan.",
    estimatedMinutes: 10,
    content: `Cari keping sudut yang punya warna putih di lapis atas. Lihat dua warna lainnya, lalu putar lapis atas sampai sudut itu berada tepat di atas tempatnya, di kanan depan.

Sekarang ulangi rangkaian ini sampai sudutnya masuk dengan putih menghadap ke bawah:

:::peraga
pegang: z2
sorot: lapis-1
gerakan: R U R' U'
tombol: Peragakan
Putih menghadap ke kanan: cukup sekali.
:::

:::peraga
pegang: z2
sorot: lapis-1
gerakan: R U R' U'
ulang: 3
ubin: tidak
tombol: Peragakan tiga kali
Putih menghadap ke atas: ulangi tiga kali.
:::

:::peraga
pegang: z2
sorot: lapis-1
gerakan: R U R' U'
ulang: 5
ubin: tidak
tombol: Peragakan lima kali
Putih menghadap ke depan: ulangi lima kali.
:::

## Tidak ada sudut putih di lapis atas?

Berarti ada yang terjebak di lapis bawah dengan arah salah. Taruh sudut itu di kanan depan, lakukan rangkaian di atas sekali supaya ia naik, lalu masukkan seperti biasa.`,
  },
  {
    slug: "lapis-kedua",
    title: "Lapis kedua",
    level: "menengah",
    summary: "Memasukkan keping tepi ke kanan atau ke kiri.",
    estimatedMinutes: 12,
    content: `Cari keping tepi di lapis atas yang **tidak punya warna kuning**. Putar lapis atas sampai warna depannya sama dengan pusat depan, sehingga membentuk garis tegak. Stiker di atasnya menunjukkan ke mana keping itu harus pergi.

## Masuk ke kanan

:::peraga
pegang: z2
sorot: lapis-2
gerakan: U R U' R' U' F' U F
tombol: Peragakan
Kalau stiker atasnya sama dengan pusat sisi kanan.
:::

## Masuk ke kiri

:::peraga
pegang: z2
sorot: lapis-2
gerakan: U' L' U L U F U' F'
tombol: Peragakan
Kalau stiker atasnya sama dengan pusat sisi kiri. Ini cerminan dari rumus kanan.
:::

## Semua tepi di lapis atas punya kuning?

Berarti ada tepi yang salah tempat di lapis kedua. Taruh tempat itu di kanan depan dan lakukan rumus kanan sekali. Tepi yang salah akan naik ke atas.`,
  },
  {
    slug: "palang-kuning",
    title: "Palang kuning",
    level: "lanjut",
    summary:
      "Titik, bentuk L, atau garis: semuanya selesai dengan rumus yang sama.",
    estimatedMinutes: 8,
    content: `Lihat hanya stiker tepi di sisi kuning, abaikan sudutnya. Kamu akan melihat salah satu dari tiga bentuk, dan semuanya memakai rumus yang sama.

:::peraga
judul: Garis
pegang: z2
sorot: palang-kuning
gerakan: F R U R' U' F'
tombol: Peragakan
Pegang garisnya mendatar dari kiri ke kanan, lalu lakukan sekali.
:::

:::peraga
judul: Bentuk L
pegang: z2
sorot: palang-kuning
gerakan: F R U R' U' F'
ulang: 2
ubin: tidak
tombol: Peragakan dua kali
Pegang supaya kedua ujung L ada di belakang dan di kiri, lalu lakukan dua kali.
:::

:::peraga
judul: Titik saja
Lakukan rumusnya sekali dari posisi mana pun. Titik berubah menjadi bentuk L, lalu lanjutkan seperti di atas.
:::`,
  },
  {
    slug: "tempat-kuning",
    title: "Menempatkan keping kuning",
    level: "lanjut",
    summary: "Tepi dulu, lalu sudut, sampai semua ada di tempatnya.",
    estimatedMinutes: 12,
    content: `## Cocokkan tepinya

Putar lapis atas sampai **dua** tepi cocok dengan pusat sisinya. Pegang kubus supaya yang sudah cocok ada di belakang dan di kanan, lalu:

:::peraga
pegang: z2
sorot: palang-kuning
gerakan: R U R' U R U2 R' U
tombol: Peragakan
:::

Kalau yang cocok justru berseberangan, lakukan rumus ini sekali dari posisi mana pun, lalu cari lagi.

## Pindahkan sudutnya

Cari satu sudut yang warnanya sudah sesuai tempatnya, walaupun arahnya masih terpuntir. Pegang sudut itu di kanan depan atas, lalu:

:::peraga
pegang: z2
gerakan: U R U' L' U R' U' L
tombol: Peragakan
Tiga sudut lain bertukar tempat. Kalau belum pas, lakukan sekali lagi.
:::

Tidak ada satu pun sudut yang sesuai? Lakukan rumus ini sekali, lalu pasti muncul satu.`,
  },
  {
    slug: "sudut-terakhir",
    title: "Memutar sudut terakhir",
    level: "lanjut",
    summary: "Langkah penutup. Kubus terlihat rusak sebentar, lalu selesai.",
    estimatedMinutes: 8,
    content: `Semua keping sudah di tempatnya, tinggal memutar sudut yang kuningnya belum di atas. Taruh satu sudut yang salah di kanan depan atas, lalu ulangi rangkaian ini sampai kuning menghadap ke atas (dua atau empat kali).

:::peraga
gerakan: R' D' R D
:::

## Bagian yang sering membuat panik

Lapis bawah akan terlihat rusak. Itu wajar. Jangan memutar seluruh kubus. Putar **hanya lapis atas** untuk membawa sudut berikutnya ke kanan depan atas, lalu ulangi lagi. Setelah sudut terakhir beres, lapis bawah ikut pulih.

:::peraga
pegang: z2
gerakan: R' D' R D R' D' R D U R' D' R D R' D' R D R' D' R D R' D' R D U'
ubin: tidak
tombol: Peragakan sampai selesai
Peragaan lengkap: dua sudut terpuntir, sampai kubus selesai.
:::`,
  },
] as const;
