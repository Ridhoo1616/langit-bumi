// =====================================================
//  Konsep 04 — Peta Penuh
//  Tambahan khusus halaman ini (script.js tidak diubah):
//  - urut daftar gempa Terbaru / Terbesar
//  - waktu relatif di tiap baris gempa
//  - ganti basemap (gelap / terang / satelit)
//  - blok sorot kiri bawah mengikuti titik yang dipilih
// =====================================================
(function () {
  const peta = window.petaGempa;
  const $ = (id) => document.getElementById(id);
  const css = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const GERAK_DIKURANGI = matchMedia("(prefers-reduced-motion: reduce)").matches;

  let dataGempa = { baru: null, daftar: [] };
  let urutAktif = "waktu";
  let idTerakhir = null;

  // Peta adalah alat utama: izinkan zoom dengan roda tetikus
  peta.scrollWheelZoom.enable();
  setTimeout(() => peta.invalidateSize(), 100);

  // Rel sempit: label jam grafik tetap tegak (grafik dibuat setelah data masuk)
  if (window.Chart) {
    Chart.defaults.scale.ticks.maxRotation = 0;
    Chart.defaults.scale.ticks.autoSkipPadding = 12;
  }

  // ---------- Waktu relatif ----------
  function waktuRelatif(iso) {
    const detik = (Date.now() - new Date(iso).getTime()) / 1000;
    if (!isFinite(detik)) return "";
    if (detik < 3600) return Math.max(1, Math.round(detik / 60)) + " mnt lalu";
    if (detik < 86400) return Math.round(detik / 3600) + " jam lalu";
    return Math.round(detik / 86400) + " hari lalu";
  }

  function warnaMag(m) {
    if (m >= 6.5) return css("--gempa-besar");
    if (m >= 5.5) return css("--gempa-sedang");
    return css("--gempa-kecil");
  }

  function jarakKm(lat1, lon1, lat2, lon2) {
    const rad = (d) => (d * Math.PI) / 180;
    const a = Math.sin(rad(lat2 - lat1) / 2) ** 2 +
      Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lon2 - lon1) / 2) ** 2;
    return Math.round(2 * 6371 * Math.asin(Math.sqrt(a)));
  }

  // ---------- Daftar gempa: lengkapi baris + urutkan ----------
  function lengkapiDaftar() {
    document.querySelectorAll("#daftarGempa li[data-i]").forEach((li) => {
      const g = dataGempa.daftar[li.dataset.i];
      if (!g) return;
      li.dataset.mag = parseFloat(g.Magnitude);
      li.dataset.waktu = new Date(g.DateTime).getTime() || 0;
      const span = li.querySelector(".info span");
      span.textContent = `${waktuRelatif(g.DateTime)} · ${g.Kedalaman}`;
      span.title = `${g.Tanggal} ${g.Jam}`;
    });
    urutkan(urutAktif);
  }

  function urutkan(cara) {
    urutAktif = cara;
    const ul = $("daftarGempa");
    const baris = [...ul.querySelectorAll("li[data-i]")];
    baris.sort((a, b) =>
      cara === "mag"
        ? b.dataset.mag - a.dataset.mag || b.dataset.waktu - a.dataset.waktu
        : b.dataset.waktu - a.dataset.waktu
    );
    baris.forEach((li) => ul.appendChild(li));
    document.querySelectorAll("#urutGempa button").forEach((b) => {
      const aktif = b.dataset.urut === cara;
      b.classList.toggle("aktif", aktif);
      b.setAttribute("aria-pressed", aktif);
    });
  }

  document.querySelectorAll("#urutGempa button").forEach((b) =>
    b.addEventListener("click", () => urutkan(b.dataset.urut))
  );

  // Tab grafik: jaga aria-pressed tetap benar (script.js hanya menyetel yang aktif)
  document.querySelectorAll("#tabGrafik button").forEach((b) =>
    b.addEventListener("click", () =>
      document.querySelectorAll("#tabGrafik button").forEach((x) =>
        x.setAttribute("aria-pressed", x === b))
    )
  );

  // ---------- Blok sorot mengikuti titik yang dipilih ----------
  function isiSorot(g, terbaru, liDipilih) {
    const mag = parseFloat(g.Magnitude);
    $("gMag").textContent = mag.toFixed(1);
    document.querySelector(".cincin").style.setProperty("--warna", warnaMag(mag));
    $("gWilayah").textContent = g.Wilayah;
    $("gWaktu").textContent = `${g.Tanggal}, ${g.Jam} · ${waktuRelatif(g.DateTime)}`;
    $("gDalam").textContent = g.Kedalaman;
    $("gKoord").textContent = `${g.Lintang}, ${g.Bujur}`;
    const [lat, lon] = g.Coordinates.split(",").map(Number);
    const kota = window.lokasiAktif();
    $("gJarak").textContent = jarakKm(kota.lat, kota.lon, lat, lon).toLocaleString("id-ID") + ` km dari ${kota.nama}`;
    const potensi = $("gPotensi");
    potensi.textContent = g.Potensi || "";
    potensi.className = "potensi " + (/tidak berpotensi|dirasakan/i.test(g.Potensi || "") ? "aman" : "awas");
    $("sorotJudul").textContent = terbaru ? "Gempa terbaru" : "Gempa dipilih";
    $("lihatShakemap").hidden = !terbaru; // peta guncangan BMKG hanya untuk gempa terbaru
    document.querySelectorAll("#daftarGempa li.dipilih").forEach((li) => li.classList.remove("dipilih"));
    if (liDipilih) liDipilih.classList.add("dipilih");
  }

  const samaTitik = (g, ll) => {
    const [lat, lon] = g.Coordinates.split(",").map(Number);
    return Math.abs(lat - ll.lat) < 1e-4 && Math.abs(lon - ll.lng) < 1e-4;
  };

  // Popup Leaflet disembunyikan; isinya dipindah ke blok sorot
  peta.on("popupopen", (e) => {
    const ll = e.popup.getLatLng();
    const { baru, daftar } = dataGempa;
    const i = daftar.findIndex((g) => samaTitik(g, ll));
    const terbaru = baru && samaTitik(baru, ll);
    const g = terbaru ? baru : daftar[i];
    if (g) isiSorot(g, terbaru, i >= 0 ? document.querySelector(`#daftarGempa li[data-i="${i}"]`) : null);
  });

  document.addEventListener("gempa:siap", (e) => {
    dataGempa = e.detail;
    lengkapiDaftar();
    isiSorot(dataGempa.baru, true, null);
    // Tanda gempa baru masuk (bukan pada muat pertama)
    const sorot = document.querySelector(".sorot");
    if (idTerakhir && idTerakhir !== dataGempa.baru.DateTime && !GERAK_DIKURANGI) {
      sorot.classList.remove("baru");
      void sorot.offsetWidth;
      sorot.classList.add("baru");
    }
    idTerakhir = dataGempa.baru.DateTime;
  });

  // ---------- Kontrol peta ----------
  document.querySelectorAll(".alat [data-peta]").forEach((b) =>
    b.addEventListener("click", () => {
      document.documentElement.style.setProperty("--peta", b.dataset.peta);
      aturBasemap(); // fungsi milik script.js, membaca ulang --peta
      document.querySelectorAll(".alat [data-peta]").forEach((x) => {
        x.classList.toggle("aktif", x === b);
        x.setAttribute("aria-pressed", x === b);
      });
    })
  );

  $("keIndonesia").addEventListener("click", () =>
    peta.flyTo([-2.5, 118], 5, { duration: GERAK_DIKURANGI ? 0 : 1 })
  );
})();
