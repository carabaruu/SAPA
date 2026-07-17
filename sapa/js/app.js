/* ================================================
   SAPA — App Logic
   8 alat: Konten, Iklan, Harga, Catat, Balasan,
   Tren, Stok, Poles Foto

   AI: Dahl API (MiniMax-M2.7) untuk 7 alat berbasis teks,
   Pollinations.ai untuk mode AI di Poles Foto Produk.
   ================================================ */

const DAHL_MODEL               = "MiniMaxAI/MiniMax-M2.7";
const DAHL_URL                 = "/api/ai-text";   // Netlify Function — key aman di server
const POLLINATIONS_EDIT_URL    = "/api/ai-image";  // Netlify Function — key aman di server

const isApiConnected = () => true;
const isPollinationsConnected = () => true; // key ada di server, selalu siap
const POLLINATIONS_KEY_PLACEHOLDER = ""; // tidak dipakai lagi

let lastKontenInput = null, lastKonsepList = null;
let lastBalasanInput = null;
let riwayatTransaksi = [];
let currentProfile = null;

// ══════════════════════════════════════════════
//  INIT
// ══════════════════════════════════════════════

window.addEventListener("DOMContentLoaded", () => {
  // initAuth() paling kritis — dia yang nentuin layar mana yang tampil
  // duluan. Kalau init lain (tema, ukuran huruf, dst) kebetulan error,
  // itu tidak boleh sampai bikin seluruh halaman blank karena auth
  // gagal jalan. Tiap init dibungkus try/catch sendiri-sendiri.
  const inits = [initAuth, initTheme, initFontSize, initVoiceButtons, initApiStatus, initGuideBox, initHelpModal, initCustomSelects, initPolesFoto, initSettings];
  inits.forEach(fn => {
    try { fn(); }
    catch (err) { console.error(`Gagal jalanin ${fn.name}:`, err); }
  });
});

// ══════════════════════════════════════════════
//  CUSTOM DROPDOWN (pengganti <select> bawaan)
// ══════════════════════════════════════════════

function getSelectVal(id) {
  const el = document.getElementById(id);
  return el ? el.dataset.value : "";
}

function initCustomSelects() {
  document.querySelectorAll(".custom-select").forEach(cs => {
    const trigger = cs.querySelector(".cs-trigger");
    const valueEl = cs.querySelector(".cs-value");

    trigger.addEventListener("click", (e) => {
      e.stopPropagation();
      const wasOpen = cs.classList.contains("open");
      document.querySelectorAll(".custom-select.open").forEach(o => o.classList.remove("open"));
      if (!wasOpen) cs.classList.add("open");
    });

    cs.querySelectorAll(".cs-option").forEach(opt => {
      opt.addEventListener("click", () => {
        cs.querySelectorAll(".cs-option").forEach(o => o.classList.remove("active"));
        opt.classList.add("active");
        valueEl.textContent = opt.textContent;
        cs.dataset.value = opt.dataset.value;
        cs.classList.remove("open");
      });
    });
  });

  document.addEventListener("click", () => {
    document.querySelectorAll(".custom-select.open").forEach(o => o.classList.remove("open"));
  });
}

// ══════════════════════════════════════════════
//  PROFIL LOKAL + PIN (bukan cloud, disimpan di browser ini saja)
// ══════════════════════════════════════════════

function getProfile() {
  try { return JSON.parse(localStorage.getItem("sapa-profile")); } catch { return null; }
}
function saveProfile(profile) { localStorage.setItem("sapa-profile", JSON.stringify(profile)); }

function initAuth() {
  const profile = getProfile();

  if (!profile) {
    showPage("pageDaftar");
  } else {
    document.getElementById("loginGreeting").textContent = `Halo lagi, ${profile.nama}`;
    showPage("pageLogin");
  }

  document.getElementById("btnDaftar").addEventListener("click", () => {
    const nama = document.getElementById("dNama").value.trim();
    const pin = document.getElementById("dPin").value.trim();
    if (!nama) { showToast("Isi nama usaha kamu dulu"); return; }
    if (!/^\d{4}$/.test(pin)) { showToast("PIN harus 4 angka"); return; }
    saveProfile({ nama, pin, riwayat: [] });
    currentProfile = getProfile();
    riwayatTransaksi = [];
    masukKeDashboard();
  });

  document.getElementById("btnLogin").addEventListener("click", () => {
    const pin = document.getElementById("lPin").value.trim();
    const p = getProfile();
    if (!p) { showToast("Profil tidak ditemukan"); return; }
    if (pin !== p.pin) { showToast("PIN salah, coba lagi"); return; }
    currentProfile = p;
    riwayatTransaksi = p.riwayat || [];
    masukKeDashboard();
  });

  document.getElementById("btnLupaPin").addEventListener("click", () => {
    if (confirm("Buat profil baru akan menghapus catatan lama di HP ini. Lanjutkan?")) {
      localStorage.removeItem("sapa-profile");
      showPage("pageDaftar");
    }
  });

  document.getElementById("btnLogout").addEventListener("click", () => {
    // simpan riwayat sebelum keluar
    if (currentProfile) {
      currentProfile.riwayat = riwayatTransaksi;
      saveProfile(currentProfile);
    }
    document.getElementById("lPin").value = "";
    document.getElementById("loginGreeting").textContent = `Halo lagi, ${currentProfile.nama}`;
    showPage("pageLogin");
  });
}

function masukKeDashboard() {
  document.getElementById("greetingLabel").textContent = `Halo, ${currentProfile.nama}`;
  showPage("pageMenu");
  initMenuNav();
  renderRiwayat();
}

function showPage(id) {
  ["pageDaftar", "pageLogin", "pageMenu"].forEach(p => {
    document.getElementById(p).classList.toggle("hidden", p !== id);
  });
  document.querySelectorAll('main[id^="page-"]').forEach(p => p.classList.add("hidden"));
  // Modal bantuan tidak relevan lagi begitu pindah layar utama —
  // tutup paksa biar tidak pernah "nyangkut" kebuka di konteks yang salah.
  const modal = document.getElementById("guideModal");
  if (modal) modal.classList.add("hidden");
  window.scrollTo(0, 0);
}

// ══════════════════════════════════════════════
//  PANDUAN SINGKAT (collapsible box di dashboard)
// ══════════════════════════════════════════════

function initGuideBox() {
  const toggle = document.getElementById("guideToggle");
  const body = document.getElementById("guideBody");
  const box = document.getElementById("guideBox");
  toggle.addEventListener("click", () => {
    const isOpen = !body.classList.contains("hidden");
    body.classList.toggle("hidden", isOpen);
    box.classList.toggle("open", !isOpen);
  });
}

// ══════════════════════════════════════════════
//  MODAL BANTUAN PER-MODUL
// ══════════════════════════════════════════════

const guideContent = {
  konten: { title: "Bikin Konten Jualan", body: "Ceritain produk kamu, mau posting ke mana, dan lagi kondisi jualan gimana. SAPA bakal kasih 3 ide konten berbeda, lengkap kalimat pembuka, caption, dan saran fotonya. Tinggal pilih yang paling cocok, salin, langsung posting." },
  iklan: { title: "Bantuan Iklan Digital", body: "Buat kamu yang belum pernah coba iklan berbayar sama sekali. Isi info produk dan budget yang kamu punya, nanti dikasih contoh teks iklan, saran target, dan langkah super simpel cara mulai boost postingan." },
  harga: { title: "Hitung Harga Jual", body: "Masukkan modal (harga beli/buat) per satuan produk, berapa persen untung yang kamu mau, dan lewat mana kamu jual. SAPA hitungin harga jual yang pas biar untungnya kepakai, bukan asal ngikutin harga tetangga." },
  catat: { title: "Catat Untung Rugi", body: "Cerita aja transaksi hari ini pakai kata-kata biasa — boleh diketik atau diomongin pakai tombol mic. SAPA otomatis pisahin mana pemasukan mana pengeluaran, terus dijumlahin jadi ringkasan yang rapi." },
  balasan: { title: "Balas Chat Pelanggan", body: "Tempel pertanyaan dari pembeli di WA/IG kamu ke sini. SAPA bikinin balasan yang sopan dan lengkap, tinggal salin dan kirim ke pelanggan. Bisa atur gayanya mau ramah, formal, atau singkat." },
  tren: { title: "Baca Tren Usaha", body: "Ceritain produk yang paling laku minggu ini dan gimana dibanding minggu lalu. SAPA bantu jelasin apa artinya tren itu dan kasih satu saran konkret buat minggu depan." },
  stok: { title: "Cek Stok Aman", body: "Masukkan sisa stok sekarang dan biasanya habis berapa per hari. SAPA hitungin kira-kira berapa hari lagi stok itu bertahan, dan kasih tahu kapan waktu paling pas buat belanja lagi." },
  foto: { title: "Poles Foto Produk", body: "Ada 2 mode. Mode Dasar: foto jadi lebih cerah dan rapi, semua proses langsung di HP kamu, selalu gratis tanpa syarat apapun. Mode AI Studio: latar belakang foto beneran diganti (jadi studio putih, meja kayu, dsb) pakai AI sungguhan." },
};

function initHelpModal() {
  document.querySelectorAll(".btn-help").forEach(btn => {
    btn.addEventListener("click", () => {
      const g = guideContent[btn.dataset.guide];
      if (!g) return;
      document.getElementById("modalTitle").textContent = g.title;
      document.getElementById("modalBody").textContent = g.body;

      const iconEl = document.getElementById("modalIcon");
      const badgeSource = btn.closest(".tool-header")?.querySelector(".tool-icon-badge");
      iconEl.innerHTML = badgeSource ? badgeSource.innerHTML : "";

      document.getElementById("guideModal").classList.remove("hidden");
    });
  });
  document.getElementById("modalClose").addEventListener("click", () => {
    document.getElementById("guideModal").classList.add("hidden");
  });
  document.getElementById("guideModal").addEventListener("click", (e) => {
    if (e.target.id === "guideModal") e.target.classList.add("hidden");
  });
}

function initApiStatus() {
  const el = document.getElementById("apiStatus");
  el.textContent = "Tersambung ke AI — semua hasil diproses langsung secara real-time.";
  el.classList.add("connected");
}

function refreshSettingsStatus() {
  // Status AI Teks dan Poles Foto sudah hardcoded di HTML sebagai "Tersambung"
  // tidak perlu update dinamis
}

function initSettings() {
  const modal = document.getElementById("settingsModal");

  document.getElementById("btnSettings").addEventListener("click", () => {
    document.getElementById("inputNamaUsaha").value = currentProfile ? currentProfile.nama : "";
    modal.classList.remove("hidden");
  });
  document.getElementById("settingsClose").addEventListener("click", () => modal.classList.add("hidden"));
  modal.addEventListener("click", (e) => { if (e.target === modal) modal.classList.add("hidden"); });

  document.getElementById("btnSaveProfil").addEventListener("click", () => {
    const namaBaru = document.getElementById("inputNamaUsaha").value.trim();
    if (!namaBaru) { showToast("Nama usaha tidak boleh kosong"); return; }
    if (!currentProfile) { showToast("Belum ada profil aktif"); return; }
    currentProfile.nama = namaBaru;
    saveProfile(currentProfile);
    document.getElementById("greetingLabel").textContent = `Halo, ${namaBaru}`;
    showToast("Nama usaha diperbarui!");
  });
}

function initTheme() {
  const saved = localStorage.getItem("sapa-theme");
  const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  document.documentElement.setAttribute("data-theme", saved || (prefersDark ? "dark" : "light"));
}
document.getElementById("themeToggle").addEventListener("click", () => {
  const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", next);
  localStorage.setItem("sapa-theme", next);
});

function initFontSize() {
  const saved = localStorage.getItem("sapa-fontsize") || "medium";
  document.documentElement.setAttribute("data-fontsize", saved);
  document.querySelectorAll(".font-btn").forEach(b => b.classList.toggle("active", b.dataset.size === saved));
}
document.querySelectorAll(".font-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.documentElement.setAttribute("data-fontsize", btn.dataset.size);
    localStorage.setItem("sapa-fontsize", btn.dataset.size);
    document.querySelectorAll(".font-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
  });
});

function initMenuNav() {
  const allToolPages = () => document.querySelectorAll('main[id^="page-"]');
  document.querySelectorAll("[data-open]").forEach(btn => {
    btn.addEventListener("click", () => {
      document.getElementById("pageMenu").classList.add("hidden");
      allToolPages().forEach(p => p.classList.add("hidden"));
      document.getElementById("page-" + btn.dataset.open).classList.remove("hidden");
      window.scrollTo(0, 0);
    });
  });
  document.querySelectorAll("[data-back]").forEach(btn => {
    btn.addEventListener("click", () => {
      allToolPages().forEach(p => p.classList.add("hidden"));
      document.getElementById("pageMenu").classList.remove("hidden");
      window.scrollTo(0, 0);
    });
  });
}

function initVoiceButtons() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  document.querySelectorAll(".btn-mic").forEach(btn => {
    if (!SpeechRecognition) { btn.classList.add("hidden"); return; }
    const targetId = btn.dataset.target;
    const recognition = new SpeechRecognition();
    recognition.lang = "id-ID";
    recognition.continuous = false;
    recognition.interimResults = false;
    let recording = false;

    btn.addEventListener("click", () => {
      if (recording) { recognition.stop(); return; }
      try { recognition.start(); recording = true; btn.classList.add("recording"); }
      catch (e) { showToast("Mic gagal diakses."); }
    });
    recognition.addEventListener("result", (e) => {
      const transcript = e.results[0][0].transcript;
      const field = document.getElementById(targetId);
      field.value = field.value ? field.value + " " + transcript : transcript;
    });
    recognition.addEventListener("end", () => { recording = false; btn.classList.remove("recording"); });
    recognition.addEventListener("error", (e) => {
      recording = false; btn.classList.remove("recording");
      if (e.error === "not-allowed") showToast("Izin mic ditolak, cek pengaturan browser.");
    });
  });
}

function showToast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.add("show");
  setTimeout(() => t.classList.remove("show"), 2600);
}

// ── Cooldown tombol saat AI gratisan lagi limit ──
// Dipakai bareng-bareng oleh semua modul lewat tanganiErrorAI() di
// bawah, jadi perilakunya konsisten di semua 8 alat.
// ── Pesan panel limit — beda kalimat tergantung layanan mana yang
//    lagi penuh, biar terasa dipikirkan, bukan satu pesan generik
//    ditempel ke semua kejadian. ──
const PESAN_LIMIT = {
  Dahl: {
    judul: "AI lagi sibuk sebentar",
    sub: "Trafik lagi tinggi. Sebentar lagi lanjut otomatis, tenang aja.",
  },
  Pollinations: {
    judul: "Pollinations lagi penuh dipakai",
    sub: "Wajar buat layanan gratis pas lagi ramai. Sebentar lagi lanjut otomatis, atau tambah saldo Pollen lewat Pengaturan kalau mau lebih leluasa.",
  },
  default: {
    judul: "AI-nya lagi penuh dipakai orang lain",
    sub: "Wajar buat layanan gratis pas lagi ramai. Sebentar lagi lanjut otomatis sendiri.",
  },
};

let cooldownTimer = null;

function tampilkanCooldownBanner(seconds, service) {
  const banner = document.getElementById("cooldownBanner");
  const pesan = PESAN_LIMIT[service] || PESAN_LIMIT.default;
  document.getElementById("cooldownTitle").textContent = pesan.judul;
  document.getElementById("cooldownSub").textContent = pesan.sub;

  const countEl = document.getElementById("cooldownCount");
  let sisa = seconds;
  countEl.textContent = sisa;
  banner.classList.remove("hidden");

  if (cooldownTimer) clearInterval(cooldownTimer);
  cooldownTimer = setInterval(() => {
    sisa--;
    if (sisa <= 0) {
      clearInterval(cooldownTimer);
      cooldownTimer = null;
      banner.classList.add("hidden");
    } else {
      countEl.textContent = sisa;
    }
  }, 1000);
}

function mulaiCooldown(btn, seconds, service) {
  tampilkanCooldownBanner(seconds, service);
  if (!btn) return;

  const labelAsli = btn.dataset.labelAsli || btn.innerHTML;
  btn.dataset.labelAsli = labelAsli;
  btn.disabled = true;
  btn.innerHTML = "<span>Menunggu giliran...</span>";

  setTimeout(() => {
    btn.disabled = false;
    btn.innerHTML = labelAsli;
  }, seconds * 1000);
}

// Satu pintu buat nangani error dari callAI/Pollinations di semua
// modul — kalau rate-limit, tampilkan panel yang jelas; kalau error
// lain, toast biasa.
function tanganiErrorAI(err, btn) {
  console.error(err);
  if (err.isRateLimit) {
    mulaiCooldown(btn, err.retrySeconds || 60, err.service);
  } else {
    showToast("Gagal: " + err.message);
  }
}

// ══════════════════════════════════════════════
//  SHARED API HELPERS
// ══════════════════════════════════════════════

async function callAI(system, user, maxTokens = 900, schema = null) {
  let systemFinal = system;
  if (schema) {
    systemFinal += `\n\nPENTING: Balas HANYA dengan raw JSON valid saja. Tidak boleh ada teks sebelum atau sesudah JSON. Tidak boleh ada markdown, backtick, atau penjelasan apapun. Langsung mulai dengan [ atau { sesuai struktur. Struktur yang diharapkan: ${JSON.stringify(schema)}`;
  }

  const res = await fetch(DAHL_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${DAHL_API_KEY}`,
    },
    body: JSON.stringify({
      model: DAHL_MODEL,
      max_tokens: maxTokens,
      temperature: 0.9,
      messages: [
        { role: "system", content: systemFinal },
        { role: "user", content: user },
      ],
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    const msg = err?.error?.message || `HTTP ${res.status}`;

    if (res.status === 429) {
      const rateLimitError = new Error("AI lagi penuh dipakai, giliran kamu sebentar lagi.");
      rateLimitError.isRateLimit = true;
      rateLimitError.retrySeconds = 60;
      rateLimitError.service = "Dahl";
      throw rateLimitError;
    }

    throw new Error(msg);
  }

  const data = await res.json();
  const choice = data.choices && data.choices[0];

  if (!choice) throw new Error("AI tidak kasih jawaban, coba lagi.");

  // Strip <think>...</think> reasoning tags yang kadang muncul dari model
  const raw = (choice.message?.content || "").trim();
  return raw.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
}

// ── Skema JSON untuk tiap modul yang butuh output terstruktur ──
// Didefinisikan sekali di sini, dipakai ulang di beberapa pemanggilan.
const SCHEMA_KONSEP_KONTEN = {
  type: "array",
  items: {
    type: "object",
    properties: {
      angle: { type: "string" },
      hook: { type: "string" },
      caption: { type: "string" },
      visual: { type: "string" },
    },
    required: ["angle", "hook", "caption", "visual"],
  },
};

const SCHEMA_JADWAL = {
  type: "array",
  items: {
    type: "object",
    properties: {
      hari: { type: "string" },
      ide_ke: { type: "integer" },
      alasan: { type: "string" },
    },
    required: ["hari", "ide_ke", "alasan"],
  },
};

const SCHEMA_TRANSAKSI = {
  type: "object",
  properties: {
    items: {
      type: "array",
      items: {
        type: "object",
        properties: {
          ket: { type: "string" },
          jenis: { type: "string", enum: ["masuk", "keluar"] },
          nominal: { type: "number" },
        },
        required: ["ket", "jenis", "nominal"],
      },
    },
    total_masuk: { type: "number" },
    total_keluar: { type: "number" },
    ringkasan: { type: "string" },
  },
  required: ["items", "total_masuk", "total_keluar", "ringkasan"],
};

function sanitizeJsonString(raw) {
  // AI kadang taruh baris baru mentah di dalam nilai string JSON
  // (misal di tengah caption), padahal itu bikin JSON.parse gagal.
  // Fungsi ini jalan karakter demi karakter, dan cuma escape
  // baris baru/tab yang ada DI DALAM tanda kutip, bukan di luar.
  let result = "";
  let inString = false;
  let escapeNext = false;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (escapeNext) { result += ch; escapeNext = false; continue; }
    if (ch === "\\" && inString) { result += ch; escapeNext = true; continue; }
    if (ch === '"') { inString = !inString; result += ch; continue; }
    if (inString && ch === "\n") { result += "\\n"; continue; }
    if (inString && ch === "\r") { continue; }
    if (inString && ch === "\t") { result += "\\t"; continue; }
    result += ch;
  }
  return result;
}

function parseJsonSafe(raw) {
  // Bersihkan markdown code block dulu
  let clean = raw.replace(/```json\s*/gi, "").replace(/```\s*/g, "").trim();

  // Coba parse langsung
  try { return JSON.parse(clean); } catch (_) {}

  // Coba sanitize dulu lalu parse
  try { return JSON.parse(sanitizeJsonString(clean)); } catch (_) {}

  // Model kadang taruh teks sebelum/sesudah JSON — cari blok JSON di dalamnya
  // Cari array JSON ([...]) atau object JSON ({...})
  const arrMatch = clean.match(/(\[[\s\S]*\])/);
  if (arrMatch) {
    try { return JSON.parse(arrMatch[1]); } catch (_) {}
    try { return JSON.parse(sanitizeJsonString(arrMatch[1])); } catch (_) {}
  }
  const objMatch = clean.match(/(\{[\s\S]*\})/);
  if (objMatch) {
    try { return JSON.parse(objMatch[1]); } catch (_) {}
    try { return JSON.parse(sanitizeJsonString(objMatch[1])); } catch (_) {}
  }

  console.error("Gagal parse JSON dari AI, mentahnya:", clean);
  throw new Error("Jawaban AI formatnya kurang pas, coba tekan tombol sekali lagi ya.");
}
function fmtRp(n) { return "Rp " + Math.round(n).toLocaleString("id-ID"); }

// ── Penerjemah markdown ringan ke HTML ──
// AI kadang tetap nulis **tebal**, list `-`/`1.` meski sudah diminta
// jangan. Daripada nampilin tanda bintang mentah ke pengguna, teks
// AI selalu lewat sini dulu sebelum ditampilkan. HTML di-escape lebih
// dulu supaya aman, baru pola markdown-nya diterjemahkan.
function escapeHtml(str) {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function markdownRingan(text) {
  const escaped = escapeHtml(text || "");
  const lines = escaped.split("\n");
  let html = "";
  let listTag = null; // "ul" | "ol" | null

  const tutupList = () => { if (listTag) { html += `</${listTag}>`; listTag = null; } };

  lines.forEach(rawLine => {
    let line = rawLine.trim();
    line = line.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>"); // **tebal**
    line = line.replace(/^#{1,6}\s*/, ""); // buang tanda pagar heading kalau ada

    const bullet = line.match(/^[-*]\s+(.+)/);
    const numbered = line.match(/^\d+[.)]\s+(.+)/);

    if (bullet) {
      if (listTag !== "ul") { tutupList(); html += "<ul>"; listTag = "ul"; }
      html += `<li>${bullet[1]}</li>`;
    } else if (numbered) {
      if (listTag !== "ol") { tutupList(); html += "<ol>"; listTag = "ol"; }
      html += `<li>${numbered[1]}</li>`;
    } else {
      tutupList();
      if (line) html += `<p>${line}</p>`;
    }
  });
  tutupList();
  return html;
}

// ══════════════════════════════════════════════
//  MODUL 1: KONTEN
// ══════════════════════════════════════════════

const trenLabel = {
  naik: "produk ini sedang laris/naik daun minggu ini",
  stabil: "penjualan stabil, tidak ada lonjakan khusus",
  turun: "penjualan sedang sepi/menurun minggu ini",
  baru: "ini produk baru yang baru saja diluncurkan",
};

async function generateKontenAI(nama, desc, harga, platform, tren) {
  const sys = `Kamu konsultan konten pemasaran UMKM Indonesia. Buat TEPAT 3 konsep konten dengan angle berbeda.

WAJIB gunakan format ini persis, dengan baris "---IDE---" sebagai pemisah:

---IDE---
ANGLE: [nama pendekatan, max 5 kata]
HOOK: [kalimat pembuka menarik 1 kalimat]
CAPTION: [caption lengkap dengan emoji dan hashtag]
FOTO: [saran foto spesifik 1 kalimat]
---IDE---
ANGLE: [nama pendekatan, max 5 kata]
HOOK: [kalimat pembuka menarik 1 kalimat]
CAPTION: [caption lengkap dengan emoji dan hashtag]
FOTO: [saran foto spesifik 1 kalimat]
---IDE---
ANGLE: [nama pendekatan, max 5 kata]
HOOK: [kalimat pembuka menarik 1 kalimat]
CAPTION: [caption lengkap dengan emoji dan hashtag]
FOTO: [saran foto spesifik 1 kalimat]

Jangan tambah teks lain di luar format di atas.`;

  const usr = `Produk: ${nama}
Deskripsi: ${desc||"-"}
Harga: ${harga||"-"}
Platform: ${platform}
Kondisi jualan: ${trenLabel[tren]}`;

  const raw = await callAI(sys, usr, 2000);

  // Parse teks berstruktur jadi array objek
  const bloks = raw.split(/---IDE---/).map(b => b.trim()).filter(b => b.length > 10);
  const result = bloks.slice(0, 3).map(blok => {
    const get = (key) => {
      const m = blok.match(new RegExp(`${key}:\\s*(.+?)(?=\\n[A-Z]+:|$)`, "s"));
      return m ? m[1].trim() : "";
    };
    return {
      angle: get("ANGLE") || "Ide Konten",
      hook:  get("HOOK")  || "",
      caption: get("CAPTION") || "",
      visual: get("FOTO") || "",
    };
  }).filter(k => k.hook || k.caption);

  if (result.length === 0) throw new Error("Jawaban AI kurang pas, coba lagi ya.");
  return result;
}

function renderKonsep(list) {
  const box = document.getElementById("konsepList");
  box.innerHTML = list.map((k,i) => `
    <div class="konsep-card">
      <div class="kc-head">Ide ${i+1}: ${escapeHtml(k.angle)}</div>
      <div class="kc-body">
        <div><div class="kc-label">Kalimat Pembuka</div><div class="kc-hook">"${escapeHtml(k.hook)}"</div></div>
        <div><div class="kc-label">Caption</div><div class="kc-caption">${escapeHtml(k.caption)}</div></div>
        <div><div class="kc-label">Saran Foto</div><div class="kc-visual">${escapeHtml(k.visual)}</div></div>
      </div>
      <div class="kc-foot"><button class="btn-copy-mini" data-idx="${i}">Salin Caption Ini</button></div>
    </div>`).join("");
  box.querySelectorAll(".btn-copy-mini").forEach(btn => {
    btn.addEventListener("click", () => {
      const k = list[parseInt(btn.dataset.idx)];
      navigator.clipboard.writeText(`${k.hook}\n\n${k.caption}`).then(() => {
        showToast("Caption disalin!"); btn.textContent = "Tersalin!"; setTimeout(()=>btn.textContent="Salin Caption Ini",1800);
      });
    });
  });
}
async function handleKonten() {
  const nama = document.getElementById("kNama").value.trim();
  const desc = document.getElementById("kDesc").value.trim();
  const harga = document.getElementById("kHarga").value.trim();
  const tren = getSelectVal("kTren");
  const platform = getSelectVal("kPlatform");
  if (!nama) { showToast("Nama produk wajib diisi"); document.getElementById("kNama").focus(); return; }

  lastKontenInput = { nama, desc, harga, platform, tren };
  const btn = document.getElementById("btnKonten");
  btn.disabled = true;
  document.getElementById("loadKonten").classList.remove("hidden");
  document.getElementById("resKonten").classList.add("hidden");
  document.getElementById("jadwalList").innerHTML = "";

  try {
    let result;
    result = await generateKontenAI(nama, desc, harga, platform, tren);
    lastKonsepList = result;
    renderKonsep(result);
    document.getElementById("resKonten").classList.remove("hidden");
  } catch (e) { tanganiErrorAI(e, btn); }
  finally { document.getElementById("loadKonten").classList.add("hidden"); btn.disabled = false; }
}
document.getElementById("btnKonten").addEventListener("click", handleKonten);
document.getElementById("btnRegenKonten").addEventListener("click", async () => {
  if (!lastKontenInput) return;
  document.getElementById("loadKonten").classList.remove("hidden");
  try {
    let result;
    result = await generateKontenAI(lastKontenInput.nama, lastKontenInput.desc, lastKontenInput.harga, lastKontenInput.platform, lastKontenInput.tren);
    lastKonsepList = result;
    renderKonsep(result);
  } catch (e) { tanganiErrorAI(e, document.getElementById("btnRegenKonten")); }
  finally { document.getElementById("loadKonten").classList.add("hidden"); }
});
document.getElementById("btnJadwal").addEventListener("click", async () => {
  if (!lastKonsepList) { showToast("Buat konten dulu ya."); return; }
  document.getElementById("loadJadwal").classList.remove("hidden");
  document.getElementById("jadwalList").innerHTML = "";
  try {
    let jadwal;
    const hariValid = ["Senin","Selasa","Rabu","Kamis","Jumat","Sabtu","Minggu"];
    const angles = lastKonsepList.map((k,i)=>`${i+1}. ${k.angle}`).join("\n");
    const sys = `Kamu konsultan strategi media sosial UMKM Indonesia.

Buat jadwal posting untuk 3 ide konten ini di ${lastKontenInput.platform}.
Pilih hari terbaik dari Senin-Minggu untuk masing-masing ide.

WAJIB gunakan format ini persis:
HARI: [nama hari] | IDE: [nomor 1/2/3] | ALASAN: [alasan singkat 1 kalimat]

Contoh:
HARI: Senin | IDE: 1 | ALASAN: Awal minggu orang semangat cari inspirasi.
HARI: Rabu | IDE: 2 | ALASAN: Tengah minggu cocok untuk konten edukatif.
HARI: Sabtu | IDE: 3 | ALASAN: Weekend banyak orang santai scroll media sosial.

Hanya tulis baris jadwal, tidak perlu teks lain.`;

    const rawJadwal = await callAI(sys, `3 ide konten:\n${angles}`, 600);
    const jadwalLines = rawJadwal.split("\n").map(l => l.trim()).filter(l => /^HARI:/i.test(l));
    jadwal = jadwalLines.map(line => {
      const hari = (line.match(/HARI:\s*([^|]+)/i)?.[1] || "").trim();
      const ide_ke = parseInt(line.match(/IDE:\s*(\d)/i)?.[1] || "1");
      const alasan = (line.match(/ALASAN:\s*(.+)/i)?.[1] || "").trim();
      return { hari, ide_ke, alasan };
    }).filter(j => hariValid.includes(j.hari) && j.ide_ke >= 1 && j.ide_ke <= 3);
    document.getElementById("jadwalList").innerHTML = jadwal.map(j => {
      const k = lastKonsepList[j.ide_ke-1];
      return `<div class="jadwal-item"><div class="jadwal-day">${escapeHtml(j.hari)}</div><div class="jadwal-desc"><strong>${k?escapeHtml(k.angle):""}</strong><br>${escapeHtml(j.alasan)}</div></div>`;
    }).join("");
  } catch (e) { tanganiErrorAI(e, document.getElementById("btnJadwal")); }
  finally { document.getElementById("loadJadwal").classList.add("hidden"); }
});

// ══════════════════════════════════════════════
//  MODUL 2: HARGA
// ══════════════════════════════════════════════

const feeRate = { langsung: 0, marketplace: 0.06, reseller: 0.17 };

async function handleHarga() {
  const modal = parseFloat(document.getElementById("hModal").value.replace(/[^0-9]/g,""));
  const margin = parseFloat(document.getElementById("hMargin").value.replace(/[^0-9]/g,"")) || 30;
  const platform = getSelectVal("hPlatform");
  const nama = document.getElementById("hNama").value.trim();

  if (!modal || modal <= 0) { showToast("Isi modal per satuan dulu"); document.getElementById("hModal").focus(); return; }

  const fee = feeRate[platform];
  const totalCut = (margin/100) + fee;
  const hargaJual = modal / (1 - totalCut > 0.05 ? 1 - totalCut : 0.05);
  const feeAmount = hargaJual * fee;
  const untung = hargaJual - modal - feeAmount;

  const modalPct = Math.max(0, Math.min(100, (modal / hargaJual) * 100));
  const feePct = Math.max(0, Math.min(100, (feeAmount / hargaJual) * 100));
  const untungPct = Math.max(0, 100 - modalPct - feePct);

  document.getElementById("hargaOutput").innerHTML = `
    <div class="harga-main"><div class="harga-main-label">Harga Jual Disarankan</div><div class="harga-main-num">${fmtRp(hargaJual)}</div></div>
    <div class="harga-rows">
      <div class="harga-row"><span>Modal per satuan</span><span>${fmtRp(modal)}</span></div>
      <div class="harga-row"><span>Potongan platform</span><span>${fmtRp(feeAmount)}</span></div>
      <div class="harga-row total"><span>Untung bersih per satuan</span><span>${fmtRp(untung)}</span></div>
    </div>
    <div class="harga-bar-wrap">
      <div class="harga-bar">
        <div class="harga-bar-seg" data-tone="neutral" style="--pct:${modalPct}%"></div>
        <div class="harga-bar-seg" data-tone="warn" style="--pct:${feePct}%"></div>
        <div class="harga-bar-seg" data-tone="good" style="--pct:${untungPct}%"></div>
      </div>
      <div class="harga-bar-legend">
        <span class="harga-bar-legend-item"><span class="harga-bar-dot" data-tone="neutral"></span>Modal</span>
        <span class="harga-bar-legend-item"><span class="harga-bar-dot" data-tone="warn"></span>Potongan</span>
        <span class="harga-bar-legend-item"><span class="harga-bar-dot" data-tone="good"></span>Untung</span>
      </div>
    </div>`;
  document.getElementById("resHarga").classList.remove("hidden");
  document.getElementById("hargaInsight").classList.add("hidden");
  if (!nama) return;

  const btn = document.getElementById("btnHarga");
  btn.disabled = true;
  document.getElementById("loadHarga").classList.remove("hidden");
  try {
    let insight;
    const sys = `Kamu konsultan bisnis UMKM Indonesia. Beri insight singkat 2-3 kalimat, bahasa santai, praktis. Jawab dengan teks biasa, jangan pakai simbol markdown seperti bintang dua (**) atau tanda pagar (#) untuk format.`;
    const usr = `Produk: ${nama}, harga disarankan ${fmtRp(hargaJual)}, modal ${fmtRp(modal)}, margin ${margin}%, jual via ${platform}. Beri insight kenapa harga ini masuk akal dan 1 saran biar tetap kompetitif tanpa banting harga.`;
    insight = await callAI(sys, usr, 500);
    document.getElementById("hargaInsight").innerHTML = `<div class="kc-label">Saran Tambahan</div>${markdownRingan(insight)}`;
    document.getElementById("hargaInsight").classList.remove("hidden");
  } catch (e) { tanganiErrorAI(e, btn); }
  finally { document.getElementById("loadHarga").classList.add("hidden"); btn.disabled = false; }
}
document.getElementById("btnHarga").addEventListener("click", handleHarga);

// ══════════════════════════════════════════════
//  MODUL 3: CATAT UNTUNG RUGI
// ══════════════════════════════════════════════

async function handleCatat() {
  const input = document.getElementById("cInput").value.trim();
  if (!input) { showToast("Ceritakan transaksinya dulu"); document.getElementById("cInput").focus(); return; }

  const btn = document.getElementById("btnCatat");
  btn.disabled = true;
  document.getElementById("loadCatat").classList.remove("hidden");
  document.getElementById("resCatat").classList.add("hidden");

  try {
    let data;
    const sys = `Kamu asisten keuangan UMKM Indonesia. Ekstrak transaksi dari cerita pengguna.

WAJIB gunakan format ini persis untuk setiap transaksi:
MASUK: [keterangan] | [nominal angka saja]
KELUAR: [keterangan] | [nominal angka saja]

Lalu di baris terakhir tulis:
RINGKASAN: [1 kalimat ringkasan kondisi keuangan hari ini]

Contoh:
MASUK: Jual keripik 10 bungkus | 150000
KELUAR: Beli minyak goreng | 30000
KELUAR: Bayar plastik kemasan | 12000
RINGKASAN: Hari ini untung bersih Rp 108.000 dari jualan keripik.

Hanya tulis baris-baris di atas, tidak perlu penjelasan lain.`;

    const rawText = await callAI(sys, `Cerita transaksi: ${input}`, 800);

    // Parse teks berstruktur jadi objek data
    const lines = rawText.split("\n").map(l => l.trim()).filter(Boolean);
    const items = [];
    let ringkasan = "";
    let total_masuk = 0, total_keluar = 0;

    for (const line of lines) {
      if (/^MASUK:/i.test(line)) {
        const parts = line.replace(/^MASUK:/i, "").split("|");
        const ket = (parts[0] || "").trim();
        const nominal = parseInt((parts[1] || "0").replace(/\D/g, "")) || 0;
        if (ket) { items.push({ ket, jenis: "masuk", nominal }); total_masuk += nominal; }
      } else if (/^KELUAR:/i.test(line)) {
        const parts = line.replace(/^KELUAR:/i, "").split("|");
        const ket = (parts[0] || "").trim();
        const nominal = parseInt((parts[1] || "0").replace(/\D/g, "")) || 0;
        if (ket) { items.push({ ket, jenis: "keluar", nominal }); total_keluar += nominal; }
      } else if (/^RINGKASAN:/i.test(line)) {
        ringkasan = line.replace(/^RINGKASAN:/i, "").trim();
      }
    }

    // Fallback kalau model tidak ikut format sama sekali
    if (items.length === 0) throw new Error("Gagal baca transaksi, coba tulis lebih jelas ya.");

    data = { items, total_masuk, total_keluar, ringkasan: ringkasan || `Total masuk Rp ${total_masuk.toLocaleString("id-ID")}, keluar Rp ${total_keluar.toLocaleString("id-ID")}.` };

    let itemsHtml = "";
    (data.items||[]).forEach(it => {
      const jenis = it.jenis === "masuk" ? "masuk" : "keluar";
      const sign = jenis === "masuk" ? "+" : "−";
      itemsHtml += `
        <div class="ledger-item">
          <span class="ledger-icon ${jenis}">${sign}</span>
          <span class="ledger-ket">${escapeHtml(it.ket)}</span>
          <span class="ledger-nominal ${jenis}">${fmtRp(it.nominal)}</span>
        </div>`;
    });

    document.getElementById("catatOutput").innerHTML = `
      <div class="ledger-list">${itemsHtml}</div>
      <div class="ledger-summary">
        <div class="ring-item"><span class="rl">Masuk</span><span class="rv" data-tone="good">${fmtRp(data.total_masuk||0)}</span></div>
        <div class="ring-item"><span class="rl">Keluar</span><span class="rv" data-tone="bad">${fmtRp(data.total_keluar||0)}</span></div>
        <div class="ring-item"><span class="rl">Selisih</span><span class="rv">${fmtRp((data.total_masuk||0)-(data.total_keluar||0))}</span></div>
      </div>
      <div class="reply-card is-stacked">${markdownRingan(data.ringkasan||"")}</div>`;
    document.getElementById("resCatat").classList.remove("hidden");

    riwayatTransaksi.push({ waktu: new Date().toLocaleTimeString("id-ID",{hour:"2-digit",minute:"2-digit"}), teks: input, masuk: data.total_masuk||0, keluar: data.total_keluar||0 });
    if (currentProfile) { currentProfile.riwayat = riwayatTransaksi; saveProfile(currentProfile); }
    renderRiwayat();
    document.getElementById("cInput").value = "";
  } catch (e) { tanganiErrorAI(e, btn); }
  finally { document.getElementById("loadCatat").classList.add("hidden"); btn.disabled = false; }
}
function renderRiwayat() {
  const box = document.getElementById("riwayatBox");
  const list = document.getElementById("riwayatList");
  const strip = document.getElementById("ringkasanStrip");
  const statEl = document.getElementById("statTransaksi");
  if (statEl) statEl.textContent = riwayatTransaksi.length;
  if (riwayatTransaksi.length === 0) { box.classList.add("hidden"); return; }
  list.innerHTML = riwayatTransaksi.map(t => `<div class="riwayat-item"><span>${t.waktu}</span><span>${t.teks.slice(0,50)}${t.teks.length>50?"…":""}</span></div>`).join("");
  const totalMasuk = riwayatTransaksi.reduce((s,t)=>s+t.masuk,0);
  const totalKeluar = riwayatTransaksi.reduce((s,t)=>s+t.keluar,0);
  strip.innerHTML = `
    <div class="ring-item"><span class="rl">Masuk</span><span class="rv">${fmtRp(totalMasuk)}</span></div>
    <div class="ring-item"><span class="rl">Keluar</span><span class="rv">${fmtRp(totalKeluar)}</span></div>
    <div class="ring-item"><span class="rl">Selisih</span><span class="rv">${fmtRp(totalMasuk-totalKeluar)}</span></div>`;
  box.classList.remove("hidden");
}
document.getElementById("btnCatat").addEventListener("click", handleCatat);

// ══════════════════════════════════════════════
//  MODUL 4: BALASAN CHAT
// ══════════════════════════════════════════════

async function generateBalasanAI(pesan, info, nada) {
  const sys = `Kamu asisten toko online UMKM Indonesia. Buat balasan ramah, informatif, natural. Langsung tulis balasannya. Jawab dengan teks biasa, jangan pakai simbol markdown seperti bintang dua (**) atau tanda pagar (#) untuk format.`;
  const usr = `Pesan pelanggan: "${pesan}"\n${info?"Info toko: "+info:""}\nNada: ${nada}\n\nBuat balasan siap kirim.`;
  return await callAI(sys, usr, 700);
}

async function handleBalasan() {
  const pesan = document.getElementById("bPesan").value.trim();
  const info = document.getElementById("bInfo").value.trim();
  const nada = getSelectVal("bNada");
  if (!pesan) { showToast("Isi pesan pelanggan dulu"); document.getElementById("bPesan").focus(); return; }

  lastBalasanInput = { pesan, info, nada };
  const btn = document.getElementById("btnBalasan");
  btn.disabled = true;
  document.getElementById("loadBalasan").classList.remove("hidden");
  document.getElementById("resBalasan").classList.add("hidden");
  try {
    let hasil;
    hasil = await generateBalasanAI(pesan, info, nada);
    document.getElementById("balasanPesanEcho").textContent = pesan;
    document.getElementById("balasanOutput").innerHTML = markdownRingan(hasil);
    document.getElementById("resBalasan").classList.remove("hidden");
  } catch (e) { tanganiErrorAI(e, btn); }
  finally { document.getElementById("loadBalasan").classList.add("hidden"); btn.disabled = false; }
}
document.getElementById("btnBalasan").addEventListener("click", handleBalasan);
document.getElementById("btnRegenBalasan").addEventListener("click", async () => {
  if (!lastBalasanInput) return;
  document.getElementById("loadBalasan").classList.remove("hidden");
  try {
    let hasil;
    hasil = await generateBalasanAI(lastBalasanInput.pesan, lastBalasanInput.info, lastBalasanInput.nada);
    document.getElementById("balasanOutput").innerHTML = markdownRingan(hasil);
  } catch (e) { tanganiErrorAI(e, document.getElementById("btnRegenBalasan")); }
  finally { document.getElementById("loadBalasan").classList.add("hidden"); }
});
document.getElementById("btnCopyBalasan").addEventListener("click", () => {
  navigator.clipboard.writeText(document.getElementById("balasanOutput").textContent).then(()=>showToast("Balasan disalin!"));
});

// ══════════════════════════════════════════════
//  MODUL 5: TREN USAHA
// ══════════════════════════════════════════════

async function handleTren() {
  const produk = document.getElementById("tProduk").value.trim();
  const arah = getSelectVal("tArah");
  const alasan = document.getElementById("tAlasan").value.trim();
  if (!produk) { showToast("Isi nama produk dulu"); document.getElementById("tProduk").focus(); return; }

  const btn = document.getElementById("btnTren");
  btn.disabled = true;
  document.getElementById("loadTren").classList.remove("hidden");
  document.getElementById("resTren").classList.add("hidden");

  try {
    let hasil;
    const sys = `Kamu konsultan bisnis UMKM Indonesia. Beri narasi singkat dan saran praktis, bahasa santai mudah dipahami, maksimal 5 kalimat. Jawab dengan teks biasa, jangan pakai simbol markdown seperti bintang dua (**) atau tanda pagar (#) untuk format.`;
    const usr = `Produk: ${produk}. Tren minggu ini dibanding minggu lalu: ${arah}. ${alasan?"Kemungkinan alasan: "+alasan:""}\n\nJelaskan apa artinya tren ini dan beri 1 saran konkret buat minggu depan.`;
    hasil = await callAI(sys, usr, 700);
    document.getElementById("trenOutput").innerHTML = markdownRingan(hasil);

    const arrowSvg = {
      naik: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M23 6l-9.5 9.5-5-5L1 18"/><path d="M17 6h6v6"/></svg>',
      sama: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/></svg>',
      turun: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M23 18l-9.5-9.5-5 5L1 6"/><path d="M17 18h6v-6"/></svg>',
    }[arah];
    const labelText = { naik: "Lagi Naik / Laris", sama: "Stabil, Belum Berubah", turun: "Lagi Turun / Sepi" }[arah];
    const tone = { naik: "good", sama: "neutral", turun: "bad" }[arah];
    const signalArrow = document.getElementById("signalArrow");
    signalArrow.innerHTML = arrowSvg;
    signalArrow.dataset.tone = tone;
    document.getElementById("signalLabel").textContent = labelText;

    document.getElementById("resTren").classList.remove("hidden");
  } catch (e) { tanganiErrorAI(e, btn); }
  finally { document.getElementById("loadTren").classList.add("hidden"); btn.disabled = false; }
}
document.getElementById("btnTren").addEventListener("click", handleTren);

// ══════════════════════════════════════════════
//  MODUL 6: POLES FOTO PRODUK
//  Dua mode:
//  - Mode Dasar: 100% client-side lewat Canvas API browser,
//    tidak manggil AI apapun, selalu gratis tanpa syarat.
//  - Mode AI Studio: benar-benar generate ulang foto (ganti
//    background, tambah properti) lewat Pollinations.ai
//    (model kontext). Butuh API key gratis dari
//    auth.pollinations.ai, ditempel lewat tombol Pengaturan.
// ══════════════════════════════════════════════

let fotoAsliDataUrl = null;
let fotoAsliFile = null;
let fotoAsliFileName = "foto-produk";
let modeFotoAktif = "dasar"; // "dasar" | "ai"

const GAYA_FOTO_FILTER = {
  cerah:   "brightness(1.12) contrast(1.12) saturate(1.15)",
  hangat:  "brightness(1.06) contrast(1.08) saturate(1.2) sepia(0.08)",
  kontras: "brightness(1.04) contrast(1.28) saturate(1.1)",
};

const JUMLAH_VARIASI_AI = 4; // berapa hasil AI Studio sekaligus digenerate

function initPolesFoto() {
  const input = document.getElementById("fotoInput");
  const dropZone = document.getElementById("photoDropZone");
  const dropText = document.getElementById("photoDropText");
  const btnPoles = document.getElementById("btnPolesFoto");

  input.addEventListener("change", () => {
    const file = input.files && input.files[0];
    if (!file) return;
    fotoAsliFile = file;
    fotoAsliFileName = file.name.replace(/\.[^.]+$/, "") || "foto-produk";

    const reader = new FileReader();
    reader.onload = (e) => {
      fotoAsliDataUrl = e.target.result;
      dropZone.classList.add("has-photo");
      dropText.textContent = `Terpilih: ${file.name}`;
      btnPoles.classList.remove("hidden");
      gantiModeFoto(modeFotoAktif); // munculin grup gaya yang sesuai mode aktif
    };
    reader.readAsDataURL(file);
  });

  // Toggle mode dasar vs AI
  document.getElementById("btnModeDasar").addEventListener("click", () => gantiModeFoto("dasar"));
  document.getElementById("btnModeAI").addEventListener("click", () => gantiModeFoto("ai"));
  gantiModeFoto("dasar"); // set tampilan awal

  document.querySelectorAll("#pillGayaFoto .pill").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#pillGayaFoto .pill").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
    });
  });

  // Pill di mode AI cuma isi otomatis textarea prompt, bukan pilihan
  // eksklusif — biar pengguna tetap bisa edit bebas sesuai keinginan.
  document.querySelectorAll("#pillGayaAI .pill").forEach(btn => {
    btn.addEventListener("click", () => {
      document.getElementById("instruksiAI").value = btn.dataset.val;
    });
  });

  btnPoles.addEventListener("click", prosesPolesFoto);
  document.getElementById("btnRegenFoto").addEventListener("click", prosesPolesFoto);
  document.getElementById("btnRegenFotoAI").addEventListener("click", prosesPolesFoto);
  document.getElementById("btnUnduhFoto").addEventListener("click", unduhFotoTunggal);
}

function gantiModeFoto(mode) {
  modeFotoAktif = mode;
  document.getElementById("btnModeDasar").classList.toggle("active", mode === "dasar");
  document.getElementById("btnModeAI").classList.toggle("active", mode === "ai");
  document.getElementById("gayaFotoGroup").classList.toggle("hidden", mode !== "dasar" || !fotoAsliFile);
  document.getElementById("gayaAIGroup").classList.toggle("hidden", mode !== "ai" || !fotoAsliFile);
  document.getElementById("instruksiAIGroup").classList.toggle("hidden", mode !== "ai" || !fotoAsliFile);
}

function gayaFotoAktif() {
  const active = document.querySelector("#pillGayaFoto .pill.active");
  return active ? active.dataset.val : "cerah";
}

function prosesPolesFoto() {
  if (!fotoAsliFile) { showToast("Pilih foto dulu ya"); return; }
  if (modeFotoAktif === "ai") prosesModeAI();
  else prosesModeDasar();
}

// ── MODE DASAR: Canvas filter + crop kotak ──
function prosesModeDasar() {
  document.getElementById("loadFotoMsg").textContent = "Memoles foto...";
  document.getElementById("loadFoto").classList.remove("hidden");
  document.getElementById("resFotoDasar").classList.add("hidden");
  document.getElementById("resFotoAI").classList.add("hidden");

  const img = new Image();
  img.onload = () => {
    const canvas = document.getElementById("fotoCanvas");
    const size = Math.min(img.width, img.height);
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    const offsetX = (img.width - size) / 2;
    const offsetY = (img.height - size) / 2;

    ctx.filter = GAYA_FOTO_FILTER[gayaFotoAktif()];
    ctx.drawImage(img, offsetX, offsetY, size, size, 0, 0, size, size);

    document.getElementById("fotoAsli").src = fotoAsliDataUrl;
    document.getElementById("fotoHasil").src = canvas.toDataURL("image/jpeg", 0.92);
    document.getElementById("loadFoto").classList.add("hidden");
    document.getElementById("resFotoDasar").classList.remove("hidden");
  };
  img.onerror = () => {
    document.getElementById("loadFoto").classList.add("hidden");
    showToast("Gagal baca foto, coba foto lain ya");
  };
  img.src = fotoAsliDataUrl;
}

// ── Satu kali panggilan ke Pollinations kontext, dipakai paralel ──
async function generateSatuVariasiAI(prompt) {
  const formData = new FormData();
  formData.append("image", fotoAsliFile);
  formData.append("prompt", prompt);
  formData.append("model", "kontext");

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 detik timeout

  let res;
  try {
    res = await fetch(POLLINATIONS_EDIT_URL, {
      method: "POST",
      headers: { "Authorization": `Bearer ${getPollinationsKey()}` },
      body: formData,
      signal: controller.signal,
    });
  } catch (fetchErr) {
    if (fetchErr.name === "AbortError") throw new Error("Koneksi ke AI foto timeout, coba lagi ya.");
    throw fetchErr;
  } finally {
    clearTimeout(timeoutId);
  }

  if (!res.ok) {
    if (res.status === 429) {
      const err429 = new Error("Pollinations lagi penuh dipakai orang.");
      err429.isRateLimit = true;
      err429.retrySeconds = 20;
      err429.service = "Pollinations";
      throw err429;
    }
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody?.error?.message || `HTTP ${res.status}`);
  }

  // Bentuk respons Pollinations bisa berupa JSON (berisi url/base64)
  // atau gambar mentah langsung — jaga-jaga dua-duanya ditangani.
  const contentType = res.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    const data = await res.json();
    const hasilUrl = data?.data?.[0]?.url || data?.url;
    const hasilB64 = data?.data?.[0]?.b64_json || data?.b64_json;
    const src = hasilUrl || (hasilB64 ? `data:image/png;base64,${hasilB64}` : null);
    if (!src) throw new Error("AI tidak balikin gambar, coba lagi ya.");
    return src;
  } else if (contentType.startsWith("image/")) {
    const blob = await res.blob();
    return URL.createObjectURL(blob);
  }
  throw new Error("AI tidak balikin gambar, coba lagi ya.");
}

// ── MODE AI: Pollinations kontext, generate beberapa variasi sekaligus ──
async function prosesModeAI() {
  if (!isPollinationsConnected()) {
    showToast("API key Pollinations belum diisi di app.js, hubungi pengelola aplikasi.");
    return;
  }
  const instruksi = document.getElementById("instruksiAI").value.trim();
  if (!instruksi) { showToast("Ceritain dulu mau latar & gaya seperti apa"); return; }

  const btn = document.getElementById("btnPolesFoto");
  btn.disabled = true;
  document.getElementById("loadFotoMsg").textContent = `AI lagi bikin ${JUMLAH_VARIASI_AI} variasi foto, tunggu sebentar...`;
  document.getElementById("loadFoto").classList.remove("hidden");
  document.getElementById("resFotoDasar").classList.add("hidden");
  document.getElementById("resFotoAI").classList.add("hidden");

  const prompt = `product photography, ${instruksi}, keep the product exactly the same, high quality, sharp focus, commercial photography`;

  try {
    const hasilSettled = await Promise.allSettled(
      Array.from({ length: JUMLAH_VARIASI_AI }, () => generateSatuVariasiAI(prompt))
    );

    const berhasil = hasilSettled.filter(r => r.status === "fulfilled").map(r => r.value);
    const gagal = hasilSettled.filter(r => r.status === "rejected");

    if (berhasil.length === 0) {
      // Semua gagal — lempar error dari kegagalan pertama biar
      // penanganannya konsisten (termasuk deteksi rate-limit).
      throw gagal[0].reason;
    }

    renderGaleriFotoAI(berhasil);
    document.getElementById("resFotoAI").classList.remove("hidden");

    if (gagal.length > 0) {
      showToast(`${berhasil.length} dari ${JUMLAH_VARIASI_AI} berhasil dibuat, sisanya gagal.`);
    }
  } catch (e) {
    tanganiErrorAI(e, btn);
  } finally {
    document.getElementById("loadFoto").classList.add("hidden");
    btn.disabled = false;
  }
}

function renderGaleriFotoAI(daftarSrc) {
  const grid = document.getElementById("fotoGalleryGrid");
  grid.innerHTML = daftarSrc.map((src, i) => `
    <div class="foto-gallery-item">
      <img src="${src}" alt="Variasi hasil AI ke-${i + 1}"/>
      <span class="foto-gallery-num">${i + 1}</span>
      <button type="button" class="foto-gallery-download" data-src="${src}" title="Unduh variasi ini">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><path d="M7 10l5 5 5-5"/><path d="M12 15V3"/></svg>
      </button>
    </div>
  `).join("");

  grid.querySelectorAll(".foto-gallery-download").forEach(btn => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      unduhDariSrc(btn.dataset.src, "-ai");
    });
  });
}

function unduhDariSrc(src, sufiks = "") {
  const a = document.createElement("a");
  a.href = src;
  a.download = `${fotoAsliFileName}${sufiks}.jpg`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  showToast("Foto diunduh! (Kalau kebuka tab baru, tekan lama gambarnya lalu simpan)");
}

function unduhFotoTunggal() {
  const src = document.getElementById("fotoHasil").src;
  if (!src) { showToast("Belum ada foto hasil buat diunduh"); return; }
  unduhDariSrc(src, "-poles");
}

// ══════════════════════════════════════════════
//  MODUL 7: BANTUAN IKLAN DIGITAL
// ══════════════════════════════════════════════

const budgetLabel = {
  kecil: "budget kecil, di bawah Rp 50.000 per hari",
  sedang: "budget sedang, Rp 50.000 - 150.000 per hari",
  besar: "budget lumayan, di atas Rp 150.000 per hari",
};

async function handleIklan() {
  const nama = document.getElementById("iNama").value.trim();
  const desc = document.getElementById("iDesc").value.trim();
  const budget = getSelectVal("iBudget");
  const platform = getSelectVal("iPlatform");
  if (!nama) { showToast("Nama produk wajib diisi"); document.getElementById("iNama").focus(); return; }

  const btn = document.getElementById("btnIklan");
  btn.disabled = true;
  document.getElementById("loadIklan").classList.remove("hidden");
  document.getElementById("resIklan").classList.add("hidden");

  try {
    let hasil;
    const sys = `Kamu konsultan iklan digital untuk UMKM Indonesia yang baru pertama kali coba iklan online. Jelaskan dengan bahasa sangat sederhana, langkah demi langkah, seperti menjelaskan ke orang yang belum pernah pakai iklan sama sekali. Jangan pakai istilah teknis marketing tanpa dijelaskan. Jawab dengan teks biasa, jangan pakai simbol markdown seperti bintang dua (**) atau tanda pagar (#) untuk format.`;
    const usr = `Produk: ${nama}\nDeskripsi: ${desc||"-"}\nKondisi: ${budgetLabel[budget]}\nPlatform: ${platform}\n\nBuatkan:\n1. Contoh teks iklan singkat yang menarik untuk produk ini\n2. Saran siapa yang harus ditarget (usia, minat, lokasi kalau relevan)\n3. Langkah super simpel cara mulai boost/iklan di platform ini (asumsikan belum pernah sama sekali)\n\nMaksimal 200 kata, bahasa santai dan gampang diikuti.`;
    hasil = await callAI(sys, usr, 900);
    document.getElementById("iklanOutput").innerHTML = markdownRingan(hasil);
    document.getElementById("resIklan").classList.remove("hidden");
  } catch (e) { tanganiErrorAI(e, btn); }
  finally { document.getElementById("loadIklan").classList.add("hidden"); btn.disabled = false; }
}
document.getElementById("btnIklan").addEventListener("click", handleIklan);

// ══════════════════════════════════════════════
//  MODUL 8: CEK STOK AMAN
// ══════════════════════════════════════════════

function parseAngka(str) {
  const match = str.match(/[\d.,]+/);
  return match ? parseFloat(match[0].replace(/\./g,"").replace(",",".")) : 0;
}

async function handleStok() {
  const bahan = document.getElementById("sBahan").value.trim();
  const sisaRaw = document.getElementById("sSisa").value.trim();
  const pakaiRaw = document.getElementById("sPakai").value.trim();
  const waktuRaw = document.getElementById("sWaktu").value.trim();

  if (!bahan || !sisaRaw || !pakaiRaw) { showToast("Isi bahan, sisa stok, dan pemakaian harian dulu"); return; }

  const sisa = parseAngka(sisaRaw);
  const pakai = parseAngka(pakaiRaw) || 1;
  const waktuBelanja = parseAngka(waktuRaw) || 1;

  const hariBertahan = sisa / pakai;
  const hariHarusBelanja = hariBertahan - waktuBelanja;

  let status, tone, saran;
  if (hariHarusBelanja <= 0) {
    status = "Harus Belanja Sekarang Juga!"; tone = "bad";
    saran = `Stok ${bahan} kamu diperkirakan akan habis sebelum barang belanjaan baru datang. Segera pesan/beli hari ini juga.`;
  } else if (hariHarusBelanja <= 2) {
    status = "Segera Belanja dalam 1-2 Hari"; tone = "warn";
    saran = `Masih aman sebentar, tapi jangan ditunda. Rencanakan belanja ${bahan} dalam 1-2 hari ke depan.`;
  } else {
    status = "Masih Aman"; tone = "good";
    saran = `Stok ${bahan} kamu masih cukup untuk sekitar ${Math.floor(hariBertahan)} hari ke depan. Belum perlu buru-buru.`;
  }

  const btn = document.getElementById("btnStok");
  btn.disabled = true;
  document.getElementById("loadStok").classList.remove("hidden");

  await new Promise(r => setTimeout(r, 500)); // beri jeda supaya terasa "menghitung"

  const gaugePct = Math.max(4, Math.min(100, (hariBertahan / (waktuBelanja * 4)) * 100));

  document.getElementById("stokOutput").innerHTML = `
    <div class="harga-main">
      <div class="harga-main-label">Status Stok ${bahan}</div>
      <div class="harga-main-num is-compact" data-tone="${tone}">${status}</div>
    </div>
    <div class="gauge-wrap">
      <div class="gauge-track"><div class="gauge-fill" data-tone="${tone}" style="--pct:${gaugePct}%"></div></div>
      <div class="gauge-caption"><span>0 hari</span><span>${Math.floor(hariBertahan)} hari tersisa</span></div>
    </div>
    <div class="harga-rows">
      <div class="harga-row"><span>Sisa stok sekarang</span><span>${sisaRaw}</span></div>
      <div class="harga-row total"><span>Perkiraan tahan berapa hari</span><span>${Math.floor(hariBertahan)} hari</span></div>
    </div>
    <p class="stok-saran">${saran}</p>`;

  document.getElementById("loadStok").classList.add("hidden");
  document.getElementById("resStok").classList.remove("hidden");
  btn.disabled = false;
}
document.getElementById("btnStok").addEventListener("click", handleStok);

// ══════════════════════════════════════════════
//  DAFTARKAN SERVICE WORKER (biar app bisa di-install)
// ══════════════════════════════════════════════
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch((err) => {
      console.log("Service worker gagal daftar (tidak fatal):", err);
    });
  });
}