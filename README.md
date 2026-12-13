# Dashboard Indikator Pembangunan Dunia (ASEAN)

## Tujuan Dashboard
Menyajikan perbandingan dan tren indikator pembangunan ekonomi, kesehatan, demografi, dan lingkungan pada 10 negara anggota ASEAN (2005–2023) secara informatif, interaktif, dan responsif bagi mahasiswa, pengajar, serta masyarakat umum yang ingin memahami dinamika pembangunan kawasan Asia Tenggara.

## Dataset
- **Sumber:** World Bank Open Data ([https://data.worldbank.org](https://data.worldbank.org) / `https://api.worldbank.org/v2`)
- **Indikator:**
  - `NY.GDP.PCAP.CD` — PDB per kapita (US$)
  - `SP.DYN.LE00.IN` — Harapan hidup saat lahir (tahun)
  - `SP.POP.TOTL` — Total populasi (jiwa)
  - `EN.GHG.CO2.PC.CE.AR5` — Emisi CO2 per kapita (ton CO2e) *(kode resmi aktif World Bank pengganti `EN.ATM.CO2E.PC` yang telah diarsipkan)*
- **Cakupan:** 10 negara ASEAN (Indonesia, Malaysia, Singapura, Thailand, Vietnam, Filipina, Brunei Darussalam, Kamboja, Laos, Myanmar), periode **2005–2023** (190 titik data per indikator)
- **Metode:** Hybrid — mengambil data langsung dari World Bank API (timeout 8 detik) dengan fallback otomatis ke snapshot asli `data/fallback.json` saat offline/terblokir, disertai badge status sumber data di header.

## Penjelasan Visualisasi
1. **Bar Chart — PDB per Kapita Antarnegara ASEAN:** Membandingkan PDB per kapita antar 10 negara ASEAN pada tahun terpilih yang diurutkan menurun sehingga kesenjangan ekonomi antarnegara langsung terlihat jelas.
2. **Line Chart — Tren Harapan Hidup (2005–2023):** Menampilkan perubahan angka harapan hidup saat lahir dari tahun ke tahun per negara terpilih (`spanGaps: false` agar nilai kosong tidak disamarkan).
3. **Pie Chart — Proporsi Populasi Negara ASEAN:** Menunjukkan komposisi dan persentase jumlah penduduk tiap negara terhadap total populasi ASEAN pada tahun terpilih.
4. **Line Chart — Tren Emisi CO2 per Kapita (2005–2023):** Melengkapi analisis pembangunan dengan perspektif keberlanjutan lingkungan melalui perbandingan emisi CO2 per kapita antarnegara.
5. **Bubble Chart — Korelasi PDB vs Harapan Hidup:** Memetakan hubungan PDB per kapita (sumbu X), harapan hidup (sumbu Y), dan ukuran populasi (radius bubble) secara simultan.
6. **Stacked Area Chart — Komposisi Populasi Historis (2005–2023):** Memvisualisasikan akumulasi pertumbuhan penduduk ASEAN lintas tahun dengan palet warna **Tableau 10 Classic** yang konsisten.
7. **BI Workspace & Interaktivitas:** Dilengkapi sidebar navigasi (*Overview*, *Explore* grid 3 kolom, *Favorites ★*, *Recents*, *Data Table + Export CSV*, *Data Sources*), pencarian global, filter tahun & multi-negara, modal tampilan penuh per chart, 4 KPI *count-up*, serta toggle **Mode Gelap / Mode Terang**.

## Teknologi
HTML5, CSS3 (CSS Grid & CSS Variables), JavaScript (Vanilla), Chart.js (`4.4.7` via CDN), GitHub, Vercel

## Cara Menjalankan Lokal
Tanpa build tool dan tanpa `npm install`:
- Jalankan server statis lokal dari folder proyek, misalnya `npx serve .` atau Live Server di VS Code, lalu buka alamat lokal di browser.
- Untuk memperbarui snapshot fallback dari World Bank API (opsional, butuh Node.js 18+):
  ```bash
  node scripts/build-fallback.mjs
  ```

## Link Repository & Deployment
- **GitHub Repository:** https://github.com/baykncr/visdat_worldbank
- **Vercel Live Demo:** https://asean-worldbank-dashboard-bayukunco.vercel.app

## Screenshot
### Desktop
![Desktop](screenshots/desktop.png)

### Mobile
![Mobile](screenshots/mobile.png)

## Author
Bayu Kuncoro Adi, NIM 2311102031, Teknik Informatika, Telkom University Purwokerto
