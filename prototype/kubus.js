/* Kubus NxN untuk prototipe: logika putaran, validasi, dan gambar 3D di <canvas>.
   Skrip biasa (bukan modul) supaya halaman tetap jalan saat dibuka langsung dari folder.

   Kondisi kubus ditulis sebagai teks dengan urutan sisi U R F D L B (atas, kanan, depan,
   bawah, kiri, belakang), tiap sisi dibaca dari kiri atas ke kanan bawah.
   Huruf menandai warna: U putih, R merah, F hijau, D kuning, L oranye, B biru, "." kosong. */
(function (global) {
  'use strict';

  const SISI = ['U', 'R', 'F', 'D', 'L', 'B'];
  const NAMA_SISI = { U: 'Atas', R: 'Kanan', F: 'Depan', D: 'Bawah', L: 'Kiri', B: 'Belakang' };
  const WARNA = {
    U: { nama: 'Putih', huruf: 'P', hex: '#FFFFFF', teks: '#000000' },
    R: { nama: 'Merah', huruf: 'M', hex: '#B71234', teks: '#FFFFFF' },
    F: { nama: 'Hijau', huruf: 'H', hex: '#009B48', teks: '#000000' },
    D: { nama: 'Kuning', huruf: 'K', hex: '#FFD500', teks: '#000000' },
    L: { nama: 'Oranye', huruf: 'O', hex: '#FF5800', teks: '#000000' },
    B: { nama: 'Biru', huruf: 'B', hex: '#0046AD', teks: '#FFFFFF' }
  };
  const KOSONG = '#6B6E72';
  const ARAH = { U: [0, 1, 0], R: [1, 0, 0], F: [0, 0, 1], D: [0, -1, 0], L: [-1, 0, 0], B: [0, 0, -1] };

  /* ---------- Kondisi ---------- */

  function posisi(n, f, r, c) {
    const m = n - 1, a = 2 * c - m, b = m - 2 * r;
    switch (f) {
      case 'U': return [a, m, -b];
      case 'D': return [a, -m, b];
      case 'F': return [a, b, m];
      case 'B': return [-a, b, -m];
      case 'R': return [m, b, -a];
      default: return [-m, b, a];
    }
  }

  function sisiDari(v) {
    return v[0] === 1 ? 'R' : v[0] === -1 ? 'L' : v[1] === 1 ? 'U' : v[1] === -1 ? 'D' : v[2] === 1 ? 'F' : 'B';
  }

  function indeks(n, s) {
    const m = n - 1, f = sisiDari(s.n), p = s.p;
    let a, b;
    switch (f) {
      case 'U': a = p[0]; b = -p[2]; break;
      case 'D': a = p[0]; b = p[2]; break;
      case 'F': a = p[0]; b = p[1]; break;
      case 'B': a = -p[0]; b = p[1]; break;
      case 'R': a = -p[2]; b = p[1]; break;
      default: a = p[2]; b = p[1];
    }
    return SISI.indexOf(f) * n * n + ((m - b) / 2) * n + (a + m) / 2;
  }

  function teksSelesai(n) {
    return SISI.map((f) => f.repeat(n * n)).join('');
  }

  function buat(n, teks) {
    const isi = teks || teksSelesai(n), stiker = [];
    SISI.forEach((f, i) => {
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
        const k = i * n * n + r * n + c;
        stiker.push({ p: posisi(n, f, r, c), n: ARAH[f].slice(), c: isi[k], asal: k });
      }
    });
    return { n, stiker };
  }

  function teksDari(k) {
    const out = new Array(k.stiker.length);
    k.stiker.forEach((s) => { out[indeks(k.n, s)] = s.c; });
    return out.join('');
  }

  function salin(k) {
    return { n: k.n, stiker: k.stiker.map((s) => ({ p: s.p.slice(), n: s.n.slice(), c: s.c, asal: s.asal })) };
  }

  /* ---------- Notasi ---------- */

  const DASAR = { M: 'L', E: 'D', S: 'F', x: 'R', y: 'U', z: 'F' };

  function urai(teks, n) {
    const m = /^(\d*)([URFDLBMESxyzurfdlb])(w?)(2'?|')?$/.exec(teks);
    if (!m) return null;
    const [, angka, h, w, akhir] = m;
    let muka = DASAR[h] || h.toUpperCase(), dari = 0, sampai = 0;
    if ('xyz'.includes(h)) sampai = n - 1;
    else if ('MES'.includes(h)) { if (n < 3) return null; dari = 1; sampai = n - 2; }
    else if (w || h !== h.toUpperCase()) sampai = (angka ? +angka : 2) - 1;
    else if (angka) dari = sampai = +angka - 1;
    if (sampai > n - 1 || dari < 0) return null;
    const kali = !akhir ? 1 : akhir[0] === '2' ? 2 : 3;
    return { teks, muka, dari, sampai, kali, seluruh: 'xyz'.includes(h) };
  }

  function daftar(alg) {
    return (alg || '').replace(/[()\[\],]/g, ' ').replace(/[’‘`]/g, "'").split(/\s+/).filter(Boolean);
  }

  function balik(alg) {
    return daftar(alg).reverse().map((g) =>
      /2'?$/.test(g) ? g.replace(/'$/, '') : g.endsWith("'") ? g.slice(0, -1) : g + "'").join(' ');
  }

  const kena = (k, g, s) => {
    const v = ARAH[g.muka], d = s.p[0] * v[0] + s.p[1] * v[1] + s.p[2] * v[2];
    const lapis = (k.n - 1 - d) / 2;
    return lapis >= g.dari && lapis <= g.sampai;
  };

  // Putar -90 derajat terhadap arah v = searah jarum jam dilihat dari sisi itu.
  function putar90(p, v) {
    if (v[0]) return v[0] > 0 ? [p[0], p[2], -p[1]] : [p[0], -p[2], p[1]];
    if (v[1]) return v[1] > 0 ? [-p[2], p[1], p[0]] : [p[2], p[1], -p[0]];
    return v[2] > 0 ? [p[1], -p[0], p[2]] : [-p[1], p[0], p[2]];
  }

  function terapSatu(k, g) {
    const v = ARAH[g.muka];
    k.stiker.forEach((s) => {
      if (!kena(k, g, s)) return;
      for (let i = 0; i < g.kali; i++) { s.p = putar90(s.p, v); s.n = putar90(s.n, v); }
    });
    return k;
  }

  function terap(k, alg) {
    (Array.isArray(alg) ? alg : daftar(alg)).forEach((t) => {
      const g = typeof t === 'string' ? urai(t, k.n) : t;
      if (!g) throw new Error('Notasi tidak dikenal: ' + t);
      terapSatu(k, g);
    });
    return k;
  }

  function selesai(k) {
    const t = teksDari(k), l = k.n * k.n;
    for (let i = 0; i < 6; i++) for (let j = 1; j < l; j++) if (t[i * l + j] !== t[i * l]) return false;
    return true;
  }

  // Warna stiker tengah pada sisi yang diputar: "R" jadi "sisi yang tengahnya merah".
  function warnaMuka(k, muka) {
    if (k.n % 2 === 0) return null;
    const t = teksDari(k), l = k.n * k.n;
    return t[SISI.indexOf(muka) * l + (l - 1) / 2];
  }

  /* ---------- Kalimat untuk pemula ---------- */

  function kalimat(teks, n, warna) {
    const g = urai(teks, n);
    if (!g) return '';
    const nama = { U: 'atas', R: 'kanan', F: 'depan', D: 'bawah', L: 'kiri', B: 'belakang' }[g.muka];
    const tengah = warna && WARNA[warna] ? ' (tengahnya ' + WARNA[warna].nama.toLowerCase() + ')' : '';
    let benda = 'sisi ' + nama + tengah;
    if (g.seluruh) benda = 'seluruh kubus, seperti memutar sisi ' + nama;
    else if (g.dari > 0 && n === 3) benda = 'lapis tengah, searah dengan sisi ' + nama;
    else if (g.dari > 0) benda = 'lapis ke-' + (g.dari + 1) + ' dari sisi ' + nama;
    else if (g.sampai > 0) benda = (g.sampai + 1) + ' lapis dari sisi ' + nama + tengah;
    const cara = g.kali === 2 ? 'setengah putaran' : g.kali === 1 ? 'searah jarum jam' : 'berlawanan arah jarum jam';
    return 'Putar ' + benda + ' ' + cara + '.';
  }

  /* ---------- Pemeriksaan ---------- */

  const SUDUT = [['U8', 'R0', 'F2'], ['U6', 'F0', 'L2'], ['U0', 'L0', 'B2'], ['U2', 'B0', 'R2'],
    ['D2', 'F8', 'R6'], ['D0', 'L8', 'F6'], ['D6', 'B8', 'L6'], ['D8', 'R8', 'B6']];
  const TEPI = [['U5', 'R1'], ['U7', 'F1'], ['U3', 'L1'], ['U1', 'B1'], ['D5', 'R7'], ['D1', 'F7'],
    ['D3', 'L7'], ['D7', 'B7'], ['F5', 'R3'], ['F3', 'L5'], ['B5', 'L3'], ['B3', 'R5']];
  const ke = (s) => SISI.indexOf(s[0]) * 9 + +s[1];
  const LAWAN = { U: 'D', D: 'U', R: 'L', L: 'R', F: 'B', B: 'F' };
  const gabung = (arr) => arr.length < 2 ? arr.join('') : arr.slice(0, -1).join(', ') + ' dan ' + arr[arr.length - 1];

  function hitung(teks) {
    const h = { U: 0, R: 0, F: 0, D: 0, L: 0, B: 0, '.': 0 };
    for (const c of teks) h[c]++;
    return h;
  }

  function paritas(a) {
    let p = 0;
    for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) if (a[i] > a[j]) p ^= 1;
    return p;
  }

  // Mencari satu kesalahan salin yang menjelaskan semuanya: dua stiker tertukar, atau satu stiker salah warna.
  function duga(teks, lebih, kurang) {
    const a = [...teks], cocok = [];
    const coba = (stiker) => { if (!periksaDasar(a.join(''), 3).length) cocok.push(stiker); };
    if (lebih.length) {
      if (lebih.length > 1 || kurang.length > 1) return null;
      for (let i = 0; i < 54; i++) if (a[i] === lebih[0] && i % 9 !== 4) { a[i] = kurang[0]; coba([i]); a[i] = lebih[0]; }
    } else {
      for (let i = 0; i < 54; i++) for (let j = i + 1; j < 54; j++) {
        if (i % 9 === 4 || j % 9 === 4 || a[i] === a[j]) continue;
        [a[i], a[j]] = [a[j], a[i]]; coba([i, j]); [a[i], a[j]] = [a[j], a[i]];
        if (cocok.length > 1) return null;
      }
    }
    return cocok.length === 1 ? cocok[0] : null;
  }

  // Mengembalikan daftar masalah: { judul, saran, stiker: [indeks], sisi: [huruf sisi] }.
  function periksa(teks, n) {
    const masalah = periksaDasar(teks, n);
    if (n !== 3 || !masalah.length || teks.includes('.')) return masalah;
    const h = hitung(teks), lebih = SISI.filter((f) => h[f] > 9), kurang = SISI.filter((f) => h[f] < 9);
    const d = duga(teks, lebih, kurang);
    if (!d) return masalah;
    const nm = (i) => WARNA[teks[i]].nama.toLowerCase(), di = (i) => NAMA_SISI[SISI[Math.floor(i / 9)]].toLowerCase();
    const sisi = [...new Set(d.map((i) => SISI[Math.floor(i / 9)]))];
    if (d.length === 1) return [{
      judul: masalah[0].judul, stiker: d, sisi,
      saran: 'Stiker ' + nm(d[0]) + ' yang ditandai di sisi ' + di(d[0]) + ' kemungkinan besar seharusnya ' + WARNA[kurang[0]].nama.toLowerCase() + '. Cocokkan dengan kubus aslimu.'
    }];
    return [{
      judul: 'Stiker ' + nm(d[0]) + ' dan ' + nm(d[1]) + ' sepertinya tertukar', stiker: d, sisi,
      saran: 'Dengan warna sekarang kubus ini mustahil diselesaikan. Periksa dua stiker yang ditandai di sisi ' + gabung([...new Set(d.map(di))]) + ', lalu cocokkan dengan kubus aslimu.'
    }];
  }

  function periksaDasar(teks, n) {
    const l = n * n, h = hitung(teks), masalah = [];
    if (h['.']) return [{ judul: 'Masih ada ' + h['.'] + ' stiker kosong', saran: 'Isi semua stiker dulu.', stiker: [], sisi: [] }];
    const lebih = SISI.filter((f) => h[f] > l), kurang = SISI.filter((f) => h[f] < l);
    if (lebih.length) {
      const nm = (f) => WARNA[f].nama.toLowerCase();
      return [{
        judul: gabung(lebih.map((f) => WARNA[f].nama + ' ada ' + h[f])) + ', ' + gabung(kurang.map((f) => nm(f) + ' baru ' + h[f])),
        saran: 'Tiap warna harus muncul tepat ' + l + ' kali. Cari stiker ' + gabung(lebih.map(nm)) + ' yang seharusnya ' + gabung(kurang.map(nm)) + '.',
        stiker: [], sisi: []
      }];
    }
    if (n !== 3) return [];

    const nmSisi = (d) => gabung(d.map((x) => NAMA_SISI[x[0]].toLowerCase()));
    const nmWarna = (d) => gabung(d.map((x) => WARNA[teks[ke(x)]].nama.toLowerCase()));
    const cek = (kepingan, jenis) => {
      const benar = kepingan.map((d) => d.map((x) => x[0]).sort().join(''));
      const letak = [], arah = [], pertama = {};
      kepingan.forEach((d, i) => {
        const w = d.map((x) => teks[ke(x)]), kunci = w.slice().sort().join(''), j = benar.indexOf(kunci);
        const stiker = d.map(ke), sisi = d.map((x) => x[0]);
        const saran = 'Cocokkan lagi stiker yang ditandai di sisi ' + nmSisi(d) + ' dengan kubus aslimu.';
        if (new Set(w).size < w.length)
          masalah.push({ judul: 'Satu keping ' + jenis + ' punya warna ' + nmWarna(d), saran: 'Satu keping tidak pernah punya dua stiker sewarna. ' + saran, stiker, sisi });
        else if (w.some((a) => w.includes(LAWAN[a]))) {
          const a = w.find((x) => w.includes(LAWAN[x]));
          masalah.push({ judul: WARNA[a].nama + ' dan ' + WARNA[LAWAN[a]].nama.toLowerCase() + ' bertemu di satu keping ' + jenis, saran: 'Di kubus asli dua warna itu selalu berseberangan. ' + saran, stiker, sisi });
        } else if (j < 0)
          masalah.push({ judul: 'Urutan warna keping sudut ' + nmWarna(d) + ' terbalik', saran, stiker, sisi });
        else if (pertama[j] !== undefined)
          masalah.push({ judul: 'Keping ' + nmWarna(d) + ' muncul dua kali', saran, stiker: stiker.concat(kepingan[pertama[j]].map(ke)), sisi: sisi.concat(kepingan[pertama[j]].map((x) => x[0])) });
        else {
          pertama[j] = i;
          let o;
          if (jenis === 'sudut') {
            o = w.findIndex((x) => x === 'U' || x === 'D');
            const target = kepingan[j].map((x) => x[0]);
            if (!target.every((x, q) => w[(q + o) % 3] === x)) {
              masalah.push({ judul: 'Urutan warna keping sudut ' + nmWarna(d) + ' terbalik', saran, stiker, sisi });
              return;
            }
          } else o = w[0] === kepingan[j][0][0] ? 0 : 1;
          letak.push(j); arah.push(o);
        }
      });
      return { letak, arah };
    };
    const s = cek(SUDUT, 'sudut'), t = cek(TEPI, 'tepi');
    if (masalah.length) return masalah;

    const jml = (a) => a.reduce((x, y) => x + y, 0);
    const bongkar = ' Kalau semua sudah cocok, kemungkinan kubusmu pernah dibongkar dan dipasang tidak pada tempatnya.';
    const tunjuk = (daftarKeping, arah) => {
      const i = arah.findIndex(Boolean);
      const d = daftarKeping[i < 0 ? 0 : i];
      return { stiker: d.map(ke), sisi: d.map((x) => x[0]), teks: nmSisi(d) };
    };
    if (jml(t.arah) % 2) {
      const d = tunjuk(TEPI, t.arah);
      masalah.push({ judul: 'Ada satu keping tepi yang terbalik', saran: 'Mulai periksa dari keping yang ditandai di sisi ' + d.teks + '.' + bongkar, stiker: d.stiker, sisi: d.sisi });
    }
    if (jml(s.arah) % 3) {
      const d = tunjuk(SUDUT, s.arah);
      masalah.push({ judul: 'Ada satu keping sudut yang terpuntir', saran: 'Mulai periksa dari keping yang ditandai di sisi ' + d.teks + '.' + bongkar, stiker: d.stiker, sisi: d.sisi });
    }
    if (!masalah.length && paritas(s.letak) !== paritas(t.letak)) {
      const i = Math.max(0, t.letak.findIndex((x, q) => x !== q)), d = TEPI[i];
      masalah.push({ judul: 'Ada dua keping yang tertukar tempat', saran: 'Mulai periksa dari keping yang ditandai di sisi ' + nmSisi(d) + '.' + bongkar, stiker: d.map(ke), sisi: d.map((x) => x[0]) });
    }
    return masalah;
  }

  /* ---------- Gambar 3D ---------- */

  const tenang = () => global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lembut = (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  function putarSumbu(p, v, a) {
    const c = Math.cos(a), s = Math.sin(a);
    if (v[0]) { const q = v[0] * s; return [p[0], p[1] * c - p[2] * q, p[1] * q + p[2] * c]; }
    if (v[1]) { const q = v[1] * s; return [p[0] * c + p[2] * q, p[1], -p[0] * q + p[2] * c]; }
    const q = v[2] * s;
    return [p[0] * c - p[1] * q, p[0] * q + p[1] * c, p[2]];
  }

  function gelapkan(hex, f) {
    const v = parseInt(hex.slice(1), 16);
    return 'rgb(' + [v >> 16, (v >> 8) & 255, v & 255].map((x) => Math.round(x * f)).join(',') + ')';
  }

  const JARAK = 8;

  class Tampilan {
    constructor(kanvas, opsi) {
      this.kanvas = kanvas;
      this.o = Object.assign({ yaw: -0.62, pitch: 0.5, zoom: 1, huruf: false, bayangan: true, geser: true, topeng: null, pinggir: 0 }, opsi);
      this.kubus = this.o.kubus || buat(3);
      this.yaw = this.o.yaw; this.pitch = this.o.pitch; this.zoom = this.o.zoom;
      this.gerak = null; this.panah = null; this.buka = 0; this.tanda = new Set(); this.aktif = -1; this.poli = [];
      this.lebar = this.tinggi = 0;
      if (this.o.geser) this.pasangGeser();
      if (global.ResizeObserver) new ResizeObserver(() => this.ukur()).observe(kanvas);
      this.ukur();
    }

    ukur() {
      const r = this.kanvas.getBoundingClientRect(), d = Math.min(2, global.devicePixelRatio || 1);
      if (!r.width || !r.height) return;
      this.lebar = r.width; this.tinggi = r.height; this.dpr = d;
      const w = Math.round(r.width * d), h = Math.round(r.height * d);
      if (this.kanvas.width !== w || this.kanvas.height !== h) { this.kanvas.width = w; this.kanvas.height = h; }
      this.gambar();
    }

    minta() {
      if (this.antre) return;
      this.antre = true;
      requestAnimationFrame(() => { this.antre = false; this.gambar(); });
    }

    pasangGeser() {
      const el = this.kanvas, jari = new Map();
      let jauh = 0, total = 0;
      el.addEventListener('pointerdown', (e) => {
        jari.set(e.pointerId, [e.clientX, e.clientY]); total = 0;
        el.setPointerCapture(e.pointerId); el.classList.add('digeser');
      });
      el.addEventListener('pointermove', (e) => {
        const a = jari.get(e.pointerId);
        if (!a) return;
        const dx = e.clientX - a[0], dy = e.clientY - a[1];
        jari.set(e.pointerId, [e.clientX, e.clientY]);
        if (jari.size === 2) {
          const [p, q] = [...jari.values()], j = Math.hypot(p[0] - q[0], p[1] - q[1]);
          if (jauh) this.aturZoom(this.zoom * j / jauh);
          jauh = j; return;
        }
        total += Math.abs(dx) + Math.abs(dy);
        if (this.buka > 0.5) return;
        this.yaw += dx * 0.01;
        this.pitch = Math.max(-1.45, Math.min(1.45, this.pitch + dy * 0.01));
        this.diputar = true;
        this.minta();
      });
      const lepas = (e) => {
        if (jari.delete(e.pointerId) && total < 6 && e.type === 'pointerup' && this.o.saatKetuk) {
          const r = el.getBoundingClientRect(), i = this.stikerDi(e.clientX - r.left, e.clientY - r.top);
          if (i >= 0) this.o.saatKetuk(i);
        }
        jauh = 0;
        if (!jari.size) el.classList.remove('digeser');
      };
      el.addEventListener('pointerup', lepas);
      el.addEventListener('pointercancel', lepas);
      el.addEventListener('wheel', (e) => {
        if (!e.ctrlKey) return;
        e.preventDefault(); this.aturZoom(this.zoom * Math.exp(-e.deltaY * 0.01));
      }, { passive: false });
      el.addEventListener('keydown', (e) => {
        const g = { ArrowLeft: [-0.2, 0], ArrowRight: [0.2, 0], ArrowUp: [0, -0.2], ArrowDown: [0, 0.2] }[e.key];
        if (!g) return;
        e.preventDefault(); e.stopPropagation();
        this.yaw += g[0]; this.pitch = Math.max(-1.45, Math.min(1.45, this.pitch + g[1]));
        this.minta();
      });
    }

    aturZoom(z) { this.zoom = Math.max(0.6, Math.min(1.7, z)); this.minta(); }

    stikerDi(x, y) {
      for (let i = this.poli.length - 1; i >= 0; i--) {
        const t = this.poli[i].t;
        let dalam = false;
        for (let a = 0, b = t.length - 1; a < t.length; b = a++)
          if ((t[a][1] > y) !== (t[b][1] > y) && x < (t[b][0] - t[a][0]) * (y - t[a][1]) / (t[b][1] - t[a][1]) + t[a][0]) dalam = !dalam;
        if (dalam) return this.poli[i].i;
      }
      return -1;
    }

    // Animasi umum; berhenti di nilai akhir bila pengguna memilih gerakan minimal.
    jalankan(durasi, langkah) {
      const id = (this.idAnim = (this.idAnim || 0) + 1);
      return new Promise((ok) => {
        if (tenang() || durasi <= 0 || document.hidden) { langkah(1); this.gambar(); return ok(true); }
        const mulai = performance.now();
        const tik = (now) => {
          if (id !== this.idAnim) return ok(false);
          const t = Math.max(0, Math.min(1, (now - mulai) / durasi));
          langkah(lembut(t)); this.gambar();
          if (t < 1) requestAnimationFrame(tik); else ok(true);
        };
        requestAnimationFrame(tik);
      });
    }

    tuntaskan() {
      this.idAnim = (this.idAnim || 0) + 1;
      if (this.gerak) { terapSatu(this.kubus, this.gerak.g); this.gerak = null; }
    }

    async putar(teks, durasi) {
      this.tuntaskan();
      const g = urai(teks, this.kubus.n);
      if (!g) return false;
      const sudut = (g.kali === 3 ? 1 : -g.kali) * Math.PI / 2;
      this.gerak = { g, sudut: 0 };
      const penuh = await this.jalankan(durasi * (g.kali === 2 ? 1.35 : 1), (t) => { if (this.gerak) this.gerak.sudut = sudut * t; });
      if (!penuh) return false;
      terapSatu(this.kubus, g); this.gerak = null; this.gambar();
      return true;
    }

    arahkan(yaw, pitch, durasi) {
      const y0 = this.yaw, p0 = this.pitch;
      let dy = (yaw - y0) % (2 * Math.PI);
      if (dy > Math.PI) dy -= 2 * Math.PI;
      if (dy < -Math.PI) dy += 2 * Math.PI;
      return this.jalankan(durasi === undefined ? 450 : durasi, (t) => { this.yaw = y0 + dy * t; this.pitch = p0 + (pitch - p0) * t; });
    }

    bukaJaring(ya) {
      const a = this.buka, b = ya ? 1 : 0;
      return this.jalankan(900, (t) => { this.buka = a + (b - a) * t; });
    }

    /* Proyeksi */
    siapkan() {
      const t = this.buka, k = 1 - t;
      const yaw = this.yaw * k, pitch = this.pitch * k;
      this.cy = Math.cos(yaw); this.sy = Math.sin(yaw); this.cp = Math.cos(pitch); this.sp = Math.sin(pitch);
      const muat = Math.min(this.lebar, this.tinggi * 1.02);
      const padat = muat / 3.95, rata = Math.min((this.lebar - this.o.pinggir) / 8.3, this.tinggi / 6.5);
      this.tengah = this.lebar / 2 - this.o.pinggir / 2 * t; // jaring bergeser supaya tidak tertutup tombol alat
      this.skala = (padat * k + rata * t) * (t > 0 ? 1 + (this.zoom - 1) * k : this.zoom);
      this.pusat = [t * 1, 0, t * 1];
      // Mata pengamat dalam koordinat kubus.
      this.mata = this.balikPutar([0, 0, JARAK]);
    }

    balikPutar(p) {
      const y = p[1] * this.cp + p[2] * this.sp, z = -p[1] * this.sp + p[2] * this.cp;
      return [p[0] * this.cy - z * this.sy, y, p[0] * this.sy + z * this.cy];
    }

    ruang(p) {
      const a = p[0] - this.pusat[0], b = p[1] - this.pusat[1], c = p[2] - this.pusat[2];
      const x = a * this.cy + c * this.sy, z = -a * this.sy + c * this.cy;
      return [x, b * this.cp - z * this.sp, b * this.sp + z * this.cp];
    }

    layar(p) {
      const q = this.ruang(p), f = JARAK / (JARAK - q[2]) * this.skala;
      return [this.tengah + q[0] * f, this.tinggi / 2 - q[1] * f];
    }

    gambar() {
      const x = this.kanvas.getContext('2d');
      if (!x || !this.lebar) return;
      x.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      x.clearRect(0, 0, this.lebar, this.tinggi);
      this.x = x; this.poli = [];
      this.siapkan();
      if (this.o.bayangan && this.buka < 1) this.gambarBayangan();
      if (this.buka > 0) this.gambarJaring(); else this.gambarPadat();
      if (this.panah && !this.gerak && this.buka === 0) this.gambarPanah(this.panah);
    }

    gambarBayangan() {
      const x = this.x, s = this.skala, cy = this.tinggi / 2 + s * 1.72, k = 1 - this.buka;
      x.save();
      x.translate(this.lebar / 2, Math.min(cy, this.tinggi - s * 0.16)); x.scale(1, 0.16);
      const g = x.createRadialGradient(0, 0, s * 0.2, 0, 0, s * 1.55);
      g.addColorStop(0, 'rgba(0,0,0,' + 0.34 * k + ')'); g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g; x.beginPath(); x.arc(0, 0, s * 1.55, 0, 7); x.fill();
      x.restore();
    }

    bidang(titik, isi, garis) {
      const x = this.x;
      x.beginPath();
      titik.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])));
      x.closePath();
      if (isi) { x.fillStyle = isi; x.fill(); }
      if (garis) { x.strokeStyle = garis; x.lineWidth = 1; x.lineJoin = 'round'; x.stroke(); }
    }

    // Satu stiker bersudut bulat. pusat, e1 (kanan), e2 (atas) dalam ruang kubus.
    stiker(pusat, e1, e2, warna, terang, i, huruf) {
      const r = 0.24, h = 0.86, t = [];
      const titik = (a, b) => this.layar([0, 1, 2].map((q) => pusat[q] + e1[q] * a + e2[q] * b));
      [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]].forEach(([sx, sy, k]) => {
        for (let j = 0; j <= 4; j++) {
          const a = (k + j / 4) * Math.PI / 2;
          t.push(titik(sx * (h - r) + Math.cos(a) * r, sy * (h - r) + Math.sin(a) * r));
        }
      });
      const w = WARNA[warna], tanda = this.tanda.has(i);
      this.bidang(t, gelapkan(w ? w.hex : warna === '-' ? '#4A4D51' : KOSONG, terang));
      this.poli.push({ i, t });
      if (tanda) this.arsir(t);
      if (i === this.aktif || tanda) {
        const x = this.x;
        this.jalur(t); x.lineJoin = 'round';
        x.strokeStyle = '#000'; x.lineWidth = 6; x.stroke();
        x.strokeStyle = '#fff'; x.lineWidth = 2.5; x.stroke();
      }
      if (huruf && w) {
        const o = titik(0, 0), a = titik(1, 0), b = titik(0, -1), x = this.x, s = 0.95;
        x.save();
        x.transform(a[0] - o[0], a[1] - o[1], b[0] - o[0], b[1] - o[1], o[0], o[1]);
        x.scale(s / 10, s / 10);
        x.font = '700 10px Rubik, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
        x.fillStyle = w.teks; x.fillText(w.huruf, 0, 0.6);
        x.restore();
      }
    }

    jalur(t) {
      const x = this.x;
      x.beginPath(); t.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath();
    }

    arsir(t) {
      const x = this.x, xs = t.map((p) => p[0]), ys = t.map((p) => p[1]);
      const a = Math.min(...xs), b = Math.max(...xs), c = Math.min(...ys), d = Math.max(...ys);
      x.save(); this.jalur(t); x.clip();
      x.strokeStyle = 'rgba(0,0,0,.75)'; x.lineWidth = Math.max(2, (b - a) / 9);
      for (let q = a - (d - c); q < b; q += (b - a) / 3) { x.beginPath(); x.moveTo(q, d); x.lineTo(q + d - c, c); x.stroke(); }
      x.restore();
    }

    terangDari(nr) {
      return Math.max(0.91, Math.min(1, 0.93 + nr[1] * 0.07 + nr[2] * 0.03 - Math.abs(nr[0]) * 0.03));
    }

    gambarPadat() {
      const k = this.kubus, n = k.n, g = this.gerak;
      let potong = [{ a: -1, b: 1, sudut: 0, v: [0, 0, 1] }];
      if (g) {
        const v = ARAH[g.g.muka], atas = 1 - 2 * g.g.dari / n, bawah = 1 - 2 * (g.g.sampai + 1) / n;
        potong = [{ a: -1, b: bawah, sudut: 0, v }, { a: bawah, b: atas, sudut: g.sudut, v }, { a: atas, b: 1, sudut: 0, v }]
          .filter((s) => s.b - s.a > 1e-6);
        const m = this.mata[0] * v[0] + this.mata[1] * v[1] + this.mata[2] * v[2];
        const jarak = (s) => (m > s.b ? m - s.b : m < s.a ? s.a - m : 0);
        potong.sort((p, q) => jarak(q) - jarak(p));
      }
      potong.forEach((s) => this.gambarPotong(s, n));
    }

    gambarPotong(s, n) {
      const v = s.v, pt = (p) => (s.sudut ? putarSumbu(p, v, s.sudut) : p);
      const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
      const e1 = v[0] ? [0, 1, 0] : v[1] ? [0, 0, 1] : [1, 0, 0];
      const e2 = [v[1] * e1[2] - v[2] * e1[1], v[2] * e1[0] - v[0] * e1[2], v[0] * e1[1] - v[1] * e1[0]];
      const sudut = (h, i, j) => pt([0, 1, 2].map((q) => v[q] * h + e1[q] * i + e2[q] * j));
      const muka = [
        { n: v, d: s.b, t: [[s.b, -1, -1], [s.b, 1, -1], [s.b, 1, 1], [s.b, -1, 1]], dalam: s.b < 1 - 1e-6 },
        { n: v.map((q) => -q), d: -s.a, t: [[s.a, -1, -1], [s.a, 1, -1], [s.a, 1, 1], [s.a, -1, 1]], dalam: s.a > -1 + 1e-6 },
        { n: e1, d: 1, t: [[s.a, 1, -1], [s.b, 1, -1], [s.b, 1, 1], [s.a, 1, 1]] },
        { n: e1.map((q) => -q), d: 1, t: [[s.a, -1, -1], [s.b, -1, -1], [s.b, -1, 1], [s.a, -1, 1]] },
        { n: e2, d: 1, t: [[s.a, -1, 1], [s.b, -1, 1], [s.b, 1, 1], [s.a, 1, 1]] },
        { n: e2.map((q) => -q), d: 1, t: [[s.a, -1, -1], [s.b, -1, -1], [s.b, 1, -1], [s.a, 1, -1]] }
      ];
      const tampak = [];
      muka.forEach((m) => {
        const nr = pt(m.n);
        if (dot(nr, this.mata) <= m.d + 1e-6) return;
        this.bidang(m.t.map((t) => this.layar(sudut(...t))), m.dalam ? '#26282A' : '#0C0C0C', m.dalam ? '#0C0C0C' : '#2E3032');
        if (!m.dalam) tampak.push({ kunci: m.n.map((q) => Math.round(q)).join(), nr });
      });
      this.kubus.stiker.forEach((st) => {
        const f = tampak.find((q) => q.kunci === st.n.join());
        if (!f) return;
        const h = dot(st.p, v) / n;
        if (s.sudut || this.gerak) { if (h < s.a || h > s.b) return; }
        const c = st.p.map((q, i) => (st.n[i] ? st.n[i] * 1.004 : q / n));
        const [a, b] = this.sumbuMuka(st.n, n);
        const i = indeks(n, st);
        this.stiker(pt(c), pt(a), pt(b), this.warnaStiker(st), this.terangDari(this.ruang([0, 1, 2].map((q) => f.nr[q] + this.pusat[q]))), i, this.o.huruf);
      });
    }

    warnaStiker(st) { return this.o.topeng && !this.o.topeng(st) ? '-' : st.c; }

    // Arah kanan dan atas pada tiap sisi, sesuai cara sisi itu dibaca.
    sumbuMuka(nv, n) {
      const q = 1 / n;
      switch (sisiDari(nv)) {
        case 'U': return [[q, 0, 0], [0, 0, -q]];
        case 'D': return [[q, 0, 0], [0, 0, q]];
        case 'F': return [[q, 0, 0], [0, q, 0]];
        case 'B': return [[-q, 0, 0], [0, q, 0]];
        case 'R': return [[0, 0, -q], [0, q, 0]];
        default: return [[0, 0, q], [0, q, 0]];
      }
    }

    // Sisi-sisi berengsel: dari kubus tertutup sampai jaring-jaring datar.
    engsel(f, u, v) {
      const a = (1 - this.buka) * Math.PI / 2, c = Math.cos(a), s = Math.sin(a);
      switch (f) {
        case 'F': return [u, v, 1];
        case 'R': return [1 + (u + 1) * c, v, 1 - (u + 1) * s];
        case 'L': return [-1 - (1 - u) * c, v, 1 - (1 - u) * s];
        case 'U': return [u, 1 + (v + 1) * c, 1 - (v + 1) * s];
        case 'D': return [u, -1 - (1 - v) * c, 1 - (1 - v) * s];
        default: return [1 + 2 * c + (u + 1) * Math.cos(2 * a), v, 1 - 2 * s - (u + 1) * Math.sin(2 * a)];
      }
    }

    gambarJaring() {
      const n = this.kubus.n, teks = this.kubus.stiker;
      const isi = {};
      teks.forEach((s) => { isi[indeks(n, s)] = this.warnaStiker(s); });
      const muka = SISI.map((f) => {
        const t = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => this.engsel(f, u, v));
        const r = t.map((p) => this.ruang(p)), l = t.map((p) => this.layar(p));
        let luas = 0;
        l.forEach((p, i) => { const q = l[(i + 1) % 4]; luas += p[0] * q[1] - q[0] * p[1]; });
        return { f, l, z: (r[0][2] + r[2][2]) / 2, depan: luas < 0 };
      }).sort((a, b) => a.z - b.z);
      muka.forEach((m) => {
        this.bidang(m.l, m.depan ? '#0C0C0C' : '#26282A', m.depan ? '#2E3032' : '#0C0C0C');
        if (!m.depan) return;
        const o = SISI.indexOf(m.f) * n * n;
        for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
          const u = (2 * c - n + 1) / n, v = (n - 1 - 2 * r) / n, p = this.engsel(m.f, u, v);
          const a = this.engsel(m.f, u + 1 / n, v).map((q, i) => q - p[i]), b = this.engsel(m.f, u, v + 1 / n).map((q, i) => q - p[i]);
          this.stiker(p, a, b, isi[o + r * n + c], 1, o + r * n + c, this.o.huruf);
        }
      });
    }

    // Panah arah putaran di lapis yang akan digerakkan.
    gambarPanah(teks) {
      const n = this.kubus.n, g = urai(teks, n);
      if (!g) return;
      const v = ARAH[g.muka], h = 1 - (g.dari + g.sampai + 1) / n, arah = g.kali === 3 ? 1 : -1;
      const x = this.x, lebar = (g.sampai - g.dari + 1) / n;
      Object.values(ARAH).forEach((nv) => {
        if (nv[0] * v[0] + nv[1] * v[1] + nv[2] * v[2]) return;
        if (nv[0] * this.mata[0] + nv[1] * this.mata[1] + nv[2] * this.mata[2] <= 1.25) return;
        const d = [v[1] * nv[2] - v[2] * nv[1], v[2] * nv[0] - v[0] * nv[2], v[0] * nv[1] - v[1] * nv[0]].map((q) => q * arah);
        const t = (s, w) => this.layar([0, 1, 2].map((q) => nv[q] * 1.02 + v[q] * (h + w) + d[q] * s));
        const b = Math.min(0.09, lebar * 0.3), k = Math.min(0.24, lebar * 0.72);
        const ekor = g.kali === 2 ? [-0.82, -0.02] : [-0.72];
        const kepala = (s) => [t(s, -b), t(s, -k), t(s + 0.34, 0), t(s, k), t(s, b)];
        const jalur = ekor.map((s) => {
          const ujung = g.kali === 2 ? s + 0.34 : 0.34;
          return [t(s, b), t(s, -b), ...kepala(ujung)];
        });
        jalur.forEach((p) => {
          this.jalur(p); x.lineJoin = 'round';
          x.strokeStyle = '#000'; x.lineWidth = 7; x.stroke();
          x.fillStyle = '#fff'; x.fill();
        });
      });
    }
  }

  /* ---------- Pemutar langkah ---------- */

  class Pemutar {
    // awal: teks kondisi; langkah: larik notasi; saatUbah(pemutar) dipanggil tiap posisi berubah.
    constructor(tampilan, opsi) {
      this.t = tampilan; this.kecepatan = 1; this.saatUbah = opsi.saatUbah || (() => {}); this.tunjuk = opsi.tunjuk !== false;
      this.muat(opsi.n || 3, opsi.awal, opsi.langkah);
    }
    muat(n, awal, langkah) {
      this.jeda(); this.t.tuntaskan();
      this.n = n; this.awal = awal; this.langkah = langkah; this.i = 0;
      this.t.kubus = buat(n, awal); this.segar();
    }
    segar() {
      this.t.panah = this.tunjuk && this.i < this.langkah.length ? this.langkah[this.i] : null;
      this.t.gambar(); this.saatUbah(this);
    }
    lama() { return 620 / this.kecepatan; }
    async maju() {
      if (this.i >= this.langkah.length) return false;
      const g = this.langkah[this.i++];
      this.t.panah = null; this.saatUbah(this);
      const ok = await this.t.putar(g, this.lama());
      if (ok) this.segar();
      return ok;
    }
    async mundur() {
      this.jeda();
      if (!this.i) return;
      const g = balik(this.langkah[--this.i]);
      this.t.panah = null; this.saatUbah(this);
      if (await this.t.putar(g, this.lama())) this.segar();
    }
    async main() {
      if (this.jalan) return;
      if (this.i >= this.langkah.length) this.lompat(0);
      const id = (this.jalan = {});
      this.saatUbah(this);
      while (this.jalan === id && this.i < this.langkah.length) {
        await this.maju();
        if (this.jalan === id && this.i < this.langkah.length) await new Promise((r) => setTimeout(r, 420 / this.kecepatan));
      }
      if (this.jalan === id) { this.jalan = null; this.saatUbah(this); }
    }
    jeda() { if (this.jalan) { this.jalan = null; this.saatUbah(this); } }
    lompat(i) {
      this.jeda(); this.t.tuntaskan();
      this.i = Math.max(0, Math.min(this.langkah.length, i));
      this.t.kubus = terap(buat(this.n, this.awal), this.langkah.slice(0, this.i));
      this.segar();
    }
  }

  global.Kubus = {
    SISI, NAMA_SISI, WARNA, buat, salin, terap, teksDari, teksSelesai, urai, daftar, balik, kalimat, selesai,
    warnaMuka, periksa, hitung, Tampilan, Pemutar,
    acak: (n, alg) => teksDari(terap(buat(n), alg))
  };
  if (typeof module !== 'undefined') module.exports = global.Kubus;
})(typeof window !== 'undefined' ? window : globalThis);
