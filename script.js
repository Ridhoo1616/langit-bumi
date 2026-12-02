// =====================================================
//  Langit & Bumi — Dashboard Cuaca dan Gempa Indonesia
//  Data: Open-Meteo (cuaca) dan BMKG (gempa)
//  Warna canvas, grafik, dan peta dibaca dari variabel CSS
//  sehingga setiap tema di folder desain/ bisa mengaturnya.
// =====================================================

const API_CUACA = "https://api.open-meteo.com/v1/forecast";
const API_KOTA = "https://geocoding-api.open-meteo.com/v1/search";
const BMKG = "https://data.bmkg.go.id/DataMKG/TEWS/";
const GERAK_DIKURANGI = matchMedia("(prefers-reduced-motion: reduce)").matches;

// Lokasi aktif (awal: Jakarta)
let lokasi = { nama: "Jakarta", wilayah: "DKI Jakarta", lat: -6.2088, lon: 106.8456 };
let dataJam = null;
let grafik = null;
let gempaTerbaru = null;
let daftarGempaTerakhir = [];
let idGempaTerakhir = null;
let cuacaTerakhir = null;

// ---------- Kode cuaca WMO -> teks, ikon, tema ----------
const KODE_CUACA = {
  0: ["Cerah", "matahari", "cerah"],
  1: ["Cerah berawan", "cerahBerawan", "cerah"],
  2: ["Berawan sebagian", "cerahBerawan", "berawan"],
  3: ["Mendung", "awan", "berawan"],
  45: ["Berkabut", "kabut", "berawan"],
  48: ["Kabut beku", "kabut", "berawan"],
  51: ["Gerimis ringan", "gerimis", "hujan"],
  53: ["Gerimis", "gerimis", "hujan"],
  55: ["Gerimis lebat", "hujan", "hujan"],
  61: ["Hujan ringan", "gerimis", "hujan"],
  63: ["Hujan sedang", "hujan", "hujan"],
  65: ["Hujan lebat", "hujan", "hujan"],
  80: ["Hujan lokal", "gerimis", "hujan"],
  81: ["Hujan lokal sedang", "hujan", "hujan"],
  82: ["Hujan lokal lebat", "petir", "hujan"],
  95: ["Badai petir", "petir", "petir"],
  96: ["Badai petir + es", "petir", "petir"],
  99: ["Badai petir hebat", "petir", "petir"],
};
function infoCuaca(kode) {
  return KODE_CUACA[kode] || ["Tidak diketahui", "awan", "berawan"];
}

// Ikon garis (gaya Lucide), warnanya mengikuti currentColor
const JALUR_IKON = {
  matahari: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M6.3 17.7l-1.4 1.4M19.1 4.9l-1.4 1.4"/>',
  bulan: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  cerahBerawan: '<path d="M12 2v2M4.9 4.9l1.4 1.4M20 12h2M19.1 4.9l-1.4 1.4M15.9 13.1A4 4 0 0 0 8.1 11"/><path d="M13 22H7a5 5 0 1 1 4.9-6H13a3 3 0 0 1 0 6Z"/>',
  awan: '<path d="M17.5 19H9a7 7 0 1 1 6.7-9h1.8a4.5 4.5 0 1 1 0 9Z"/>',
  kabut: '<path d="M4 14.9A7 7 0 1 1 15.7 8h1.8a4.5 4.5 0 0 1 2.5 8.2"/><path d="M16 17H7M17 21H9"/>',
  gerimis: '<path d="M4 14.9A7 7 0 1 1 15.7 8h1.8a4.5 4.5 0 0 1 2.5 8.2"/><path d="M8 19v1M8 14v1M16 19v1M16 14v1M12 21v1M12 16v1"/>',
  hujan: '<path d="M4 14.9A7 7 0 1 1 15.7 8h1.8a4.5 4.5 0 0 1 2.5 8.2"/><path d="M16 14v6M8 14v6M12 16v6"/>',
  petir: '<path d="M6 16.3A7 7 0 1 1 15.7 8h1.8a4.5 4.5 0 0 1 .5 9"/><path d="m13 12-3 5h4l-3 5"/>',
};
function ikonSvg(nama, kelas = "ikon") {
  return `<svg class="${kelas}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${JALUR_IKON[nama] || JALUR_IKON.awan}</svg>`;
}

// ---------- Utilitas ----------
const $ = (id) => document.getElementById(id);

// Baca variabel CSS dari tema aktif
function varCss(nama, cadangan) {
  const nilai = getComputedStyle(document.documentElement).getPropertyValue(nama).trim();
  return nilai || cadangan;
}

function toast(pesan) {
  const t = $("toast");
  t.textContent = pesan;
  t.classList.add("tampil");
  clearTimeout(t._waktu);
  t._waktu = setTimeout(() => t.classList.remove("tampil"), 3500);
}

function animasiAngka(el, tujuan, desimal = 0) {
  const akhir = tujuan.toFixed(desimal);
  if (GERAK_DIKURANGI) { el.textContent = akhir; return; }
  // Token per elemen: animasi lama berhenti bila nilai baru datang
  const token = (el._token = (el._token || 0) + 1);
  const awal = parseFloat(el.textContent) || 0;
  const mulai = performance.now();
  function langkah(t) {
    if (el._token !== token) return;
    const p = Math.min((t - mulai) / 900, 1);
    el.textContent = (awal + (tujuan - awal) * (1 - Math.pow(1 - p, 3))).toFixed(desimal);
    if (p < 1) requestAnimationFrame(langkah);
  }
  requestAnimationFrame(langkah);
  // Jaminan nilai akhir tepat walau rAF tertahan (tab latar, cetak, screenshot)
  setTimeout(() => { if (el._token === token) el.textContent = akhir; }, 1000);
}

function jarakKm(lat1, lon1, lat2, lon2) {
  const rad = (d) => (d * Math.PI) / 180;
  const a = Math.sin(rad(lat2 - lat1) / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lon2 - lon1) / 2) ** 2;
  return Math.round(2 * 6371 * Math.asin(Math.sqrt(a)));
}

function warnaMagnitudo(m) {
  if (m >= 6.5) return varCss("--gempa-besar", "#ff5470");
  if (m >= 5.5) return varCss("--gempa-sedang", "#ff7b3a");
  return varCss("--gempa-kecil", "#ffb84d");
}
function kelasMagnitudo(m) {
  return m >= 6.5 ? "besar" : m >= 5.5 ? "sedang" : "kecil";
}

// ---------- Jam digital ----------
function perbaruiJam() {
  $("jam").textContent = new Date().toLocaleTimeString("id-ID", { hour12: false }) + " WIB";
}
setInterval(perbaruiJam, 1000);
perbaruiJam();

// =====================================================
//  CUACA
// =====================================================
async function muatCuaca() {
  $("namaKota").textContent = lokasi.nama;
  const url = `${API_CUACA}?latitude=${lokasi.lat}&longitude=${lokasi.lon}` +
    "&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,precipitation,weather_code,is_day" +
    "&hourly=temperature_2m,precipitation_probability,wind_speed_10m,weather_code" +
    "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max" +
    "&timezone=auto&forecast_days=7";
  try {
    const data = await (await fetch(url)).json();
    cuacaTerakhir = data.current;
    document.dispatchEvent(new CustomEvent("cuaca:siap", { detail: { ...data, lokasi } }));
    tampilSekarang(data.current);
    tampilGrafik(data.hourly, data.current.time);
    tampilHarian(data.daily);
  } catch (e) {
    toast("Gagal memuat cuaca. Periksa koneksi internet.");
  }
}

function tampilSekarang(c) {
  const [teks, ikon, tema] = infoCuaca(c.weather_code);
  const malam = c.is_day === 0;
  animasiAngka($("suhu"), c.temperature_2m, 1);
  $("kondisi").textContent = teks;
  $("terasa").textContent = Math.round(c.apparent_temperature) + "°C";
  $("lembap").textContent = c.relative_humidity_2m + "%";
  $("angin").textContent = Math.round(c.wind_speed_10m) + " km/j";
  $("curah").textContent = c.precipitation + " mm";
  $("ikonCuaca").innerHTML = buatIkon(tema, malam);
  $("ikonCuaca").dataset.ikon = malam && tema === "cerah" ? "bulan" : ikon;

  // Kelas cuaca di <body> dipakai tema untuk mengganti suasana
  document.body.classList.remove("cerah", "berawan", "hujan", "petir", "malam", "siang");
  document.body.classList.add(tema, malam ? "malam" : "siang");
  aturLangit(tema, malam);
}

// Ikon besar beranimasi dari elemen CSS (tema boleh menyembunyikannya)
function buatIkon(tema, malam) {
  const bola = malam ? '<div class="bulan"></div>' : '<div class="matahari"></div>';
  if (tema === "cerah") return bola;
  if (tema === "berawan") return bola + '<div class="awan"></div>';
  let tetes = "";
  for (let i = 0; i < 4; i++) {
    tetes += `<div class="tetes" style="left:${24 + i * 13}px;animation-delay:${i * 0.25}s"></div>`;
  }
  return '<div class="awan gelap"></div>' + tetes + (tema === "petir" ? '<div class="petir"></div>' : "");
}

function tampilGrafik(h, waktuSekarang) {
  let mulai = h.time.findIndex((t) => t.startsWith(waktuSekarang.slice(0, 13)));
  if (mulai < 0) mulai = 0;
  const potong = (arr) => arr.slice(mulai, mulai + 24);
  dataJam = {
    label: potong(h.time).map((t) => t.slice(11, 16)),
    suhu: potong(h.temperature_2m),
    hujan: potong(h.precipitation_probability),
    angin: potong(h.wind_speed_10m),
  };
  gambarGrafik(document.querySelector("#tabGrafik .aktif").dataset.jenis);
}

const LABEL_GRAFIK = { suhu: "Suhu (°C)", hujan: "Peluang hujan (%)", angin: "Angin (km/j)" };

function gambarGrafik(jenis, bangunUlang = false) {
  if (!dataJam) return;
  const warna = varCss("--grafik-" + jenis, { suhu: "#ffb84d", hujan: "#5cc8ff", angin: "#3ddc97" }[jenis]);
  const teks = varCss("--grafik-teks", "#8a96b2");
  const garis = varCss("--grafik-garis", "rgba(255,255,255,.06)");
  const tebal = parseFloat(varCss("--grafik-tebal", "3"));
  const lengkung = parseFloat(varCss("--grafik-lengkung", "0.4"));
  const isi = varCss("--grafik-isi", "1") !== "0";
  const font = varCss("--font-angka", "Inter");

  const ctx = $("grafikJam").getContext("2d");
  const tinggi = $("grafikJam").parentElement.clientHeight || 260;
  const gradasi = ctx.createLinearGradient(0, 0, 0, tinggi);
  gradasi.addColorStop(0, warnaAlfa(warna, 0.4));
  gradasi.addColorStop(1, warnaAlfa(warna, 0));

  const dataset = {
    label: LABEL_GRAFIK[jenis],
    data: dataJam[jenis],
    borderColor: warna,
    backgroundColor: isi ? gradasi : "transparent",
    fill: isi,
    tension: lengkung,
    stepped: varCss("--grafik-tangga", "0") === "1",
    pointRadius: 0,
    pointHoverRadius: 6,
    pointHoverBackgroundColor: warna,
    borderWidth: tebal,
  };

  if (grafik && !bangunUlang) {
    grafik.data.labels = dataJam.label;
    grafik.data.datasets[0] = dataset;
    grafik.update();
    return;
  }
  if (grafik) grafik.destroy();
  grafik = new Chart(ctx, {
    type: "line",
    data: { labels: dataJam.label, datasets: [dataset] },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "index", intersect: false },
      animation: GERAK_DIKURANGI ? false : { duration: 1000, easing: "easeOutQuart" },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: varCss("--grafik-tooltip", "#111a30"),
          titleColor: varCss("--grafik-tooltip-teks", "#fff"),
          bodyColor: varCss("--grafik-tooltip-teks", "#fff"),
          borderColor: warna, borderWidth: 1, padding: 10,
        },
      },
      scales: {
        x: { grid: { display: false }, border: { color: garis }, ticks: { color: teks, maxTicksLimit: 8, font: { family: font } } },
        y: { grid: { color: garis }, border: { display: false }, ticks: { color: teks, font: { family: font } } },
      },
    },
  });
}

// Ubah warna CSS apa pun menjadi versi transparan
function warnaAlfa(warna, alfa) {
  const c = document.createElement("canvas").getContext("2d");
  c.fillStyle = warna;
  const hex = c.fillStyle; // dinormalkan ke #rrggbb atau rgba()
  if (hex.startsWith("#")) {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${alfa})`;
  }
  return hex.replace(/rgba?\(([^)]+)\)/, (_, isi) => `rgba(${isi.split(",").slice(0, 3).join(",")},${alfa})`);
}

document.querySelectorAll("#tabGrafik button").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelector("#tabGrafik .aktif").classList.remove("aktif");
    btn.classList.add("aktif");
    btn.setAttribute("aria-pressed", "true");
    gambarGrafik(btn.dataset.jenis);
  });
});

function tampilHarian(d) {
  const terendah = Math.min(...d.temperature_2m_min);
  const tertinggi = Math.max(...d.temperature_2m_max);
  const rentang = tertinggi - terendah || 1;
  $("daftarHari").innerHTML = d.time.map((tgl, i) => {
    const [teks, ikon] = infoCuaca(d.weather_code[i]);
    const nama = i === 0 ? "Hari ini" : new Date(tgl).toLocaleDateString("id-ID", { weekday: "short" });
    const kiri = ((d.temperature_2m_min[i] - terendah) / rentang) * 100;
    const lebar = ((d.temperature_2m_max[i] - d.temperature_2m_min[i]) / rentang) * 100;
    return `<li title="${teks}, peluang hujan ${d.precipitation_probability_max[i]}%">
      <span class="hari-nama">${nama}</span>
      <span class="hari-ikon" data-ikon="${ikon}">${ikonSvg(ikon)}</span>
      <span class="hari-hujan">${d.precipitation_probability_max[i]}%</span>
      <div class="batang-suhu"><i style="left:${kiri}%;width:${lebar}%"></i></div>
      <span class="rentang">${Math.round(d.temperature_2m_min[i])}° / <b>${Math.round(d.temperature_2m_max[i])}°</b></span>
    </li>`;
  }).join("");
}

// ---------- Pencarian kota ----------
let jedaKetik;
$("inputKota").addEventListener("input", (e) => {
  clearTimeout(jedaKetik);
  const kata = e.target.value.trim();
  if (kata.length < 3) return $("saranKota").classList.remove("tampil");
  jedaKetik = setTimeout(() => cariKota(kata), 350);
});

async function cariKota(kata) {
  try {
    const data = await (await fetch(`${API_KOTA}?name=${encodeURIComponent(kata)}&count=6&language=id`)).json();
    const hasil = data.results || [];
    const ul = $("saranKota");
    ul.innerHTML = hasil.length
      ? hasil.map((k, i) => `<li role="option" tabindex="0" data-i="${i}">${k.name} <small>${k.admin1 || ""}, ${k.country || ""}</small></li>`).join("")
      : "<li>Kota tidak ditemukan</li>";
    ul.querySelectorAll("li[data-i]").forEach((li) => {
      const pilih = () => pilihKota(hasil[li.dataset.i]);
      li.addEventListener("click", pilih);
      li.addEventListener("keydown", (e) => { if (e.key === "Enter") pilih(); });
    });
    ul.classList.add("tampil");
    return hasil;
  } catch (e) {
    toast("Pencarian kota gagal.");
    return [];
  }
}

function pilihKota(k) {
  lokasi = { nama: k.name, wilayah: k.admin1 || "", lat: k.latitude, lon: k.longitude };
  $("saranKota").classList.remove("tampil");
  $("inputKota").value = "";
  muatCuaca();
  perbaruiJarak();
  peta.flyTo([k.latitude, k.longitude], 7, { duration: GERAK_DIKURANGI ? 0 : 1.5 });
  tandaiKota();
}

$("formCari").addEventListener("submit", async (e) => {
  e.preventDefault();
  const kata = $("inputKota").value.trim();
  if (!kata) return;
  const hasil = await cariKota(kata);
  if (hasil.length) pilihKota(hasil[0]);
});

document.addEventListener("click", (e) => {
  if (!e.target.closest(".cari")) $("saranKota").classList.remove("tampil");
});

$("tombolLokasi").addEventListener("click", () => {
  if (!navigator.geolocation) return toast("Browser tidak mendukung lokasi.");
  toast("Mencari lokasimu…");
  navigator.geolocation.getCurrentPosition(
    (pos) => pilihKota({ name: "Lokasi saya", latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
    () => toast("Izin lokasi ditolak.")
  );
});

// =====================================================
//  GEMPA (BMKG)
// =====================================================
const peta = L.map("peta", { zoomControl: true, scrollWheelZoom: false }).setView([-2.5, 118], 5);

// Basemap: tema memilih lewat --peta: gelap | terang | satelit
const BASEMAP = {
  gelap: ["Canvas/World_Dark_Gray_Base", "Canvas/World_Dark_Gray_Reference"],
  terang: ["Canvas/World_Light_Gray_Base", "Canvas/World_Light_Gray_Reference"],
  satelit: ["World_Imagery", "Reference/World_Boundaries_and_Places"],
  jalan: ["World_Street_Map"],
};
let lapisanDasar = [];
let basemapAktif = null;
function aturBasemap() {
  const jenis = varCss("--peta", "gelap").replace(/["']/g, "");
  if (jenis === basemapAktif) return;
  basemapAktif = jenis;
  lapisanDasar.forEach((l) => peta.removeLayer(l));
  lapisanDasar = (BASEMAP[jenis] || BASEMAP.gelap).map((nama, i) =>
    L.tileLayer(`https://server.arcgisonline.com/ArcGIS/rest/services/${nama}/MapServer/tile/{z}/{y}/{x}`, {
      attribution: i === 0 ? "Tiles &copy; Esri" : "", maxZoom: 12,
    }).addTo(peta).bringToBack()
  );
}

const lapisanGempa = L.layerGroup().addTo(peta);
window.petaGempa = peta;          // dipakai halaman konsep
window.lokasiAktif = () => lokasi;
let penandaKota = null;

function tandaiKota() {
  if (penandaKota) peta.removeLayer(penandaKota);
  const warna = varCss("--kota", "#5cc8ff");
  penandaKota = L.circleMarker([lokasi.lat, lokasi.lon], {
    radius: 7, color: warna, fillColor: warna, fillOpacity: 0.9, weight: 3,
  }).addTo(peta).bindTooltip(lokasi.nama);
}

function ikonGempa(mag) {
  const ukuran = Math.round(8 + (mag - 4.5) * 7);
  const warna = warnaMagnitudo(mag);
  return L.divIcon({
    className: "",
    iconSize: [ukuran, ukuran],
    html: `<div class="penanda-gempa ${kelasMagnitudo(mag)}" style="width:${ukuran}px;height:${ukuran}px;--warna:${warna}">
      <div class="gelombang"></div><div class="gelombang dua"></div><div class="inti"></div></div>`,
  });
}

const koordinat = (teks) => teks.split(",").map(Number);

async function muatGempa() {
  try {
    const [resBaru, resDaftar] = await Promise.all([
      fetch(BMKG + "autogempa.json?t=" + Date.now()),
      fetch(BMKG + "gempaterkini.json?t=" + Date.now()),
    ]);
    const baru = (await resBaru.json()).Infogempa.gempa;
    daftarGempaTerakhir = (await resDaftar.json()).Infogempa.gempa;
    if (idGempaTerakhir && idGempaTerakhir !== baru.DateTime) {
      toast(`Gempa baru M${baru.Magnitude} — ${baru.Wilayah}`);
    }
    idGempaTerakhir = baru.DateTime;
    gempaTerbaru = baru;
    tampilDaftarGempa(daftarGempaTerakhir);
    tampilGempaBaru(baru);
    document.dispatchEvent(new CustomEvent("gempa:siap", { detail: { baru, daftar: daftarGempaTerakhir, lokasi } }));
    $("terakhir").textContent = "terakhir " + new Date().toLocaleTimeString("id-ID", { hour12: false });
  } catch (e) {
    toast("Gagal memuat data gempa BMKG.");
  }
}

function tampilGempaBaru(g) {
  const mag = parseFloat(g.Magnitude);
  animasiAngka($("gMag"), mag, 1);
  const cincin = document.querySelector(".cincin");
  cincin.style.setProperty("--warna", warnaMagnitudo(mag));
  cincin.dataset.tingkat = kelasMagnitudo(mag);
  $("gWilayah").textContent = g.Wilayah;
  $("gWaktu").textContent = `${g.Tanggal}, ${g.Jam}`;
  $("gDalam").textContent = g.Kedalaman;
  $("gKoord").textContent = `${g.Lintang}, ${g.Bujur}`;

  const potensi = $("gPotensi");
  potensi.textContent = g.Potensi;
  potensi.className = "potensi " + (/tidak berpotensi|dirasakan/i.test(g.Potensi) ? "aman" : "awas");
  $("gRasa").textContent = g.Dirasakan && g.Dirasakan !== "-" ? "Dirasakan: " + g.Dirasakan : "";
  $("gambarShake").src = BMKG + g.Shakemap;
  perbaruiJarak();

  const [lat, lon] = koordinat(g.Coordinates);
  L.marker([lat, lon], { icon: ikonGempa(Math.max(mag, 5)), zIndexOffset: 1000 })
    .addTo(lapisanGempa)
    .bindPopup(`<b>M ${g.Magnitude} (terbaru)</b><br>${g.Wilayah}<br>${g.Tanggal} ${g.Jam}`);
}

function perbaruiJarak() {
  if (!gempaTerbaru) return;
  const [lat, lon] = koordinat(gempaTerbaru.Coordinates);
  $("gJarak").textContent = jarakKm(lokasi.lat, lokasi.lon, lat, lon).toLocaleString("id-ID") + ` km dari ${lokasi.nama}`;
}

function tampilDaftarGempa(daftar) {
  lapisanGempa.clearLayers();
  $("daftarGempa").innerHTML = daftar.map((g, i) => {
    const mag = parseFloat(g.Magnitude);
    return `<li data-i="${i}" tabindex="0" role="button" aria-label="Gempa M${g.Magnitude}, ${g.Wilayah}">
      <div class="mag-kecil ${kelasMagnitudo(mag)}" style="--warna:${warnaMagnitudo(mag)}">${g.Magnitude}</div>
      <div class="info"><b>${g.Wilayah}</b><span>${g.Tanggal} · ${g.Jam} · ${g.Kedalaman}</span></div>
    </li>`;
  }).join("");

  daftar.forEach((g, i) => {
    const [lat, lon] = koordinat(g.Coordinates);
    const penanda = L.marker([lat, lon], { icon: ikonGempa(parseFloat(g.Magnitude)) })
      .addTo(lapisanGempa)
      .bindPopup(`<b>M ${g.Magnitude}</b><br>${g.Wilayah}<br>${g.Tanggal} ${g.Jam}<br>Kedalaman ${g.Kedalaman}<br>${g.Potensi}`);
    const li = document.querySelector(`#daftarGempa li[data-i="${i}"]`);
    const buka = () => {
      $("peta").scrollIntoView({ behavior: GERAK_DIKURANGI ? "auto" : "smooth", block: "center" });
      peta.flyTo([lat, lon], 7, { duration: GERAK_DIKURANGI ? 0 : 1.5 });
      setTimeout(() => penanda.openPopup(), GERAK_DIKURANGI ? 50 : 1500);
    };
    li.addEventListener("click", buka);
    li.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); buka(); } });
  });
}

// Jendela peta guncangan
const tutupModal = () => $("modal").classList.remove("tampil");
$("lihatShakemap").addEventListener("click", () => { $("modal").classList.add("tampil"); $("tutupModal").focus(); });
$("tutupModal").addEventListener("click", tutupModal);
$("modal").addEventListener("click", (e) => { if (e.target.id === "modal") tutupModal(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") tutupModal(); });

// =====================================================
//  LATAR ANIMASI (canvas) — warna dari variabel CSS tema
// =====================================================
const kanvas = $("langit");
const k = kanvas.getContext("2d");
let partikel = [];
let modeLangit = "cerah";
let malamHari = false;
let kilatan = 0;
let warnaLangit = {};

function bacaWarnaLangit() {
  warnaLangit = {
    aktif: varCss("--langit-aktif", "1") !== "0",
    hujan: varCss("--langit-hujan", "rgba(160,200,255,0.35)"),
    bintang: varCss("--langit-bintang", "255,255,255"),
    debu: varCss("--langit-debu", "255,220,160"),
    awan: varCss("--langit-awan", "200,215,240"),
    sinar: varCss("--langit-sinar", "255,200,110"),
    kilat: varCss("--langit-kilat", "220,230,255"),
  };
}

function ukurKanvas() {
  kanvas.width = innerWidth;
  kanvas.height = innerHeight;
}
addEventListener("resize", ukurKanvas);
ukurKanvas();

function aturLangit(tema, malam) {
  modeLangit = tema;
  malamHari = malam;
  partikel = [];
  const W = kanvas.width, H = kanvas.height;
  if (tema === "hujan" || tema === "petir") {
    for (let i = 0; i < 260; i++) {
      partikel.push({ x: Math.random() * W, y: Math.random() * H, cepat: 10 + Math.random() * 10, panjang: 10 + Math.random() * 18 });
    }
  } else {
    for (let i = 0; i < (malam ? 180 : 60); i++) {
      partikel.push({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * 1.6 + 0.3, fase: Math.random() * 6.28, cepat: 0.1 + Math.random() * 0.3 });
    }
    for (let i = 0; i < (tema === "berawan" ? 7 : 3); i++) {
      partikel.push({ awan: true, x: Math.random() * W, y: 40 + Math.random() * H * 0.45, skala: 0.6 + Math.random() * 1.2, cepat: 0.15 + Math.random() * 0.3 });
    }
  }
  if (GERAK_DIKURANGI) gambarLangit(0, false);
}

function gambarAwan(x, y, s, alfa) {
  k.fillStyle = `rgba(${warnaLangit.awan},${alfa})`;
  k.beginPath();
  k.arc(x, y, 40 * s, 0, 6.28);
  k.arc(x + 45 * s, y - 15 * s, 50 * s, 0, 6.28);
  k.arc(x + 95 * s, y, 38 * s, 0, 6.28);
  k.fill();
}

function gambarLangit(t, gerak = true) {
  const W = kanvas.width, H = kanvas.height;
  k.clearRect(0, 0, W, H);
  if (!warnaLangit.aktif) return;

  if (modeLangit === "hujan" || modeLangit === "petir") {
    k.strokeStyle = warnaLangit.hujan;
    k.lineWidth = 1.2;
    k.beginPath();
    for (const p of partikel) {
      k.moveTo(p.x, p.y);
      k.lineTo(p.x - 3, p.y + p.panjang);
      if (gerak) {
        p.y += p.cepat; p.x -= 1;
        if (p.y > H) { p.y = -20; p.x = Math.random() * W; }
      }
    }
    k.stroke();
    if (gerak && modeLangit === "petir" && Math.random() < 0.004) kilatan = 1;
    if (kilatan > 0) {
      k.fillStyle = `rgba(${warnaLangit.kilat},${kilatan * 0.35})`;
      k.fillRect(0, 0, W, H);
      kilatan -= 0.05;
    }
  } else {
    if (!malamHari) {
      const g = k.createRadialGradient(W * 0.85, -50, 10, W * 0.85, -50, H * 0.9);
      g.addColorStop(0, `rgba(${warnaLangit.sinar},0.25)`);
      g.addColorStop(1, `rgba(${warnaLangit.sinar},0)`);
      k.fillStyle = g;
      k.fillRect(0, 0, W, H);
    }
    for (const p of partikel) {
      if (p.awan) {
        gambarAwan(p.x, p.y, p.skala, malamHari ? 0.05 : 0.08);
        if (gerak) { p.x += p.cepat; if (p.x > W + 100) p.x = -250; }
      } else {
        const kerlip = 0.4 + 0.6 * Math.abs(Math.sin(t / 900 + p.fase));
        k.fillStyle = malamHari ? `rgba(${warnaLangit.bintang},${kerlip})` : `rgba(${warnaLangit.debu},${kerlip * 0.35})`;
        k.beginPath();
        k.arc(p.x, p.y, p.r, 0, 6.28);
        k.fill();
        if (gerak && !malamHari) { p.y -= p.cepat; if (p.y < 0) p.y = H; }
      }
    }
  }
}

function putarLangit(t) {
  gambarLangit(t);
  requestAnimationFrame(putarLangit);
}

// =====================================================
//  PEMILIH DESAIN (20 tema di folder desain/)
// =====================================================
const DAFTAR_TEMA = window.DAFTAR_TEMA || [];
let indeksTema = 0;

function temaDariAlamat() {
  const q = new URLSearchParams(location.search).get("tema");
  if (q) return q.padStart(2, "0");
  try { return localStorage.getItem("langit-bumi-tema"); } catch (e) { return null; }
}

function pasangTema(nomor) {
  const i = DAFTAR_TEMA.findIndex((t) => t.id === nomor);
  indeksTema = i < 0 ? 0 : i;
  const tema = DAFTAR_TEMA[indeksTema];
  if (!tema) return;
  const link = $("cssTema");
  if (!link) return terapkanTema();
  const baru = `desain/${tema.id}-${tema.slug}.css`;
  if (link.getAttribute("href") === baru) return terapkanTema();
  link.onload = terapkanTema;
  link.setAttribute("href", baru);
  document.documentElement.dataset.tema = tema.id;
  $("namaTema").textContent = `${tema.id} · ${tema.nama}`;
  $("pilihTema").value = tema.id;
  try { localStorage.setItem("langit-bumi-tema", tema.id); } catch (e) {}
  const url = new URL(location.href);
  url.searchParams.set("tema", tema.id);
  history.replaceState(null, "", url);
}

// Dipanggil setelah CSS tema selesai dimuat
function terapkanTema() {
  bacaWarnaLangit();
  aturLangit(modeLangit, malamHari);
  aturBasemap();
  tandaiKota();
  const jenis = document.querySelector("#tabGrafik .aktif")?.dataset.jenis || "suhu";
  gambarGrafik(jenis, true);
  if (daftarGempaTerakhir.length) {
    tampilDaftarGempa(daftarGempaTerakhir);
    tampilGempaBaru(gempaTerbaru);
  }
  setTimeout(() => peta.invalidateSize(), 50);
}

function siapkanPemilih() {
  const pilih = $("pilihTema");
  if (!pilih) return;
  pilih.innerHTML = DAFTAR_TEMA.map((t) => `<option value="${t.id}">${t.id} · ${t.nama}</option>`).join("");
  pilih.addEventListener("change", () => pasangTema(pilih.value));
  const geser = (arah) => {
    const n = (indeksTema + arah + DAFTAR_TEMA.length) % DAFTAR_TEMA.length;
    pasangTema(DAFTAR_TEMA[n].id);
  };
  $("temaSebelum").addEventListener("click", () => geser(-1));
  $("temaSesudah").addEventListener("click", () => geser(1));
  document.addEventListener("keydown", (e) => {
    if (e.target.closest("input, select, textarea")) return;
    if (e.key === "[") geser(-1);
    if (e.key === "]") geser(1);
  });
  // Mode galeri: pemilih disembunyikan
  if (new URLSearchParams(location.search).has("bersih")) document.body.classList.add("tanpa-pemilih");
}

// =====================================================
//  MULAI
// =====================================================
siapkanPemilih();
if ($("cssTema")) pasangTema(temaDariAlamat() || (DAFTAR_TEMA[0] && DAFTAR_TEMA[0].id));
bacaWarnaLangit();
aturBasemap();
tandaiKota();
muatCuaca();
muatGempa();
if (!GERAK_DIKURANGI) requestAnimationFrame(putarLangit);

setInterval(() => { muatCuaca(); muatGempa(); }, 5 * 60 * 1000);
