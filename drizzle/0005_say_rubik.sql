-- The app says "rubik" instead of "kubus". Only starting texts that nobody has
-- edited change: the md5 in each statement is that of the old text.
UPDATE "lessons" SET "title" = 'Mengenal bagian rubik' WHERE "slug" = 'bagian-kubus' AND md5("title") = '1e70f7bf8db7883dfa0967a8f0c0c66f';
--> statement-breakpoint
UPDATE "lessons" SET "content" = 'Rubik 3x3 terlihat seperti 54 stiker, padahal sebenarnya hanya ada 26 keping yang bisa kamu lihat. Kepingnya cuma tiga jenis. Tekan tombol di bawah untuk menyorotnya di rubik 3D.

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
Ada 8, di setiap pojok rubik. Satu keping sudut selalu punya tiga warna yang berbeda.
:::

Warna yang berseberangan juga tetap: putih dengan kuning, hijau dengan biru, merah dengan oranye. Karena itu tidak ada keping yang punya putih dan kuning sekaligus.' WHERE "slug" = 'bagian-kubus' AND md5("content") = '97a1768c71132409f264c438e8cdca46';
--> statement-breakpoint
UPDATE "lessons" SET "slug" = 'bagian-rubik' WHERE "slug" = 'bagian-kubus' AND NOT EXISTS (SELECT 1 FROM "lessons" WHERE "slug" = 'bagian-rubik');
--> statement-breakpoint
UPDATE "lessons" SET "summary" = 'Arti R, U'', dan F2, langsung dicoba di rubik 3D.' WHERE "slug" = 'notasi' AND md5("summary") = '54ea6d831e0fe770a7682f7aec84b61b';
--> statement-breakpoint
UPDATE "lessons" SET "content" = 'Setiap gerakan ditulis dengan satu huruf dari nama sisi dalam bahasa Inggris. Huruf saja berarti seperempat putaran **searah jarum jam**, seolah kamu melihat sisi itu dari depan.

Tanda petik ('') berarti **berlawanan arah**. Angka 2 berarti **setengah putaran**. Tekan ubin untuk melihat gerakannya.

:::notasi
:::

## Latihan pertama

Rangkaian ini akan sering kamu pakai. Kalau diulang enam kali pada rubik yang selesai, rubiknya kembali selesai. Coba buktikan.

:::peraga
gerakan: R U R'' U''
ulang: 6
tombol: Peragakan enam kali
:::' WHERE "slug" = 'notasi' AND md5("content") = 'e3184458f1cdd98051ac01e6464116f1';
--> statement-breakpoint
UPDATE "lessons" SET "summary" = 'Kenapa rubik diselesaikan per lapis, bukan per sisi.' WHERE "slug" = 'tiga-lapis' AND md5("summary") = '59b14ede4ebf84616153f8dba40d9ed5';
--> statement-breakpoint
UPDATE "lessons" SET "content" = 'Pemula sering menyelesaikan satu sisi penuh, lalu bingung karena sisi lain ikut rusak. Cara yang lebih mudah: bayangkan rubik sebagai tiga lapis yang ditumpuk, lalu selesaikan dari bawah ke atas.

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

Mulai materi berikutnya, pegang rubik dengan **putih di bawah dan kuning di atas**. Rubik 3D di halaman ini sudah mengikuti posisi itu.' WHERE "slug" = 'tiga-lapis' AND md5("content") = 'd0bfb577a17cffa9312caf49d5ca1246';
--> statement-breakpoint
UPDATE "lessons" SET "content" = 'Tujuannya empat keping tepi putih mengelilingi pusat putih, dengan warna sampingnya cocok. Tidak ada rumus wajib di tahap ini. Cara termudah adalah lewat bentuk bunga.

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

Ulangi untuk tiga kelopak lain. Balikkan rubik: palang putih sudah jadi, dan tiap lengannya cocok dengan pusat di sampingnya.' WHERE "slug" = 'palang-putih' AND md5("content") = 'eb9010a303ce67b92e89a3ab4410313a';
--> statement-breakpoint
UPDATE "lessons" SET "content" = '## Cocokkan tepinya

Putar lapis atas sampai **dua** tepi cocok dengan pusat sisinya. Pegang rubik supaya yang sudah cocok ada di belakang dan di kanan, lalu:

:::peraga
pegang: z2
sorot: palang-kuning
gerakan: R U R'' U R U2 R'' U
tombol: Peragakan
:::

Kalau yang cocok justru berseberangan, lakukan rumus ini sekali dari posisi mana pun, lalu cari lagi.

## Pindahkan sudutnya

Cari satu sudut yang warnanya sudah sesuai tempatnya, walaupun arahnya masih terpuntir. Pegang sudut itu di kanan depan atas, lalu:

:::peraga
pegang: z2
gerakan: U R U'' L'' U R'' U'' L
tombol: Peragakan
Tiga sudut lain bertukar tempat. Kalau belum pas, lakukan sekali lagi.
:::

Tidak ada satu pun sudut yang sesuai? Lakukan rumus ini sekali, lalu pasti muncul satu.' WHERE "slug" = 'tempat-kuning' AND md5("content") = 'd7eba5813011474b5da09f61a78c8d32';
--> statement-breakpoint
UPDATE "lessons" SET "summary" = 'Langkah penutup. Rubik terlihat rusak sebentar, lalu selesai.' WHERE "slug" = 'sudut-terakhir' AND md5("summary") = 'b209a57f6416b50ce9fdf52e4b61ded3';
--> statement-breakpoint
UPDATE "lessons" SET "content" = 'Semua keping sudah di tempatnya, tinggal memutar sudut yang kuningnya belum di atas. Taruh satu sudut yang salah di kanan depan atas, lalu ulangi rangkaian ini sampai kuning menghadap ke atas (dua atau empat kali).

:::peraga
gerakan: R'' D'' R D
:::

## Bagian yang sering membuat panik

Lapis bawah akan terlihat rusak. Itu wajar. Jangan memutar seluruh rubik. Putar **hanya lapis atas** untuk membawa sudut berikutnya ke kanan depan atas, lalu ulangi lagi. Setelah sudut terakhir beres, lapis bawah ikut pulih.

:::peraga
pegang: z2
gerakan: R'' D'' R D R'' D'' R D U R'' D'' R D R'' D'' R D R'' D'' R D R'' D'' R D U''
ubin: tidak
tombol: Peragakan sampai selesai
Peragaan lengkap: dua sudut terpuntir, sampai rubik selesai.
:::' WHERE "slug" = 'sudut-terakhir' AND md5("content") = '6df50f9f7c3ab46033d6c937af669797';
--> statement-breakpoint
UPDATE "patterns" SET "name" = 'Rubik dalam rubik' WHERE "slug" = 'kubus-dalam-kubus' AND md5("name") = '772cff570d86d87a85bd088b54feb181';
--> statement-breakpoint
UPDATE "patterns" SET "description" = 'Dari sudut depan kanan atas terlihat seperti ada rubik kecil yang bersarang di dalam rubik besar.' WHERE "slug" = 'kubus-dalam-kubus' AND md5("description") = 'eb776f534ea552d1bddee296e0b680ec';
--> statement-breakpoint
UPDATE "patterns" SET "slug" = 'rubik-dalam-rubik' WHERE "slug" = 'kubus-dalam-kubus' AND NOT EXISTS (SELECT 1 FROM "patterns" WHERE "slug" = 'rubik-dalam-rubik');
--> statement-breakpoint
UPDATE "patterns" SET "name" = 'Rubik tiga lapis' WHERE "slug" = 'tiga-kubus' AND md5("name") = '6478c2010ed8f5eb9bf79a5c8e1ca508';
--> statement-breakpoint
UPDATE "patterns" SET "description" = 'Lanjutan dari rubik dalam rubik: kini ada tiga rubik bersarang.' WHERE "slug" = 'tiga-kubus' AND md5("description") = 'f1b3074d1fb5ab064cc25613b97624c3';
--> statement-breakpoint
UPDATE "patterns" SET "slug" = 'tiga-rubik' WHERE "slug" = 'tiga-kubus' AND NOT EXISTS (SELECT 1 FROM "patterns" WHERE "slug" = 'tiga-rubik');
--> statement-breakpoint
UPDATE "patterns" SET "description" = 'Pola untuk rubik 2x2: tiap sisi terbagi rata menjadi dua warna.' WHERE "slug" = 'belang-2x2' AND md5("description") = 'd9a8fff5c29447673699e647edeea14f';
