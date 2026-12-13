# Dashboard Indikator Pembangunan Dunia (ASEAN)

## Tujuan Dashboard
Dashboard ini dirancang untuk menyajikan perbandingan dan tren indikator pembangunan multidimensi—mencakup aspek **ekonomi, kesehatan, demografi, dan lingkungan**—pada **10 negara anggota ASEAN** selama periode **2005–2023**.

Secara spesifik, dashboard ini bertujuan untuk:
- Memudahkan perbandingan cepat capaian antarnegara ASEAN pada tahun tertentu (misalnya kesenjangan PDB per kapita dan proporsi jumlah penduduk).
- Memperlihatkan dinamika perubahan jangka panjang selama 19 tahun (2005–2023), termasuk dampak peristiwa global terhadap harapan hidup dan emisi karbon.
- Menyajikan hubungan multivariat antara tingkat kesejahteraan ekonomi, harapan hidup, dan skala populasi dalam satu pandangan interaktif.
- Menyediakan antarmuka bergaya *BI Workspace* yang responsif (desktop, tablet, dan smartphone), lengkap dengan pencarian, penandaan favorit, tampilan tabel data, dan ekspor CSV untuk kebutuhan analisis lanjutan.

## Link Repository & Deployment
- **GitHub Repository:** https://github.com/baykncr/visdat_worldbank
- **Vercel Live Demo:** https://asean-worldbank-dashboard-bayukunco.vercel.app

## Dataset
- **Sumber:** World Bank Open Data ([https://data.worldbank.org](https://data.worldbank.org)) melalui REST API v2 (`https://api.worldbank.org/v2`).
- **Cakupan Wilayah:** 10 negara anggota ASEAN — Indonesia (`IDN`), Malaysia (`MYS`), Singapura (`SGP`), Thailand (`THA`), Vietnam (`VNM`), Filipina (`PHL`), Brunei Darussalam (`BRN`), Kamboja (`KHM`), Laos (`LAO`), dan Myanmar (`MMR`).
- **Periode Waktu:** 2005–2023 (19 tahun, total 190 titik data terverifikasi per indikator).
- **Contoh Endpoint API:**
  ```
  https://api.worldbank.org/v2/country/IDN;MYS;SGP;THA;VNM;PHL;BRN;KHM;LAO;MMR/indicator/NY.GDP.PCAP.CD?format=json&date=2005:2023&per_page=1000
  ```

### Daftar Indikator

| Kode Indikator | Nama Indikator | Satuan | Kelengkapan (2005–2023) | Digunakan Pada |
|---|---|---|---|---|
| `NY.GDP.PCAP.CD` | PDB per Kapita | US$ / kapita | 190 / 190 | Bar Chart, Bubble Chart, KPI, Tabel |
| `SP.DYN.LE00.IN` | Harapan Hidup saat Lahir | Tahun | 190 / 190 | Line Chart, Bubble Chart, KPI, Tabel |
| `SP.POP.TOTL` | Total Populasi | Jiwa | 190 / 190 | Pie Chart, Stacked Area, Bubble Chart, KPI, Tabel |
| `EN.GHG.CO2.PC.CE.AR5` | Emisi CO2 per Kapita | ton CO2e / kapita | 190 / 190 | Line Chart, KPI, Tabel |

> **Catatan Indikator Emisi CO2:** Kode `EN.GHG.CO2.PC.CE.AR5` merupakan kode resmi aktif dari World Bank WDI yang menggantikan kode lama `EN.ATM.CO2E.PC` (yang telah diarsipkan dan mengembalikan data kosong pada API v2).

### Metode Pengambilan Data (Hybrid & Fallback)
- Saat halaman dibuka, `js/data.js` mengambil data langsung dari World Bank API secara paralel dengan batas waktu (*timeout*) **8 detik**.
- Respons API dinormalisasi ke struktur `{ indicator: { countryCode: { year: value } } }`. Nilai `null` dipertahankan sebagai `null` (tidak pernah diubah menjadi `0`), ditampilkan sebagai `"N/A"` pada KPI/tabel, dan dilewati pada grafik garis (`spanGaps: false`).
- Jika koneksi offline, timeout, atau endpoint terblokir, aplikasi otomatis beralih ke snapshot data asli di `data/fallback.json` (dibangkitkan lewat `scripts/build-fallback.mjs`) dan menampilkan status pada badge header (**`Sumber: API`** atau **`Sumber: data lokal (fallback)`**).

## Penjelasan Visualisasi

Seluruh grafik menggunakan palet warna **Tableau 10 Classic** yang konsisten—setiap negara selalu direpresentasikan dengan warna yang sama di seluruh chart, chip filter, maupun tabel—serta dilengkapi judul, label sumbu + satuan, legend interaktif, dan tooltip berformat angka Indonesia (`toLocaleString('id-ID')`).

1. **Bar Chart — PDB per Kapita Antarnegara ASEAN (`NY.GDP.PCAP.CD`)**
   - **Fungsi:** Perbandingan kategori antarnegara pada tahun terpilih (2005–2023).
   - **Detail:** Batang diurutkan menurun dari nilai tertinggi ke terendah agar kesenjangan ekonomi (misalnya antara Singapura dan Brunei terhadap negara berkembang ASEAN) langsung terbaca dalam sekali pandang.

2. **Line Chart — Tren Harapan Hidup saat Lahir 2005–2023 (`SP.DYN.LE00.IN`)**
   - **Fungsi:** Menampilkan tren historis kesehatan masyarakat per negara terpilih.
   - **Detail:** Setiap garis mewakili satu negara dengan `spanGaps: false`. Pengguna dapat membandingkan trajektori jangka panjang maupun menyembunyikan/menampilkan garis tertentu lewat filter negara atau klik legend.

3. **Pie Chart — Proporsi Populasi Negara ASEAN (`SP.POP.TOTL`)**
   - **Fungsi:** Menampilkan komposisi dan pangsa penduduk tiap negara terhadap total populasi ASEAN pada tahun terpilih.
   - **Detail:** Tooltip menampilkan jumlah jiwa absolut beserta persentase kontribusinya (misalnya porsi Indonesia sekitar 40,8% dari total populasi ASEAN). Posisi legend otomatis berpindah ke bawah pada layar mobile.

4. **Line Chart — Tren Emisi CO2 per Kapita 2005–2023 (`EN.GHG.CO2.PC.CE.AR5`)**
   - **Fungsi:** Melengkapi analisis pembangunan ekonomi dengan perspektif keberlanjutan lingkungan.
   - **Detail:** Memperlihatkan dinamika intensitas emisi karbon per kapita (ton CO2e) antarnegara ASEAN selama 19 tahun.

5. **Bubble Chart — Korelasi PDB per Kapita vs Harapan Hidup**
   - **Fungsi:** Analisis hubungan multivariat 3 indikator sekaligus pada tahun terpilih.
   - **Detail:** Sumbu X menunjukkan PDB per kapita (US$), sumbu Y menunjukkan harapan hidup (tahun), dan ukuran jari-jari (*radius*) bubble merepresentasikan skala total populasi negara tersebut.

6. **Stacked Area Chart — Komposisi Populasi Historis ASEAN 2005–2023 (`SP.POP.TOTL`)**
   - **Fungsi:** Memvisualisasikan akumulasi pertumbuhan penduduk kawasan ASEAN sekaligus kontribusi masing-masing negara dari tahun ke tahun dalam satuan juta jiwa.

### Ringkasan KPI & Fitur Interaktif (BI Workspace)
- **KPI Strip (4 Kartu Ringkasan):** Menampilkan PDB per kapita tertinggi (disertai perbandingan Indonesia), rata-rata harapan hidup ASEAN, total populasi ASEAN, dan rata-rata emisi CO2 per kapita pada tahun terpilih dengan animasi *count-up* berbasis `requestAnimationFrame`.
- **Navigasi Sidebar & Workspace:**
  - **Overview:** Tampilan ringkas KPI + seluruh visualisasi (2 kolom di desktop).
  - **Explore:** Galeri 3 kolom bergaya BI Workspace dengan filter kategori (*Ekonomi, Kesehatan, Demografi, Lingkungan*), pengurutan (*Default, Nama A–Z, Kategori*), dan switch tampilan **Grid / List**.
  - **Favorites (★) & Recents:** Menyimpan chart yang ditandai favorit dan riwayat chart yang baru dibuka ke `localStorage`.
  - **Modal Tampilan Penuh:** Klik judul chart atau tombol perbesar untuk membuka visualisasi dalam ukuran penuh.
  - **Data Table & Export CSV:** Menampilkan tabel angka lengkap untuk 10 negara pada tahun terpilih yang dapat dicari dan diunduh langsung ke format `.csv`.
  - **Data Sources:** Menampilkan status koneksi aktif, daftar indikator, tombol muat ulang API, serta tombol simulasi fallback lokal.
- **Filter & Tema:** Dropdown tahun (2005–2023), dropdown grup negara (*Semua ASEAN, ASEAN-5, Ekonomi Berkembang, PDB Tertinggi, Kustom*), drawer chip multi-negara, pencarian global, serta tombol **Mode Gelap / Mode Terang** yang menyelaraskan warna seluruh chart.

## Struktur Proyek
```text
dashboard-world-bank/
├── index.html                 # Struktur antarmuka BI Workspace
├── css/
│   └── style.css              # Styling responsif, CSS Grid, dan variabel tema Light/Dark
├── js/
│   ├── data.js                # Fetch World Bank API v2 (timeout 8s) + fallback & normalisasi
│   ├── charts.js              # Inisialisasi, pembaruan chart.update(), dan modal 6 chart Chart.js
│   ├── kpi.js                 # Perhitungan 4 KPI ringkasan + animasi count-up
│   └── main.js                # Orkestrasi navigasi, filter, favorit, tabel, CSV, dan tema
├── data/
│   └── fallback.json          # Snapshot asli hasil fetch World Bank API (2005–2023)
├── scripts/
│   └── build-fallback.mjs     # Script Node.js 18+ untuk memperbarui data/fallback.json
├── .gitignore
└── README.md
```

## Teknologi
- **Frontend:** HTML5, CSS3 (CSS Grid, Flexbox, CSS Variables), JavaScript (Vanilla — tanpa build tool & tanpa `npm install`)
- **Visualisasi:** Chart.js `4.4.7` (via CDN)
- **Data Pipeline (opsional lokal):** Node.js 18+ (`fetch` bawaan)
- **Version Control & Hosting:** GitHub & Vercel (Static Hosting dengan auto-deploy dari branch `main`)

## Cara Menjalankan Lokal
1. Clone repository ini:
   ```bash
   git clone https://github.com/baykncr/visdat_worldbank.git
   cd visdat_worldbank
   ```
2. Jalankan server statis lokal (disarankan agar fitur fallback `data/fallback.json` bekerja penuh):
   ```bash
   npx serve .
   ```
   Alternatif lain: gunakan ekstensi **Live Server** di VS Code dan buka `index.html`.
3. *(Opsional)* Untuk memperbarui snapshot lokal dari World Bank API (membutuhkan Node.js 18+):
   ```bash
   node scripts/build-fallback.mjs
   ```

## Author
**Bayu Kuncoro Adi**  
NIM: `2311102031`  
Program Studi Teknik Informatika — Telkom University Purwokerto  
Mata Kuliah: CAK4XBB3 Visualisasi Data
