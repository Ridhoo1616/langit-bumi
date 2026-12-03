# Langit & Bumi

Dashboard cuaca dan gempa Indonesia dengan HTML, CSS, dan JavaScript.

- Cuaca dari [Open-Meteo](https://open-meteo.com): kondisi sekarang, grafik 24 jam, prakiraan 7 hari, pencarian kota.
- Gempa dari [BMKG](https://data.bmkg.go.id): gempa terbaru, 15 gempa M5+ terakhir di peta, peta guncangan.

Halaman utama (`index.html`) memakai desain "Jendela": foto langit penuh layar yang berganti sesuai cuaca,
efek gulir (parallax, bagian dipaku), dan efek sentuh (geser grafik untuk membaca tiap jam, riak di kaca).

Halaman `angkasa.html` berisi tata surya 3D (Three.js): posisi planet untuk tanggal hari ini dihitung dari
elemen orbit JPL, Bulan dan fasenya, Komet Halley, sabuk asteroid, 17 bintang terang pada posisi langitnya,
serta lubang cacing yang bisa dimasuki menuju lubang hitam, galaksi spiral, dan nebula. Waktu bisa dipercepat.

Buka `index.html` langsung di browser, tidak perlu server. Butuh koneksi internet untuk data.

## Isi folder

| File | Keterangan |
|---|---|
| `index.html`, `jendela.css`, `jendela.js` | Desain final |
| `script.js` | Pengambil data dan logika bersama |
| `angkasa.html`, `angkasa.css`, `angkasa.js`, `tekstur/` | Angkasa 3D (lebih baik dibuka lewat GitHub Pages; tekstur planet tidak termuat dari file lokal di Chrome) |
| `konsep/` | 5 konsep tata letak (buka lewat Chrome) |
| `tema-lama.html`, `desain/`, `galeri.html` | 20 tema awal |

Library: Leaflet, Chart.js, GSAP + ScrollTrigger, Lenis, Three.js (semua dari CDN).

Tekstur planet dari [Solar System Scope](https://www.solarsystemscope.com/textures/), lisensi CC BY 4.0.
