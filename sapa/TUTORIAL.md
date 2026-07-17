# Tutorial Lengkap: SAPA dari Nol Sampai Live

Panduan ini asumsinya kamu belum pernah pasang API key atau deploy web app sama sekali.
Ikuti urutan dari atas ke bawah, jangan diloncat, biar nggak ada langkah yang kelewat.

Total waktu: sekitar 15–20 menit.

---

## BAGIAN 1 — Ambil API Key Gemini (Gratis)

### Langkah 1.1 — Buka Google AI Studio

Buka browser, masuk ke:

```
https://aistudio.google.com/
```

Login pakai akun Google kamu yang biasa (Gmail apa aja boleh, tidak perlu akun baru).

### Langkah 1.2 — Buat API Key

1. Di sisi kiri layar, cari menu **"Get API key"** (biasanya ada ikon kunci 🔑)
2. Klik **"Create API key"**
3. Pilih **"Create API key in new project"** (kalau ini pertama kali kamu pakai)
4. Tunggu beberapa detik, key-nya langsung muncul

### Langkah 1.3 — Salin API Key

Key kamu akan terlihat seperti ini:

```
AIzaSyD1a2B3c4D5e6F7g8H9i0J1k2L3m4N5o6
```

**Klik ikon copy di sebelah key itu.** Simpan sementara di Notes/Notepad, jangan share ke siapapun
(ini seperti password).

> ⚠️ **Kalau kamu tinggal di Uni Eropa, Inggris, atau Swiss**: tier gratis Gemini tidak aktif otomatis
> di wilayah itu per aturan terbaru Google, harus pakai billing. Kalau kamu di Indonesia, ini tidak masalah,
> tier gratis langsung aktif.

---

## BAGIAN 2 — Pasang API Key ke Aplikasi

### Cara Termudah — Lewat Aplikasi Langsung (Disarankan)

1. Buka aplikasi (di Live Server atau di link Netlify)
2. Klik ikon gear (⚙) di pojok kanan atas
3. Tempel API key Gemini kamu di kolom pertama, klik **Simpan**
4. Selesai — tidak perlu buka kode sama sekali

### Cara Alternatif — Edit Kode Langsung

Kalau kamu mau API key-nya sudah otomatis terisi tiap kali app dibuka (tanpa perlu isi manual
tiap ganti perangkat), bisa juga edit langsung:

1. Buka folder `sapa` di VS Code, buka file `js/app.js`
2. Cari baris ini di paling atas file:
   ```js
   const GEMINI_API_KEY_DEFAULT = "";
   ```
3. Ganti jadi (contoh, pakai key kamu sendiri):
   ```js
   const GEMINI_API_KEY_DEFAULT = "AIzaSyD1a2B3c4D5e6F7g8H9i0J1k2L3m4N5o6";
   ```
4. Simpan file (`Ctrl+S` / `Cmd+S`)

**Pastikan:** ada tanda kutip di awal-akhir key, tidak ada spasi nyasar, baris tetap diakhiri `;`

---

## BAGIAN 2B — Ambil API Key Pollinations (Gratis, Opsional)

Ini cuma dibutuhkan kalau kamu mau pakai **Mode AI Studio** di Poles Foto Produk (ganti
background foto beneran pakai AI). Kalau cuma butuh Mode Dasar (cerahin/rapiin foto), lewati
bagian ini — itu selalu gratis tanpa API key apapun.

1. Buka `https://auth.pollinations.ai`
2. Daftar pakai email (gratis, tanpa kartu kredit)
3. Setelah masuk, cari halaman API key / token
4. Salin token-nya
5. Di aplikasi SAPA, buka ikon gear (Pengaturan) → tempel di kolom Pollinations → Simpan

---

## BAGIAN 3 — Tes di Local Dulu (Jangan Skip!)

Ini langkah paling penting biar kamu yakin nggak ada error SEBELUM di-upload ke internet.

### Langkah 3.1 — Install Live Server (kalau belum)

Di VS Code: klik ikon Extensions (kotak 4 di sidebar kiri) → cari "Live Server" → Install.

### Langkah 3.2 — Jalankan

Klik kanan file `index.html` → **"Open with Live Server"**

Browser otomatis kebuka di alamat seperti `http://127.0.0.1:5500`

### Langkah 3.3 — Cek Tanda "Tersambung ke AI"

1. Buat profil (isi nama usaha + PIN), lanjut ke dashboard
2. Scroll ke bawah, cari tulisan kecil di bawah kartu-kartu modul
3. **Kalau berhasil**: tulisannya "Tersambung ke AI — semua hasil diproses langsung secara real-time" (warna hijau)
4. **Kalau masih "Mode Contoh"**: berarti API key belum kesimpen dengan benar, balik ke Bagian 2

### Langkah 3.4 — Coba Generate Beneran

1. Buka modul **"Bikin Konten Jualan"**
2. Isi nama produk (boleh pakai data yang sudah ke-isi otomatis)
3. Tekan tombol besar biru **"Racik 3 Konten Sekarang"**

Kalau muncul 3 kartu ide konten dalam beberapa detik → **berhasil, AI-nya beneran jalan.**

### Kalau Muncul Error, Cek Ini:

| Pesan Error | Kemungkinan Penyebab | Solusi |
|---|---|---|
| "HTTP 400" | Format key salah atau ada karakter typo | Copy-paste ulang key dari AI Studio, jangan ketik manual |
| "HTTP 403" | Key salah/sudah dihapus | Buat key baru di AI Studio |
| "HTTP 429" | Kepenuhan request (limit harian tercapai) | Tunggu beberapa menit, atau cek kuota di AI Studio |
| Tidak ada respons sama sekali | Internet mati atau firewall kampus/kantor blokir Google API | Coba jaringan lain (data seluler) |

---

## BAGIAN 4 — Deploy ke Netlify (Live di Internet)

### Langkah 4.1 — Buat Akun Netlify

Buka `https://app.netlify.com/`, klik **Sign up**, bisa pakai akun Google biar cepat.

### Langkah 4.2 — Masuk ke Halaman Deploy Manual

Setelah login, di dashboard cari tulisan **"Want to deploy a new site without connecting to Git?"**
atau kotak besar bertuliskan **"Drag and drop your site output folder here"**.

### Langkah 4.3 — Drag Folder

**Penting:** drag folder `sapa` yang **sudah berisi API key** (dari Bagian 2), bukan folder yang lama.

Drag langsung dari File Explorer/Finder ke kotak itu.

### Langkah 4.4 — Tunggu Proses Upload

Netlify otomatis upload semua file (index.html, css, js, manifest.json, ikon, dst) dan kasih kamu
URL acak seperti:

```
https://chipper-panda-a1b2c3.netlify.app
```

### Langkah 4.5 — Buka Link-nya, Tes Ulang

Buka link itu di browser (idealnya di HP juga, bukan cuma laptop). Ulangi tes yang sama seperti
Bagian 3: pastikan tulisan "Tersambung ke AI" muncul dan generate konten beneran jalan.

### Langkah 4.6 (Opsional) — Ganti Jadi Nama yang Lebih Bagus

Di Netlify dashboard: **Site settings → Change site name** → ganti jadi misalnya `sapa-umkm`,
nanti link-nya jadi `https://sapa-umkm.netlify.app` — lebih gampang diingat dan diketik.

---

## BAGIAN 5 — Cek Akhir Sebelum Disebar (Checklist)

Centang satu-satu:

- [ ] Buka link Netlify di HP, bukan cuma laptop
- [ ] Coba daftar profil baru (nama usaha + PIN), berhasil masuk ke dashboard
- [ ] Tulisan di dashboard bilang "Tersambung ke AI" (bukan "Mode Contoh")
- [ ] Coba minimal 3 dari 8 modul, pastikan semua keluar hasil tanpa error merah di layar
- [ ] Coba tombol mic (butuh izin mic browser, biasanya muncul pop-up pertama kali)
- [ ] Coba ganti mode terang/gelap, pastikan kebaca jelas di dua-duanya
- [ ] Coba keluar (logout) lalu login lagi pakai PIN yang sama, pastikan catatan tidak hilang
- [ ] Cek di HP: coba "Add to Home Screen" / "Install App" dari menu browser — kalau muncul opsi itu,
      berarti PWA-nya kedetect dengan benar

Kalau semua tercentang, app kamu siap disubmit dan siap ditonton siapa pun lewat link itu.

---

## BAGIAN 6 (OPSIONAL) — Upload ke Play Store

**Baca dulu sebelum mulai:** ini butuh biaya $25 (~Rp 400rb, sekali bayar seumur hidup akun),
proses review Google 1–7 hari kerja, dan beberapa syarat administratif. Kalau deadline submission
kamu mepet, prioritaskan Bagian 1–5 dulu (itu saja sudah cukup untuk poin bonus).

### Langkah 6.1 — Pastikan PWA Sudah Aktif

App kamu sudah punya `manifest.json` dan `sw.js` (sudah saya siapkan). Syarat ini sudah terpenuhi
otomatis begitu kamu deploy ke Netlify di Bagian 4, karena Netlify otomatis kasih HTTPS
(salah satu syarat wajib PWA).

### Langkah 6.2 — Install Node.js (kalau belum ada)

Download dari `https://nodejs.org/` (pilih versi LTS), install seperti install aplikasi biasa.

### Langkah 6.3 — Install Bubblewrap (Tool dari Google)

Buka Terminal / Command Prompt, ketik:

```
npm install -g @bubblewrap/cli
```

### Langkah 6.4 — Inisialisasi Project TWA

```
bubblewrap init --manifest https://[link-netlify-kamu]/manifest.json
```

Ganti `[link-netlify-kamu]` dengan URL asli dari Bagian 4. Bubblewrap akan tanya beberapa hal
(nama app, package name seperti `com.namakamu.sapa`, dll) — ikuti aja instruksinya, isi sesuai
data app kamu.

### Langkah 6.5 — Build File APK/AAB

```
bubblewrap build
```

Ini akan hasilkan file `.aab` (Android App Bundle) — file yang nanti diupload ke Play Store.

### Langkah 6.6 — Buat Akun Google Play Developer

1. Buka `https://play.google.com/console/signup`
2. Bayar $25 (kartu debit/kredit, sekali seumur hidup)
3. Isi data developer (nama, alamat, dll)

### Langkah 6.7 — Siapkan Yang Wajib Ada

Sebelum upload, Google minta:
- **Ikon app** (sudah ada di folder `icons/`)
- **Screenshot aplikasi** minimal 2 (screenshot dari HP kamu sendiri pas buka SAPA)
- **Kebijakan Privasi** (privacy policy) — wajib ada link-nya. Bisa pakai generator gratis seperti
  `https://www.termsfeed.com/privacy-policy-generator/` kalau belum punya
- **Deskripsi app** (bisa pakai deskripsi dari README.md, tinggal disesuaikan)
- **Kuisioner rating konten** — isi jujur, app ini kategorinya "Bisnis" atau "Produktivitas"

### Langkah 6.8 — Upload & Submit Review

1. Di Play Console, klik **"Create app"**
2. Upload file `.aab` dari Langkah 6.5
3. Lengkapi semua tab yang ada tanda merah/belum lengkap
4. Klik **"Send for review"**

Tunggu email dari Google (biasanya 1–7 hari). Kalau ditolak, mereka kasih alasan spesifik,
tinggal diperbaiki dan submit ulang (gratis, tidak bayar lagi).

---

## Ringkasan Cepat (Kalau Lupa Urutan)

```
1. aistudio.google.com → bikin API key gratis
2. Tempel key ke js/app.js baris const GEMINI_API_KEY
3. Tes di Live Server, pastikan "Tersambung ke AI"
4. Drag folder sapa ke app.netlify.com
5. Buka link Netlify, tes ulang di HP
6. (Opsional) Bubblewrap + Play Console kalau mau ke Play Store
```
