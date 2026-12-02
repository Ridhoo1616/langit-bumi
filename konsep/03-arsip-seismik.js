// =====================================================
//  03 — Arsip Seismik
//  Menarik tali tipis dari tiap titik gempa di peta ke
//  posisinya di garis waktu, plus paragraf pengantar dari data.
// =====================================================
(function () {
  const GERAK_KURANG = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const NS = "http://www.w3.org/2000/svg";
  const figur = document.getElementById("figur");
  const tali = document.getElementById("tali");
  const garis = document.getElementById("garisWaktu");
  const gulir = document.getElementById("gulirWaktu");
  const petaEl = document.getElementById("peta");
  const peta = window.petaGempa;

  let gempa = [];         // daftar terurut menurut waktu (lama ke baru)
  let terbaru = null;     // gempa terbaru dari autogempa
  let aktif = -1;         // data-i yang sedang dipilih
  let tarikPertama = true;
  let sudahBingkai = false;

  const koordinat = (t) => t.split(",").map(Number);
  const angka = (n) => String(n);   // titik desimal, sama dengan angka dari script.js

  // Diameter lingkaran sesuai magnitudo (luas sebanding energi relatif, disederhanakan)
  const diameter = (m) => Math.max(8, Math.round(8 + (m - 4.8) * 13));

  // ---------- Paragraf pengantar dari data asli ----------
  function tulisPengantar(daftar) {
    const n = daftar.length;
    document.getElementById("judulJumlah").textContent = n;
    const urut = [...daftar].sort((a, b) => new Date(a.DateTime) - new Date(b.DateTime));
    const fmt = (g) => new Date(g.DateTime).toLocaleDateString("id-ID", { day: "numeric", month: "long" });
    const terkuat = daftar.reduce((a, b) => (parseFloat(b.Magnitude) > parseFloat(a.Magnitude) ? b : a));

    // Kelompokkan menurut kode wilayah di akhir teks BMKG, mis. "...-SULUT"
    const hitung = {};
    daftar.forEach((g) => {
      const kode = (g.Wilayah.split("-").pop() || g.Wilayah).trim();
      hitung[kode] = (hitung[kode] || 0) + 1;
    });
    const [kodeTerbanyak, jumlahTerbanyak] = Object.entries(hitung).sort((a, b) => b[1] - a[1])[0];
    const dangkal = daftar.filter((g) => parseFloat(g.Kedalaman) <= 60).length;

    let teks = `Antara ${fmt(urut[0])} dan ${fmt(urut[n - 1])}, BMKG mencatat <b>${n} gempa</b> bermagnitudo 5 ke atas. ` +
      `Yang terkuat, <span class="m">M ${angka(terkuat.Magnitude)}</span>, terjadi ${terkuat.Wilayah} pada ${fmt(terkuat)}. `;
    if (jumlahTerbanyak > 1) teks += `Paling sering di wilayah berkode ${kodeTerbanyak} (${jumlahTerbanyak} kali). `;
    teks += `${dangkal} di antaranya dangkal, 60 km atau kurang dari permukaan.`;
    document.getElementById("pengantar").innerHTML = teks;
  }

  // ---------- Garis waktu ----------
  function bangunGarisWaktu(daftar) {
    gempa = daftar
      .map((g, i) => ({ ...g, i, t: new Date(g.DateTime).getTime(), m: parseFloat(g.Magnitude) }))
      .sort((a, b) => a.t - b.t);

    let tglSebelum = "";
    garis.innerHTML = gempa.map((g) => {
      // Tanggal ditulis sekali per hari agar label tidak berdempet
      const tglPenuh = new Date(g.t).toLocaleDateString("id-ID", { day: "numeric", month: "short" });
      const tgl = tglPenuh === tglSebelum ? "" : tglPenuh;
      tglSebelum = tglPenuh;
      return `<button type="button" class="titik-waktu" data-i="${g.i}" style="--d:${diameter(g.m)}px"
        aria-label="M ${angka(g.Magnitude)}, ${g.Wilayah}, ${g.Tanggal} ${g.Jam}">
        <span class="bulat"></span><span class="mag">${angka(g.Magnitude)}</span><span class="tgl">${tgl}</span></button>`;
    }).join("");

    garis.querySelectorAll(".titik-waktu").forEach((b) => {
      b.addEventListener("click", () => {
        const li = document.querySelector(`#daftarGempa li[data-i="${b.dataset.i}"]`);
        if (li) li.click();
      });
    });
    aturPosisiWaktu();
  }

  // Posisi menurut waktu sebenarnya, dengan jarak minimum agar label tidak bertumpuk
  function aturPosisiWaktu() {
    if (!gempa.length) return;
    const lebar = garis.clientWidth;
    const tepi = 24;
    const celah = 48;
    const ruang = lebar - tepi * 2;
    const t0 = gempa[0].t, t1 = gempa[gempa.length - 1].t || t0 + 1;
    let x = gempa.map((g) => tepi + ((g.t - t0) / (t1 - t0 || 1)) * ruang);
    for (let k = 1; k < x.length; k++) x[k] = Math.max(x[k], x[k - 1] + celah);
    for (let k = x.length - 2; k >= 0; k--) x[k] = Math.min(x[k], x[k + 1] - celah);
    // Bila masih melewati batas, rentangkan ulang ke lebar yang ada
    const min = x[0], max = x[x.length - 1];
    if (min < tepi || max > lebar - tepi) x = x.map((v) => tepi + ((v - min) / (max - min || 1)) * ruang);
    const tombol = garis.querySelectorAll(".titik-waktu");
    gempa.forEach((g, k) => { g.x = x[k]; tombol[k].style.left = x[k] + "px"; });
  }

  // ---------- Tali ----------
  let antre = false;
  function gambarNanti() {
    if (antre) return;
    antre = true;
    requestAnimationFrame(() => { antre = false; gambarTali(); });
  }

  function gambarTali() {
    if (!gempa.length || !peta) return;
    const kotak = figur.getBoundingClientRect();
    const kotakPeta = petaEl.getBoundingClientRect();
    const kotakGaris = garis.getBoundingClientRect();
    const ox = kotakPeta.left - kotak.left, oy = kotakPeta.top - kotak.top;
    const lebarPeta = kotakPeta.width, tinggiPeta = kotakPeta.height;
    const sumbuY = kotakGaris.top - kotak.top + 52;   // sama dengan top .bulat
    const geserX = kotakGaris.left - kotak.left;

    tali.setAttribute("viewBox", `0 0 ${kotak.width} ${kotak.height}`);
    tali.innerHTML = "";

    gempa.forEach((g, k) => {
      const [lat, lon] = koordinat(g.Coordinates);
      const p = peta.latLngToContainerPoint([lat, lon]);
      const diLuar = p.x < 0 || p.y < 0 || p.x > lebarPeta || p.y > tinggiPeta;
      const x1 = ox + Math.min(Math.max(p.x, 0), lebarPeta);
      const y1 = oy + Math.min(Math.max(p.y, 0), tinggiPeta);
      const x2 = geserX + g.x;
      const y2 = sumbuY - diameter(g.m) / 2 - 2;
      const tengah = y1 + (y2 - y1) * 0.55;
      const jalur = document.createElementNS(NS, "path");
      jalur.setAttribute("d", `M${x1},${y1} C${x1},${tengah} ${x2},${tengah} ${x2},${y2}`);
      jalur.setAttribute("class", (diLuar ? "luar " : "") + (g.i === aktif ? "aktif" : ""));
      jalur.style.setProperty("--tunda", (k * 0.05).toFixed(2) + "s");
      tali.appendChild(jalur);
      if (!GERAK_KURANG) jalur.style.setProperty("--p", Math.ceil(jalur.getTotalLength()));
    });

    // Penunjuk dari anotasi besar ke titik gempa terbaru
    if (terbaru) {
      const angkaEl = document.getElementById("gMag").parentElement.getBoundingClientRect();
      const [lat, lon] = koordinat(terbaru.Coordinates);
      const p = peta.latLngToContainerPoint([lat, lon]);
      if (p.x >= 0 && p.y >= 0 && p.x <= lebarPeta && p.y <= tinggiPeta) {
        const x1 = angkaEl.left - kotak.left - 10, y1 = angkaEl.top - kotak.top + angkaEl.height / 2;
        const x2 = ox + p.x, y2 = oy + p.y;
        const jalur = document.createElementNS(NS, "path");
        jalur.setAttribute("d", `M${x1},${y1} L${x1 - 18},${y1} L${x2},${y2}`);
        jalur.setAttribute("class", "penunjuk");
        tali.appendChild(jalur);
        const ujung = document.createElementNS(NS, "circle");
        ujung.setAttribute("cx", x2); ujung.setAttribute("cy", y2); ujung.setAttribute("r", 3);
        ujung.setAttribute("class", "ujung");
        tali.appendChild(ujung);
      }
    }

    if (tarikPertama && !GERAK_KURANG) {
      tali.classList.add("gambar");
      tarikPertama = false;
      setTimeout(() => tali.classList.remove("gambar"), 2200);
    }
  }

  function tandaiAktif(i) {
    aktif = i;
    document.querySelectorAll(".titik-waktu").forEach((b) => b.classList.toggle("aktif", Number(b.dataset.i) === i));
    document.querySelectorAll("#daftarGempa li").forEach((li) => li.classList.toggle("aktif", Number(li.dataset.i) === i));
    gambarNanti();
  }

  // ---------- Sambungan ke script.js ----------
  document.addEventListener("gempa:siap", (e) => {
    const { baru, daftar } = e.detail;
    terbaru = baru;
    // Sekali saja: bingkai peta agar semua titik gempa terlihat
    if (!sudahBingkai && peta) {
      sudahBingkai = true;
      const titik = daftar.map((g) => koordinat(g.Coordinates));
      titik.push(koordinat(baru.Coordinates));
      peta.options.zoomSnap = 0.25;   // bingkai lebih pas daripada lompatan zoom bulat
      peta.fitBounds(titik, { padding: [28, 28], animate: false });
    }
    tulisPengantar(daftar);
    bangunGarisWaktu(daftar);
    document.querySelectorAll("#daftarGempa li").forEach((li) => {
      li.addEventListener("click", () => tandaiAktif(Number(li.dataset.i)));
    });
    if (aktif >= 0) tandaiAktif(aktif);
    gambarNanti();
  });

  // Grafik 24 jam sebagai sparkline: label sumbu sedikit dan tegak
  document.addEventListener("cuaca:siap", () => {
    setTimeout(() => {
      const g = window.Chart && Chart.getChart(document.getElementById("grafikJam"));
      if (!g) return;
      g.options.scales.x.ticks.maxRotation = 0;
      g.options.scales.x.ticks.maxTicksLimit = 5;
      g.options.scales.y.ticks.maxTicksLimit = 3;
      g.options.scales.x.border.display = false;
      g.update("none");
    }, 0);
  });

  if (peta) peta.on("move zoom resize", gambarNanti);
  gulir.addEventListener("scroll", gambarNanti, { passive: true });
  addEventListener("resize", () => { aturPosisiWaktu(); gambarNanti(); });
  if ("ResizeObserver" in window) new ResizeObserver(() => { aturPosisiWaktu(); gambarNanti(); }).observe(figur);
  // Font serif memengaruhi tinggi anotasi; gambar ulang setelah termuat
  if (document.fonts) document.fonts.ready.then(gambarNanti);
})();
