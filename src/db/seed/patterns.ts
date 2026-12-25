// Starting content for the pattern library, seeded like the lessons.
export const patternSeed = [
  {
    slug: "papan-catur",
    name: "Papan catur",
    category: "geometris",
    cubeSize: "3x3",
    difficulty: "mudah",
    description:
      "Setiap sisi jadi kotak-kotak dua warna. Semua langkahnya setengah putaran, jadi arah putarnya tidak mungkin salah.",
    algorithm: "U2 D2 F2 B2 L2 R2",
  },
  {
    slug: "enam-titik",
    name: "Enam titik",
    category: "geometris",
    cubeSize: "3x3",
    difficulty: "mudah",
    description:
      "Hanya stiker tengah yang berbeda warna. Putar dua sisi yang berseberangan bersamaan supaya cepat.",
    algorithm: "U D' R L' F B' U D'",
  },
  {
    slug: "huruf-h",
    name: "Huruf H",
    category: "huruf",
    cubeSize: "3x3",
    difficulty: "mudah",
    description:
      "Huruf H muncul di sisi depan dan belakang hanya dengan empat gerakan.",
    algorithm: "L2 U2 D2 L2",
  },
  {
    slug: "plus-minus",
    name: "Plus minus",
    category: "gambar",
    cubeSize: "3x3",
    difficulty: "mudah",
    description:
      "Tanda plus di depan dan belakang, tanda minus di kiri dan kanan.",
    algorithm: "U2 R2 L2 U2 R2 L2",
  },
  {
    slug: "huruf-t",
    name: "Huruf T",
    category: "huruf",
    cubeSize: "3x3",
    difficulty: "sedang",
    description:
      "Huruf T di sisi depan dan kanan. Hati-hati dengan L dan R' yang diputar ke arah yang sama.",
    algorithm: "B2 D2 L R' D2 B2 L R'",
  },
  {
    slug: "palang",
    name: "Palang di enam sisi",
    category: "gambar",
    cubeSize: "3x3",
    difficulty: "sedang",
    description:
      "Semua sudut bertukar warna, sehingga tiap sisi menyisakan tanda palang.",
    algorithm: "U F B' L2 U2 L2 F' B U2 L2 U",
  },
  {
    slug: "rubik-dalam-rubik",
    name: "Rubik dalam rubik",
    category: "gambar",
    cubeSize: "3x3",
    difficulty: "sedang",
    description:
      "Dari sudut depan kanan atas terlihat seperti ada rubik kecil yang bersarang di dalam rubik besar.",
    algorithm: "F L F U' R U F2 L2 U' L' B D' B' L2 U",
  },
  {
    slug: "garis-tegak",
    name: "Garis tegak",
    category: "geometris",
    cubeSize: "3x3",
    difficulty: "sulit",
    description:
      "Tiga garis tegak dengan tiga warna di keempat sisi samping. Sisi atas dan bawah tetap utuh.",
    algorithm: "F U F R L2 B D' R D2 L D' B R2 L F U F",
  },
  {
    slug: "tiga-rubik",
    name: "Rubik tiga lapis",
    category: "gambar",
    cubeSize: "3x3",
    difficulty: "sulit",
    description:
      "Lanjutan dari rubik dalam rubik: kini ada tiga rubik bersarang.",
    algorithm: "U' L' U' F' R2 B' R F U B2 U B' L U' F U R F'",
  },
  {
    slug: "semua-tepi-terbalik",
    name: "Semua tepi terbalik",
    category: "geometris",
    cubeSize: "3x3",
    difficulty: "sulit",
    description:
      "Dikenal sebagai superflip. Kedua belas keping tepi terbalik di tempatnya, dan butuh 20 gerakan untuk membuatnya.",
    algorithm: "U R2 F B R B2 R U2 L B2 R U' D' R2 F R' L B2 U2 F2",
  },
  {
    slug: "belang-2x2",
    name: "Belang 2x2",
    category: "geometris",
    cubeSize: "2x2",
    difficulty: "mudah",
    description:
      "Pola untuk rubik 2x2: tiap sisi terbagi rata menjadi dua warna.",
    algorithm: "U2 R2",
  },
] as const;
