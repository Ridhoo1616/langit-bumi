// =====================================================
//  Konsep 01 — Siaran Gempa
//  Tambahan visual: cincin jarak 100/200/300 km + tanda X
//  di episentrum, dan diagram batang magnitudo 15 gempa.
// =====================================================
(function () {
  const peta = window.petaGempa;
  const lapisan = L.layerGroup().addTo(peta);
  const wadahBatang = document.getElementById("batangGempa");
  let idTerpasang = null;
  let daftarTerakhir = [];

  const warnaMag = (m) => {
    const css = getComputedStyle(document.documentElement);
    const ambil = (n) => css.getPropertyValue(n).trim();
    if (m >= 6.5) return ambil("--gempa-besar");
    if (m >= 5.5) return ambil("--gempa-sedang");
    return ambil("--gempa-kecil");
  };

  // ---------- Cincin jarak dan tanda X ----------
  const ikonX = L.divIcon({
    className: "tanda-x",
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    html: `<svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true">
      <path d="M5 5L25 25M25 5L5 25" stroke="#fff" stroke-width="11" stroke-linecap="square"/>
      <path d="M5 5L25 25M25 5L5 25" stroke="#e60012" stroke-width="6" stroke-linecap="square"/>
    </svg>`,
  });

  function gambarCincin(lat, lon) {
    lapisan.clearLayers();
    [100, 200, 300].forEach((km) => {
      L.circle([lat, lon], {
        radius: km * 1000,
        color: "#0a0a0a",
        weight: km === 100 ? 2 : 1.5,
        dashArray: km === 100 ? null : "6 6",
        fill: false,
        interactive: false,
      }).addTo(lapisan);
      // Label di sisi utara tiap cincin
      L.marker([lat + km / 111.2, lon], {
        interactive: false,
        keyboard: false,
        icon: L.divIcon({ className: "", iconSize: null, html: `<span class="label-cincin">${km} km</span>` }),
      }).addTo(lapisan);
    });
    L.marker([lat, lon], { icon: ikonX, interactive: false, keyboard: false, zIndexOffset: 3000 }).addTo(lapisan);
  }

  // Pusatkan peta pada episentrum di ruang yang tidak tertutup daftar & sorotan
  function bingkaiEpisentrum(lat, lon) {
    const daftar = document.getElementById("daftarGempa");
    const sorotan = document.querySelector(".sorotan");
    const menimpa = getComputedStyle(daftar).position === "absolute";
    const batas = L.latLng(lat, lon).toBounds(660000);
    peta.invalidateSize();
    peta.fitBounds(batas, {
      paddingTopLeft: [menimpa ? daftar.offsetWidth + 24 : 16, 24],
      paddingBottomRight: [
        menimpa ? Math.round(sorotan.offsetWidth * 0.45) : 16,
        menimpa ? Math.round(sorotan.offsetHeight * 0.45) : 16,
      ],
      animate: false,
    });
  }

  // ---------- Diagram batang magnitudo menurut waktu ----------
  const MIN = 4.5, MAKS = 7.5;

  function gambarBatang(daftar) {
    if (!daftar.length) return;
    const urut = daftar.slice().reverse(); // terlama di kiri, terbaru di kanan
    const tinggi = wadahBatang.clientHeight;
    const atas = 8 + 18, bawah = 22; // ruang label angka & tanggal
    const area = Math.max(tinggi - atas - bawah, 20);
    const y = (m) => Math.max(0, Math.min(1, (m - MIN) / (MAKS - MIN))) * area;

    let html = "";
    [5, 6, 7].forEach((m) => {
      html += `<div class="sumbu" style="bottom:${bawah + y(m)}px" aria-hidden="true"><span>M${m}</span></div>`;
    });
    let hariSebelum = "";
    urut.forEach((g, i) => {
      const mag = parseFloat(g.Magnitude);
      const hari = g.Tanggal.slice(0, 6);
      const hariBaru = hari !== hariSebelum;
      hariSebelum = hari;
      const label = hariBaru || i === 0 || i === urut.length - 1 ? hari : g.Jam.slice(0, 5);
      const kelas = ["kolom", hariBaru ? "tanda" : "", i === 0 || i === urut.length - 1 ? "ujung" : ""].join(" ");
      html += `<div class="${kelas}" aria-hidden="true">
        <b>${g.Magnitude}</b><i style="height:${Math.max(y(mag), 3)}px;--warna:${warnaMag(mag)}"></i>
        <small>${label}</small></div>`;
    });
    wadahBatang.innerHTML = html;

    const terbesar = urut.reduce((a, b) => (parseFloat(b.Magnitude) > parseFloat(a.Magnitude) ? b : a));
    wadahBatang.setAttribute("aria-label",
      `Magnitudo ${urut.length} gempa dari ${urut[0].Tanggal} sampai ${urut[urut.length - 1].Tanggal}. ` +
      `Terbesar M${terbesar.Magnitude} di ${terbesar.Wilayah}.`);
  }

  document.addEventListener("gempa:siap", (e) => {
    const { baru, daftar } = e.detail;
    daftarTerakhir = daftar;
    const [lat, lon] = baru.Coordinates.split(",").map(Number);
    gambarCincin(lat, lon);
    // Bingkai ulang hanya saat ada gempa baru, agar geseran pengguna tidak hilang
    if (idTerpasang !== baru.DateTime) {
      idTerpasang = baru.DateTime;
      bingkaiEpisentrum(lat, lon);
    }
    gambarBatang(daftar);
  });

  let jeda;
  addEventListener("resize", () => {
    clearTimeout(jeda);
    jeda = setTimeout(() => gambarBatang(daftarTerakhir), 150);
  });

  // Sinkronkan aria-pressed pada tombol grafik
  document.querySelectorAll("#tabGrafik button").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#tabGrafik button").forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
    });
  });
})();
