// =====================================================
//  Angkasa — Langit & Bumi
//  Tata surya 3D dengan posisi planet untuk tanggal simulasi
//  (elemen orbit Kepler dari JPL, berlaku 1800–2050), Bulan dan fasenya,
//  Komet Halley, sabuk asteroid, bintang terang pada posisi langitnya,
//  lalu lubang cacing menuju lubang hitam, galaksi, dan nebula.
//  Skrip klasik: Three.js dimuat dengan import() lewat import map di HTML.
// =====================================================
(async function () {
  const GERAK = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  const HP = matchMedia("(max-width: 820px)").matches;
  const q = (s) => document.querySelector(s);
  let mode = "cerita";   // "cerita" (digulir) atau "bebas" (jelajah sendiri)
  let lenis = null;      // gulir halus, disiapkan di bagian mode cerita

  const THREE = await import("three");
  const { OrbitControls } = await import("three/addons/controls/OrbitControls.js");
  const { EffectComposer } = await import("three/addons/postprocessing/EffectComposer.js");
  const { RenderPass } = await import("three/addons/postprocessing/RenderPass.js");
  const { UnrealBloomPass } = await import("three/addons/postprocessing/UnrealBloomPass.js");
  const { OutputPass } = await import("three/addons/postprocessing/OutputPass.js");

  const RAD = Math.PI / 180;
  const KEMIRINGAN_BUMI = 23.4393 * RAD; // ekliptika terhadap ekuator

  // =====================================================
  //  DATA
  // =====================================================
  // Elemen orbit [nilai J2000, laju per abad]: a (SA), e, I, L, ϖ, Ω (derajat)
  // Sumber: JPL "Approximate Positions of the Planets", Tabel 1.
  const PLANET = [
    { id: "merkurius", nama: "Merkurius", r: 0.9, tekstur: "mercury", warna: 0x9a9590, miring: 0.03, rotJam: 1407.6,
      el: { a: [0.38709927, 0.00000037], e: [0.20563593, 0.00001906], I: [7.00497902, -0.00594749], L: [252.2503235, 149472.67411175], w: [77.45779628, 0.16047689], O: [48.33076593, -0.12534081] },
      jenis: "Planet kebumian", data: { Diameter: "4.879 km", "Jarak ke Matahari": "0,39 SA", Setahun: "88 hari", Sehari: "176 hari Bumi", Bulan: "0", Suhu: "−173 s/d 427 °C" },
      fakta: "Paling dekat dengan Matahari, tetapi bukan yang terpanas: tanpa atmosfer tebal, panasnya lepas ke angkasa pada malam hari." },
    { id: "venus", nama: "Venus", r: 1.5, tekstur: "venus_atmosphere", warna: 0xe8c58a, miring: 177.4, rotJam: -5832.5, atmosfer: 0xffd9a0,
      el: { a: [0.72333566, 0.0000039], e: [0.00677672, -0.00004107], I: [3.39467605, -0.0007889], L: [181.9790995, 58517.81538729], w: [131.60246718, 0.00268329], O: [76.67984255, -0.27769418] },
      jenis: "Planet kebumian", data: { Diameter: "12.104 km", "Jarak ke Matahari": "0,72 SA", Setahun: "225 hari", Sehari: "243 hari, berputar terbalik", Bulan: "0", Suhu: "464 °C" },
      fakta: "Planet terpanas. Atmosfer karbon dioksida yang tebal memerangkap panas sehingga permukaannya cukup panas untuk melelehkan timah." },
    { id: "bumi", nama: "Bumi", r: 1.6, tekstur: "earth_daymap", awan: "earth_clouds", warna: 0x3a6db5, miring: 23.44, rotJam: 23.934, atmosfer: 0x6fb4ff,
      el: { a: [1.00000261, 0.00000562], e: [0.01671123, -0.00004392], I: [-0.00001531, -0.01294668], L: [100.46457166, 35999.37244981], w: [102.93768193, 0.32327364], O: [0, 0] },
      jenis: "Rumah kita", data: { Diameter: "12.742 km", "Jarak ke Matahari": "1 SA (149,6 juta km)", Setahun: "365,25 hari", Sehari: "24 jam", Bulan: "1", Suhu: "rata-rata 15 °C" },
      fakta: "Satu-satunya tempat yang diketahui memiliki kehidupan. Lempeng-lempengnya terus bergerak, dan itulah sebab Indonesia sering diguncang gempa.",
      aksi: '<a href="index.html">Lihat cuaca dan gempa di Bumi</a>' },
    { id: "mars", nama: "Mars", r: 1.15, tekstur: "mars", warna: 0xc1440e, miring: 25.19, rotJam: 24.623,
      el: { a: [1.52371034, 0.00001847], e: [0.0933941, 0.00007882], I: [1.84969142, -0.00813131], L: [-4.55343205, 19140.30268499], w: [-23.94362959, 0.44441088], O: [49.55953891, -0.29257343] },
      jenis: "Planet kebumian", data: { Diameter: "6.779 km", "Jarak ke Matahari": "1,52 SA", Setahun: "687 hari", Sehari: "24 jam 37 menit", Bulan: "2", Suhu: "rata-rata −63 °C" },
      fakta: "Gunung Olympus Mons di Mars tingginya sekitar 22 km, hampir tiga kali Gunung Everest." },
    { id: "yupiter", nama: "Yupiter", r: 4.6, tekstur: "jupiter", warna: 0xc9a27a, miring: 3.13, rotJam: 9.925,
      el: { a: [5.202887, -0.00011607], e: [0.04838624, -0.00013253], I: [1.30439695, -0.00183714], L: [34.39644051, 3034.74612775], w: [14.72847983, 0.21252668], O: [100.47390909, 0.20469106] },
      jenis: "Raksasa gas", data: { Diameter: "139.820 km", "Jarak ke Matahari": "5,2 SA", Setahun: "11,9 tahun", Sehari: "9 jam 56 menit", Bulan: "95 lebih", Suhu: "−110 °C" },
      fakta: "Bintik Merah Besar adalah badai yang lebih lebar dari Bumi dan sudah teramati sejak lebih dari 150 tahun lalu." },
    { id: "saturnus", nama: "Saturnus", r: 3.9, tekstur: "saturnus_tekstur", berkasTekstur: "saturn", warna: 0xe3cf9a, miring: 26.73, rotJam: 10.656, cincin: true,
      el: { a: [9.53667594, -0.0012506], e: [0.05386179, -0.00050991], I: [2.48599187, 0.00193609], L: [49.95424423, 1222.49362201], w: [92.59887831, -0.41897216], O: [113.66242448, -0.28867794] },
      jenis: "Raksasa gas", data: { Diameter: "116.460 km", "Jarak ke Matahari": "9,5 SA", Setahun: "29,4 tahun", Sehari: "10 jam 33 menit", Bulan: "270 lebih", Suhu: "−140 °C" },
      fakta: "Massa jenisnya lebih kecil dari air. Cincinnya selebar sekitar 280.000 km tetapi tebalnya umumnya hanya puluhan meter." },
    { id: "uranus", nama: "Uranus", r: 2.5, tekstur: "uranus", warna: 0x9fd6e0, miring: 97.77, rotJam: -17.24,
      el: { a: [19.18916464, -0.00196176], e: [0.04725744, -0.00004397], I: [0.77263783, -0.00242939], L: [313.23810451, 428.48202785], w: [170.9542763, 0.40805281], O: [74.01692503, 0.04240589] },
      jenis: "Raksasa es", data: { Diameter: "50.724 km", "Jarak ke Matahari": "19,2 SA", Setahun: "84 tahun", Sehari: "17 jam 14 menit", Bulan: "28", Suhu: "−195 °C" },
      fakta: "Sumbunya miring hampir 98°, jadi Uranus seakan menggelinding mengelilingi Matahari." },
    { id: "neptunus", nama: "Neptunus", r: 2.4, tekstur: "neptune", warna: 0x3f5fd8, miring: 28.32, rotJam: 16.11,
      el: { a: [30.06992276, 0.00026291], e: [0.00859048, 0.00005105], I: [1.77004347, 0.00035372], L: [-55.12002969, 218.45945325], w: [44.96476227, -0.32241464], O: [131.78422574, -0.00508664] },
      jenis: "Raksasa es", data: { Diameter: "49.244 km", "Jarak ke Matahari": "30,1 SA", Setahun: "164,8 tahun", Sehari: "16 jam 6 menit", Bulan: "16", Suhu: "−200 °C" },
      fakta: "Anginnya yang tercepat di tata surya, sampai sekitar 2.100 km/jam. Ditemukan lewat hitungan matematika sebelum dilihat teleskop." },
    { id: "pluto", nama: "Pluto", r: 0.6, warna: 0xcbb8a0, miring: 122.5, rotJam: -153.3,
      el: { a: [39.48211675, -0.00031596], e: [0.2488273, 0.0000517], I: [17.14001206, 0.00004818], L: [238.92903833, 145.20780515], w: [224.06891629, -0.04062942], O: [110.30393684, -0.01183482] },
      jenis: "Planet katai", data: { Diameter: "2.377 km", "Jarak ke Matahari": "39,5 SA", Setahun: "248 tahun", Sehari: "6,4 hari", Bulan: "5", Suhu: "−225 °C" },
      fakta: "Diturunkan menjadi planet katai pada 2006. Orbitnya sangat lonjong dan miring, kadang lebih dekat ke Matahari daripada Neptunus." },
  ];

  const MATAHARI = {
    id: "matahari", nama: "Matahari", jenis: "Bintang kelas G2V",
    data: { Diameter: "1,39 juta km", Suhu: "±5.500 °C (permukaan)", Umur: "4,6 miliar tahun", Massa: "99,86% tata surya" },
    fakta: "Cahaya Matahari butuh sekitar 8 menit 20 detik untuk sampai ke Bumi.",
  };
  const BULAN = {
    id: "bulan", nama: "Bulan", jenis: "Satelit alami Bumi",
    data: { Diameter: "3.474 km", "Jarak ke Bumi": "384.400 km", "Satu putaran": "27,3 hari", Suhu: "−173 s/d 127 °C" },
    fakta: "Bulan selalu menghadapkan sisi yang sama ke Bumi karena kala rotasinya sama dengan kala revolusinya.",
  };
  const HALLEY = {
    id: "halley", nama: "Komet Halley", jenis: "Komet periodik",
    // Elemen orbit 1986 (perihelion 9 Feb 1986)
    el: { q: 0.586, e: 0.967, I: 162.26, w: 111.33, O: 58.42, Tp: 2446470.5, periode: 75.32 },
    data: { Inti: "±15 × 8 km", Periode: "±75 tahun", "Lewat terakhir": "1986", "Kembali": "2061" },
    fakta: "Ekornya selalu menjauhi Matahari karena didorong angin surya, bukan karena arah geraknya.",
  };

  // Bintang terang: asensio rekta (jam), deklinasi (derajat)
  const BINTANG = [
    { id: "sirius", nama: "Sirius", ra: 6.752, dek: -16.72, mag: -1.46, kelas: "A1V", jarak: "8,6 tahun cahaya", fakta: "Bintang paling terang di langit malam." },
    { id: "canopus", nama: "Canopus", ra: 6.399, dek: -52.7, mag: -0.74, kelas: "A9II", jarak: "±310 tahun cahaya", fakta: "Bintang paling terang kedua, mudah dilihat dari Indonesia di langit selatan." },
    { id: "alphacen", nama: "Alpha Centauri", ra: 14.66, dek: -60.83, mag: -0.27, kelas: "G2V", jarak: "4,37 tahun cahaya", fakta: "Sistem bintang terdekat dari Matahari. Mirip Matahari kita." },
    { id: "arcturus", nama: "Arcturus", ra: 14.261, dek: 19.18, mag: -0.05, kelas: "K1.5III", jarak: "36,7 tahun cahaya", fakta: "Raksasa jingga, sekitar 25 kali lebih besar dari Matahari." },
    { id: "vega", nama: "Vega", ra: 18.616, dek: 38.78, mag: 0.03, kelas: "A0V", jarak: "25 tahun cahaya", fakta: "Sekitar 12.000 tahun lagi Vega akan menjadi bintang utara karena presesi sumbu Bumi." },
    { id: "capella", nama: "Capella", ra: 5.278, dek: 46.0, mag: 0.08, kelas: "G3III", jarak: "42,9 tahun cahaya", fakta: "Sebenarnya empat bintang: dua raksasa kuning dan dua katai merah." },
    { id: "rigel", nama: "Rigel", ra: 5.242, dek: -8.2, mag: 0.13, kelas: "B8Ia", jarak: "±860 tahun cahaya", fakta: "Maharaksasa biru di kaki rasi Orion, puluhan ribu kali lebih terang dari Matahari." },
    { id: "procyon", nama: "Procyon", ra: 7.655, dek: 5.22, mag: 0.34, kelas: "F5IV", jarak: "11,5 tahun cahaya", fakta: "Ditemani katai putih kecil, Procyon B." },
    { id: "betelgeuse", nama: "Betelgeuse", ra: 5.919, dek: 7.41, mag: 0.42, kelas: "M1Ia", jarak: "±550 tahun cahaya", fakta: "Maharaksasa merah yang suatu saat akan meledak menjadi supernova." },
    { id: "achernar", nama: "Achernar", ra: 1.629, dek: -57.24, mag: 0.46, kelas: "B6Vep", jarak: "±139 tahun cahaya", fakta: "Berputar sangat cepat sehingga bentuknya pipih." },
    { id: "altair", nama: "Altair", ra: 19.846, dek: 8.87, mag: 0.76, kelas: "A7V", jarak: "16,7 tahun cahaya", fakta: "Satu putaran hanya sekitar 9 jam, jauh lebih cepat dari Matahari." },
    { id: "acrux", nama: "Acrux", ra: 12.443, dek: -63.1, mag: 0.76, kelas: "B0.5IV", jarak: "±320 tahun cahaya", fakta: "Bintang paling terang di rasi Pari (Gubuk Penceng), penunjuk arah selatan bagi pelaut Nusantara." },
    { id: "aldebaran", nama: "Aldebaran", ra: 4.599, dek: 16.51, mag: 0.86, kelas: "K5III", jarak: "65 tahun cahaya", fakta: "Mata merah sang Banteng di rasi Taurus." },
    { id: "antares", nama: "Antares", ra: 16.49, dek: -26.43, mag: 0.96, kelas: "M1.5Iab", jarak: "±550 tahun cahaya", fakta: "Jantung rasi Kalajengking. Jika di posisi Matahari, permukaannya melewati orbit Mars." },
    { id: "spica", nama: "Spica", ra: 13.42, dek: -11.16, mag: 0.97, kelas: "B1V", jarak: "±250 tahun cahaya", fakta: "Dua bintang panas yang saling mengitari begitu dekat hingga bentuknya lonjong." },
    { id: "deneb", nama: "Deneb", ra: 20.69, dek: 45.28, mag: 1.25, kelas: "A2Ia", jarak: "±2.600 tahun cahaya", fakta: "Salah satu bintang paling jauh yang bisa dilihat dengan mata telanjang." },
    { id: "polaris", nama: "Polaris", ra: 2.53, dek: 89.26, mag: 1.98, kelas: "F7Ib", jarak: "±433 tahun cahaya", fakta: "Bintang utara. Dari Indonesia hampir tidak terlihat karena berada sangat dekat cakrawala utara." },
  ];

  const KHUSUS = {
    lubangcacing: {
      nama: "Lubang cacing", jenis: "Hipotesis fisika",
      data: { "Nama lain": "Jembatan Einstein–Rosen", Diusulkan: "1935", Status: "belum pernah diamati" },
      fakta: "Terowongan hipotetis yang melipat ruang-waktu sehingga dua tempat yang sangat jauh bisa tersambung. Relativitas umum mengizinkannya di atas kertas.",
      aksi: '<button type="button" class="masuk" data-aksi="masuk">Masuk lubang cacing</button>',
    },
    lubanghitam: {
      nama: "Lubang hitam", jenis: "Ilustrasi",
      data: { "Sagittarius A*": "4 juta massa Matahari", "Jaraknya": "±26.000 tahun cahaya", "Citra pertama": "M87*, 2019" },
      fakta: "Gravitasinya begitu kuat sehingga cahaya pun tak bisa lolos dari cakrawala peristiwanya. Cincin terang di sekelilingnya adalah gas panas yang berputar hampir secepat cahaya.",
    },
    galaksi: {
      nama: "Galaksi spiral", jenis: "Ilustrasi",
      data: { "Bima Sakti": "±100.000 tahun cahaya", Bintang: "100–400 miliar", "Matahari di": "lengan Orion" },
      fakta: "Bima Sakti adalah galaksi spiral berpalang. Matahari mengitari pusatnya sekali tiap ±230 juta tahun.",
    },
    nebula: {
      nama: "Nebula", jenis: "Ilustrasi",
      data: { Isi: "gas hidrogen dan debu", Contoh: "Nebula Orion", "Jarak Orion": "±1.344 tahun cahaya" },
      fakta: "Awan gas dan debu tempat bintang baru lahir. Warnanya berasal dari gas yang berpendar karena disinari bintang muda di dalamnya.",
    },
  };

  // =====================================================
  //  WAKTU & ORBIT
  // =====================================================
  const jdDari = (tgl) => tgl.getTime() / 86400000 + 2440587.5;
  const tglDari = (jd) => new Date((jd - 2440587.5) * 86400000);
  let jdSim = jdDari(new Date());
  let laju = GERAK ? 1 : 0; // hari per detik

  function selesaikanKepler(M, e) {
    let E = M + e * Math.sin(M);
    for (let i = 0; i < 8; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    return E;
  }

  // Koordinat ekliptika heliosentris (SA) dari a, e, I, ω, Ω (radian) dan E
  function keEkliptika(a, e, I, w, O, E) {
    const xp = a * (Math.cos(E) - e);
    const yp = a * Math.sqrt(1 - e * e) * Math.sin(E);
    const cw = Math.cos(w), sw = Math.sin(w), cO = Math.cos(O), sO = Math.sin(O), cI = Math.cos(I), sI = Math.sin(I);
    return [
      (cw * cO - sw * sO * cI) * xp + (-sw * cO - cw * sO * cI) * yp,
      (cw * sO + sw * cO * cI) * xp + (-sw * sO + cw * cO * cI) * yp,
      sw * sI * xp + cw * sI * yp,
    ];
  }

  function elemenPlanet(el, jd) {
    const T = (jd - 2451545) / 36525;
    const v = (k) => el[k][0] + el[k][1] * T;
    const a = v("a"), e = v("e"), I = v("I") * RAD, L = v("L"), wbar = v("w"), O = v("O") * RAD;
    let M = ((L - wbar) % 360 + 540) % 360 - 180;
    return { a, e, I, w: (wbar - v("O")) * RAD, O, M: M * RAD };
  }

  // Jarak dipadatkan (akar) supaya planet luar tetap muat di layar
  const skalaJarak = (r) => 18 + 24 * Math.sqrt(r);
  function ke3D(p, keluar = new THREE.Vector3()) {
    const r = Math.hypot(p[0], p[1], p[2]) || 1;
    const s = skalaJarak(r) / r;
    return keluar.set(p[0] * s, p[2] * s, -p[1] * s);
  }

  function posisiPlanet(pl, jd, keluar) {
    const k = elemenPlanet(pl.el, jd);
    return ke3D(keEkliptika(k.a, k.e, k.I, k.w, k.O, selesaikanKepler(k.M, k.e)), keluar);
  }

  function posisiHalley(jd, keluar) {
    const h = HALLEY.el, a = h.q / (1 - h.e);
    const M = (2 * Math.PI * (jd - h.Tp)) / (h.periode * 365.25);
    const E = selesaikanKepler(((M % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI), h.e);
    const p = keEkliptika(a, h.e, h.I * RAD, h.w * RAD, h.O * RAD, E);
    keluar.jarakSA = Math.hypot(...p);
    return ke3D(p, keluar);
  }

  // Bulan: rumus ringkas (galat < 1°) + fase dari elongasi terhadap Matahari
  function bulanHariIni(jd) {
    const d = jd - 2451545;
    const L = 218.316 + 13.176396 * d, M = (134.963 + 13.064993 * d) * RAD, F = (93.272 + 13.22935 * d) * RAD;
    const lon = (L + 6.289 * Math.sin(M)) * RAD, lat = 5.128 * Math.sin(F) * RAD;
    const Ms = (357.529 + 0.98560028 * d) * RAD;
    const lonS = (280.459 + 0.98564736 * d + 1.915 * Math.sin(Ms) + 0.02 * Math.sin(2 * Ms)) * RAD;
    const elong = (((lon - lonS) / RAD) % 360 + 360) % 360;
    const terang = (1 - Math.cos(elong * RAD)) / 2;
    const nama = elong < 10 || elong > 350 ? "bulan baru" : elong < 80 ? "sabit awal" : elong < 100 ? "kuartal pertama" :
      elong < 170 ? "cembung awal" : elong < 190 ? "purnama" : elong < 260 ? "cembung akhir" : elong < 280 ? "kuartal akhir" : "sabit akhir";
    return { arah: [Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)], terang, nama };
  }

  // =====================================================
  //  PENYAJI
  // =====================================================
  const kanvas = q("#ruang");
  const penyaji = new THREE.WebGLRenderer({ canvas: kanvas, antialias: true, powerPreference: "high-performance" });
  penyaji.setPixelRatio(Math.min(devicePixelRatio || 1, HP ? 1.5 : 2));
  penyaji.toneMapping = THREE.ACESFilmicToneMapping;
  penyaji.toneMappingExposure = 1.05;

  const kamera = new THREE.PerspectiveCamera(50, 1, 0.1, 4000);
  const kendali = new OrbitControls(kamera, kanvas);
  kendali.enableDamping = true;
  kendali.dampingFactor = 0.06;
  kendali.minDistance = 2;
  kendali.maxDistance = 650;
  kendali.rotateSpeed = 0.6;

  const pemuat = new THREE.TextureLoader();
  function muatTekstur(nama, pasang, warna = true) {
    pemuat.load(`tekstur/${nama}.${nama === "saturn_ring" ? "png" : "jpg"}`, (t) => {
      if (warna) t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      pasang(t);
    }, undefined, () => {}); // gagal: tetap pakai warna dasar
  }

  // Tekstur pendar (gradien radial) dibuat di kanvas
  function teksturPendar(stop) {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const x = c.getContext("2d");
    const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
    stop.forEach(([o, w]) => g.addColorStop(o, w));
    x.fillStyle = g;
    x.fillRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  const PENDAR_PUTIH = teksturPendar([[0, "rgba(255,255,255,1)"], [0.15, "rgba(255,255,255,.8)"], [0.4, "rgba(255,255,255,.18)"], [1, "rgba(255,255,255,0)"]]);

  function bidangBintang(jumlah, radius, benih) {
    let s = benih;
    const acak = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const pos = new Float32Array(jumlah * 3), warna = new Float32Array(jumlah * 3);
    for (let i = 0; i < jumlah; i++) {
      const u = acak() * 2 - 1, t = acak() * Math.PI * 2, r = radius * (0.85 + acak() * 0.15);
      const k = Math.sqrt(1 - u * u);
      pos.set([r * k * Math.cos(t), r * u, r * k * Math.sin(t)], i * 3);
      const suhu = acak();
      warna.set(suhu < 0.15 ? [1, 0.8, 0.65] : suhu < 0.35 ? [0.75, 0.85, 1] : [1, 1, 1], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.BufferAttribute(warna, 3));
    return new THREE.Points(g, new THREE.PointsMaterial({ size: 1.6, map: PENDAR_PUTIH, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }));
  }

  // Daftar benda yang bisa diklik dan diberi label
  const benda = new Map(); // id -> { obj, data, label, radius, ruang }
  const bisaDiklik = [];
  const wadahLabel = q("#label");
  function daftarkan(id, obj, data, { radius = 1, kelasLabel = "", ruang = "tatasurya", sasaran = obj } = {}) {
    const label = document.createElement("span");
    label.className = "lbl " + kelasLabel;
    label.textContent = data.nama;
    label.dataset.benda = id;
    wadahLabel.appendChild(label);
    sasaran.userData.id = id;
    bisaDiklik.push(sasaran);
    benda.set(id, { obj, data, label, radius, ruang });
  }

  // =====================================================
  //  RUANG 1: TATA SURYA
  // =====================================================
  const tataSurya = new THREE.Scene();

  // Latar: Bima Sakti + bintang acak
  const langitBelakang = new THREE.Mesh(
    new THREE.SphereGeometry(1500, 64, 32),
    new THREE.MeshBasicMaterial({ color: 0x1a1d28, side: THREE.BackSide, depthWrite: false })
  );
  muatTekstur("stars_milky_way", (t) => { langitBelakang.material.map = t; langitBelakang.material.color.set(0x8a8f9e); langitBelakang.material.needsUpdate = true; });
  tataSurya.add(langitBelakang, bidangBintang(HP ? 2500 : 5000, 1200, 7));

  tataSurya.add(new THREE.AmbientLight(0x404a60, 0.25));
  const cahayaMatahari = new THREE.PointLight(0xfff1dc, 3.2, 0, 0);
  tataSurya.add(cahayaMatahari);

  // Matahari
  const matahari = new THREE.Mesh(new THREE.SphereGeometry(9, 64, 32), new THREE.MeshBasicMaterial({ color: 0xffc46b }));
  muatTekstur("sun", (t) => { matahari.material.map = t; matahari.material.color.set(0xffffff); matahari.material.needsUpdate = true; });
  const korona = new THREE.Sprite(new THREE.SpriteMaterial({
    map: teksturPendar([[0, "rgba(255,230,180,.9)"], [0.25, "rgba(255,170,80,.35)"], [0.6, "rgba(255,120,40,.08)"], [1, "rgba(255,100,30,0)"]]),
    blending: THREE.AdditiveBlending, depthWrite: false, transparent: true,
  }));
  korona.scale.setScalar(70);
  matahari.add(korona);
  tataSurya.add(matahari);
  daftarkan("matahari", matahari, MATAHARI, { radius: 9 });

  // Atmosfer tipis di tepi planet (efek Fresnel)
  function atmosfer(radius, warna) {
    return new THREE.Mesh(new THREE.SphereGeometry(radius * 1.035, 48, 24), new THREE.ShaderMaterial({
      uniforms: { warna: { value: new THREE.Color(warna) } },
      vertexShader: "varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }",
      fragmentShader: "uniform vec3 warna; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1. - max(dot(vN, vV), 0.), 4.5); gl_FragColor = vec4(warna, f*.55); }",
      transparent: true, blending: THREE.AdditiveBlending, side: THREE.BackSide, depthWrite: false,
    }));
  }

  // Planet
  const garisOrbit = new Map();
  PLANET.forEach((pl) => {
    const pusat = new THREE.Group();          // ikut orbit
    const miring = new THREE.Group();         // kemiringan sumbu
    miring.rotation.z = pl.miring * RAD;
    const bola = new THREE.Mesh(
      new THREE.SphereGeometry(pl.r, 64, 32),
      new THREE.MeshStandardMaterial({ color: pl.warna, roughness: 1, metalness: 0 })
    );
    if (pl.tekstur || pl.berkasTekstur) {
      muatTekstur(pl.berkasTekstur || pl.tekstur, (t) => { bola.material.map = t; bola.material.color.set(0xffffff); bola.material.needsUpdate = true; });
    }
    miring.add(bola);
    if (pl.awan) {
      const awan = new THREE.Mesh(new THREE.SphereGeometry(pl.r * 1.015, 64, 32),
        new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false }));
      awan.visible = false;
      muatTekstur(pl.awan, (t) => { awan.material.alphaMap = t; awan.visible = true; awan.material.needsUpdate = true; }, false);
      miring.add(awan);
      pl.awanMesh = awan;
    }
    if (pl.atmosfer) miring.add(atmosfer(pl.r, pl.atmosfer));
    if (pl.cincin) {
      const r1 = pl.r * 1.24, r2 = pl.r * 2.3;
      const g = new THREE.RingGeometry(r1, r2, 160, 1);
      const pos = g.attributes.position, uv = g.attributes.uv, v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); uv.setXY(i, (v.length() - r1) / (r2 - r1), 0.5); }
      const cincin = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xd8c7a0, side: THREE.DoubleSide, transparent: true, opacity: 0.8, roughness: 1, depthWrite: false }));
      muatTekstur("saturn_ring", (t) => { cincin.material.map = t; cincin.material.color.set(0xffffff); cincin.material.opacity = 1; cincin.material.needsUpdate = true; });
      cincin.rotation.x = -Math.PI / 2;
      miring.add(cincin);
    }
    pusat.add(miring);
    tataSurya.add(pusat);
    pl.pusat = pusat;
    pl.bola = bola;
    daftarkan(pl.id, pusat, pl, { radius: pl.cincin ? pl.r * 2 : pl.r, sasaran: bola });

    // Garis orbit (dihitung sekali untuk hari ini)
    const k = elemenPlanet(pl.el, jdSim);
    const titik = [];
    for (let i = 0; i <= 256; i++) titik.push(ke3D(keEkliptika(k.a, k.e, k.I, k.w, k.O, (i / 256) * Math.PI * 2)));
    const garis = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(titik),
      new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.1 }));
    tataSurya.add(garis);
    garisOrbit.set(pl.id, garis);
  });

  // Bulan
  const bulan = new THREE.Mesh(new THREE.SphereGeometry(0.45, 48, 24), new THREE.MeshStandardMaterial({ color: 0xbdbdbd, roughness: 1 }));
  muatTekstur("moon", (t) => { bulan.material.map = t; bulan.material.color.set(0xffffff); bulan.material.needsUpdate = true; });
  tataSurya.add(bulan);
  daftarkan("bulan", bulan, BULAN, { radius: 0.45 });

  // Sabuk asteroid (2,2–3,3 SA)
  const sabuk = new THREE.Group();
  {
    const n = HP ? 1500 : 3000, pos = new Float32Array(n * 3);
    let s = 42; const acak = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < n; i++) {
      const r = skalaJarak(2.2 + acak() * 1.1), t = acak() * Math.PI * 2;
      pos.set([Math.cos(t) * r, (acak() - 0.5) * 2.2, Math.sin(t) * r], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    sabuk.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0x9c8f80, size: 0.55, map: PENDAR_PUTIH, transparent: true, opacity: 0.85, depthWrite: false })));
  }
  tataSurya.add(sabuk);

  // Komet Halley: inti + ekor partikel menjauhi Matahari
  const halley = new THREE.Group();
  const intiHalley = new THREE.Sprite(new THREE.SpriteMaterial({ map: PENDAR_PUTIH, color: 0xcfe8ff, blending: THREE.AdditiveBlending, depthWrite: false }));
  intiHalley.scale.setScalar(2.2);
  halley.add(intiHalley);
  const ekorN = 400, ekorPos = new Float32Array(ekorN * 3), ekorAcak = [];
  for (let i = 0; i < ekorN; i++) ekorAcak.push([Math.random(), Math.random() - 0.5, Math.random() - 0.5]);
  const ekorGeo = new THREE.BufferGeometry();
  ekorGeo.setAttribute("position", new THREE.BufferAttribute(ekorPos, 3));
  const ekor = new THREE.Points(ekorGeo, new THREE.PointsMaterial({ map: PENDAR_PUTIH, color: 0x9fd0ff, size: 0.9, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending }));
  tataSurya.add(halley, ekor);
  daftarkan("halley", halley, HALLEY, { radius: 1, sasaran: intiHalley });

  // Bintang terang: ditempatkan di bola langit sesuai RA/Dek (dikonversi ke ekliptika)
  function warnaKelas(k) {
    return { O: 0x9db4ff, B: 0xaabfff, A: 0xf2f4ff, F: 0xfff4e0, G: 0xffe9b8, K: 0xffc68a, M: 0xff9a66 }[k[0]] || 0xffffff;
  }
  BINTANG.forEach((b) => {
    const ra = b.ra * 15 * RAD, dek = b.dek * RAD;
    const xe = Math.cos(dek) * Math.cos(ra), ye = Math.cos(dek) * Math.sin(ra), ze = Math.sin(dek);
    const ekl = [xe, ye * Math.cos(KEMIRINGAN_BUMI) + ze * Math.sin(KEMIRINGAN_BUMI), -ye * Math.sin(KEMIRINGAN_BUMI) + ze * Math.cos(KEMIRINGAN_BUMI)];
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: PENDAR_PUTIH, color: warnaKelas(b.kelas), blending: THREE.AdditiveBlending, depthWrite: false }));
    sprite.position.set(ekl[0], ekl[2], -ekl[1]).multiplyScalar(900);
    sprite.scale.setScalar(13 - b.mag * 3);
    tataSurya.add(sprite);
    daftarkan(b.id, sprite, { ...b, jenis: `Bintang kelas ${b.kelas}`, data: { Jarak: b.jarak, "Magnitudo tampak": String(b.mag).replace(".", ","), Kelas: b.kelas } }, { radius: 40, kelasLabel: "bintang" });
  });

  // Lubang cacing: bola lensa berputar (billboard shader)
  const POS_LC = new THREE.Vector3(150, 55, -175);
  const shaderLubangCacing = new THREE.ShaderMaterial({
    uniforms: { waktu: { value: 0 } },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv*2.-1.; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: `
      uniform float waktu; varying vec2 vUv;
      float acak(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
      void main(){
        float r = length(vUv); if (r > 1.) discard;
        float a = atan(vUv.y, vUv.x);
        float pusar = a + waktu*.6 + 2.2/(r+.15);
        float garis = .5 + .5*sin(pusar*6. + r*14. - waktu*2.);
        vec3 ungu = vec3(.55,.35,1.), sian = vec3(.3,.9,1.);
        vec3 w = mix(ungu, sian, garis);
        float cincin = smoothstep(.62,.84,r) * (1.-smoothstep(.84,1.,r));
        float inti = 1. - smoothstep(0.,.55,r);
        vec2 sel = floor(vec2(pusar*8., log(r+.05)*20. + waktu*3.));
        float bintang = step(.97, acak(sel)) * (1.-r);
        vec3 c = w*(cincin*2.2 + garis*.35*(1.-r)) + vec3(1.)*bintang*1.5 + vec3(.05,.02,.12)*inti;
        float alfa = clamp(cincin*1.6 + .55*(1.-r) + bintang, 0., 1.) * smoothstep(1.,.92,r);
        gl_FragColor = vec4(c, alfa);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const lubangCacing = new THREE.Mesh(new THREE.PlaneGeometry(22, 22), shaderLubangCacing);
  lubangCacing.position.copy(POS_LC);
  tataSurya.add(lubangCacing);
  daftarkan("lubangcacing", lubangCacing, KHUSUS.lubangcacing, { radius: 10, kelasLabel: "khusus" });

  // =====================================================
  //  RUANG 2: DI SEBERANG LUBANG CACING
  // =====================================================
  const seberang = new THREE.Scene();
  seberang.add(bidangBintang(HP ? 3000 : 6000, 1200, 99));

  // Cakrawala peristiwa
  const cakrawala = new THREE.Mesh(new THREE.SphereGeometry(5, 64, 32), new THREE.MeshBasicMaterial({ color: 0x000000 }));
  seberang.add(cakrawala);

  // Piringan akresi: gas panas berputar, sisi yang mendekat lebih terang
  const shaderPiringan = new THREE.ShaderMaterial({
    uniforms: { waktu: { value: 0 } },
    vertexShader: "varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: `
      uniform float waktu; varying vec3 vP;
      float acak(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float derau(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(acak(i),acak(i+vec2(1,0)),f.x), mix(acak(i+vec2(0,1)),acak(i+vec2(1,1)),f.x), f.y); }
      void main(){
        float r = length(vP.xy); float a = atan(vP.y, vP.x);
        float t = (r - 6.5) / 15.5;
        float putar = a + waktu * 1.8 / pow(r*.18, 1.5);
        float n = derau(vec2(putar*5., r*1.2)) * .6 + derau(vec2(putar*13., r*3.)) * .4;
        vec3 panas = mix(vec3(1.,.95,.85), vec3(1.,.55,.15), smoothstep(0.,.35,t));
        panas = mix(panas, vec3(.6,.12,.03), smoothstep(.35,1.,t));
        float doppler = 1. + .65*sin(a);
        float terang = (1.-t) * (.55 + .9*n) * doppler;
        float tepi = smoothstep(0.,.06,t) * (1.-smoothstep(.75,1.,t));
        gl_FragColor = vec4(panas*terang*1.15, tepi*clamp(terang,0.,1.));
      }`,
    transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const piringan = new THREE.Mesh(new THREE.RingGeometry(6.5, 22, 256, 8), shaderPiringan);
  piringan.rotation.x = -Math.PI / 2 + 0.08;
  seberang.add(piringan);

  // Cincin foton dan bayangan piringan sisi belakang yang terbelokkan (selalu menghadap kamera)
  const shaderLensa = new THREE.ShaderMaterial({
    uniforms: { waktu: { value: 0 } },
    vertexShader: "varying vec2 vUv; void main(){ vUv = (uv*2.-1.)*12.; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: `
      uniform float waktu; varying vec2 vUv;
      void main(){
        float r = length(vUv); float a = atan(vUv.y, vUv.x);
        float foton = exp(-pow((r-5.25)*7., 2.)) * 1.6;
        float busur = smoothstep(5.3,6.,r) * (1.-smoothstep(6.,10.5,r)) * pow(abs(sin(a)), 1.6);
        float riak = .75 + .25*sin(a*9. - waktu*3. + r*2.);
        vec3 c = vec3(1.,.8,.55)*foton + vec3(1.,.6,.25)*busur*riak*.9;
        gl_FragColor = vec4(c, clamp(foton + busur*.8, 0., 1.));
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const lensa = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), shaderLensa);
  seberang.add(lensa);
  const pendarLH = new THREE.Sprite(new THREE.SpriteMaterial({
    map: teksturPendar([[0, "rgba(255,180,100,.0)"], [0.18, "rgba(255,170,90,.35)"], [0.5, "rgba(255,120,50,.08)"], [1, "rgba(0,0,0,0)"]]),
    blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  pendarLH.scale.setScalar(80);
  seberang.add(pendarLH);
  const intiLH = new THREE.Group();
  intiLH.add(cakrawala.clone());
  intiLH.children[0].visible = false;
  seberang.add(intiLH);
  daftarkan("lubanghitam", intiLH, KHUSUS.lubanghitam, { radius: 12, kelasLabel: "khusus", ruang: "lubanghitam", sasaran: cakrawala });

  // Galaksi spiral (partikel)
  const galaksi = new THREE.Group();
  {
    const n = HP ? 14000 : 28000, pos = new Float32Array(n * 3), warna = new Float32Array(n * 3);
    let s = 5; const acak = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const lengan = 4, inti = new THREE.Color(0xffd9a0), luar = new THREE.Color(0x7fa8ff), c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const r = Math.pow(acak(), 1.6) * 120;
      const sudut = (i % lengan) / lengan * Math.PI * 2 + r * 0.045;
      const sebar = Math.pow(acak(), 3) * (acak() < 0.5 ? 1 : -1) * (8 + r * 0.25);
      pos.set([Math.cos(sudut) * r + sebar, (acak() - 0.5) * (14 - r * 0.09), Math.sin(sudut) * r + Math.pow(acak(), 3) * (acak() < 0.5 ? 1 : -1) * (8 + r * 0.25)], i * 3);
      c.copy(inti).lerp(luar, Math.min(r / 90, 1));
      warna.set([c.r, c.g, c.b], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.BufferAttribute(warna, 3));
    galaksi.add(new THREE.Points(g, new THREE.PointsMaterial({ size: 1.4, map: PENDAR_PUTIH, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
    const pusatGal = new THREE.Sprite(new THREE.SpriteMaterial({ map: PENDAR_PUTIH, color: 0xffe3b0, blending: THREE.AdditiveBlending, depthWrite: false }));
    pusatGal.scale.setScalar(70);
    galaksi.add(pusatGal);
  }
  galaksi.position.set(-280, 70, -420);
  galaksi.rotation.set(0.9, 0.3, 0.2);
  seberang.add(galaksi);
  const sasaranGalaksi = new THREE.Mesh(new THREE.SphereGeometry(110, 16, 8), new THREE.MeshBasicMaterial({ visible: false }));
  galaksi.add(sasaranGalaksi);
  daftarkan("galaksi", galaksi, KHUSUS.galaksi, { radius: 120, kelasLabel: "khusus", ruang: "lubanghitam", sasaran: sasaranGalaksi });

  // Nebula: awan warna dari beberapa sprite
  const nebula = new THREE.Group();
  {
    const awanTekstur = (r, g, b) => {
      const c = document.createElement("canvas"); c.width = c.height = 256;
      const x = c.getContext("2d");
      for (let i = 0; i < 70; i++) {
        const px = 128 + (Math.random() - 0.5) * 150, py = 128 + (Math.random() - 0.5) * 150, rr = 20 + Math.random() * 60;
        const gr = x.createRadialGradient(px, py, 0, px, py, rr);
        gr.addColorStop(0, `rgba(${r},${g},${b},.09)`); gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
        x.fillStyle = gr; x.fillRect(0, 0, 256, 256);
      }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
    };
    [[255, 90, 160, 0], [90, 140, 255, 1], [255, 170, 90, 2], [160, 90, 255, 3], [80, 220, 200, 4]].forEach(([r, g, b, i]) => {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: awanTekstur(r, g, b), blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.9 }));
      sp.scale.setScalar(160 + i * 25);
      sp.position.set((i - 2) * 22, Math.sin(i) * 20, Math.cos(i) * 18);
      nebula.add(sp);
    });
  }
  nebula.position.set(330, -40, -360);
  seberang.add(nebula);
  const sasaranNebula = new THREE.Mesh(new THREE.SphereGeometry(90, 16, 8), new THREE.MeshBasicMaterial({ visible: false }));
  nebula.add(sasaranNebula);
  daftarkan("nebula", nebula, KHUSUS.nebula, { radius: 110, kelasLabel: "khusus", ruang: "lubanghitam", sasaran: sasaranNebula });

  // Lubang cacing pulang
  const lcPulang = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), shaderLubangCacing);
  lcPulang.position.set(-75, 22, -70);
  seberang.add(lcPulang);
  daftarkan("pulang", lcPulang, { nama: "Lubang cacing pulang", jenis: "Jalan kembali", data: {}, fakta: "Masuk untuk kembali ke Tata Surya.", aksi: '<button type="button" class="masuk" data-aksi="pulang">Kembali ke Tata Surya</button>' }, { radius: 8, kelasLabel: "khusus", ruang: "lubanghitam" });

  // =====================================================
  //  RUANG 3: TEROWONGAN (perjalanan)
  // =====================================================
  const terowongan = new THREE.Scene();
  const shaderTerowongan = new THREE.ShaderMaterial({
    uniforms: { waktu: { value: 0 }, laju: { value: 0 } },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: `
      uniform float waktu; uniform float laju; varying vec2 vUv;
      void main(){
        float a = vUv.x * 6.2832;
        float z = vUv.y * 60. + waktu * laju;
        float pita = .5 + .5*sin(a*5. + z*.9 + sin(z*.2)*2.);
        float garis = pow(.5 + .5*sin(a*24. - z*3.), 18.);
        vec3 c = mix(vec3(.35,.15,.9), vec3(.2,.85,1.), pita) * (.35 + pita*.9) + vec3(1.)*garis*.8;
        float kabut = smoothstep(0.,.25,vUv.y) * smoothstep(1.,.75,vUv.y);
        gl_FragColor = vec4(c * (.4 + kabut), 1.);
      }`,
    side: THREE.BackSide,
  });
  const tabung = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 300, 64, 1, true), shaderTerowongan);
  tabung.rotation.x = Math.PI / 2;
  terowongan.add(tabung);
  const kameraTerowongan = new THREE.PerspectiveCamera(70, 1, 0.1, 400);

  // =====================================================
  //  PASCA-PROSES: pendar (bloom) untuk benda terang
  // =====================================================
  const komposer = new EffectComposer(penyaji);
  const lintasRender = new RenderPass(tataSurya, kamera);
  const lintasPendar = new UnrealBloomPass(new THREE.Vector2(1, 1), HP ? 0.7 : 0.9, 0.6, 0.72);
  komposer.addPass(lintasRender);
  komposer.addPass(lintasPendar);
  komposer.addPass(new OutputPass());

  let ruang = "tatasurya";
  function aturRuang(nama) {
    ruang = nama;
    lintasRender.scene = nama === "tatasurya" ? tataSurya : nama === "lubanghitam" ? seberang : terowongan;
    lintasRender.camera = nama === "terowongan" ? kameraTerowongan : kamera;
    document.body.classList.toggle("ruang-lubanghitam", nama === "lubanghitam");
    lintasPendar.strength = nama === "lubanghitam" ? 0.5 : HP ? 0.7 : 0.9;
    lintasPendar.radius = nama === "lubanghitam" ? 0.25 : 0.6;
    lintasPendar.threshold = nama === "lubanghitam" ? 0.85 : 0.72;
    if (nama !== "terowongan") {
      document.querySelectorAll(".rel .kelompok").forEach((k) => { k.hidden = k.dataset.ruang !== nama; });
      q("#lokasiRuang").textContent = nama === "tatasurya" ? "Tata Surya" : "Di seberang lubang cacing";
    }
    benda.forEach((b) => { b.label.style.display = b.ruang === nama ? "" : "none"; });
  }

  // =====================================================
  //  UKURAN LAYAR
  // =====================================================
  function ukur() {
    const w = innerWidth, h = innerHeight;
    penyaji.setSize(w, h, false);
    komposer.setSize(w, h);
    lintasPendar.setSize(w, h);
    kamera.aspect = kameraTerowongan.aspect = w / h;
    kamera.updateProjectionMatrix();
    kameraTerowongan.updateProjectionMatrix();
    if (typeof aturPandang === "function") aturPandang();
  }
  addEventListener("resize", ukur);
  ukur();

  // =====================================================
  //  INFO & DAFTAR
  // =====================================================
  const infoEl = q("#info");
  function tampilInfo(id) {
    let b = benda.get(id), d = b ? b.data : null;
    if (id === "ringkasan") {
      d = { jenis: "Posisi planet hari ini", nama: "Tata Surya", data: {}, fakta: "Seret untuk memutar, gulir atau cubit untuk mendekat. Ketuk planet, bintang, atau lubang cacing." };
    }
    if (!d) return;
    q("#infoJenis").textContent = d.jenis || "";
    q("#infoNama").textContent = d.nama;
    let data = { ...(d.data || {}) };
    if (id === "bulan") {
      const f = bulanHariIni(jdSim);
      data["Fase saat ini"] = `${f.nama}, ${Math.round(f.terang * 100)}% terang`;
    }
    if (id === "halley") data["Jarak ke Matahari kini"] = `${(halley.jarakSA || 0).toFixed(1).replace(".", ",")} SA`;
    q("#infoData").innerHTML = Object.entries(data).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("");
    q("#infoFakta").textContent = d.fakta || "";
    q("#infoAksi").innerHTML = d.aksi || "";
    infoEl.classList.remove("ganti");
    void infoEl.offsetWidth;
    infoEl.classList.add("ganti");
    document.querySelectorAll(".rel button").forEach((t) => t.classList.toggle("aktif", t.dataset.benda === id));
    benda.forEach((x, k) => x.label.classList.toggle("terpilih", k === id));
    garisOrbit.forEach((g, k) => { g.material.opacity = k === id ? 0.45 : 0.1; });
  }

  q("#daftarPlanet").innerHTML = ["matahari", ...PLANET.map((p) => p.id).slice(0, 3), "bulan", ...PLANET.map((p) => p.id).slice(3), "halley"]
    .map((id) => `<li><button type="button" data-benda="${id}">${benda.get(id).data.nama}</button></li>`).join("");
  q("#daftarBintang").innerHTML = BINTANG.map((b) => `<li><button type="button" data-benda="${b.id}">${b.nama}</button></li>`).join("");

  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-benda], [data-aksi], [data-mode]");
    if (!t) return;
    if (t.dataset.mode) return aturMode(t.dataset.mode);
    const id = t.dataset.benda || "";
    const aksi = t.dataset.aksi || (id === "pulang" && t.closest(".rel") ? "pulang" : "");
    if (aksi === "masuk") return berangkat("lubanghitam");
    if (aksi === "pulang") return berangkat("tatasurya");
    pilih(id);
  });

  // =====================================================
  //  KAMERA: terbang ke benda & mengikutinya
  // =====================================================
  let ikuti = null;          // benda yang sedang diikuti
  let terbang = null;        // animasi terbang aktif
  const posBendaSebelum = new THREE.Vector3();
  const sementara = new THREE.Vector3();

  function posisiDunia(id, keluar = new THREE.Vector3()) {
    return benda.get(id).obj.getWorldPosition(keluar);
  }

  function pilih(id) {
    const b = benda.get(id);
    if (!b || b.ruang !== ruang) return;
    tampilInfo(id);
    const tujuan = posisiDunia(id);
    const awalPos = kamera.position.clone(), awalTarget = kendali.target.clone();
    const lama = GERAK ? 1.6 : 0;
    const bintang = b.radius >= 40 && id !== "galaksi" && id !== "nebula";
    if (bintang) {
      // Bintang sangat jauh: kamera tetap di tempat, hanya menoleh ke arahnya
      const arahBintang = tujuan.clone().normalize();
      const kamTujuan = arahBintang.clone().multiplyScalar(-130).add(new THREE.Vector3(0, 28, 0));
      ikuti = null;
      terbang = { t: 0, lama, awalPos, awalTarget, gerakKamera: true, tetap: arahBintang.multiplyScalar(80), kamTujuan };
    } else if (b.radius >= 40) {
      // Galaksi/nebula: mundur secukupnya agar seluruhnya terlihat
      const jarak = Math.min(b.radius * 2.2, 320);
      const kamTujuan = tujuan.clone().add(tujuan.clone().normalize().negate().multiplyScalar(jarak)).add(new THREE.Vector3(0, jarak * 0.2, 0));
      ikuti = null;
      terbang = { t: 0, lama, awalPos, awalTarget, gerakKamera: true, tetap: tujuan, kamTujuan };
    } else {
      // Planet: dekati dari arah pandang sekarang, lalu ikuti orbitnya
      const jarak = b.radius * 4.5 + 3;
      const arah = kamera.position.clone().sub(kendali.target).normalize();
      const offset = arah.multiplyScalar(jarak).add(new THREE.Vector3(0, jarak * 0.25, 0));
      ikuti = id;
      terbang = { t: 0, lama, awalPos, awalTarget, gerakKamera: true, id, offset };
    }
    if (!GERAK) selesaikanTerbang();
  }

  function langkahTerbang(dt) {
    terbang.t += dt;
    const k = terbang.lama ? halus(Math.min(terbang.t / terbang.lama, 1)) : 1;
    const tujuan = terbang.tetap || posisiDunia(terbang.id, sementara);
    kendali.target.lerpVectors(terbang.awalTarget, tujuan, k);
    if (terbang.gerakKamera) {
      const kamTujuan = terbang.kamTujuan || tujuan.clone().add(terbang.offset);
      kamera.position.lerpVectors(terbang.awalPos, kamTujuan, k);
    }
    if (k >= 1) { terbang = null; if (ikuti) posisiDunia(ikuti, posBendaSebelum); }
  }
  function selesaikanTerbang() { if (terbang) { terbang.lama = 0; langkahTerbang(0); } }

  const halus = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  // =====================================================
  //  PERJALANAN LEWAT LUBANG CACING
  // =====================================================
  let perjalanan = null;
  function berangkat(tujuan) {
    if (perjalanan) return;
    ikuti = null;
    const asal = ruang;
    if (!GERAK) { pindahKe(tujuan); return; }
    // 1) terbang masuk ke mulut lubang cacing
    const mulut = asal === "tatasurya" ? lubangCacing.position : lcPulang.position;
    document.body.classList.add("berjalan");
    perjalanan = { fase: "masuk", t: 0, tujuan, awalPos: kamera.position.clone(), awalTarget: kendali.target.clone(), mulut: mulut.clone() };
    kendali.enabled = false;
  }
  function pindahKe(tujuan) {
    aturRuang(tujuan);
    if (tujuan === "lubanghitam") {
      kamera.position.set(0, 9, 46);
      kendali.target.set(0, 0, 0);
      tampilInfo("lubanghitam");
    } else {
      kamera.position.set(0, HP ? 150 : 80, HP ? 330 : 175);
      kendali.target.set(0, 0, 0);
      tampilInfo("ringkasan");
    }
    kendali.update();
  }

  function langkahPerjalanan(dt) {
    const p = perjalanan;
    p.t += dt;
    if (p.fase === "masuk") {
      const k = halus(Math.min(p.t / 1.4, 1));
      kendali.target.lerpVectors(p.awalTarget, p.mulut, k);
      kamera.position.lerpVectors(p.awalPos, p.mulut, k * 0.995);
      if (p.t >= 1.4) { p.fase = "terowongan"; p.t = 0; aturRuang("terowongan"); }
    } else if (p.fase === "terowongan") {
      const k = Math.min(p.t / 2.6, 1);
      shaderTerowongan.uniforms.laju.value = 6 + 40 * Math.sin(k * Math.PI);
      shaderTerowongan.uniforms.waktu.value += dt;
      kameraTerowongan.fov = 70 + 45 * Math.sin(k * Math.PI);
      kameraTerowongan.rotation.z += dt * (0.6 + 2 * k);
      kameraTerowongan.updateProjectionMatrix();
      if (p.t >= 2.6) {
        p.fase = "keluar"; p.t = 0;
        pindahKe(p.tujuan);
        const kilat = q(".kilat");
        kilat.style.transition = "none"; kilat.style.opacity = "1";
        requestAnimationFrame(() => { kilat.style.transition = "opacity 1.1s ease"; kilat.style.opacity = "0"; });
        p.akhirPos = kamera.position.clone();
        kamera.position.multiplyScalar(0.35);
      }
    } else if (p.fase === "keluar") {
      const k = halus(Math.min(p.t / 1.4, 1));
      kamera.position.lerp(p.akhirPos, k * 0.25);
      if (p.t >= 1.4) { kamera.position.copy(p.akhirPos); perjalanan = null; kendali.enabled = mode === "bebas"; document.body.classList.remove("berjalan"); if (mode === "cerita" && lenis) lenis.start(); }
    }
  }

  // =====================================================
  //  PENUNJUK & SENTUHAN
  // =====================================================
  const sinar = new THREE.Raycaster();
  const penunjuk = new THREE.Vector2();
  function bendaDi(x, y) {
    penunjuk.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1);
    sinar.setFromCamera(penunjuk, kamera);
    const kena = sinar.intersectObjects(bisaDiklik.filter((o) => benda.get(o.userData.id)?.ruang === ruang), false)[0];
    if (kena) return kena.object.userData.id;
    // Tidak kena tepat: ambil benda terdekat di layar dalam radius toleransi
    const batas = matchMedia("(pointer: coarse)").matches ? 46 : 32;
    let terdekat = null, jarakMin = batas;
    benda.forEach((b, id) => {
      if (b.ruang !== ruang) return;
      b.obj.getWorldPosition(v).project(kamera);
      if (v.z >= 1) return;
      const d = Math.hypot((v.x * 0.5 + 0.5) * innerWidth - x, (-v.y * 0.5 + 0.5) * innerHeight - y);
      if (d < jarakMin) { jarakMin = d; terdekat = id; }
    });
    return terdekat;
  }
  let jedaSorot = false; // waktu berhenti saat kursor di atas benda
  let tekan = null;
  kanvas.addEventListener("pointerdown", (e) => { tekan = { x: e.clientX, y: e.clientY, t: performance.now() }; });
  kanvas.addEventListener("pointerup", (e) => {
    // ketukan (bukan seretan) memilih benda
    if (!tekan || Math.hypot(e.clientX - tekan.x, e.clientY - tekan.y) > 6 || performance.now() - tekan.t > 500) return;
    if (mode !== "bebas") return;
    const id = bendaDi(e.clientX, e.clientY);
    if (id) pilih(id);
  });
  let jadwalSorot = false;
  kanvas.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" || jadwalSorot) return;
    jadwalSorot = true;
    requestAnimationFrame(() => {
      const id = mode === "bebas" ? bendaDi(e.clientX, e.clientY) : null;
      jedaSorot = !!id;
      document.body.classList.toggle("di-atas-benda", !!id);
      benda.forEach((b, k) => { b.label.style.color = k === id ? "#fff" : ""; });
      jadwalSorot = false;
    });
  });
  // Pengguna memutar kamera sendiri: berhenti mengikuti terbang otomatis
  kendali.addEventListener("start", () => { terbang = null; });

  // =====================================================
  //  KONTROL WAKTU
  // =====================================================
  const tanggalEl = q("#tanggal");
  document.querySelectorAll("#laju button[data-laju]").forEach((t) => {
    t.addEventListener("click", () => {
      laju = +t.dataset.laju;
      document.querySelectorAll("#laju button[data-laju]").forEach((b) => {
        b.classList.toggle("aktif", b === t);
        b.setAttribute("aria-pressed", b === t ? "true" : "false");
      });
    });
  });
  if (!GERAK) document.querySelectorAll("#laju button[data-laju]").forEach((b) => b.classList.toggle("aktif", b.dataset.laju === "0"));
  q("#hariIni").addEventListener("click", () => { jdSim = jdDari(new Date()); });

  // =====================================================
  //  PEMBARUAN TIAP BINGKAI
  // =====================================================
  const v = new THREE.Vector3(), posBumi = new THREE.Vector3(), arahEkor = new THREE.Vector3();
  let sudutPutar = 0;

  function perbaruiTataSurya(dt) {
    PLANET.forEach((pl) => {
      posisiPlanet(pl, jdSim, pl.pusat.position);
      const kecepatan = Math.min((2 * Math.PI * Math.max(laju, 0.05) * 24) / Math.abs(pl.rotJam), 1.2) * Math.sign(pl.rotJam);
      pl.bola.rotation.y += kecepatan * dt;
      if (pl.awanMesh) pl.awanMesh.rotation.y += kecepatan * dt * 1.15;
    });
    // Bulan di sekitar Bumi
    PLANET[2].pusat.getWorldPosition(posBumi);
    const f = bulanHariIni(jdSim);
    bulan.position.set(f.arah[0], f.arah[2], -f.arah[1]).multiplyScalar(3.4).add(posBumi);
    // Halley + ekor
    posisiHalley(jdSim, halley.position);
    halley.jarakSA = halley.position.jarakSA;
    const r = halley.jarakSA || 30;
    const panjang = Math.min(40 / (r * r), 26);
    arahEkor.copy(halley.position).normalize();
    for (let i = 0; i < ekorN; i++) {
      const [a, b, c] = ekorAcak[i];
      const s = (a + sudutPutar * 0.3) % 1;
      ekorPos[i * 3] = halley.position.x + arahEkor.x * s * panjang + b * s * panjang * 0.15;
      ekorPos[i * 3 + 1] = halley.position.y + arahEkor.y * s * panjang + c * s * panjang * 0.15;
      ekorPos[i * 3 + 2] = halley.position.z + arahEkor.z * s * panjang + (b - c) * s * panjang * 0.1;
    }
    ekorGeo.attributes.position.needsUpdate = true;
    ekor.visible = panjang > 0.3;
    // Sabuk asteroid berputar ±4,6 tahun sekali
    sabuk.rotation.y -= ((2 * Math.PI) / (4.6 * 365.25)) * laju * dt;
    matahari.rotation.y += dt * 0.03;
    lubangCacing.quaternion.copy(kamera.quaternion);
  }

  function perbaruiSeberang(dt) {
    shaderPiringan.uniforms.waktu.value += dt;
    shaderLensa.uniforms.waktu.value += dt;
    lensa.quaternion.copy(kamera.quaternion);
    lcPulang.quaternion.copy(kamera.quaternion);
    galaksi.rotation.y += dt * 0.02;
  }

  // Label: yang lebih penting digambar dulu; label yang bertabrakan disembunyikan
  const PRIORITAS = { matahari: 0, lubangcacing: 1, lubanghitam: 1, pulang: 1 };
  const urutLabel = () => [...benda.entries()].sort(([a, x], [b, y]) =>
    (PRIORITAS[a] ?? (x.radius >= 40 ? 5 : 2) - x.radius * 0.01) - (PRIORITAS[b] ?? (y.radius >= 40 ? 5 : 2) - y.radius * 0.01));
  let daftarLabel = null;
  function perbaruiLabel() {
    const w = innerWidth, h = innerHeight;
    if (!daftarLabel) daftarLabel = urutLabel();
    const terpakai = [];
    const terpilihId = mode === "cerita" ? BAB[babAktif]?.fokus : q(".rel button.aktif")?.dataset.benda;
    // label terpilih selalu menang
    const urutan = terpilihId ? [...daftarLabel.filter(([k]) => k === terpilihId), ...daftarLabel.filter(([k]) => k !== terpilihId)] : daftarLabel;
    urutan.forEach(([id, b]) => {
      if (b.ruang !== ruang) return;
      b.obj.getWorldPosition(v);
      const jarakKamera = v.distanceTo(kamera.position);
      v.project(kamera);
      const tampak = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
      if (!tampak) { b.label.style.opacity = "0"; return; }
      const px = b.radius >= 40 && id !== "galaksi" && id !== "nebula" ? 8
        : (b.radius / jarakKamera) * (h / 2) / Math.tan((kamera.fov * RAD) / 2);
      const x = (v.x * 0.5 + 0.5) * w, y = (-v.y * 0.5 + 0.5) * h + Math.min(px, 120) + 6;
      const lebar = b.label.textContent.length * 3.6 + 8;
      const tabrak = terpakai.some((t) => Math.abs(t.x - x) < (t.l + lebar) && Math.abs(t.y - y) < 16);
      if (tabrak) { b.label.style.opacity = "0"; return; }
      terpakai.push({ x, y, l: lebar });
      b.label.style.opacity = "1";
      b.label.style.transform = `translate(${x}px, ${y}px) translateX(-50%)`;
    });
  }

  const formatTanggal = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric" });
  let tanggalTerakhir = "";

  let waktuLalu = performance.now();
  function putar(sekarang) {
    const dt = Math.min((sekarang - waktuLalu) / 1000, 0.05);
    waktuLalu = sekarang;
    jdSim += (mode === "bebas" && jedaSorot ? 0 : laju) * dt;
    shaderLubangCacing.uniforms.waktu.value += dt;
    sudutPutar += dt;

    if (ruang === "tatasurya" || (perjalanan && perjalanan.fase === "masuk")) perbaruiTataSurya(dt);
    if (ruang === "lubanghitam") perbaruiSeberang(dt);

    if (perjalanan) langkahPerjalanan(dt);
    else if (mode === "cerita") { periksaRuangCerita(); kameraCerita(dt); }
    else if (terbang) langkahTerbang(dt);
    else if (ikuti) {
      // ikuti planet yang bergerak di orbitnya
      const kini = posisiDunia(ikuti, sementara);
      const geser = kini.clone().sub(posBendaSebelum);
      kamera.position.add(geser);
      kendali.target.add(geser);
      posBendaSebelum.copy(kini);
    }

    if (!perjalanan && mode === "bebas") kendali.update();
    if ((sekarang | 0) % 1000 < 20) perbaruiAngkaHidup();
    perbaruiLabel();

    const teks = formatTanggal.format(tglDari(jdSim));
    if (teks !== tanggalTerakhir) { tanggalEl.textContent = teks; tanggalTerakhir = teks; }

    komposer.render();
    requestAnimationFrame(putar);
  }


  // =====================================================
  //  MODE CERITA: bab ilmiah digulir, kamera mengikuti bab aktif
  // =====================================================
  const BAB = window.BAB_ANGKASA || [];
  const ceritaEl = q("#cerita"), indeksEl = q("#indeks");
  let babAktif = 0, progresBab = 0;
  const LAJU_CERITA = 0.02;           // planet nyaris diam saat membaca
  let lajuBebas = GERAK ? 1 : 0;
  const targetCerita = new THREE.Vector3(), targetBaru = new THREE.Vector3(), kamTujuanCerita = new THREE.Vector3();
  const nomor = (i) => String(i + 1).padStart(2, "0");

  ceritaEl.innerHTML = BAB.map((b, i) => `
    <section class="bab${b.ruang === "lubanghitam" ? " seberang" : ""}" id="bab-${b.id}" data-i="${i}" aria-labelledby="judul-${b.id}">
      <div class="bab-teks">
        <p class="bab-nomor">${nomor(i)} &nbsp;·&nbsp; ${b.jenis}</p>
        <h2 class="bab-judul" id="judul-${b.id}">${b.judul}</h2>
        <p class="bab-lead">${b.lead}</p>
        ${b.data ? `<dl class="bab-data">${Object.entries(b.data).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>` : ""}
        ${b.isi.map(([j, t]) => `<h3>${j}</h3><p>${t}</p>`).join("")}
        ${b.aksi ? `<p class="bab-aksi"><a href="index.html">Kembali ke cuaca dan gempa di Bumi</a><button type="button" data-mode="bebas">Jelajah bebas</button></p>` : ""}
      </div>
    </section>`).join("");
  indeksEl.innerHTML = `<ol>${BAB.map((b, i) => `<li><a href="#bab-${b.id}" data-ke="${i}"><span>${nomor(i)}</span> ${b.label}</a></li>`).join("")}</ol>`;

  function perbaruiAngkaHidup() {
    const f = bulanHariIni(jdSim);
    const fase = q("#faseBulan");
    if (fase) fase.textContent = `${f.nama}, ${Math.round(f.terang * 100)}% terang`;
    const jh = q("#jarakHalley");
    if (jh && halley.jarakSA) jh.textContent = `${halley.jarakSA.toFixed(1).replace(".", ",")} SA dari Matahari`;
  }

  function aktifkanBab(i) {
    if (i === babAktif && indeksEl.querySelector("a.aktif")) return;
    babAktif = i;
    const b = BAB[i];
    indeksEl.querySelectorAll("a").forEach((a) => {
      const aktif = +a.dataset.ke === i;
      a.classList.toggle("aktif", aktif);
      if (aktif) a.setAttribute("aria-current", "step"); else a.removeAttribute("aria-current");
      if (aktif && HP) indeksEl.scrollTo({ left: a.offsetLeft - innerWidth / 2 + a.offsetWidth / 2, behavior: GERAK ? "smooth" : "auto" });
    });
    garisOrbit.forEach((g, k) => { g.material.opacity = k === b.fokus ? 0.45 : 0.1; });
    benda.forEach((x, k) => x.label.classList.toggle("terpilih", k === b.fokus));
  }

  // Ke mana kamera melihat dan dari mana, untuk bab aktif
  function kameraCerita(dt) {
    const b = BAB[babAktif];
    if (!b || b.ruang !== ruang) return;
    const k = b.kamera || {};
    let jarak, theta0 = 0.5;
    if (b.fokus === "ringkasan") { targetBaru.set(0, 0, 0); jarak = HP ? 360 : 200; theta0 = 0.2; }
    else if (b.fokus === "sabuk") {
      const r = skalaJarak(2.75);
      targetBaru.set(Math.cos(-2.4) * r, 0, Math.sin(-2.4) * r);
      jarak = k.jarak || 34; theta0 = -2.4 + 2.3;
    }
    else if (b.fokus === "bintang") { targetBaru.set(0, 0, 0); jarak = k.jarak || 70; theta0 = 0; }
    else {
      const bd = benda.get(b.fokus);
      posisiDunia(b.fokus, targetBaru);
      const besar = ["lubanghitam", "galaksi", "nebula"].includes(b.fokus);
      jarak = besar ? k.jarak : (k.jarak || 4.2) * bd.radius + 2.5;
      // dari sisi yang tersinari Matahari, sedikit menyamping agar ada bayangan
      theta0 = b.fokus === "matahari" ? 0.6
        : besar ? Math.atan2(-targetBaru.z, -targetBaru.x) + (b.fokus === "lubanghitam" ? 1.57 : 0)
        : Math.atan2(-targetBaru.z, -targetBaru.x) + 0.75;
    }
    if (HP) jarak *= 1.35;
    const theta = theta0 + (progresBab - 0.5) * (k.sapuan || 1);
    const phi = k.naik ?? 0.25;
    kamTujuanCerita.set(Math.cos(theta) * Math.cos(phi), Math.sin(phi), Math.sin(theta) * Math.cos(phi)).multiplyScalar(jarak).add(targetBaru);
    const a = GERAK ? 1 - Math.exp(-dt * 2.2) : 1;
    const aT = GERAK ? 1 - Math.exp(-dt * 3.5) : 1;
    kamera.position.lerp(kamTujuanCerita, a);
    targetCerita.lerp(targetBaru, aT);
    kamera.lookAt(targetCerita);
    kendali.target.copy(targetCerita);
  }

  // Gulir melewati batas lubang cacing memicu perjalanan
  function periksaRuangCerita() {
    const b = BAB[babAktif];
    if (b && b.ruang !== ruang && !perjalanan) {
      if (lenis) lenis.stop();
      targetCerita.copy(kendali.target);
      berangkat(b.ruang);
    }
  }

  // Pandangan digeser: objek di kanan (desktop) atau atas (HP) agar tidak tertutup teks
  function aturPandang() {
    const w = innerWidth, h = innerHeight;
    if (mode === "cerita") {
      if (HP) kamera.setViewOffset(w, h, 0, h * 0.2, w, h);
      else kamera.setViewOffset(w, h, -w * 0.2, 0, w, h);
    } else kamera.clearViewOffset();
  }

  function aturMode(m) {
    if (m === mode) return;
    mode = m;
    document.body.classList.toggle("mode-cerita", m === "cerita");
    document.body.classList.toggle("mode-bebas", m === "bebas");
    const tombol = q("#tombolMode");
    tombol.textContent = m === "cerita" ? "Jelajah bebas" : "Kembali ke cerita";
    tombol.setAttribute("aria-pressed", m === "bebas" ? "true" : "false");
    kendali.enabled = m === "bebas";
    terbang = null; ikuti = null;
    if (m === "bebas") {
      laju = lajuBebas;
      if (lenis) lenis.stop();
      kendali.target.copy(targetCerita);
      const f = BAB[babAktif]?.fokus;
      tampilInfo(benda.has(f) && benda.get(f).ruang === ruang ? f : ruang === "tatasurya" ? "ringkasan" : "lubanghitam");
    } else {
      lajuBebas = laju;
      laju = LAJU_CERITA;
      if (lenis) lenis.start();
    }
    aturPandang();
    if (window.ScrollTrigger) ScrollTrigger.refresh();
  }
  q("#tombolMode").addEventListener("click", () => aturMode(mode === "cerita" ? "bebas" : "cerita"));

  // Gulir halus + pemicu bab
  if (window.gsap && window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    if (GERAK && window.Lenis) {
      lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9 });
      window.lenisAngkasa = lenis; // dipakai juga untuk pengujian
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add((t) => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    }
    document.querySelectorAll(".bab").forEach((sec) => {
      const i = +sec.dataset.i;
      ScrollTrigger.create({
        trigger: sec, start: "top 55%", end: "bottom 55%",
        onToggle: (st) => { if (st.isActive) { aktifkanBab(i); progresBab = st.progress; } },
        onUpdate: (st) => { if (babAktif === i) progresBab = st.progress; },
      });
      if (GERAK) {
        gsap.from(sec.querySelectorAll(".bab-nomor, .bab-judul, .bab-lead, .bab-data"), {
          y: 48, opacity: 0, duration: 1.1, ease: "power3.out", stagger: 0.09,
          scrollTrigger: { trigger: sec, start: "top 78%" },
        });
        sec.querySelectorAll(".bab-teks > h3, .bab-teks > h3 + p, .bab-aksi").forEach((el) => gsap.from(el, {
          y: 26, opacity: 0, duration: 0.8, ease: "power2.out", scrollTrigger: { trigger: el, start: "top 90%" },
        }));
      }
    });
    // Garis kemajuan baca di indeks
    ScrollTrigger.create({ start: 0, end: "max", onUpdate: (st) => indeksEl.style.setProperty("--kemajuan", st.progress.toFixed(4)) });
  } else {
    // Tanpa GSAP: pengamat potongan layar sederhana
    const io = new IntersectionObserver((es) => es.forEach((en) => { if (en.isIntersecting) aktifkanBab(+en.target.dataset.i); }), { rootMargin: "-45% 0px -45% 0px" });
    document.querySelectorAll(".bab").forEach((sec) => io.observe(sec));
  }
  indeksEl.addEventListener("click", (e) => {
    const a = e.target.closest("a[data-ke]");
    if (!a) return;
    e.preventDefault();
    // Lompat langsung ke bab tujuan (tanpa melewati bab di antaranya),
    // lalu kamera terbang lurus dari posisi sekarang ke benda tujuan.
    const sec = q(a.getAttribute("href"));
    const i = +a.dataset.ke;
    // posisi mutlak di halaman (offsetTop relatif ke <main>, meleset di HP).
    // Di HP berhenti tepat saat bab aktif, agar benda langit terlihat di atas judul.
    const y = sec.getBoundingClientRect().top + scrollY + (HP ? 4 - innerHeight * 0.5 : 2);
    if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
    else scrollTo(0, y);
    aktifkanBab(i);
    progresBab = 0;
    if (window.ScrollTrigger) ScrollTrigger.update();
  });
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  scrollTo(0, 0);
  laju = LAJU_CERITA;
  aktifkanBab(0);
  aturPandang();

  // Mulai
  aturRuang("tatasurya");
  const POS_AWAL = HP ? new THREE.Vector3(0, 150, 330) : new THREE.Vector3(0, 80, 175);
  kamera.position.copy(POS_AWAL);
  kendali.target.set(0, 0, 0);
  perbaruiTataSurya(0);
  if (GERAK) kamera.position.set(0, 320, 640); // masuk pelan dari jauh
  document.fonts?.ready.then(() => window.ScrollTrigger && ScrollTrigger.refresh());
  requestAnimationFrame(putar);
  q("#memuat").classList.add("selesai");
})().catch((err) => {
  const el = document.querySelector("#memuat");
  el.textContent = "Angkasa gagal dimuat: " + err.message + ". Periksa koneksi internet atau buka lewat situs GitHub Pages.";
  console.error(err);
});
