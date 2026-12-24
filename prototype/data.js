/* Data contoh untuk prototipe. Di aplikasi aslinya semua ini datang dari database dan mesin solver. */
(function () {
  const K = window.Kubus;
  const solusi = (n, langkah, lain) => Object.assign({ n, langkah: K.daftar(langkah), awal: K.acak(n, K.balik(langkah)) }, lain);

  window.DATA = {
    solusi: {
      contoh: solusi(3, "R U' F2 D B' L2 U R' F D2 L B2 U' R2 F' D L' U2"),
      '2': solusi(2, "R U' F2 R U R' F U2 R'"),
      '4': solusi(4, "Rw U2 Fw2 D' Rw2 B U' Fw L2 Uw2 R F2 Dw' B2 Rw' U Lw2 D F' Uw R2 B' U2 Fw' L D2 Rw U' F2 R' D B2 L' U F R2"),
      '5': solusi(5, "Rw U2 3Uw' Bw D' Rw2 F U' Lw2 Fw D2 R B' 3Rw U Fw2 L' Dw B2 R' Uw2 F Lw' D 3Fw' U2 R2 Bw L D' Rw' F2 U B' Dw2 L2 F' R U' B2 D Lw F R' U2"),
      s1: solusi(3, "R U' F2 D B' L2 U R' F D2 L B2 U' R2 F' D L' U2", { tanggal: '23 Desember 2026, 19.42', cara: 'Isi manual' }),
      s2: solusi(3, "U F' R2 B L' D2 F U2 R B' D L2 F2 U' R' D' B2", { tanggal: '21 Desember 2026, 20.15', cara: 'Kamera' }),
      s3: solusi(2, "R U' F2 R U R' F U2 R'", { tanggal: '20 Desember 2026, 09.03', cara: 'Isi manual' }),
      s4: solusi(3, "L2 D F' U2 B R' D' L F2 U R2 B' D2 L' U' F R B2 D", { tanggal: '14 Desember 2026, 16.30', cara: 'Isi manual' }),
      s5: solusi(3, "F D2 R' U L B2 D' F2 R U2 L' B D R2 F' U", { tanggal: '9 Desember 2026, 21.08', cara: 'Kamera' }),
      s6: solusi(3, "B' R2 U L' F D' R B2 U2 L F' D2 R' U' B L2 D F2 U R", { tanggal: '2 Desember 2026, 18.55', cara: 'Isi manual' })
    },

    pola: [
      { slug: 'papan-catur', nama: 'Papan catur', kategori: 'Geometris', sulit: 'Mudah', n: 3, alg: "U2 D2 F2 B2 L2 R2", ket: 'Setiap sisi jadi kotak-kotak dua warna. Semua langkahnya setengah putaran, jadi arah putarnya tidak mungkin salah.' },
      { slug: 'enam-titik', nama: 'Enam titik', kategori: 'Geometris', sulit: 'Mudah', n: 3, alg: "U D' R L' F B' U D'", ket: 'Hanya stiker tengah yang berbeda warna. Putar dua sisi yang berseberangan bersamaan supaya cepat.' },
      { slug: 'huruf-h', nama: 'Huruf H', kategori: 'Huruf', sulit: 'Mudah', n: 3, alg: "L2 U2 D2 L2", ket: 'Huruf H muncul di sisi depan dan belakang hanya dengan empat gerakan.' },
      { slug: 'plus-minus', nama: 'Plus minus', kategori: 'Gambar', sulit: 'Mudah', n: 3, alg: "U2 R2 L2 U2 R2 L2", ket: 'Tanda plus di depan dan belakang, tanda minus di kiri dan kanan.' },
      { slug: 'huruf-t', nama: 'Huruf T', kategori: 'Huruf', sulit: 'Sedang', n: 3, alg: "B2 D2 L R' D2 B2 L R'", ket: 'Huruf T di sisi depan dan kanan. Hati-hati dengan L dan R\' yang diputar ke arah yang sama.' },
      { slug: 'palang', nama: 'Palang di enam sisi', kategori: 'Gambar', sulit: 'Sedang', n: 3, alg: "U F B' L2 U2 L2 F' B U2 L2 U", ket: 'Semua sudut bertukar warna, sehingga tiap sisi menyisakan tanda palang.' },
      { slug: 'kubus-dalam-kubus', nama: 'Kubus dalam kubus', kategori: 'Gambar', sulit: 'Sedang', n: 3, alg: "F L F U' R U F2 L2 U' L' B D' B' L2 U", ket: 'Dari sudut depan kanan atas terlihat seperti ada kubus kecil yang bersarang di dalam kubus besar.' },
      { slug: 'garis-tegak', nama: 'Garis tegak', kategori: 'Geometris', sulit: 'Sulit', n: 3, alg: "F U F R L2 B D' R D2 L D' B R2 L F U F", ket: 'Tiga garis tegak dengan tiga warna di keempat sisi samping. Sisi atas dan bawah tetap utuh.' },
      { slug: 'tiga-kubus', nama: 'Kubus tiga lapis', kategori: 'Gambar', sulit: 'Sulit', n: 3, alg: "U' L' U' F' R2 B' R F U B2 U B' L U' F U R F'", ket: 'Lanjutan dari kubus dalam kubus: kini ada tiga kubus bersarang.' },
      { slug: 'semua-tepi-terbalik', nama: 'Semua tepi terbalik', kategori: 'Geometris', sulit: 'Sulit', n: 3, alg: "U R2 F B R B2 R U2 L B2 R U' D' R2 F R' L B2 U2 F2", ket: 'Dikenal sebagai superflip. Kedua belas keping tepi terbalik di tempatnya, dan butuh 20 gerakan untuk membuatnya.' },
      { slug: 'belang-2x2', nama: 'Belang 2x2', kategori: 'Geometris', sulit: 'Mudah', n: 2, alg: "U2 R2", ket: 'Pola untuk kubus 2x2: tiap sisi terbagi rata menjadi dua warna.' }
    ],

    // Detik per percobaan, dari yang paling lama ke yang terbaru.
    waktu: [
      ['12 Des', 71.42], ['12 Des', 68.9], ['12 Des', 74.05], ['13 Des', 66.31], ['13 Des', 69.77], ['14 Des', 63.18],
      ['15 Des', 65.02], ['15 Des', 61.44], ['16 Des', 67.9], ['17 Des', 60.25], ['17 Des', 58.71], ['18 Des', 62.33],
      ['19 Des', 57.96], ['19 Des', 59.4], ['20 Des', 55.12], ['20 Des', 60.87], ['21 Des', 54.63], ['21 Des', 56.2],
      ['22 Des', 52.49], ['22 Des', 57.08], ['23 Des', 51.37], ['23 Des', 53.94], ['24 Des', 48.86], ['24 Des', 52.15]
    ],

    acakan: ["D2 F2 U L2 B' R U2 F D' L B2 R2 U' F R' D L2 B U2 R'", "R B2 U' L F2 D R2 B' U2 L' F D2 R U B L2 D' F' R2 U", "L' U2 F R D' B2 L2 U R' F2 D B' U' R2 F L D2 B U R2"]
  };
})();
