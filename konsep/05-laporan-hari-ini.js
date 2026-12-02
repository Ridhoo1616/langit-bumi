// =====================================================
//  Konsep 05 — Laporan Hari Ini
//  Mengubah data cuaca dan gempa menjadi kalimat.
//  Dipasang setelah ../script.js (memakai infoCuaca, gambarGrafik,
//  aturBasemap, tandaiKota yang didefinisikan di sana).
// =====================================================
(() => {
  const ambil = (id) => document.getElementById(id);
  const akar = document.documentElement;
  const geraknyaDikurangi = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------- Angka desimal pakai koma (gaya Indonesia) ----------
  // script.js menulis "29.3"; setelah animasinya selesai titik diganti koma.
  function pakaiKoma(el) {
    new MutationObserver(() => {
      if (el.textContent.includes(".")) el.textContent = el.textContent.replace(".", ",");
    }).observe(el, { childList: true, characterData: true, subtree: true });
  }
  pakaiKoma(ambil("suhu"));
  pakaiKoma(ambil("gMag"));
  // "36°C" -> "36°" agar sama dengan suhu di kalimat yang sama
  const terasa = ambil("terasa");
  new MutationObserver(() => {
    if (terasa.textContent.endsWith("°C")) terasa.textContent = terasa.textContent.slice(0, -1);
  }).observe(terasa, { childList: true, characterData: true, subtree: true });

  // ---------- Kata waktu: "pukul 16.00 sore ini" ----------
  const pukul = (iso) => iso.slice(11, 16).replace(":", ".");
  function bagianHari(jam) {
    if (jam < 4) return "dini hari";
    if (jam < 11) return "pagi";
    if (jam < 15) return "siang";
    if (jam < 18) return "sore";
    return "malam";
  }
  function kataWaktu(iso, isoSekarang) {
    const jam = parseInt(iso.slice(11, 13), 10);
    const bagian = bagianHari(jam);
    const hariIni = iso.slice(0, 10) === isoSekarang.slice(0, 10);
    let keterangan;
    if (hariIni) keterangan = bagian === "dini hari" ? "dini hari ini" : bagian + " ini";
    else keterangan = "besok " + bagian;
    return `pukul ${pukul(iso)} ${keterangan}`;
  }
  const namaHari = (tgl, i) =>
    i === 0 ? "hari ini" : new Date(tgl + "T12:00:00").toLocaleDateString("id-ID", { weekday: "long" });

  // ---------- Cuaca ----------
  document.addEventListener("cuaca:siap", (e) => {
    const data = e.detail;
    const c = data.current;
    const [, , tema] = infoCuaca(c.weather_code);
    const malam = c.is_day === 0;

    // Warna latar polos mengikuti cuaca; diatur di <html> agar script.js
    // membaca variabel grafik dan peta yang sesuai.
    const temaLama = akar.dataset.suasana + akar.dataset.waktu;
    akar.dataset.suasana = tema;
    akar.dataset.waktu = malam ? "malam" : "siang";
    document.body.classList.remove("memuat");
    setTimeout(() => document.body.classList.add("siap-transisi"), 100);
    aturBasemap();
    tandaiKota();
    if (temaLama !== tema + akar.dataset.waktu) {
      // Bangun ulang grafik setelah script.js menggambar, supaya warna sumbu ikut berganti
      setTimeout(() => {
        const jenis = document.querySelector("#tabGrafik .aktif").dataset.jenis;
        gambarGrafik(jenis, true);
      }, 0);
    }

    // 24 jam mulai dari jam sekarang (cara yang sama dengan script.js)
    const h = data.hourly;
    let mulai = h.time.findIndex((t) => t.startsWith(c.time.slice(0, 13)));
    if (mulai < 0) mulai = 0;
    const waktu = h.time.slice(mulai, mulai + 24);
    const suhu = h.temperature_2m.slice(mulai, mulai + 24);
    const hujan = h.precipitation_probability.slice(mulai, mulai + 24);
    const angin = h.wind_speed_10m.slice(mulai, mulai + 24);

    // Kalimat lanjutan di pembuka: kapan hujan datang atau reda
    const sedangHujan = tema === "hujan" || tema === "petir";
    let lanjutan;
    if (sedangHujan) {
      const i = hujan.findIndex((p, n) => n > 0 && n <= 12 && p < 30);
      lanjutan = i > 0
        ? `Peluang hujan turun di bawah 30% mulai ${kataWaktu(waktu[i], c.time)}.`
        : "Peluang hujan tetap tinggi sepanjang dua belas jam ke depan.";
    } else {
      const i = hujan.findIndex((p, n) => n > 0 && n <= 12 && p >= 50);
      lanjutan = i > 0
        ? `Peluang hujan naik ke ${hujan[i]}% ${kataWaktu(waktu[i], c.time)}.`
        : `Dua belas jam ke depan peluang hujan tidak lebih dari ${Math.max(0, ...hujan.slice(0, 13))}%.`;
    }
    ambil("lanjutanCuaca").textContent = lanjutan;

    // Ringkasan 24 jam
    const iPanas = suhu.indexOf(Math.max(...suhu));
    const iSejuk = suhu.indexOf(Math.min(...suhu));
    const iHujan = hujan.indexOf(Math.max(...hujan));
    const iAngin = angin.indexOf(Math.max(...angin));
    let kalimatHujan;
    if (hujan[iHujan] < 20) kalimatHujan = `Hujan hampir tidak mungkin; peluang tertingginya hanya ${hujan[iHujan]}%.`;
    else kalimatHujan = `Peluang hujan tertinggi ${hujan[iHujan]}%, ${kataWaktu(waktu[iHujan], c.time)}.`;
    ambil("ringkasJam").textContent =
      `Paling panas ${kataWaktu(waktu[iPanas], c.time)}, ${Math.round(suhu[iPanas])}°. ` +
      `Paling sejuk ${kataWaktu(waktu[iSejuk], c.time)}, ${Math.round(suhu[iSejuk])}°. ` +
      kalimatHujan +
      ` Angin terkencang ${Math.round(angin[iAngin])} km/j.`;

    // Ringkasan 7 hari
    const d = data.daily;
    const iHariPanas = d.temperature_2m_max.indexOf(Math.max(...d.temperature_2m_max));
    const iHariHujan = d.precipitation_probability_max.indexOf(Math.max(...d.precipitation_probability_max));
    const hariBasah = d.precipitation_probability_max.filter((p) => p >= 50).length;
    const kapital = (s) => s.charAt(0).toUpperCase() + s.slice(1);
    ambil("ringkasMinggu").textContent =
      `${kapital(namaHari(d.time[iHariPanas], iHariPanas))} paling panas, ${Math.round(d.temperature_2m_max[iHariPanas])}°. ` +
      `Hujan paling mungkin ${namaHari(d.time[iHariHujan], iHariHujan)}, ${d.precipitation_probability_max[iHariHujan]}%` +
      (hariBasah === d.time.length ? ", dan setiap hari minggu ini peluang hujannya 50% atau lebih."
        : hariBasah ? `, dan ${hariBasah} dari ${d.time.length} hari berpeluang hujan 50% atau lebih.` : ".");
  });

  // ---------- Gempa ----------
  document.addEventListener("gempa:siap", (e) => {
    const g = e.detail.baru;
    // "Pusat gempa berada di laut 20 km barat laut Lombok Barat" -> "laut 20 km barat laut Lombok Barat"
    ambil("gWilayah").textContent = g.Wilayah.replace(/^Pusat gempa berada di\s+/i, "");

    const jam = g.Jam.slice(0, 5).replace(":", ".");
    const zona = (g.Jam.match(/(WIB|WITA|WIT)$/) || ["WIB"])[0];
    const hariIni = new Date().toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
    ambil("gWaktu").textContent = g.Tanggal === hariIni
      ? `pukul ${jam} ${zona} ${bagianHari(parseInt(jam, 10))} tadi`
      : `pukul ${jam} ${zona}, ${g.Tanggal.replace(/^0/, "")}`;
  });

  // ---------- Muncul saat bagian masuk layar ----------
  if (!geraknyaDikurangi && "IntersectionObserver" in window) {
    document.body.classList.add("gerak");
    const pengamat = new IntersectionObserver((entri) => {
      entri.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add("terlihat");
          pengamat.unobserve(en.target);
        }
      });
    }, { threshold: 0.12 });
    document.querySelectorAll(".bagian").forEach((b) => pengamat.observe(b));
  }

  // Tombol tab: perbarui aria-pressed tombol yang tidak aktif
  document.querySelectorAll("#tabGrafik button").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#tabGrafik button").forEach((b) =>
        b.setAttribute("aria-pressed", String(b === btn)));
    });
  });

  // Peta lebar penuh: hitung ulang ukuran saat jendela berubah
  addEventListener("resize", () => window.petaGempa && window.petaGempa.invalidateSize());
})();
