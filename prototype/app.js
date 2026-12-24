/* Perilaku bersama semua halaman prototipe. */
(function () {
  'use strict';
  const K = window.Kubus;
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => [...(el || document).querySelectorAll(s)];

  const simpan = {
    ambil(k) { try { return localStorage.getItem('rcs-' + k); } catch (e) { return null; } },
    taruh(k, v) { try { v === null ? localStorage.removeItem('rcs-' + k) : localStorage.setItem('rcs-' + k, v); } catch (e) { /* penyimpanan dimatikan */ } }
  };

  function aturPeran(p) {
    simpan.taruh('peran', p);
    document.documentElement.dataset.peran = p;
  }

  let waktuRoti;
  function roti(teks) {
    let el = $('.roti');
    if (!el) { el = document.createElement('div'); el.className = 'roti'; el.setAttribute('role', 'status'); document.body.append(el); }
    el.textContent = teks; el.hidden = false;
    clearTimeout(waktuRoti); waktuRoti = setTimeout(() => { el.hidden = true; }, 3200);
  }

  function buatEl(tag, props, ...anak) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (k === 'data') Object.assign(el.dataset, v);
      else if (k in el && k !== 'style') el[k] = v;
      else el.setAttribute(k, v);
    }
    el.append(...anak.filter((a) => a !== null && a !== undefined));
    return el;
  }

  // Warna ubin langkah = warna tengah sisi yang diputar, dari posisi pegang awal.
  function warnaLangkah(n, awal, langkah) {
    const k = K.buat(n, awal);
    return langkah.map((g) => {
      const u = K.urai(g, n), w = u && !u.seluruh && u.dari === 0 ? K.warnaMuka(k, u.muka) : null;
      if (u && u.seluruh) K.terap(k, g);
      return w;
    });
  }

  /* Merakit pemutar langkah pada elemen yang punya <canvas>, [data-aksi], .rangkai, dan seterusnya. */
  function pemutar(akar, o) {
    const kanvas = $('canvas', akar);
    const tampilan = new K.Tampilan(kanvas, Object.assign({ kubus: K.buat(o.n || 3, o.awal) }, o.tampilan));
    const daftar = o.rangkai === undefined ? $('.rangkai', akar) : o.rangkai;
    let warna = [];
    const segarkan = (p) => {
      if (daftar) $$('.ubin', daftar).forEach((u, i) => {
        u.classList.toggle('lewat', i < p.i - (p.t.gerak || p.jalan ? 1 : 0) && !(p.i >= p.langkah.length && !p.t.gerak && !p.jalan));
        u.classList.toggle('kini', i === p.i && !p.jalan);
        if (i === Math.min(p.i, p.langkah.length - 1) && p.jalan && daftar.scrollWidth > daftar.clientWidth + 4)
          daftar.scrollTo({ left: u.offsetLeft - daftar.clientWidth / 2, behavior: 'smooth' });
      });
      const set = (a, mati) => $$('[data-aksi="' + a + '"]', akar).forEach((b) => { b.disabled = mati; });
      set('mundur', p.i === 0); set('awal', p.i === 0); set('maju', p.i >= p.langkah.length);
      $$('[data-aksi="main"]', akar).forEach((b) => {
        const [mainkan, jeda] = $$('.ik', b);
        const habis = p.i >= p.langkah.length;
        mainkan.toggleAttribute('hidden', !!p.jalan); jeda.toggleAttribute('hidden', !p.jalan);
        b.setAttribute('aria-label', p.jalan ? 'Jeda' : habis ? 'Putar ulang' : 'Mainkan');
      });
      if (o.saatUbah) o.saatUbah(p, warna);
    };
    const susun = (p) => {
      warna = warnaLangkah(p.n, p.awal, p.langkah);
      if (!daftar) return;
      daftar.replaceChildren(...p.langkah.map((g, i) => {
        const b = buatEl('button', { className: 'ubin', type: 'button', textContent: g, title: K.kalimat(g, p.n, warna[i]) });
        b.dataset.w = warna[i] || 'U';
        b.setAttribute('aria-label', 'Langkah ' + (i + 1) + ', ' + g + '. ' + b.title);
        b.addEventListener('click', () => { p.lompat(i); });
        return buatEl('li', {}, b);
      }));
    };
    const p = new K.Pemutar(tampilan, { n: o.n || 3, awal: o.awal, langkah: o.langkah, tunjuk: o.tunjuk });
    susun(p);
    p.saatUbah = segarkan; segarkan(p);
    p.ganti = (n, awal, langkah) => { p.saatUbah = () => {}; p.muat(n, awal, langkah); susun(p); p.saatUbah = segarkan; segarkan(p); };
    akar.addEventListener('click', (e) => {
      const b = e.target.closest('[data-aksi]');
      if (!b || !akar.contains(b)) return;
      const a = b.dataset.aksi;
      if (a === 'main') p.jalan ? p.jeda() : p.main();
      if (a === 'maju') { p.jeda(); p.maju(); }
      if (a === 'mundur') p.mundur();
      if (a === 'awal') p.lompat(0);
      if (a === 'laju') {
        p.kecepatan = +b.dataset.laju;
        $$('[data-aksi="laju"]', akar).forEach((x) => x.setAttribute('aria-pressed', x === b));
      }
    });
    alat(akar, tampilan);
    return p;
  }

  // Tombol bantu di samping kubus: perbesar, perkecil, huruf warna, kembalikan sudut pandang.
  function alat(akar, t) {
    const y = t.yaw, q = t.pitch;
    akar.addEventListener('click', (e) => {
      const b = e.target.closest('[data-alat]');
      if (!b) return;
      if (b.dataset.alat === 'besar') t.aturZoom(t.zoom * 1.15);
      if (b.dataset.alat === 'kecil') t.aturZoom(t.zoom / 1.15);
      if (b.dataset.alat === 'pulih') { t.zoom = t.o.zoom; t.arahkan(y, q); }
      if (b.dataset.alat === 'huruf') { t.o.huruf = !t.o.huruf; b.setAttribute('aria-pressed', t.o.huruf); t.gambar(); }
    });
  }

  // Pratinjau diam: <canvas data-kubus data-ukuran="3" data-alg="..." data-teks="...">
  function pasangMini(akar) {
    $$('canvas[data-kubus]', akar).forEach((c) => {
      const n = +(c.dataset.ukuran || 3);
      const kubus = K.buat(n, c.dataset.teks);
      if (c.dataset.alg) K.terap(kubus, c.dataset.alg);
      new K.Tampilan(c, { kubus, geser: false, topeng: topeng(c.dataset.topeng, n), zoom: +(c.dataset.zoom || 1) });
      c.removeAttribute('data-kubus');
    });
  }

  // Menyamarkan keping yang tidak dibahas. Dihitung dari tempat asal keping (putih di atas).
  function topeng(nama, n) {
    if (!nama) return null;
    const m = n - 1, asal = K.buat(n).stiker.map((s) => s.p);
    const jenis = (p) => p.filter((q) => Math.abs(q) === m).length;
    const uji = {
      pusat: (p) => jenis(p) === 1,
      tepi: (p) => jenis(p) === 2,
      sudut: (p) => jenis(p) === 3,
      lapis1: (p) => p[1] === m || jenis(p) === 1,
      lapis2: (p) => p[1] >= 0 || jenis(p) === 1,
      palangputih: (p) => jenis(p) === 1 || (p[1] === m && jenis(p) === 2),
      palangkuning: (p) => !(p[1] === -m && jenis(p) === 3),
      hanya1: (p) => p[1] === m, hanya2: (p) => p[1] === 0, hanya3: (p) => p[1] === -m
    }[nama];
    return uji ? (s) => uji(asal[s.asal]) : null;
  }

  // Di ponsel tabel tampil sebagai kartu; judul kolom ditempel ke tiap sel.
  function labeli(tabel) {
    const judul = $$('th', tabel).map((th) => ($('.sr', th) ? '' : th.textContent));
    $$('tbody tr', tabel).forEach((tr) => [...tr.children].forEach((td, i) => { if (judul[i]) td.dataset.l = judul[i]; }));
  }

  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-keluar]')) { aturPeran('tamu'); location.href = 'beranda.html'; }
  });

  window.App = { $, $$, buatEl, simpan, aturPeran, roti, pemutar, alat, pasangMini, labeli, topeng, warnaLangkah, peran: () => document.documentElement.dataset.peran };
  pasangMini(document);
  // Huruf di stiker baru benar setelah font selesai dimuat.
  if (document.fonts) document.fonts.ready.then(() => window.dispatchEvent(new Event('resize')));
})();

/* Kemajuan belajar contoh: empat materi selesai, satu sedang dipelajari. */
window.Belajar = {
  status() {
    const s = App.simpan.ambil('belajar');
    try { if (s) return JSON.parse(s); } catch (e) { /* data rusak: pakai contoh */ }
    return { 'bagian-kubus': 'selesai', notasi: 'selesai', 'tiga-lapis': 'selesai', 'palang-putih': 'selesai', 'sudut-putih': 'sedang' };
  },
  atur(slug, nilai) { App.simpan.taruh('belajar', JSON.stringify(Object.assign(this.status(), { [slug]: nilai }))); }
};
