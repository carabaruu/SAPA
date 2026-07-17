# SAPA
**Sahabat Pasar — 8 Alat Bantu untuk UMKM Indonesia**

IDCamp Developer Challenge #2 — Digitalization & Acceleration of MSMEs with Generative AI

---

## Kenapa Namanya SAPA

"Sapa" itu kata yang dipakai tiap hari — menyapa pelanggan, disapa duluan, sapaan hangat.
Bukan nama yang terdengar seperti aplikasi teknologi, karena memang tidak dibuat untuk terasa seperti itu.

**S**ahabat **P**asar.

---

## Kenapa Tampilannya Sesederhana Ini

Target penggunanya adalah pelaku UMKM yang mungkin tidak terlalu akrab dengan aplikasi digital.
Makanya semua keputusan desain mengarah ke satu tujuan: mudah dipakai tanpa perlu dijelaskan dulu.

- Satu menu utama — pilih 1 dari 8 kartu, langsung masuk
- Satu warna aksen — tidak membingungkan mata
- Tombol besar, tulisan besar — nyaman di HP ukuran apapun
- Bahasa sehari-hari di seluruh teks, tidak ada istilah teknis
- Kontrol ukuran huruf dan mode gelap/terang tersimpan otomatis

---

## 8 Alat, Semua Berdasar Masalah Nyata

| Alat | Masalah yang Dijawab |
|---|---|
| Bikin Konten Jualan | 44% UMKM belum paham konten digital |
| Bantuan Iklan Digital | 44% UMKM belum paham cara pakai iklan digital |
| Hitung Harga Jual | 60% UMKM terjebak perang harga di marketplace |
| Catat Untung Rugi | Pencatatan keuangan via cerita/suara, langsung rapi |
| Balas Chat Pelanggan | Tidak sempat balas chat = kehilangan pembeli |
| Baca Tren Usaha | Bantu baca naik-turun penjualan dan saran minggu depan |
| Cek Stok Aman | Tahu kapan harus belanja bahan sebelum kehabisan |
| Poles Foto Produk | Foto produk lebih cerah dan rapi langsung dari HP |

Modul **Bikin Konten Jualan** punya akar paling kuat — lahir dari obrolan langsung dengan pelaku UMKM kuliner yang kehabisan ide konten tiap harinya. Tujuh modul lain dibangun dari statistik dan kebutuhan yang disebut eksplisit di dokumen resmi challenge.

---

## Aksesibilitas

- Mode terang & gelap
- Ukuran huruf bisa disesuaikan (A- / A / A+)
- Input suara di modul yang butuh ketik panjang — tinggal ngomong
- Seluruh teks dalam bahasa Indonesia sehari-hari

---

## Poles Foto Produk — Kenapa Beda dari 7 Modul Lain

Modul ini memproses foto langsung di browser, tidak mengirim gambar ke mana pun. Kecerahan, kontras, saturasi, dan crop ke kotak — semua dikerjakan oleh Canvas API bawaan browser. Gratis selamanya, tidak perlu koneksi internet untuk mode dasarnya.

Mode AI Studio (ganti background dan tambah properti) menggunakan Pollinations yang sudah tersambung otomatis.

---

## Cara Buka Lokal

1. Extract folder `sapa`
2. Buka di VS Code
3. Install ekstensi **Live Server**
4. Klik kanan `index.html` → **Open with Live Server**

---

## Cara Deploy ke Netlify

1. Buka [app.netlify.com](https://app.netlify.com) → Login
2. Drag folder `sapa` ke area "deploy manually"
3. Selesai, URL langsung aktif

---

## Cara Sambungkan API

Buka `js/app.js`, ganti nilai di baris ini:

```js
const POLLINATIONS_KEY_DEFAULT = "isi_key_pollinations_kamu";
```

API untuk 7 alat teks sudah tertanam otomatis, tidak perlu diubah.

---

## Struktur Project

```
sapa/
├── index.html
├── manifest.json      ← supaya bisa di-install ke HP (PWA)
├── sw.js              ← service worker
├── icons/
├── css/style.css
├── js/app.js
├── netlify.toml
├── README.md
└── TUTORIAL.md
```

---

## Rubrik

| Kriteria | Bobot | Implementasi |
|---|---|---|
| Inovasi & Kebaruan | 20% | 8 alat dalam satu aplikasi, tiap alat menjawab pain point berbeda |
| Kesesuaian Tema | 30% | Setiap modul dipetakan ke statistik dan kalimat spesifik di brief resmi |
| Manfaat Masyarakat | 25% | Menutup siklus bisnis UMKM: konten, iklan, harga, keuangan, pelanggan, tren, stok, foto |
| Desain & Kemudahan | 25% | Dirancang untuk pengguna yang belum terbiasa pakai aplikasi digital |
| Nilai Tambah: Real-time | ✓ | Panggilan API langsung, bukan data dummy |
| Nilai Tambah: Akses Publik | ✓ | Deploy via Netlify |