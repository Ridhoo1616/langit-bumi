// =====================================================
//  Konsep 02 — Jendela
//  Gerak dan sentuhan, masing-masing dengan tugas:
//  1. Parallax gulir: foto bergerak lebih lambat dari teks (kedalaman jendela),
//     tirai menggelap saat turun dari langit ke bumi.
//  2. Miring kursor / HP: pemandangan bergeser sedikit seperti melihat lewat kaca.
//  3. Geser di garis 24 jam: angka besar berganti ke nilai jam yang disentuh.
//  4. Sentuh kaca: riak air (saat hujan) atau pendar cahaya (saat cerah).
//  5. Jeda dipaku: magnitudo terkuat naik mengikuti gulir, gelombang seismik melebar.
//  6. Klik gempa di daftar: gelombang kejut di titiknya pada peta.
//  Semua efek gerak mati bila pengguna memilih "kurangi gerak".
// =====================================================

const GERAK = !matchMedia("(prefers-reduced-motion: reduce)").matches;

// Selalu mulai dari langit (atas); Safari suka memulihkan posisi gulir lama
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
if (!location.hash) scrollTo(0, 0);
const q = (s) => document.querySelector(s);
const qa = (s) => [...document.querySelectorAll(s)];
const jendela = q(".jendela");

// ---------- Grafik 24 jam menyatu dengan foto ----------
function rapikanGrafik() {
  const grafik = window.Chart && Chart.getChart("grafikJam");
  if (!grafik) return;
  const s = grafik.options.scales;
  s.y.display = false;
  s.x.grid.display = false;
  s.x.border.display = false;
  s.x.ticks.maxTicksLimit = 7;
  s.x.ticks.maxRotation = 0;
  s.x.ticks.font = { family: "Inter Tight", size: 12 };
  grafik.options.plugins.tooltip.enabled = false; // diganti angka besar
  grafik.options.layout = { padding: { top: 10, bottom: 0, left: 2, right: 2 } };
  grafik.update("none");
}

qa("#tabGrafik button").forEach((tombol) => {
  tombol.addEventListener("click", () => {
    qa("#tabGrafik button").forEach((b) => b.setAttribute("aria-pressed", b === tombol ? "true" : "false"));
    setTimeout(rapikanGrafik, 0);
  });
});

// =====================================================
//  3. MEMBACA JAM DENGAN MENGGESER GARIS 24 JAM
// =====================================================
let jam24 = null; // { waktu[], suhu[], hujan[], angin[], kode[] }

document.addEventListener("cuaca:siap", (e) => {
  const h = e.detail.hourly;
  let mulai = h.time.findIndex((t) => t.startsWith(e.detail.current.time.slice(0, 13)));
  if (mulai < 0) mulai = 0;
  const potong = (a) => a.slice(mulai, mulai + 24);
  jam24 = {
    waktu: potong(h.time), suhu: potong(h.temperature_2m), hujan: potong(h.precipitation_probability),
    angin: potong(h.wind_speed_10m), kode: potong(h.weather_code),
  };
  setTimeout(rapikanGrafik, 0);
  setTimeout(() => window.ScrollTrigger && ScrollTrigger.refresh(), 300);
});

const wadahGrafik = q(".wadah-grafik");
const utama = q(".utama");
const angkaJam = q(".angka-jam");
const bacaJam = q(".baca-jam");
let tundaLepas;

function namaJam(iso) {
  const hariIni = new Date().toISOString().slice(0, 10);
  const jam = iso.slice(11, 16).replace(":", ".");
  return iso.slice(0, 10) === hariIni ? `pukul ${jam}` : `besok pukul ${jam}`;
}

function bacaTitik(e) {
  const grafik = Chart.getChart("grafikJam");
  if (!grafik || !jam24) return;
  const titik = grafik.getElementsAtEventForMode(e, "index", { intersect: false }, false)[0];
  if (!titik) return;
  const i = titik.index;
  const jenis = q("#tabGrafik .aktif").dataset.jenis;
  wadahGrafik.style.setProperty("--gx", titik.element.x + "px");
  wadahGrafik.classList.add("aktif");

  const suhu = Math.round(jam24.suhu[i]);
  angkaJam.innerHTML =
    jenis === "hujan" ? `${jam24.hujan[i]}<span class="derajat">%</span>` :
    jenis === "angin" ? `${Math.round(jam24.angin[i])}<span class="kota"> km/j</span>` :
    `${suhu}<span class="derajat">°</span>`;
  const kondisi = (typeof infoCuaca === "function" ? infoCuaca(jam24.kode[i])[0] : "").toLowerCase();
  const teks = `${namaJam(jam24.waktu[i])} — ${kondisi}, ${suhu}°, peluang hujan ${jam24.hujan[i]}%, angin ${Math.round(jam24.angin[i])} km/j`;
  bacaJam.textContent = teks.charAt(0).toUpperCase() + teks.slice(1);
  utama.classList.add("membaca");
  clearTimeout(tundaLepas);
}

function lepasBaca(tunda = 0) {
  clearTimeout(tundaLepas);
  tundaLepas = setTimeout(() => {
    utama.classList.remove("membaca");
    wadahGrafik.classList.remove("aktif");
  }, tunda);
}

wadahGrafik.addEventListener("pointerdown", (e) => {
  if (e.pointerType !== "mouse") wadahGrafik.setPointerCapture(e.pointerId);
  bacaTitik(e);
});
wadahGrafik.addEventListener("pointermove", bacaTitik);
wadahGrafik.addEventListener("pointerup", (e) => lepasBaca(e.pointerType === "mouse" ? 0 : 1400));
wadahGrafik.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") lepasBaca(0); });
wadahGrafik.addEventListener("pointercancel", () => lepasBaca(0));

// Papan ketik: panah kiri/kanan di grafik membaca jam demi jam
let indeksKetik = 0;
q("#grafikJam").tabIndex = 0;
q("#grafikJam").addEventListener("keydown", (e) => {
  if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
  e.preventDefault();
  const grafik = Chart.getChart("grafikJam");
  const meta = grafik.getDatasetMeta(0).data;
  indeksKetik = Math.max(0, Math.min(meta.length - 1, indeksKetik + (e.key === "ArrowRight" ? 1 : -1)));
  const p = meta[indeksKetik];
  const kotak = grafik.canvas.getBoundingClientRect();
  bacaTitik(new MouseEvent("mousemove", { clientX: kotak.left + p.x, clientY: kotak.top + p.y }));
});
q("#grafikJam").addEventListener("blur", () => lepasBaca(0));

// =====================================================
//  4. SENTUH KACA: riak air / pendar cahaya
// =====================================================
const kanvasSentuh = q("#sentuh");
const ks = kanvasSentuh.getContext("2d");
const riak = [];
let lingkaranJalan = false;

function ukurSentuh() {
  const r = jendela.getBoundingClientRect();
  const dpr = Math.min(devicePixelRatio || 1, 2);
  kanvasSentuh.width = r.width * dpr;
  kanvasSentuh.height = r.height * dpr;
  ks.setTransform(dpr, 0, 0, dpr, 0, 0);
}
addEventListener("resize", ukurSentuh);
ukurSentuh();

const sedangHujan = () => document.body.classList.contains("hujan") || document.body.classList.contains("petir");

function tambahRiak(x, y, kecil = false) {
  riak.push({ x, y, t: performance.now(), hujan: sedangHujan(), kecil });
  if (!lingkaranJalan) { lingkaranJalan = true; requestAnimationFrame(gambarRiak); }
}

function gambarRiak(t) {
  ks.clearRect(0, 0, kanvasSentuh.width, kanvasSentuh.height);
  for (let i = riak.length - 1; i >= 0; i--) {
    const r = riak[i];
    const umur = (t - r.t) / 1000;
    const lama = r.kecil ? 0.9 : 1.7;
    if (umur > lama) { riak.splice(i, 1); continue; }
    const sisa = 1 - umur / lama;
    const skala = r.kecil ? 0.45 : 1;
    if (r.hujan) {
      // tiga cincin air yang melebar, cincin dalam menyusul
      for (let k = 0; k < 3; k++) {
        const u = umur - k * 0.14;
        if (u <= 0) continue;
        const rad = u * 150 * skala;
        ks.beginPath();
        ks.arc(r.x, r.y, rad, 0, Math.PI * 2);
        ks.strokeStyle = `rgba(220,235,255,${0.55 * sisa * (1 - k * 0.25)})`;
        ks.lineWidth = 1.4 - k * 0.3;
        ks.stroke();
      }
      // kilau pembiasan kecil di sisi kiri atas cincin pertama
      ks.beginPath();
      ks.arc(r.x, r.y, umur * 150 * skala, Math.PI * 1.1, Math.PI * 1.45);
      ks.strokeStyle = `rgba(255,255,255,${0.8 * sisa})`;
      ks.lineWidth = 2;
      ks.stroke();
    } else {
      // pendar hangat seperti cahaya yang menyentuh kaca
      const rad = 40 + umur * 160 * skala;
      const g = ks.createRadialGradient(r.x, r.y, 0, r.x, r.y, rad);
      g.addColorStop(0, `rgba(255,236,200,${0.28 * sisa})`);
      g.addColorStop(0.6, `rgba(255,220,170,${0.1 * sisa})`);
      g.addColorStop(1, "rgba(255,220,170,0)");
      ks.fillStyle = g;
      ks.beginPath();
      ks.arc(r.x, r.y, rad, 0, Math.PI * 2);
      ks.fill();
      ks.beginPath();
      ks.arc(r.x, r.y, rad * 0.85, 0, Math.PI * 2);
      ks.strokeStyle = `rgba(255,240,215,${0.35 * sisa})`;
      ks.lineWidth = 1;
      ks.stroke();
    }
  }
  if (riak.length) requestAnimationFrame(gambarRiak);
  else { lingkaranJalan = false; ks.clearRect(0, 0, kanvasSentuh.width, kanvasSentuh.height); }
}

const bukanKaca = "button, a, input, select, textarea, label, ul, .wadah-grafik, .rel, form";
let seretTerakhir = null;
jendela.addEventListener("pointerdown", (e) => {
  if (!GERAK || e.target.closest(bukanKaca)) return;
  const r = jendela.getBoundingClientRect();
  tambahRiak(e.clientX - r.left, e.clientY - r.top);
  seretTerakhir = { x: e.clientX, y: e.clientY };
  mintaIzinGerakHP();
});
jendela.addEventListener("pointermove", (e) => {
  if (!GERAK || !seretTerakhir || e.buttons === 0) return;
  // jejak riak kecil saat jari diseret di kaca
  if (Math.hypot(e.clientX - seretTerakhir.x, e.clientY - seretTerakhir.y) > 70) {
    const r = jendela.getBoundingClientRect();
    tambahRiak(e.clientX - r.left, e.clientY - r.top, true);
    seretTerakhir = { x: e.clientX, y: e.clientY };
  }
});
addEventListener("pointerup", () => { seretTerakhir = null; });

// =====================================================
//  2. MIRING KURSOR / HP: kedalaman di balik kaca
// =====================================================
let tujuanX = 0, tujuanY = 0, jadwal = false;
function aturMiring(x, y) {
  tujuanX = Math.max(-1, Math.min(1, x));
  tujuanY = Math.max(-1, Math.min(1, y));
  if (jadwal) return;
  jadwal = true;
  requestAnimationFrame(() => {
    jendela.style.setProperty("--px", tujuanX.toFixed(3));
    jendela.style.setProperty("--py", tujuanY.toFixed(3));
    jadwal = false;
  });
}

if (GERAK) {
  jendela.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    aturMiring((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
  });
  jendela.addEventListener("pointerleave", () => aturMiring(0, 0));
}

function pasangGiroskop() {
  addEventListener("deviceorientation", (e) => {
    if (e.gamma == null) return;
    aturMiring(e.gamma / 30, (e.beta - 45) / 30);
  });
}
let izinDiminta = false;
function mintaIzinGerakHP() {
  // iOS butuh izin lewat sentuhan pengguna; Android langsung jalan
  if (izinDiminta || !window.DeviceOrientationEvent) return;
  izinDiminta = true;
  if (typeof DeviceOrientationEvent.requestPermission === "function") {
    DeviceOrientationEvent.requestPermission().then((s) => { if (s === "granted") pasangGiroskop(); }).catch(() => {});
  }
}
if (GERAK && window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission !== "function"
    && matchMedia("(pointer: coarse)").matches) {
  pasangGiroskop();
}

// =====================================================
//  RAPIKAN NAMA WILAYAH BMKG ("MALUKUBRTDAYA" -> "Maluku Barat Daya")
// =====================================================
const ARAH = ["TENGGARA", "TENGAH", "UTARA", "SELATAN", "BARAT", "TIMUR", "DAYA", "LAUT", "BRT", "TMR", "SLT", "UTR"];
const SINGKATAN = { BRT: "Barat", TMR: "Timur", SLT: "Selatan", UTR: "Utara" };
function rapikanWilayah(teks) {
  return teks
    .replace(/(Barat|Timur)(Laut|Daya)/g, "$1 $2")
    .replace(/\b([A-Z]{4,})\b/g, (kata) => {
      let w = kata;
      ARAH.forEach((a) => { w = w.replace(new RegExp("(?<=[A-Z])" + a, "g"), " " + a); });
      return w.split(" ").map((p) => SINGKATAN[p] || p.charAt(0) + p.slice(1).toLowerCase()).join(" ");
    });
}
function rapikanDaftar() {
  qa("#daftarGempa .info b").forEach((b) => { b.textContent = rapikanWilayah(b.textContent); });
}

// =====================================================
//  6. GELOMBANG KEJUT DI PETA SAAT GEMPA DIPILIH
// =====================================================
let daftarTerakhir = [];
function gelombangKejut(lat, lon, warna) {
  if (!GERAK || !window.petaGempa) return;
  const ikon = L.divIcon({ className: "", iconSize: [0, 0], html: `<div class="kejut" style="--warna:${warna}"><i></i><i></i><i></i></div>` });
  const m = L.marker([lat, lon], { icon: ikon, interactive: false, keyboard: false }).addTo(petaGempa);
  setTimeout(() => petaGempa.removeLayer(m), 2600);
}
q("#daftarGempa").addEventListener("click", (e) => {
  const li = e.target.closest("li[data-i]");
  if (!li) return;
  const g = daftarTerakhir[li.dataset.i];
  if (!g) return;
  const [lat, lon] = g.Coordinates.split(",").map(Number);
  const warna = getComputedStyle(li.querySelector(".mag-kecil")).color;
  setTimeout(() => gelombangKejut(lat, lon, warna), GERAK ? 1500 : 0);
});

// =====================================================
//  5. JEDA: MAGNITUDO TERKUAT
// =====================================================
let magTerkuat = 0;
const jedaMag = q("#jedaMag");
const formatMag = (v) => v.toFixed(1).replace(".", ",");

document.addEventListener("gempa:siap", (e) => {
  daftarTerakhir = e.detail.daftar;
  const terkuat = daftarTerakhir.reduce((a, b) => (parseFloat(b.Magnitude) > parseFloat(a.Magnitude) ? b : a));
  magTerkuat = parseFloat(terkuat.Magnitude);
  q("#jedaTeks").textContent = `${rapikanWilayah(terkuat.Wilayah)}, ${terkuat.Tanggal} pukul ${terkuat.Jam.replace(/:(\d\d) WIB/, " WIB").replace(":", ".")}. Kedalaman ${terkuat.Kedalaman}.`;
  if (!GERAK || !window.gsap) jedaMag.textContent = formatMag(magTerkuat);
  else jedaMag.textContent = formatMag(magTerkuat * (window.__progresJeda || 0));
  q("#gWilayah").textContent = rapikanWilayah(q("#gWilayah").textContent);
  rapikanDaftar();
  setTimeout(() => window.ScrollTrigger && ScrollTrigger.refresh(), 300);
});

// =====================================================
//  1 & 5. GULIR: Lenis + GSAP ScrollTrigger
// =====================================================
let lenis = null;

function pasangGulir() {
  gsap.registerPlugin(ScrollTrigger);

  // Gulir halus (desktop); sentuh tetap bawaan agar peta & gulir HP terasa wajar
  if (window.Lenis) {
    lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 0.9 });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  // --- Langit: foto lebih lambat dari teks, tirai menggelap ---
  gsap.timeline({
    scrollTrigger: { trigger: ".jendela", start: "top top", end: "bottom top", scrub: true },
    defaults: { ease: "none" },
  })
    .to(".foto", { yPercent: 9, scale: 1.08 }, 0)
    .to(".utama", { y: -160, opacity: 0.1 }, 0)
    .to(".rel", { y: -90, opacity: 0.4 }, 0)
    .to(".prakiraan", { y: -50 }, 0)
    .to(".atas", { y: 60, opacity: 0 }, 0)
    .to(".tirai", { opacity: 0.92 }, 0)
    .to("#langit", { opacity: 0 }, 0);

  // --- Masuk pertama: teks naik pelan setelah foto muncul ---
  gsap.from([".baris-suhu", ".kalimat"], { y: 40, opacity: 0, duration: 1.2, ease: "power3.out", stagger: 0.12, delay: 0.2 });
  gsap.from(["#daftarHari", ".kepala-grafik", ".wadah-grafik"], { y: 24, opacity: 0, duration: 1, ease: "power3.out", stagger: 0.08, delay: 0.45 });
  gsap.from(".rel", { x: 30, opacity: 0, duration: 1.1, ease: "power3.out", delay: 0.55 });

  // --- Jeda dipaku: magnitudo naik, gelombang melebar ---
  const progres = { p: 0 };
  gsap.timeline({
    scrollTrigger: { trigger: ".jeda", start: "top top", end: "+=140%", scrub: 0.7, pin: true, anticipatePin: 1 },
    defaults: { ease: "none" },
  })
    .fromTo(".gelombang-seismik circle", { scale: 0.05, opacity: 0, transformOrigin: "50% 50%" }, { scale: 1.5, opacity: 0.5, stagger: 0.07, duration: 1 }, 0)
    .fromTo(".jeda-angka", { scale: 0.7, opacity: 0.15 }, { scale: 1, opacity: 1, duration: 0.6 }, 0)
    .to(progres, {
      p: 1, duration: 0.6,
      onUpdate: () => { window.__progresJeda = progres.p; jedaMag.textContent = formatMag(magTerkuat * progres.p); },
    }, 0)
    .from(".jeda-atas", { y: 20, opacity: 0, duration: 0.25 }, 0.1)
    .from(".jeda-teks", { y: 30, opacity: 0, duration: 0.3 }, 0.45)
    .to(".gelombang-seismik circle", { opacity: 0, duration: 0.3 }, 0.9)
    .to(".isi-jeda", { y: -60, opacity: 0, duration: 0.3 }, 1.05);

  // --- Judul bagian gempa: kata naik dari balik garis ---
  const judul = q("#judulGempa");
  judul.innerHTML = judul.textContent.trim().split(/\s+/).map((k) => `<span class="kata"><span>${k}</span></span>`).join(" ");
  gsap.from("#judulGempa .kata > span", {
    yPercent: 110, duration: 0.9, ease: "power3.out", stagger: 0.07,
    scrollTrigger: { trigger: "#judulGempa", start: "top 85%" },
  });
  gsap.from(".kepala-gempa p", { y: 16, opacity: 0, duration: 0.8, delay: 0.25, scrollTrigger: { trigger: "#judulGempa", start: "top 85%" } });

  // --- Peta terbuka dari garis cakrawala ---
  gsap.fromTo("#peta", { clipPath: "inset(48% 0 48% 0)" }, {
    clipPath: "inset(0% 0 0% 0)", duration: 1.3, ease: "power3.inOut",
    scrollTrigger: { trigger: ".tata-gempa", start: "top 80%" },
    onComplete: () => window.petaGempa && petaGempa.invalidateSize(),
  });

  // --- Baris gempa masuk berurutan ---
  ScrollTrigger.create({
    trigger: "#daftarGempa", start: "top 85%", once: true,
    onEnter: () => gsap.from("#daftarGempa li", { x: 28, opacity: 0, duration: 0.6, ease: "power2.out", stagger: 0.035 }),
  });

  // Tautan "Lihat di peta" memakai gulir halus Lenis
  q(".ke-peta").addEventListener("click", (e) => {
    if (!lenis) return;
    e.preventDefault();
    lenis.scrollTo("#gempa", { offset: -10, duration: 1.6 });
  });

  // Saat modal terbuka, hentikan gulir halaman
  new MutationObserver(() => {
    if (!lenis) return;
    q("#modal").classList.contains("tampil") ? lenis.stop() : lenis.start();
  }).observe(q("#modal"), { attributes: true, attributeFilter: ["class"] });

  addEventListener("load", () => ScrollTrigger.refresh());
}

if (GERAK && window.gsap && window.ScrollTrigger) pasangGulir();
