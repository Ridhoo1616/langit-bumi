# Langit & Bumi

Dashboard cuaca dan gempa Indonesia dengan HTML, CSS, dan JavaScript.

- Cuaca dari [Open-Meteo](https://open-meteo.com): kondisi sekarang, grafik 24 jam, prakiraan 7 hari, pencarian kota.
- Gempa dari [BMKG](https://data.bmkg.go.id): gempa terbaru, 15 gempa M5+ terakhir di peta, peta guncangan.

Halaman utama (`index.html`) memakai desain "Jendela": foto langit penuh layar yang berganti sesuai cuaca,
efek gulir (parallax, bagian dipaku), dan efek sentuh (geser grafik untuk membaca tiap jam, riak di kaca).

Buka `index.html` langsung di browser, tidak perlu server. Butuh koneksi internet untuk data.

## Isi folder

| File | Keterangan |
|---|---|
| `index.html`, `jendela.css`, `jendela.js` | Desain final |
| `script.js` | Pengambil data dan logika bersama |
| `konsep/` | 5 konsep tata letak (buka lewat Chrome) |
| `tema-lama.html`, `desain/`, `galeri.html` | 20 tema awal |

Library: Leaflet, Chart.js, GSAP + ScrollTrigger, Lenis (semua dari CDN).
