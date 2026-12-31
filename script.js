// Kategori produk
const CATS = [
  ['Makanan', 'utensils'],
  ['Minuman', 'cup-soda'],
  ['Camilan', 'cookie'],
  ['Kue', 'cake-slice']
];

// Hero beranda
const HERO_DETIK = 5; // jeda per detik
const HERO = [
  { lencana: 'PROMO KELAS',    judul: 'Jajanan Karya Siswa SMK',         teks: 'Beli langsung dari teman sekolah, ready atau pre-order.' },
  { lencana: 'MUDAH DIPESAN',  judul: 'Pesan Lewat WhatsApp',            teks: 'Pilih produk, isi form singkat, dan pesananmu langsung terkirim ke penjual.' },
  { lencana: 'RATING PENJUAL', judul: 'Belanja dari Penjual Terpercaya', teks: 'Lihat rating dan ulasan penjual sebelum kamu memesan.' },
  { lencana: 'JUALAN KELAS',   judul: 'Punya Produk Hasil Praktek?',     teks: 'Daftar jadi penjual dan hitung harga untungmu dengan kalkulator.' }
];

// tampilan footer
const JANJI = [
  ['shield-check',    'Dibuat siswa sendiri', 'Setiap produk hasil praktek siswa di SMK Negeri Kabuh.'],
  ['clock',           'Pesanan cepat masuk kepenjual',  'Pesanan langsung terkirim ke penjual setelah dikonfirmasi.'],
  ['heart-handshake', 'Rating jujur',         'Ulasan hanya dari pembeli yang benar-benar memesan.']
];

// Pintasan querySelector
const $ = (selector, root = document) => root.querySelector(selector);

// Escape input pengguna sebelum masuk ke html
const esc = (teks) => String(teks ?? '').replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));

// rupiah 12000 ke "Rp 12.000"
const rp = (angka) => 'Rp ' + Number(angka || 0).toLocaleString('id-ID');

// id unik sederhana

// alert notif
// sukses / peringatan ringan: hilang sendiri, tanpa X
const tutup = (el, selesai) => { el.classList.add('out'); return setTimeout(selesai, 150); };
const toast = (pesan, jenis = 'ok') => {
  const el = $('#toast-ok');
  clearTimeout(toast.t);
  clearTimeout(toast.u);
  el.hidden = true;
  void el.offsetWidth; // ulang animasi
  el.className = jenis;
  el.textContent = pesan;
  el.hidden = false;
  toast.t = setTimeout(() => { toast.u = tutup(el, () => { el.hidden = true; }); }, 3000);
};

// error sistem: tetap tampil sampai ditutup
const TERJEMAH = [
  [/rate limit/i, 'Batas pengiriman email tercapai, coba lagi nanti'],
  [/already registered/i, 'Email sudah terdaftar'],
  [/duplicate key.*wa/i, 'Nomor WhatsApp sudah dipakai'],
  [/failed to fetch|network/i, 'Koneksi bermasalah, periksa internetmu'],
  [/row-level security|permission denied/i, 'Kamu tidak punya akses']
];
const notifError = (pesan) => {
  const teks = TERJEMAH.find(([pola]) => pola.test(pesan))?.[1] || pesan;
  if (/melebihi stok|jumlah harus|terlalu ramai|maksimal|foto|sudah dinilai/i.test(teks)) return toast(teks, 'warn');
  const wadah = $('#toast-err');
  if ([...wadah.children].some((x) => x.firstChild.textContent === teks)) return;
  if (wadah.children.length >= 3) wadah.firstChild.remove();
  const kotak = document.createElement('div');
  const isi = document.createElement('span');
  const x = document.createElement('button');
  isi.textContent = teks;
  x.type = 'button';
  x.textContent = '✕';
  x.setAttribute('aria-label', 'Tutup');
  x.onclick = () => tutup(kotak, () => kotak.remove());
  kotak.append(isi, x);
  wadah.append(kotak);
};

// error di form; tombol bergoyang kalau soal password
const fail = (pesan) => {
  $('#err').textContent = pesan;
  const b = $('#view form .btn.y');
  b?.classList.remove('muat');
  if (b && /password/i.test(pesan)) {
    b.classList.remove('goyang');
    void b.offsetWidth; // ulang animasi
    b.classList.add('goyang');
  }
};


function konfirmasi({ judul, teks, ya = 'Ya', batal = 'Batal', icon = 'trash-2' }) {
  return new Promise((selesai) => {
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `<div class="dlg glass" role="alertdialog" aria-modal="true" aria-labelledby="dj" aria-describedby="dt">
      <div class="dlg-ic"><i data-lucide="${esc(icon)}"></i></div>
      <h3 id="dj">${esc(judul)}</h3>
      <p id="dt">${esc(teks)}</p>
      <div class="dlg-btns">
        <button type="button" class="btn o" data-r="0">${esc(batal)}</button>
        <button type="button" class="btn red" data-r="1">${esc(ya)}</button>
      </div></div>`;
    document.body.appendChild(modal);
    lucide.createIcons();

    const fokusAwal = document.activeElement;

    const tutup = (hasil) => {
      document.removeEventListener('keydown', tombolEsc);
      modal.classList.remove('on');
      setTimeout(() => {
        modal.remove();
        if (fokusAwal && fokusAwal.focus) fokusAwal.focus();
      }, 300);
      selesai(hasil);
    };
    const tombolEsc = (e) => { if (e.key === 'Escape') tutup(false); };

    modal.addEventListener('click', (e) => {
      const tombol = e.target.closest('[data-r]');
      if (tombol) tutup(tombol.dataset.r === '1');
      else if (e.target === modal) tutup(false); // klik di luar = batal
    });
    document.addEventListener('keydown', tombolEsc);
    requestAnimationFrame(() => {
      modal.classList.add('on');
      modal.querySelector('[data-r="0"]').focus();
    });
  });
}


const sb = supabase.createClient(ENV.url, ENV.key);
let db = { kk_sellers: [], kk_products: [], kk_orders: [], kk_reviews: [] };
let uidSaya = null;
const Storage = {
  getAll: (k) => db[k],
  getById: (k, id) => db[k].find((x) => x.id === id),
  getObj(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  setObj(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { notifError('Gagal menyimpan riwayat'); } }
};
const hasil = ({ data, error }) => { if (error) { notifError(error.message); throw error; } return data; };
// shortcut: memuat maks. 1000 baris per tabel; tambah paginasi kalau sudah lebih
async function load() {
  uidSaya = (await sb.auth.getSession()).data.session?.user.id || null;
  const [s, p, r, o, m] = (await Promise.all([
    sb.from('sellers').select(),
    sb.from('products').select().order('dibuat', { ascending: false }),
    sb.from('reviews').select('sellerId,rating,komentar,namaPembeli,tanggal').order('tanggal'),
    uidSaya ? sb.from('orders').select().order('tanggal') : { data: [] },
    sb.rpc('pesanan_saya', { ids: Storage.getObj('kk_my') || [] })
  ])).map(hasil);
  db = { kk_sellers: s, kk_products: p, kk_reviews: r, kk_orders: [...new Map([...o, ...m].map((x) => [x.id, x])).values()] };
}

// Penjual yang sedang login
const me = () => Storage.getById('kk_sellers', uidSaya);

// 08xx ke 628xx
function toWA(nomor) {
  let d = String(nomor).replace(/\D/g, '');
  if (d.startsWith('0')) d = '62' + d.slice(1);
  else if (d.startsWith('8')) d = '62' + d;
  return d;
}

const validWA = (nomor) => /^628\d{8,11}$/.test(toWA(nomor));

// link wa.me berisi pesan pesanan yang sudah di-encode
function waLink(pesanan, produk, penjual) {
  const teks = `Halo ${penjual.toko}, saya mau pesan:\n`
    + `Produk: ${produk.nama}\n`
    + `Jumlah: ${pesanan.jumlah}\n`
    + `Total: ${rp(pesanan.total)}\n`
    + `Tipe: ${produk.status === 'ready' ? 'Ready' : 'Pre-Order'}\n`
    + `Nama: ${pesanan.namaPembeli}\n`
    + `Kelas: ${pesanan.kelasPembeli}\n`
    + `Catatan: ${pesanan.catatan || '-'}`;
  return `https://wa.me/${toWA(penjual.wa)}?text=${encodeURIComponent(teks)}`;
}


function compress(file, maxW) {
  return new Promise((ok, tolak) => {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return tolak('Hanya file JPG/PNG/WebP');
    if (file.size > 5 * 1024 * 1024) return tolak('Ukuran foto maksimal 5 MB');

    const pembaca = new FileReader();
    pembaca.onload = () => {
      const gambar = new Image();
      gambar.onload = () => {
        const w = Math.min(maxW, gambar.width);
        const h = gambar.height * w / gambar.width;
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(gambar, 0, 0, w, h);
        ok(canvas.toDataURL('image/jpeg', 0.7));
      };
      gambar.onerror = () => tolak('File gambar rusak');
      gambar.src = pembaca.result;
    };
    pembaca.readAsDataURL(file);
  });
}


const hargaRek = (modal, margin) => Math.ceil(modal / (1 - margin / 100) / 500) * 500;


const st = { q: '', kat: '' };   // kata kunci dan kategor
let tmp = { fotos: [] };         // foto sementara saat upload

const sellerOf = (id) => Storage.getById('kk_sellers', id);

// rata-rata rating dan jumlah ulasan satu penjual
function ratingOf(sellerId) {
  const ulasan = Storage.getAll('kk_reviews').filter((x) => x.sellerId === sellerId);
  return {
    n: ulasan.length,
    avg: ulasan.length ? ulasan.reduce((total, x) => total + x.rating, 0) / ulasan.length : 0
  };
}

// bintang dan angka rating penjual
const star = (sellerId) => {
  const r = ratingOf(sellerId);
  return `<span class="rate"><i data-lucide="star"></i>${r.n ? r.avg.toFixed(1) + ' (' + r.n + ')' : 'Baru'}</span>`;
};

// gambar, atau placeholder
const img = (src, alt, kelas = '') => src
  ? `<img class="${kelas}" src="${esc(src)}" alt="${esc(alt)}" loading="lazy">`
  : `<div class="ph ${kelas}" role="img" aria-label="${esc(alt)}"><i data-lucide="image"></i></div>`;

// input berlabel
const fld = (nama, label, tipe, nilai = '', extra = '') =>
  `<label>${label}<input class="in" name="${nama}" type="${tipe}" value="${esc(nilai)}" ${extra}></label>`;

// input label dan ikon di kiri
const fldi = (nama, label, tipe, ikon, nilai = '', extra = '') =>
  `<label>${label}<span class="inp"><i data-lucide="${ikon}"></i><input class="in" name="${nama}" type="${tipe}" value="${esc(nilai)}" ${extra}></span></label>`;

// tombol kembali
const back = (href) => `<a class="back" href="${href}" aria-label="Kembali"><i data-lucide="arrow-left"></i></a>`;

const nf = () => '<p class="empty">Halaman tidak ditemukan.</p>';

// panel samping login atau daftar (desktop)
const authSide = `<aside class="auth-side"><h2>Jualan hasil praktek jadi lebih mudah</h2><ul>
  <li><i data-lucide="calculator"></i>Hitung harga jual dengan kalkulator margin</li>
  <li><i data-lucide="camera"></i>Upload foto produk langsung dari HP</li>
  <li><i data-lucide="star"></i>Kumpulkan rating dari pembeli</li></ul></aside>`;

// header login atau daftar (HP/tablet)
function authTop(aktif) {
  const login = aktif === 'login';
  return `<div class="auth-top">
    <a class="auth-back" href="/" aria-label="Kembali ke beranda"><i data-lucide="arrow-left"></i></a>
    <span class="auth-brand"><i data-lucide="package"></i>Kotak Kelas</span>
    <span class="auth-ic"><i data-lucide="${login ? 'store' : 'sparkles'}"></i></span>
    <h1>${login ? 'Halo, Penjual!' : 'Buka Tokomu'}</h1>
    <p>${login ? 'Masuk untuk kelola produk dan pesananmu.' : 'Daftar dan mulai jualan hasil praktek kelasmu.'}</p></div>`;
}

// card produk di daftar
function cardP(p) {
  const s = sellerOf(p.sellerId) || {};
  return `<a class="card glass rv" href="/produk/${p.id}">
    ${img(p.fotos[0], p.nama, 'pimg')}
    <span class="badge ${p.status}">${p.status === 'ready' ? 'READY' : 'PRE-ORDER'}</span>
    <div class="pb"><h3>${esc(p.nama)}</h3><b>${rp(p.harga)}</b><small>${esc(s.toko)} · ${esc(s.kelas)}</small>${star(p.sellerId)}</div></a>`;
}

// daftar produk sesuai pencarian
function listP() {
  const kataKunci = st.q.toLowerCase();

  const hasil = Storage.getAll('kk_products')
    .filter((p) => {
      const s = sellerOf(p.sellerId) || {};
      const cocokKategori = !st.kat || p.kategori === st.kat;
      const cocokKata = !kataKunci || [p.nama, s.toko, s.nama].some((x) => String(x || '').toLowerCase().includes(kataKunci));
      return cocokKategori && cocokKata;
    });

  if (!Storage.getAll('kk_products').length) {
    return '<p class="empty">Belum ada produk. Jadilah penjual pertama lewat menu Jual.</p>';
  }
  return hasil.length ? hasil.map(cardP).join('') : '<p class="empty">Produk tidak ditemukan.</p>';
}

// chip filter kategori
const chips = () => [['', 'Semua'], ...CATS.map((c) => [c[0], c[0]])]
  .map(([nilai, label]) => `<button class="chip ${st.kat === nilai ? 'on' : ''}" data-c="kat" data-v="${nilai}">${label}</button>`)
  .join('');

// search bar dan chip kategori
const fbar = () => `<label class="search glass"><i data-lucide="search"></i><input id="q" type="search" placeholder="Cari produk atau penjual" aria-label="Cari produk atau penjual" value="${esc(st.q)}"></label>
  <div class="chips" id="chips">${chips()}</div>`;

// render ulang daftar produk dan chip tanpa refresh halaman
function refresh() {
  $('#list').innerHTML = listP();
  $('#chips').innerHTML = chips();
  lucide.createIcons();
  reveal();
}

// footer
function vFooter() {
  const janji = JANJI
    .map(([ikon, judul, ket]) => `<li><span class="sf-ic"><i data-lucide="${ikon}"></i></span><div><b>${judul}</b><small>${ket}</small></div></li>`)
    .join('');
  const tentang = [['/', 'house', 'Tentang Kami'], ['/info/belanja', 'shopping-bag', 'Cara Belanja'], ['/info/jual', 'store', 'Cara Jual'], ['/info/privasi', 'shield', 'Kebijakan Privasi']]
    .map(([href, ikon, label]) => `<a href="${href}"><i data-lucide="${ikon}"></i>${label}</a>`)
    .join('');
  return `<footer class="sf"><div class="sf-in">
    <div class="sf-brand"><a class="logo" href="/"><i data-lucide="package"></i>Kotak Kelas</a><p>Marketplace mini untuk siswa SMK yang berjualan produk hasil praktek dan usaha kelas.</p></div>
    <div><h2>Janji Kami</h2><ul class="sf-list">${janji}</ul></div>
    <nav aria-label="tentang footer"><h2>Informasi</h2><div class="sf-links">${tentang}</div></nav></div>
    <p class="sf-bar">Kotak Kelas - Karya siswa XI SIJA</p></footer>`;
}

// hero deskripsi
let heroI = 0;
let heroTimer;

function heroGo(index) {
  const slide = document.querySelectorAll('.hs');
  const titik = document.querySelectorAll('.dot');
  if (!slide.length) return;

  heroI = (index + slide.length) % slide.length;
  slide.forEach((el, n) => {
    const lama = el.classList.contains('on');
    el.classList.toggle('on', n === heroI);
    // slide yang keluar supaya bergerak ke atas
    if (lama && n !== heroI) {
      el.classList.add('out');
      setTimeout(() => el.classList.remove('out'), 900);
    }
  });
  titik.forEach((el, n) => {
    el.classList.toggle('on', n === heroI);
    el.setAttribute('aria-current', n === heroI);
  });
}

function heroStart() {
  clearInterval(heroTimer);
  if (document.querySelectorAll('.hs').length < 2 || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  heroTimer = setInterval(() => heroGo(heroI + 1), HERO_DETIK * 1000);
}

// home
function vHome() {
  const penjualTerbaik = Storage.getAll('kk_sellers')
    .map((s) => ({ s, r: ratingOf(s.id) }))
    .sort((a, b) => b.r.avg - a.r.avg);

  const slide = HERO
    .map((h, i) => `<div class="hs ${i ? '' : 'on'}"><span class="badge ready">${esc(h.lencana)}</span><h1>${esc(h.judul)}</h1><p>${esc(h.teks)}</p></div>`)
    .join('');
  const titik = HERO.length > 1
    ? `<div class="dots">${HERO.map((_, i) => `<button class="dot ${i ? '' : 'on'}" data-c="hero" data-i="${i}" aria-label="Tampilkan deskripsi ${i + 1}"></button>`).join('')}</div>`
    : '';

  return `<section class="hero rv"><div class="hero-t">
      <div class="hslides">${slide}</div>
      <div class="hbtn"><a class="btn y" href="/produk">Belanja Sekarang</a>${titik}</div></div>
    <div class="hero-art" aria-hidden="true">
      <span class="ob ob1"><i data-lucide="cake-slice"></i></span>
      <span class="ob ob2"><i data-lucide="cup-soda"></i></span>
      <span class="ob ob3"><i data-lucide="cookie"></i></span>
      <span class="ob ob4"><i data-lucide="utensils"></i></span></div></section>
  ${fbar()}
  <h2>Produk Terbaru</h2>
  <div class="grid" id="list">${listP()}</div>
  <h2>Penjual Terbaik</h2>
  <div class="sellers">${penjualTerbaik.map(({ s }) => `<a class="glass box seller rv" href="/penjual/${s.id}">${img(s.foto, s.toko, 'av')}<div><h3>${esc(s.toko)}</h3><small>${esc(s.nama)} · ${esc(s.kelas)}</small>${star(s.id)}</div></a>`).join('') || '<p class="empty">Belum ada penjual terdaftar.</p>'}</div>
  ${vFooter()}`;
}

// semua produk (desktop)
const vProduk = () => `<h1>Semua Produk</h1>
  <div class="shop"><aside class="filters">${fbar()}</aside><div class="grid" id="list">${listP()}</div></div>`;

// detail
// keranjang: disimpan di HP pembeli, dikelompokkan per toko
const isiKeranjang = () => (Storage.getObj('kk_keranjang') || []).filter((x) => Storage.getById('kk_products', x.id));

function vKeranjang() {
  const grup = {};
  isiKeranjang().forEach((x) => { const p = Storage.getById('kk_products', x.id); (grup[p.sellerId] ||= []).push({ ...x, p }); });
  const toko = Object.entries(grup).map(([sid, list]) => {
    const total = list.reduce((t, x) => t + x.jumlah * x.p.harga, 0);
    return `<form class="glass box" data-f="keranjang" data-id="${sid}" novalidate><h2>${esc(sellerOf(sid)?.toko)}</h2>
    ${list.map((x) => `<div class="item">${img(x.p.fotos[0], x.p.nama, 'th')}<div class="isi"><b>${esc(x.p.nama)}</b><span class="price">${rp(x.p.harga)}</span></div>
      <div class="qty"><button type="button" data-c="qty" data-id="${x.id}" data-v="-1" aria-label="Kurangi">−</button><span>${x.jumlah}</span><button type="button" data-c="qty" data-id="${x.id}" data-v="1" aria-label="Tambah">+</button></div></div>`).join('')}
    ${fld('nama', 'Nama pembeli', 'text', '')}${fld('kelas', 'Kelas pembeli', 'text', '')}
    <p><b>Total: ${rp(total)}</b></p><button class="btn y">Pesan via WhatsApp</button></form>`;
  }).join('');
  return `${back('/produk')}<h1 class="judul-geser">Keranjang</h1>${toko || '<p class="empty">Keranjang masih kosong.</p>'}`;
}

function ubahKeranjang(id, delta) {
  const p = Storage.getById('kk_products', id);
  const list = isiKeranjang();
  let x = list.find((i) => i.id === id);
  if (!x) { x = { id, jumlah: 0 }; list.push(x); }
  const maks = p.status === 'ready' ? Math.min(p.stok, 100) : 100;
  if (x.jumlah + delta > maks) return toast('Jumlah melebihi stok', 'warn');
  x.jumlah += delta;
  Storage.setObj('kk_keranjang', list.filter((i) => i.jumlah > 0));
  if (delta > 0 && location.pathname !== '/keranjang') toast('Masuk keranjang');
  segarPaksa();
}

// gambar ulang di posisi yang sama, ketikan nama/kelas dipertahankan
function segarPaksa() {
  const y = window.scrollY;
  const isian = [...document.querySelectorAll('form[data-f=keranjang]')].map((f) => [f.dataset.id, f.elements.nama.value, f.elements.kelas.value]);
  route();
  isian.forEach(([sid, nama, kelas]) => { const f = $(`form[data-id="${sid}"]`); if (f) { f.elements.nama.value = nama; f.elements.kelas.value = kelas; } });
  document.querySelectorAll('.rv').forEach((x) => x.classList.add('in'));
  window.scrollTo(0, y);
}

async function bagikan() {
  const data = { title: document.querySelector('#view h1')?.textContent || 'Kotak Kelas', url: location.href };
  if (navigator.share) return navigator.share(data).catch(() => {});
  await navigator.clipboard.writeText(data.url).then(() => toast('Link disalin'), () => notifError('Gagal menyalin link'));
}

function vDetail(id) {
  const p = Storage.getById('kk_products', id);
  if (!p) return nf();
  const s = sellerOf(p.sellerId) || {};
  const foto = p.fotos.length ? p.fotos : [''];
  return `<div class="bar-produk">${back('/produk')}
    <button type="button" class="bulat" data-c="bagi" aria-label="Bagikan produk"><i data-lucide="share-2"></i></button>
    <a class="bulat" href="/keranjang" aria-label="Keranjang"><i data-lucide="shopping-cart"></i>${isiKeranjang().length ? `<em>${isiKeranjang().length}</em>` : ''}</a>
    <details class="menu"><summary class="bulat" aria-label="Menu lainnya"><i data-lucide="more-vertical"></i></summary><div><a href="/">Beranda</a><a href="/pesanan">Pesanan Saya</a><a href="/info/belanja">Cara Belanja</a></div></details></div>
  <div class="dwrap">
    <div class="dl"><div class="gal glass">${foto.map((f) => img(f, p.nama, 'gimg')).join('')}</div></div>
    <div class="dr">
      <div class="glass box rv">
        <span class="badge ${p.status}">${p.status === 'ready' ? 'READY' : 'PRE-ORDER'}</span>
        <h1>${esc(p.nama)}</h1><b class="price">${rp(p.harga)}</b><p>${esc(p.deskripsi)}</p>
        <p class="info"><i data-lucide="${p.status === 'ready' ? 'package' : 'clock'}"></i>${p.status === 'ready' ? 'Stok: ' + p.stok : 'Estimasi siap: ' + esc(p.estimasiPO)}</p>
      </div>
      <div class="glass box seller rv">${img(s.foto, s.toko, 'av')}<div><h3>${esc(s.toko)}</h3><small>${esc(s.nama)} · ${esc(s.kelas)}</small>${star(s.id)}</div></div>
    
  <div class="beli">
    <a target="_blank" rel="noopener" href="https://wa.me/${toWA(s.wa)}"><i data-lucide="message-circle"></i>Chat</a>
    <a href="/penjual/${s.id}"><i data-lucide="store"></i>Toko</a>
    ${p.status === 'ready' && p.stok < 1 ? '' : `<button type="button" data-c="tambah" data-id="${p.id}" aria-label="Tambah ke keranjang"><i data-lucide="shopping-cart"></i></button>`}
    ${p.status === 'ready' && p.stok < 1 ? '<span class="pesan habis">Stok Habis</span>' : `<a class="pesan" href="/pesan/${p.id}">${p.status === 'ready' ? 'Pesan Sekarang' : 'Pre-Order Sekarang'}</a>`}
  </div>
    </div></div>`;
}

// info penjual
function vSeller(id) {
  const s = sellerOf(id);
  if (!s) return nf();
  const ulasan = Storage.getAll('kk_reviews').filter((x) => x.sellerId === id).reverse();
  const produk = Storage.getAll('kk_products').filter((p) => p.sellerId === id);
  return `${back('/')}
  <div class="split">
    <aside class="side"><div class="glass box c">${img(s.foto, s.toko, 'av big')}<h1>${esc(s.toko)}</h1><small>${esc(s.nama)} · ${esc(s.kelas)}</small><p>${esc(s.deskripsi)}</p>${star(id)}</div></aside>
    <div class="main">
      <h2>Ulasan (${ulasan.length})</h2>
      <div class="revs">${ulasan.map((x) => `<div class="glass box"><b>${esc(x.namaPembeli)}</b> <span class="rate"><i data-lucide="star"></i>${x.rating}/5</span><p>${esc(x.komentar)}</p></div>`).join('') || '<p class="empty">Belum ada ulasan.</p>'}</div>
      <h2>Produk Aktif</h2>
      <div class="grid">${produk.map(cardP).join('') || '<p class="empty">Belum ada produk.</p>'}</div>
    </div></div>`;
}

// format pesam
function vPesan(id) {
  const p = Storage.getById('kk_products', id);
  if (!p) return nf();
  const s = sellerOf(p.sellerId) || {};
  return `${back('/produk/' + id)}
  <div class="split">
    <aside class="side sum glass box c">${img(p.fotos[0], p.nama, 'sumimg')}<span class="badge ${p.status}">${p.status === 'ready' ? 'READY' : 'PRE-ORDER'}</span><h2>${esc(p.nama)}</h2><b class="price">${rp(p.harga)}</b><small>${esc(s.toko)} · ${esc(s.kelas)}</small>
      <p class="info"><i data-lucide="${p.status === 'ready' ? 'package' : 'clock'}"></i>${p.status === 'ready' ? 'Stok: ' + p.stok : 'Estimasi siap: ' + esc(p.estimasiPO)}</p></aside>
    <form class="glass box" data-f="pesan" data-id="${p.id}" novalidate>
      <h1>${p.status === 'ready' ? 'Beli' : 'Pre-Order'}: ${esc(p.nama)}</h1>
      ${fld('nama', 'Nama pembeli', 'text')}
      ${fld('kelas', 'Kelas pembeli', 'text')}
      ${fld('jumlah', 'Jumlah', 'number', '1', 'min="1"')}
      <label>Catatan (opsional)<textarea class="in" name="catatan"></textarea></label>
      <p class="err" id="err"></p>
      <button class="btn y">Pesan via WhatsApp</button>
    </form></div>`;
}

// Riwayat pesanan di perangkat ini
// status pesanan: label dan tab
const STATUS = { baru: 'Menunggu', diproses: 'Diproses', selesai: 'Selesai', dinilai: 'Selesai', batal: 'Dibatalkan' };
let tabPesanan = 'semua';
let tabDash = 'pesanan';
const tabs = (aksi, aktif, daftar) => `<div class="tabs">${daftar.map(([v, l]) => `<button type="button" class="chip${v === aktif ? ' on' : ''}" data-c="${aksi}" data-v="${v}" aria-pressed="${v === aktif}">${l}</button>`).join('')}</div>`;
const lencana = (st) => `<span class="st st-${st}">${STATUS[st] || esc(st)}</span>`;

function kartuOrder(o, aksi, pembeli) {
  const p = Storage.getById('kk_products', o.productId);
  return `<div class="glass box kartu">
    <div class="baris">${img(p?.fotos[0], p?.nama || 'Produk', 'th')}<div class="isi"><b>${esc(p ? p.nama : 'Produk dihapus')}</b>
    <small>${o.jumlah} × · ${new Date(o.tanggal).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}</small><b class="price">${rp(o.total)}</b></div>${lencana(o.state)}</div>
    ${pembeli ? `<p>${esc(o.namaPembeli)} · ${esc(o.kelasPembeli)}</p>${o.catatan ? `<small>Catatan: ${esc(o.catatan)}</small>` : ''}` : ''}${aksi ? `<div class="aksi">${aksi}</div>` : ''}</div>`;
}

function vPesanan() {
  const idSaya = Storage.getObj('kk_my') || [];
  const cocok = { semua: () => true, diproses: (o) => o.state === 'diproses', selesai: (o) => ['selesai', 'dinilai'].includes(o.state), batal: (o) => o.state === 'batal' };
  const kartu = Storage.getAll('kk_orders').filter((o) => idSaya.includes(o.id) && cocok[tabPesanan](o)).reverse()
    .map((o) => kartuOrder(o, o.state === 'selesai' ? `<a class="btn y sm" href="/rating/${o.id}">Beri Rating</a>` : '')).join('');
  return `<div class="between"><h1>Pesanan Saya</h1><a class="btn o sm" href="/keranjang">Keranjang (${isiKeranjang().length})</a></div>${tabs('tabP', tabPesanan, [['semua', 'Semua'], ['diproses', 'Diproses'], ['selesai', 'Selesai'], ['batal', 'Dibatalkan']])}
  <div class="cards2">${kartu || '<p class="empty">Belum ada pesanan di sini.</p>'}</div>`;
}

function vRating(id) {
  const o = Storage.getById('kk_orders', id);
  if (!o) return nf();
  if (o.state !== 'selesai') return `${back('/pesanan')}<p class="empty">${o.state === 'dinilai' ? 'Pesanan ini sudah dinilai.' : 'Rating bisa diberikan setelah penjual menandai selesai.'}</p>`;
  const s = sellerOf(o.sellerId) || {};
  const bintang = [5, 4, 3, 2, 1]
    .map((n) => `<input type="radio" id="r${n}" name="rating" value="${n}"><label for="r${n}" aria-label="${n} bintang"><i data-lucide="star"></i></label>`)
    .join('');
  return `${back('/pesanan')}
  <form class="glass box" data-f="rating" data-id="${o.id}" novalidate>
    <h1>Gimana pesananmu?</h1>
    ${img(Storage.getById('kk_products', o.productId)?.fotos[0], s.toko, 'foto-nilai')}
    <p class="tengah">${esc(s.toko)}</p>
    <div class="stars" role="radiogroup" aria-label="Rating">${bintang}</div>
    <p class="tengah kata" id="kata" aria-live="polite"></p>
    <div class="cepat">${['Enak', 'Ramah', 'Cepat'].map((t) => `<label><input type="checkbox" name="tag" value="${t}"><span>${t}</span></label>`).join('')}</div>
    <label>Komentar singkat<textarea class="in" name="komentar" maxlength="200"></textarea></label>
    <p class="err" id="err"></p>
    <button class="btn y">Kirim Rating</button>
  </form>`;
}

// login penjual
function vLogin() {
  return `<div class="auth">${authSide}${authTop('login')}
  <form class="glass box" data-f="login" novalidate>
    <h1>Masuk Penjual</h1>
    ${fldi('email', 'Email', 'email', 'mail', '', 'autocomplete="email"')}
    ${fldi('password', 'Password', 'password', 'lock', '', 'placeholder="Password kamu" autocomplete="current-password"')}
    <button type="button" class="lupa" data-c="lupa">Lupa password?</button>
    <p class="err" id="err"></p>
    <button class="btn y">Masuk</button>
    <p class="alt">Belum punya akun? <a href="/daftar"><b>Daftar</b></a></p>
  </form></div>`;
}

// daftar penjual
function vDaftar() {
  tmp.fotos = [];
  return `<div class="auth wide">${authSide}${authTop('daftar')}
  <form class="glass box fgrid" data-f="daftar" novalidate>
    <h1>Daftar Penjual</h1>
    <h3 class="sec full">Data diri</h3>
    ${fldi('nama', 'Nama', 'text', 'user', '', 'autocomplete="name"')}
    ${fldi('kelas', 'Kelas', 'text', 'graduation-cap', '', 'placeholder="contoh. XI SIJA"')}
    <h3 class="sec full">Kontak &amp; toko</h3>
    ${fldi('wa', 'Nomor WhatsApp', 'tel', 'phone', '', 'placeholder="08xxxxx" inputmode="tel"')}
    ${fldi('toko', 'Nama toko/kelompok', 'text', 'store')}
    <label class="full">Deskripsi singkat<textarea class="in" name="deskripsi"></textarea></label>
    <h3 class="sec full">Keamanan</h3>
    ${fldi('email', 'Email', 'email', 'mail', '', 'autocomplete="email"')}
    ${fldi('password', 'Password (min. 8 karakter)', 'password', 'lock', '', 'autocomplete="new-password"')}
    ${fldi('konfirmasi', 'Konfirmasi password', 'password', 'key-round', '', 'autocomplete="new-password"')}
    <p class="err" id="err"></p>
    <button class="btn y">Daftar</button>
    <p class="alt">Sudah punya akun? <a href="/login"><b>Masuk</b></a></p>
  </form></div>`;
}

// dashboard penjual
function vDash() {
  const s = me();
  const produk = Storage.getAll('kk_products').filter((p) => p.sellerId === s.id);
  const pesanan = Storage.getAll('kk_orders').filter((o) => o.sellerId === s.id).reverse();
  const baru = pesanan.filter((o) => o.state === 'baru').length;
  const nilai = Storage.getAll('kk_reviews').filter((r) => r.sellerId === s.id);
  const rata = nilai.length ? (nilai.reduce((t, r) => t + r.rating, 0) / nilai.length).toFixed(1) : '–';

  const kartuProduk = produk.map((p) => `<div class="glass box row2">${img(p.fotos[0], p.nama, 'th')}<div><b>${esc(p.nama)}</b><br>${rp(p.harga)} · ${p.status === 'ready' ? 'Stok ' + p.stok : 'PO'}</div><a class="ic" href="/produk-baru/${p.id}" aria-label="Edit ${esc(p.nama)}"><i data-lucide="pencil"></i></a><button class="ic" data-c="delprod" data-id="${p.id}" aria-label="Hapus ${esc(p.nama)}"><i data-lucide="trash-2"></i></button></div>`).join('');

  const tombol = (o, v, l, kelas) => `<button type="button" class="${kelas}" data-c="status" data-id="${o.id}" data-v="${v}">${l}</button>`;
  const kartuPesanan = pesanan.map((o) => kartuOrder(o, ['baru', 'diproses'].includes(o.state)
    ? tombol(o, o.state === 'baru' ? 'diproses' : 'selesai', o.state === 'baru' ? 'Proses' : 'Selesai', 'btn y sm') + tombol(o, 'batal', 'Batalkan', 'batal-kecil') : '', true)).join('');

  return `<div class="dash">
    <div class="kepala">${img(s.foto, s.toko, 'av')}<div class="isi"><h1>${esc(s.toko)}</h1><small>${esc(s.nama)} · ${esc(s.kelas)}</small></div>
      <details class="menu"><summary aria-label="Pengaturan"><i data-lucide="settings"></i></summary><div><a href="/profil">Edit profil</a><button type="button" data-c="notif">Aktifkan notifikasi</button><button type="button" data-c="logout">Keluar</button></div></details></div>
    ${s.approved ? '' : '<p class="warn">Tokomu dinonaktifkan admin. Produkmu tidak tampil ke pembeli.</p>'}
    <div class="angka"><div><b>${baru}</b>Pesanan baru</div><div><b>${produk.length}</b>Produk</div><div><b>★ ${rata}</b>Rating</div></div>
    ${tabs('tabD', tabDash, [['pesanan', `Pesanan${baru ? ` (${baru})` : ''}`], ['produk', 'Produk']])}
    ${tabDash === 'produk' ? `<div class="between"><h2>Produk Saya</h2><a class="btn y sm" href="/produk-baru"><i data-lucide="plus"></i>Tambah</a></div><div class="cards2">${kartuProduk || '<p class="empty">Belum ada produk.</p>'}</div>`
    : `<div class="cards2">${kartuPesanan || '<p class="empty">Belum ada pesanan.</p>'}</div>`}
  </div>`;
}

// format tambah produk dan hitungan harga
function vNew() {
  tmp.fotos = [];
  const pilihKategori = CATS.map((c) => `<option>${c[0]}</option>`).join('');
  const preset = [['Aman', 20], ['Standar', 30], ['Untung Besar', 40]]
    .map(([nama, margin]) => `<button type="button" class="chip" data-c="preset" data-m="${margin}">${nama}<small>${margin}%</small></button>`)
    .join('');
  return `${back('/dashboard')}
  <form class="glass box fcols" data-f="produk" novalidate>
    <h1>Tambah Produk</h1>
    <div class="fc">
      <label>Foto produk (1-3, JPG/PNG/WebP maks. 5 MB)<input class="in" type="file" accept="image/*" data-file="produk"></label>
      <div class="prevs" id="prev"></div>
      ${fld('nama', 'Nama produk', 'text')}
      <label>Kategori<select class="in" name="kategori">${pilihKategori}</select></label>
      <label>Deskripsi<textarea class="in" name="deskripsi"></textarea></label>
    </div>
    <div class="fc">
      <label>Status<select class="in" name="status" id="st"><option value="ready">READY</option><option value="po">PRE-ORDER</option></select></label>
      <div id="f-ready">${fld('stok', 'Stok', 'number', '1', 'min="1"')}</div>
      <div id="f-po" hidden>${fld('estimasiPO', 'Estimasi tanggal siap', 'date')}</div>
      <div class="calc">
        <h3>Kalkulator Harga</h3>
        ${fld('modal', 'Modal per unit (Rp)', 'number', '', 'min="0"')}
        ${fld('margin', 'Target margin (%)', 'number', '30', 'min="0" max="99"')}
        <div class="row3">${preset}</div>
        ${fld('harga', 'Harga jual (Rp) - boleh diubah manual', 'number')}
        <div id="calc" aria-live="polite"></div>
      </div>
    </div>
    <div class="fb"><p class="err" id="err"></p><button class="btn y">Simpan Produk</button></div>
  </form>`;
}

// kalkulator harga jual dan margin
function calc(sumber) {
  const ambil = (nama) => parseFloat($(`[name=${nama}]`).value) || 0;
  const modal = ambil('modal');
  const margin = ambil('margin');
  const out = $('#calc');

  if (margin >= 100 || margin < 0) {
    out.innerHTML = '<p class="warn">Margin harus kurang dari 100%</p>';
    return;
  }
  if (sumber !== 'harga' && modal > 0) $('[name=harga]').value = hargaRek(modal, margin);

  const harga = ambil('harga');
  const untung = harga - modal;
  if (!modal) { out.innerHTML = ''; return; }

  out.innerHTML = `<p>Harga rekomendasi: <b>${rp(hargaRek(modal, margin))}</b></p><p>Untung per unit: <b>${rp(untung)}</b></p>
  <p>Margin aktual: <b>${harga ? (untung / harga * 100).toFixed(1) : 0}%</b> · Markup aktual: <b>${(untung / modal * 100).toFixed(1)}%</b></p>
  ${$('#st').value === 'ready' ? `<p>Estimasi untung jika stok habis: <b>${rp(untung * ambil('stok'))}</b></p>` : ''}
  ${harga <= modal ? '<p class="warn">Peringatan: harga jual sama dengan atau di bawah modal (RUGI)!</p>' : ''}`;
}

// preview foto produk sementara sebelum disimpan
function showPrev() {
  $('#prev').innerHTML = tmp.fotos
    .map((f, i) => `<div class="th"><img src="${f}" alt="Foto ${i + 1}"><button type="button" class="x" data-c="delfoto" data-i="${i}" aria-label="Hapus foto ${i + 1}"><i data-lucide="x"></i></button></div>`)
    .join('');
  lucide.createIcons();
}

const F = {
  async pesan(form) {
    const p = Storage.getById('kk_products', form.dataset.id);
    const d = Object.fromEntries(new FormData(form));
    const jumlah = Number(d.jumlah);
    if (!d.nama.trim() || !d.kelas.trim()) return fail('Nama dan kelas wajib diisi');
    if (!Number.isInteger(jumlah) || jumlah < 1) return fail('Jumlah minimal 1');
    const w = window.open('', '_blank'); // dibuka sebelum await supaya tidak diblokir
    const { data: id, error } = await sb.rpc('buat_pesanan', { pid: p.id, n: d.nama, k: d.kelas, j: jumlah, c: d.catatan });
    if (error) { w?.close(); return notifError(error.message); }
    Storage.setObj('kk_my', [...(Storage.getObj('kk_my') || []), id]);
    const link = waLink({ jumlah, total: jumlah * p.harga, namaPembeli: d.nama, kelasPembeli: d.kelas, catatan: d.catatan }, p, sellerOf(p.sellerId));
    await load();
    go('/pesanan');
    if (w) { w.opener = null; w.location = link; } else location.href = link;
  },

  async keranjang(form) {
    const d = Object.fromEntries(new FormData(form));
    if (!d.nama.trim() || !d.kelas.trim()) return notifError('Nama dan kelas wajib diisi');
    const sid = form.dataset.id;
    const list = isiKeranjang().filter((x) => Storage.getById('kk_products', x.id).sellerId === sid);
    const w = window.open('', '_blank');
    const baris = [];
    let total = 0;
    for (const x of list) {
      const p = Storage.getById('kk_products', x.id);
      const { data: id, error } = await sb.rpc('buat_pesanan', { pid: x.id, n: d.nama, k: d.kelas, j: x.jumlah, c: '' });
      if (error) { notifError(`${p.nama}: ${error.message}`); break; }
      Storage.setObj('kk_my', [...(Storage.getObj('kk_my') || []), id]);
      Storage.setObj('kk_keranjang', isiKeranjang().filter((i) => i.id !== x.id));
      baris.push(`- ${p.nama} x${x.jumlah} = ${rp(x.jumlah * p.harga)}`);
      total += x.jumlah * p.harga;
    }
    if (!baris.length) return w?.close();
    const teks = `Halo ${sellerOf(sid).toko}, saya mau pesan:\n${baris.join('\n')}\nTotal: ${rp(total)}\nNama: ${d.nama}\nKelas: ${d.kelas}`;
    const link = `https://wa.me/${toWA(sellerOf(sid).wa)}?text=${encodeURIComponent(teks)}`;
    await load();
    go('/pesanan');
    if (w) { w.opener = null; w.location = link; } else location.href = link;
  },

  async rating(form) {
    const d = Object.fromEntries(new FormData(form));
    if (!d.rating) return fail('Pilih bintang 1-5');
    hasil(await sb.rpc('beri_nilai', { oid: form.dataset.id, r: +d.rating, komen: [new FormData(form).getAll('tag').join(', '), d.komentar].filter(Boolean).join('. ').slice(0, 200) }));
    await load();
    toast('Terima kasih atas penilaianmu');
    go('/pesanan');
  },

  async login(form) {
    const d = Object.fromEntries(new FormData(form));
    const { error } = await denganJeda(sb.auth.signInWithPassword({ email: d.email, password: d.password }));
    if (error) return fail('Email atau password salah, atau email belum dikonfirmasi');
    await masuk();
  },

  async daftar(form) {
    const d = Object.fromEntries(new FormData(form));
    const galat = [d.nama, d.kelas, d.toko, d.deskripsi, d.email].some((x) => !x.trim()) ? 'Semua kolom wajib diisi'
      : !validWA(d.wa) ? 'Nomor WhatsApp tidak valid (contoh 081234567890)'
      : d.password.length < 8 ? 'Password minimal 8 karakter'
      : d.password !== d.konfirmasi ? 'Konfirmasi password tidak sama' : '';
    if (galat) return fail(galat);
    const profil = { nama: d.nama.trim(), kelas: d.kelas.trim(), wa: toWA(d.wa), toko: d.toko.trim(), deskripsi: d.deskripsi.trim() };
    const { data, error } = await denganJeda(sb.auth.signUp({ email: d.email, password: d.password, options: { data: profil, emailRedirectTo: location.origin } }));
    if (error) return notifError(error.message);
    if (!data.session) return fail('Cek emailmu untuk konfirmasi, lalu masuk.');
    await masuk();
  },

  async profil(form) {
    const d = Object.fromEntries(new FormData(form));
    if (!validWA(d.wa)) return fail('Nomor WhatsApp tidak valid');
    hasil(await sb.from('sellers').update({ nama: d.nama, kelas: d.kelas, toko: d.toko, deskripsi: d.deskripsi, wa: toWA(d.wa), foto: tmp.fotos[0] || '' }).eq('id', uidSaya));
    await load();
    go('/dashboard');
  },

  async reset(form) {
    const p = new FormData(form).get('password');
    if (p.length < 8) return fail('Password minimal 8 karakter');
    hasil(await sb.auth.updateUser({ password: p }));
    toast('Password diganti');
    go('/dashboard');
  },

  // simpan produk baru
  async produk(form) {
    const d = Object.fromEntries(new FormData(form));
    const modal = +d.modal;
    const harga = +d.harga;

    const galat = !d.nama.trim() ? 'Nama produk wajib diisi'
      : !tmp.fotos.length ? 'Tambahkan minimal 1 foto'
      : !d.deskripsi.trim() ? 'Deskripsi wajib diisi'
      : !(modal > 0) && !form.dataset.id ? 'Isi modal per unit'
      : !(harga > 0) ? 'Isi harga jual'
      : (d.status === 'ready' && !(+d.stok >= 1)) ? 'Stok minimal 1'
      : (d.status === 'po' && !(d.estimasiPO >= new Date().toLocaleDateString('en-CA'))) ? 'Tanggal siap tidak boleh kosong atau sudah lewat'
      : '';
    if (galat) return fail(galat);

    const isi = { nama: d.nama.trim(), kategori: d.kategori, deskripsi: d.deskripsi.trim(), fotos: tmp.fotos,
      harga: Math.round(harga), status: d.status, stok: d.status === 'ready' ? Math.floor(+d.stok) : 0,
      estimasiPO: d.status === 'po' ? d.estimasiPO : null };
    const t = sb.from('products');
    hasil(await (form.dataset.id ? t.update(isi).eq('id', form.dataset.id) : t.insert(isi)));
    await load();
    toast('Produk tersimpan');
    go('/dashboard');
  }
};

// putaran loading minimal 0,7 detik supaya sempat terlihat
const denganJeda = async (kerja) => (await Promise.all([kerja, new Promise((r) => setTimeout(r, 700))]))[0];

// setelah login: buat profil toko bila belum ada
async function masuk() {
  await load();
  const u = (await sb.auth.getSession()).data.session.user;
  if (!me() && u.user_metadata.toko) {
    const { nama, kelas, wa, toko, deskripsi } = u.user_metadata;
    hasil(await sb.from('sellers').insert({ id: u.id, nama, kelas, wa, toko, deskripsi }));
    await load();
  }
  const b = $('#view form .btn.y');
  if (b?.classList.contains('muat')) {
    b.classList.replace('muat', 'ok');
    await new Promise((selesai) => setTimeout(selesai, 600));
  }
  go('/dashboard');
}

// submit form
document.addEventListener('submit', (e) => {
  const form = e.target.closest('form[data-f]');
  if (!form) return;
  e.preventDefault();
  const b = form.querySelector('.btn.y');
  b.disabled = true; // cegah kirim dobel
  if (['login', 'daftar'].includes(form.dataset.f)) {
    b.insertAdjacentHTML('beforeend', '<i class="ik-muat" data-lucide="loader-circle"></i><i class="ik-ok" data-lucide="check"></i>');
    lucide.createIcons();
    b.classList.add('muat');
  }
  Promise.resolve(F[form.dataset.f](form)).finally(() => { b.disabled = false; b.classList.remove('muat', 'ok'); b.querySelectorAll('.ik-muat, .ik-ok').forEach((x) => x.remove()); });
});

// klik tombol
document.addEventListener('click', async (e) => {
  const tombol = e.target.closest('[data-c]');
  if (!tombol) return;
  const aksi = tombol.dataset.c;

  if (aksi === 'kat') { st.kat = tombol.dataset.v; refresh(); }
  if (aksi === 'hero') { heroGo(+tombol.dataset.i); heroStart(); }
  if (aksi === 'preset') { $('[name=margin]').value = tombol.dataset.m; calc(); }
  if (aksi === 'delfoto') { tmp.fotos.splice(+tombol.dataset.i, 1); showPrev(); }
  if (aksi === 'delprod') {
    const p = Storage.getById('kk_products', tombol.dataset.id);
    konfirmasi({
      judul: 'Hapus produk?',
      teks: `"${p ? p.nama : 'Produk ini'}" akan dihapus permanen dan tidak bisa dikembalikan.`,
      ya: 'Hapus',
      batal: 'Batal'
    }).then((ya) => {
      if (ya) return sb.from('products').delete().eq('id', tombol.dataset.id).then(async (r) => {
        hasil(r); await load();
        toast('Produk dihapus');
        route();
      });
    });
  }
  if (aksi === 'notif') await aktifkanNotif().catch(() => notifError('Gagal mengaktifkan notifikasi'));
  if (aksi === 'logout') { await matikanNotif().catch(() => {}); await sb.auth.signOut(); await load(); go('/'); }
  if (aksi === 'tabP' || aksi === 'tabD') {
    if (aksi === 'tabP') tabPesanan = tombol.dataset.v; else tabDash = tombol.dataset.v;
    route();
  }
  if (aksi === 'bagi') await bagikan();
  if (aksi === 'tambah') ubahKeranjang(tombol.dataset.id, 1);
  if (aksi === 'qty') ubahKeranjang(tombol.dataset.id, +tombol.dataset.v);
  if (aksi === 'status') {
    if (tombol.dataset.v === 'batal' && !await konfirmasi({ judul: 'Batalkan pesanan?', teks: 'Pesanan tidak bisa dikembalikan.', ya: 'Ya, batalkan', batal: 'Tidak' })) return;
    hasil(await sb.rpc('ubah_status', { oid: tombol.dataset.id, baru: tombol.dataset.v })); await load(); route();
  }
  if (aksi === 'lupa') {
    const email = $('[name=email]').value;
    if (!email) return fail('Isi email dulu');
    hasil(await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin }));
    fail('Kalau email terdaftar, link reset sudah dikirim.');
  }
});

// input kalkulator
document.addEventListener('input', (e) => {
  const t = e.target;
  if (t.id === 'q') { st.q = t.value; refresh(); }
  if (['modal', 'margin', 'stok'].includes(t.name)) calc(t.name);
  if (t.name === 'harga') calc('harga');
  if (t.id === 'st') {
    $('#f-ready').hidden = t.value !== 'ready';
    $('#f-po').hidden = t.value !== 'po';
    calc('stok');
  }
});

// pilih file
document.addEventListener('change', async (e) => {
  const t = e.target;
  if (!t.dataset.file) return;
  const file = t.files[0];
  t.value = '';
  if (!file) return;

  const fotoProfil = t.dataset.file === 'profil';
  if (!fotoProfil && tmp.fotos.length >= 3) return notifError('Maksimal 3 foto');
  try {
    const hasil = await compress(file, fotoProfil ? 300 : 800);
    tmp.fotos = fotoProfil ? [hasil] : [...tmp.fotos, hasil];
    showPrev();
  } catch (pesan) {
    notifError(pesan);
  }
});

// animasi scroll
const io = new IntersectionObserver((entri) => entri.forEach((x) => {
  if (x.isIntersecting) {
    x.target.classList.add('in');
    io.unobserve(x.target);
  }
}), { threshold: .1 });

const reveal = () => document.querySelectorAll('.rv:not(.in)').forEach((el) => io.observe(el));

const INFO = {
  belanja: ['Cara Belanja', 'Pilih produk, isi form pesanan, lalu kirim lewat WhatsApp. Setelah penjual menandai selesai, beri rating di menu Pesanan.'],
  jual: ['Cara Jual', 'Daftar dengan email, lalu tambah produk dan kelola pesanan di dashboard.'],
  privasi: ['Kebijakan Privasi', 'Nomor WhatsApp, nama toko, dan kelas penjual tampil ke publik. Nama dan kelas pembeli dilihat penjual, dan nama pembeli tampil di ulasan. Email penjual tidak ditampilkan. Untuk menghapus data, hubungi admin.']
};
const vInfo = (k) => Object.hasOwn(INFO, k) ? `${back('/')}<div class="glass box"><h1>${INFO[k][0]}</h1><p>${INFO[k][1]}</p></div>` : nf();
const vProfil = () => {
  const s = me(); tmp.fotos = s.foto ? [s.foto] : [];
  return `${back('/dashboard')}<form class="glass box" data-f="profil" novalidate><h1>Edit Profil</h1>
  ${['nama', 'kelas', 'wa', 'toko', 'deskripsi'].map((k) => fld(k, k === 'wa' ? 'Nomor WhatsApp' : k[0].toUpperCase() + k.slice(1), 'text', s[k])).join('')}
  <label>Foto toko<input class="in" type="file" accept="image/*" data-file="profil"></label><div class="prevs" id="prev"></div>
  <p class="err" id="err"></p><button class="btn y">Simpan</button></form>`;
};
const vReset = () => `<form class="glass box" data-f="reset" novalidate><h1>Password Baru</h1>${fld('password', 'Password baru', 'password')}<p class="err" id="err"></p><button class="btn y">Simpan</button></form>`;

// isi form saat mengedit produk
function isiEdit(id) {
  const p = Storage.getById('kk_products', id);
  if (!p || p.sellerId !== uidSaya) return;
  const f = $('form[data-f=produk]');
  f.dataset.id = id;
  f.querySelector('h1').textContent = 'Edit Produk';
  ['nama', 'kategori', 'deskripsi', 'status', 'stok', 'estimasiPO', 'harga'].forEach((k) => { f.elements[k].value = p[k] ?? ''; });
  $('#f-ready').hidden = p.status !== 'ready';
  $('#f-po').hidden = p.status !== 'po';
  tmp.fotos = [...p.fotos];
  showPrev();
}

function route() {
  const [, a = '', b] = location.pathname.split('/');

  // dashboard dan produk baru untuk penjual yang login
  if (['dashboard', 'produk-baru', 'profil'].includes(a) && !me()) {
    history.replaceState(null, '', '/login');
    return route();
  }

  if (['login', 'daftar'].includes(a) && me()) {
    history.replaceState(null, '', '/dashboard');
    return route();
  }

  document.body.classList.toggle('di-produk', a === 'produk' && !!b);
  const halaman = {
    '': vHome,
    produk: () => (b ? vDetail(b) : vProduk()),
    penjual: () => vSeller(b),
    pesan: () => vPesan(b),
    pesanan: vPesanan,
    rating: () => vRating(b),
    login: vLogin,
    daftar: vDaftar,
    dashboard: vDash,
    'produk-baru': vNew,
    keranjang: vKeranjang,
    profil: vProfil,
    reset: vReset,
    info: () => vInfo(b)
  };
  $('#view').innerHTML = (Object.hasOwn(halaman, a) ? halaman[a] : nf)();

  const nama = a || 'home';
  $('#view').dataset.p = nama;
  document.body.dataset.p = nama;
  document.documentElement.dataset.p = nama;

  // menu aktif
  const k = { '': 0, produk: 1, penjual: 1, pesan: 1, pesanan: 2, rating: 2, info: 0, keranjang: 1 }[a] ?? 3;
  document.querySelectorAll('[data-k]').forEach((el) => el.classList.toggle('on', +el.dataset.k === k));

  if (a === 'produk-baru' && b) isiEdit(b);
  if (a === 'profil') showPrev();
  window.scrollTo(0, 0);
  $('.bottom').classList.remove('sembunyi');
  // dibuka dari notifikasi: sorot pesanannya
  const id = new URLSearchParams(location.search).get('pesanan');
  if (id && tabDash !== 'pesanan') { tabDash = 'pesanan'; return route(); }
  const tombol = id && [...document.querySelectorAll('[data-c=status]')].find((x) => x.dataset.id === id);
  if (tombol) { tombol.closest('.kartu').classList.add('sorot'); tombol.closest('.kartu').scrollIntoView({ block: 'center' }); }
  lucide.createIcons();
  reveal();
  heroI = 0;
  heroStart(); // mulai atau hentikan pergantian deskripsi hero sesuai halaman
}

// notifikasi pesanan (Web Push)
async function aktifkanNotif() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) return notifError('Browser ini belum mendukung notifikasi. Di iPhone, tambahkan ke Layar Utama dulu.');
  if (!ENV.vapid) return notifError('Notifikasi belum diatur admin');
  if (await Notification.requestPermission() !== 'granted') return toast('Izin notifikasi ditolak', 'warn');
  await navigator.serviceWorker.register('/sw.js');
  const reg = await navigator.serviceWorker.ready;
  const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: ENV.vapid });
  const { endpoint, keys } = sub.toJSON();
  hasil(await sb.from('push_subs').upsert({ endpoint, p256dh: keys.p256dh, auth: keys.auth }));
  toast('Notifikasi aktif');
}
async function matikanNotif() {
  const reg = await navigator.serviceWorker?.getRegistration();
  const sub = await reg?.pushManager.getSubscription();
  if (!sub) return;
  await sb.from('push_subs').delete().eq('endpoint', sub.endpoint);
  await sub.unsubscribe();
}

// menu bawah sembunyi saat gulir ke bawah
let yLama = 0;
window.addEventListener('scroll', () => {
  const y = window.scrollY;
  document.body.classList.toggle('gulir', y > 4);
  document.body.classList.toggle('lewat-foto', y > 220);
  if (Math.abs(y - yLama) < 8) return;
  const dasar = window.innerHeight + y >= document.body.scrollHeight - 8;
  $('.bottom').classList.toggle('sembunyi', y > yLama && y > 80 && !dasar);
  yLama = y;
}, { passive: true });

// label bintang di halaman rating
document.addEventListener('change', (e) => {
  if (e.target.name === 'rating') $('#kata').textContent = ['', 'Kurang', 'Lumayan', 'Cukup', 'Bagus', 'Mantap'][e.target.value];
});

// URL biasa tanpa "#"
async function pindah() {
  if (['/dashboard', '/pesanan'].includes(location.pathname)) await load().catch(() => {});
  route();
}
function go(path) {
  if (path !== location.pathname) history.pushState(null, '', path);
  return pindah();
}
window.addEventListener('popstate', pindah);
document.addEventListener('click', (e) => {
  const link = e.target.closest('a[href^="/"]');
  if (!link || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  go(link.getAttribute('href'));
});
// link lama "//..." tetap jalan
if (location.hash.startsWith('#/')) history.replaceState(null, '', location.hash.slice(1));
sb.auth.onAuthStateChange((ev) => { if (ev === 'PASSWORD_RECOVERY') setTimeout(() => { go('/reset'); }); });
// ===== update langsung tanpa refresh =====
// gambar ulang tanpa lompat; form dan kolom yang sedang diketik tidak diganggu
function segar() {
  if ($('#view form') || $('#view input:focus') || $('#view details[open]')) return;
  const y = window.scrollY;
  route();
  document.querySelectorAll('.rv').forEach((x) => x.classList.add('in'));
  window.scrollTo(0, y);
}
let jeda;
const segarNanti = () => { clearTimeout(jeda); jeda = setTimeout(segar, 300); };

// hanya produk yang berubah yang diambil ulang
async function produkBerubah({ eventType, new: baru, old }) {
  const id = eventType === 'DELETE' ? old.id : baru.id;
  const { data, error } = eventType === 'DELETE' ? { data: [] } : await sb.from('products').select().eq('id', id);
  if (error) return;
  const i = db.kk_products.findIndex((p) => p.id === id);
  if (!data.length) { if (i >= 0) db.kk_products.splice(i, 1); }
  else if (i >= 0) db.kk_products[i] = data[0];
  else db.kk_products.unshift(data[0]);
  segarNanti();
}

async function pesananBerubah() {
  await load().catch(() => {});
  segarNanti();
}

sb.channel('langsung')
  .on('postgres_changes', { event: '*', schema: 'public', table: 'products' }, produkBerubah)
  .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, pesananBerubah)
  .subscribe();

// pembeli: ambil status terbaru saat kembali ke website (mis. dari WhatsApp)
document.addEventListener('visibilitychange', () => { if (!document.hidden) pesananBerubah(); });

// animasi pembuka 1,2 detik, bisa dilewati dengan ketukan
const tutupSplash = () => {
  const el = $('#splash');
  if (!el) return;
  el.classList.add('out');
  setTimeout(() => el.remove(), 650);
};
$('#splash').addEventListener('click', tutupSplash);
const minimal = new Promise((selesai) => setTimeout(selesai, 2000));

load()
  .then(() => (uidSaya && !me() ? masuk() : route()))
  .finally(() => minimal.then(tutupSplash))
  .catch(() => { $('#view').innerHTML = '<p class="empty">Gagal terhubung ke server. Coba muat ulang.</p>'; });
