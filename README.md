# ORBIT — Online Retail Behavior & Insight Tracker

**ORBIT** adalah aplikasi analitik Data Science berbasis web untuk memahami perilaku pembelian pelanggan ritel, mengelompokkan segmen pelanggan secara adaptif, dan mengukur tingkat loyalitas yang dapat dijelaskan secara transparan. Aplikasi ini menggabungkan analisis **RFM (Recency, Frequency, Monetary)**, klasterisasi **Fuzzy C-Means (FCM)**, dan **Fuzzy Inference System (FIS) Mamdani** dalam satu alur kerja interaktif dari pengunggahan data mentah hingga rekomendasi bisnis yang siap diekspor.

---

## 1. Gambaran Umum Proyek

Dalam bisnis ritel modern, data transaksi historis menyimpan pola perilaku pelanggan yang sangat berharga, namun sering kali sulit dimanfaatkan langsung karena ukurannya yang besar, adanya data kotor (*noise*), dan distribusi pengeluaran yang sangat timpang (*skewed*). Pendekatan segmentasi konvensional yang bersifat kaku (*hard clustering*) juga kerap menyederhanakan pelanggan yang sebenarnya berada di area perbatasan antar-segmen.

**ORBIT** hadir sebagai platform antarmuka analitik yang menjembatani pengolahan data transaksi ritel dengan pemodelan *soft computing*. Melalui antarmuka web yang terhubung dengan backend pemrosesan analitik, analis dapat membersihkan data transaksi secara otomatis, mengeksplorasi distribusi statistik pelanggan, menjalankan pemodelan FCM dan Mamdani dengan parameter yang dapat dikonfigurasi, menelusuri profil tiap pelanggan beserta alasan penentuan skornya, serta mengunduh laporan segmentasi.

---

## 2. Tujuan Proyek

- **Mengubah Data Transaksi Menjadi Insight Terstruktur:** Menyediakan alur terpadu dari data transaksi ritel mentah (`.csv`/`.xlsx`) maupun data RFM siap pakai menjadi profil pelanggan bernilai bisnis.
- **Menangkap Nuansa Perilaku Pelanggan Melalui Fuzzy Logic:** Menghindari pengelompokan biner yang kaku dengan memberikan derajat keanggotaan kontinyu (`μ`) di setiap segmen sehingga pelanggan perbatasan (*borderline*) tetap teridentifikasi.
- **Menghadirkan Penilaian Loyalitas yang Dapat Dijelaskan (*Explainable Scoring*):** Menyajikan skor loyalitas `0–100` beserta rincian derajat fuzzifikasi input, aturan Mamdani yang aktif (`α`), dan rekomendasi tindakan yang relevan per pelanggan maupun per segmen.
- **Mendukung Pengambilan Keputusan Berbasis Evaluasi:** Memberikan metrik validitas klasterisasi dan uji konsistensi skor loyalitas agar konfigurasi model dapat dievaluasi secara objektif.

---

## 3. Fitur Utama

- **Workspace & Manajemen Dataset:** Unggah dataset transaksi ritel mentah atau impor tabel RFM yang telah diolah (`.csv`/`.xlsx`) dengan pelacakan progres unggah, riwayat analisis tersimpan, serta **Data Overview** (laporan jumlah baris yang dibuang per tahap pembersihan dan ringkasan transaksi).
- **Exploratory Data Analysis (EDA):** Visualisasi distribusi RFM dalam skala asli (termasuk penanganan *outlier* di atas persentil ke-95) maupun skala terstandardisasi (`log1p` + *z-score*), jumlah *outlier* berbasis IQR, korelasi Spearman antar-fitur RFM, pola penjualan dan order bulanan, serta produk dan negara teratas.
- **Pemodelan Fuzzy C-Means & FIS Mamdani:** Pengaturan interaktif jumlah cluster (`c = 2–8`) dan parameter *fuzzifier* (`m = 1,1–10,0`), kurva konvergensi fungsi objektif, tabel pusat cluster dalam skala RFM asli, grafik fungsi keanggotaan input/output, serta matriks 27 aturan Mamdani beserta jumlah pelanggan yang mengaktifkan tiap aturan.
- **Evaluasi Model Terintegrasi:** Menyajikan lima metrik validitas partisi FCM (`FPC`, `Partition Entropy`, `Xie-Beni Index`, `Silhouette Score`, `Davies-Bouldin Index`), perbandingan variasi jumlah cluster (`c = 2–6` bila disediakan backend), korelasi Spearman skor loyalitas, uji sensitivitas parameter (`±10%`), dan cakupan aturan aktif.
- **Customer Segmentation & Customer Detail:** *Scatter plot* interaktif terstratifikasi (`Monetary ≤ p95`) dengan penanda pusat cluster FCM, tabel pelanggan lengkap dengan pencarian ID, filter segmen/level loyalitas, pengurutan kolom, serta panel *drawer* dan halaman detail per pelanggan.
- **Customer Insights & Rekomendasi Strategis:** Ringkasan komposisi segmen, indikator rata-rata skor loyalitas tiap segmen, agregasi rekomendasi sistem dari backend, dan saran strategis yang disesuaikan dengan karakteristik RFM segmen.
- **Prediksi Pelanggan Baru & Ekspor Laporan:** Prediksi segmen dan skor loyalitas secara real-time untuk input nilai RFM baru pada model yang telah dilatih, serta ekspor laporan analisis terautentikasi dalam format **CSV**, **XLSX**, dan **PDF**.

---

## 4. Metodologi Data Science

### Analisis RFM (Recency, Frequency, Monetary)

Setiap pelanggan dirangkum dari transaksi bersih menjadi tiga indikator perilaku utama:
- **Recency (`R`):** Jarak hari antara tanggal transaksi terakhir pelanggan dengan tanggal referensi dataset (semakin kecil berarti semakin baru berbelanja).
- **Frequency (`F`):** Jumlah transaksi atau invoice unik yang dilakukan pelanggan selama periode pengamatan.
- **Monetary (`M`):** Total nilai belanja pelanggan sepanjang periode pengamatan.

Karena distribusi *Frequency* dan *Monetary* pada data ritel umumnya sangat miring ke kanan (*right-skewed*), ketiga fitur ditransformasikan dengan `ln(1 + x)` (`log1p`) lalu distandardisasi menggunakan *z-score* sebelum masuk ke tahap klasterisasi agar pelanggan bernilai ekstrem tidak mendominasi jarak Euclidean.

### Fuzzy C-Means (FCM)

ORBIT menerapkan algoritma FCM dalam dua peran yang saling melengkapi:
1. **FCM untuk Segmentasi Pelanggan:** Dijalankan pada ruang fitur RFM terstandardisasi menggunakan jumlah cluster pilihan pengguna (`c = 2–8`, bawaan `4`) dan parameter pembobot fuzzy `m` (`1,1–10,0`, bawaan `2,0`). Algoritma ini menghasilkan pusat cluster (yang ditransformasi balik ke skala RFM asli untuk interpretasi bisnis) serta vektor derajat keanggotaan kontinyu `μ` untuk setiap pelanggan (dengan total derajat seluruh segmen bernilai `1`).
2. **FCM untuk Kalibrasi Fungsi Keanggotaan Input:** Secara terpisah menjalankan kalibrasi `3` cluster (atau memakai hasil cluster utama bila `c = 3`), lalu mentransformasi balik ketiga pusatnya ke skala RFM asli sebagai titik referensi himpunan *Rendah*, *Sedang*, dan *Tinggi* bagi sistem inferensi Mamdani.

### Fuzzy Inference System (FIS) Mamdani

Penilaian loyalitas dihitung melalui tahapan inferensi fuzzy berikut:
1. **Fuzzifikasi Input:** Nilai asli `R`, `F`, dan `M` dipetakan ke himpunan *Rendah*, *Sedang*, dan *Tinggi* menggunakan titik kalibrasi hasil FCM.
2. **Evaluasi 27 Aturan Fuzzy (`3 × 3 × 3`):** Setiap kombinasi kondisi *Recency*, *Frequency*, dan *Monetary* dievaluasi dengan operator `min` untuk memperoleh kekuatan aktivasi aturan (`α`).
3. **Agregasi & Defuzzifikasi Centroid:** Seluruh aturan yang aktif digabungkan dengan operator `max`, kemudian didefuzzifikasi menggunakan metode *centroid* pada rentang output `0–100` menjadi skor loyalitas kontinyu beserta lima tingkat loyalitas: *Sangat Rendah* (`0–19,9`), *Rendah* (`20–39,9`), *Sedang* (`40–59,9`), *Tinggi* (`60–79,9`), dan *Sangat Tinggi* (`80–100`).

### Evaluasi Model

Kualitas hasil pemodelan dievaluasi pada dua aspek:
- **Validitas Cluster FCM:** Menggunakan *Fuzzy Partition Coefficient* (`FPC ↑`), *Partition Entropy* (`PE ↓`), *Xie-Beni Index* (`XB ↓`), *Silhouette Score* (`↑`), dan *Davies-Bouldin Index* (`DBI ↓`), dilengkapi pemantauan konvergensi fungsi objektif per iterasi.
- **Konsistensi Skor Mamdani:** Menggunakan korelasi *Spearman* antara skor loyalitas terhadap `R` (diharapkan negatif), `F` (positif), dan `M` (positif), uji sensitivitas perubahan level saat pusat fungsi keanggotaan digeser `±10%`, cakupan aturan aktif (*rule coverage*), dan rentang skor aktual.

---

## 5. Alur Pemrosesan Data

```mermaid
flowchart TD
    A["Input Dataset (CSV / XLSX)"] --> B{"Jenis Input"}
    B -->|"Transaksi Mentah"| C["Pembersihan Data (Null, Batal C, Non-Positif, Duplikat)"]
    C --> D["Agregasi Fitur RFM & Statistik EDA"]
    B -->|"Tabel RFM Olahan"| E["Validasi Kolom & Normalisasi RFM"]
    E --> D
    D --> F["Transformasi log1p + Z-Score"]
    F --> G["FCM Segmentasi (c cluster) & FCM Kalibrasi MF (3 cluster)"]
    G --> H["Fuzzifikasi, 27 Aturan Mamdani & Defuzzifikasi Centroid"]
    H --> I["Evaluasi Validitas FCM & Konsistensi Mamdani"]
    I --> J["Visualisasi Segmentasi, Customer Detail, Insights, Prediksi & Ekspor"]
```

---

## 6. Arsitektur Sistem

ORBIT dibangun sebagai *Single-Page Application* (SPA) React yang terpisah dari layanan API pemrosesan data dan model. Seluruh komunikasi HTTP menuju backend melewati lapisan klien API terpusat dengan token JWT dan adaptor pemetaan data agar tampilan UI terisolasi dari format JSON mentah backend.

```mermaid
flowchart LR
    subgraph Client ["Browser (ORBIT Frontend SPA)"]
        Pages["Halaman UI & Grafik (React Router)"]
        Context["AuthContext & AnalysisContext"]
        Endpoints["Katalog Endpoint (endpoints.js) & Adapters (adapters.js)"]
        ApiClient["HTTP Client (api.js: Bearer JWT, XHR Progress, 401 Guard)"]
        Pages --> Context
        Context --> Endpoints
        Pages --> Endpoints
        Endpoints --> ApiClient
    end

    subgraph Server ["Backend Layanan Analitik (Terpisah)"]
        FastAPI["FastAPI REST API (/api/v1)"]
        Engine["Preprocessing, EDA, FCM & FIS Mamdani"]
        DB[("PostgreSQL Database")]
        FastAPI --> Engine
        FastAPI --> DB
        Engine --> DB
    end

    ApiClient <-->|"HTTP / JSON & Blob (CSV/XLSX/PDF)"| FastAPI
```

---

## 7. Stack Teknologi

| Lapisan | Teknologi & Versi (`package.json`) | Peran dalam Aplikasi |
| :--- | :--- | :--- |
| **UI Library** | `react` (`^19.3.1`), `react-dom` (`^19.3.1`) | Pembangunan antarmuka komponen dan manajemen state |
| **Routing** | `react-router-dom` (`^7.18.5`) | Navigasi SPA, query parameter segmen/pelanggan, dan proteksi rute |
| **Build Tool** | `vite` (`^8.3.6`), `@vitejs/plugin-react` (`^6.1.2`) | Server pengembangan cepat dan *bundling* produksi ke `dist/` |
| **Styling** | `tailwindcss` (`^4.3.5`), `@tailwindcss/vite` (`^4.3.5`) | Tata letak responsif, sistem warna, dan tipografi |
| **Visualisasi & Ikon** | SVG kustom & `lucide-react` (`^1.72.0`) | Grafik histogram, *scatter plot*, kurva konvergensi, MF, dan ikon UI |
| **Code Quality** | `eslint` (`^10.14.0`) | Pemeriksaan konsistensi sintaks dan *React hooks rules* |
| **Backend Terkait** | FastAPI + PostgreSQL *(layanan eksternal)* | Penyimpanan analisis, autentikasi JWT, komputasi FCM/Mamdani, dan ekspor |

---

## 8. Struktur Proyek

```text
├── .env.example                      # Contoh variabel lingkungan untuk pengembangan lokal
├── index.html                        # Entry HTML dan konfigurasi font aplikasi
├── package.json                      # Dependensi proyek dan skrip npm
├── vercel.json                       # Aturan rewrite SPA untuk routing klien
├── vite.config.js                    # Konfigurasi Vite dan plugin Tailwind CSS
└── src/
    ├── App.jsx                       # Konfigurasi rute publik, Analyst, dan Admin
    ├── main.jsx                      # Titik masuk aplikasi React
    ├── index.css                     # Token tema, font, dan utilitas styling global
    ├── assets/                       # Aset logo aplikasi
    ├── context/
    │   ├── AuthContext.jsx           # Manajemen sesi autentikasi, token, dan auto-logout
    │   ├── AnalysisContext.jsx       # State analisis terpusat, eksekusi model, dan ekspor
    │   ├── useAuth.js                # Hook akses AuthContext
    │   └── useAnalysis.js            # Hook akses AnalysisContext
    ├── lib/
    │   ├── api.js                    # Klien HTTP fetch/XHR dengan injeksi Bearer token
    │   ├── endpoints.js              # Definisi pemanggilan seluruh endpoint backend /api/v1
    │   ├── adapters.js               # Transformasi respons JSON backend ke model tampilan UI
    │   ├── auth.js                   # Helper persistensi sesi lokal dan manajemen user
    │   ├── format.js                 # Formatter angka/mata uang/tanggal serta konstanta tampilan
    │   └── insights.js               # Agregasi rekomendasi backend dan ringkasan strategi segmen
    ├── components/
    │   ├── analysis/                 # CustomerDetailDrawer & CustomerDetailContent
    │   ├── auth/RouteGuards.jsx      # Pembatas rute berbasis status login dan peran
    │   ├── charts/OrbitCharts.jsx    # Komponen SVG Histogram, LineTrend, LinearMF, ScatterPlot
    │   ├── feedback/LoadingState.jsx # Spinner, LoadingCard, ErrorCard, FullPageLoader
    │   ├── layout/                   # DashboardLayout, Sidebar, Topbar
    │   └── ui/                       # Komponen dasar (Badge, Button, Card, EmptyState, Tabs, dll.)
    └── pages/
        ├── LoginPage.jsx             # Halaman masuk dan pendaftaran akun Analyst
        ├── AdminUserManagementPage.jsx # Panel kelola pengguna untuk Admin
        ├── HomePage.jsx              # Beranda ringkasan workspace dan analisis terbaru
        ├── UploadPage.jsx            # Unggah dataset transaksi mentah atau impor tabel RFM
        ├── HistoryPage.jsx           # Riwayat seluruh analisis dengan pencarian dan filter status
        ├── DataOverviewPage.jsx      # Ringkasan kualitas data, pembersihan, dan metrik transaksi
        ├── EdaPage.jsx               # Eksplorasi distribusi RFM, korelasi, dan tren bulanan
        ├── FuzzyModelPage.jsx        # Konfigurasi parameter, eksekusi model, MF, aturan, evaluasi
        ├── CustomerAnalysisPage.jsx  # Customer Segmentation (scatter plot, distribusi, tabel)
        ├── CustomerDetailPage.jsx    # Tampilan lengkap penjelasan FCM & Mamdani satu pelanggan
        ├── CustomerInsightsPage.jsx  # Strategi tiap segmen, rekomendasi sistem, dan ekspor laporan
        └── CustomerPredictionPage.jsx # Prediksi segmen & skor loyalitas pelanggan baru
```

---

## 9. Memulai Secara Lokal

### Prasyarat

- **Node.js 24 LTS** atau **Node.js seri 22 (minimal 22.13)** beserta `npm` (mengikuti persyaratan Vite 8 dan ESLint 10).
- Layanan **Backend FastAPI ORBIT + PostgreSQL** sudah berjalan dan mengizinkan origin frontend (`http://localhost:5173`) pada pengaturan CORS.

### Instalasi

```powershell
git clone <url-repositori-frontend>
cd orbit-project
npm install
```

### Konfigurasi Environment

Salin file contoh environment ke `.env.local` jika belum tersedia (agar konfigurasi lokal yang sudah ada tidak tertimpa):

**Windows PowerShell:**
```powershell
if (-not (Test-Path .env.local)) { Copy-Item .env.example .env.local }
```

**macOS / Linux (Bash):**
```bash
[ -f .env.local ] || cp .env.example .env.local
```

Pastikan isi `.env.local` mengarah ke URL backend API yang aktif (akhiran `/api/v1` tanpa garis miring di akhir):

```env
VITE_API_BASE_URL=http://127.0.0.1:8000/api/v1
```

> **Catatan:** Jangan menyimpan kredensial database, kata sandi, atau kunci rahasia di variabel berawalan `VITE_*` karena variabel tersebut ditanam ke dalam kode sisi klien saat build.

### Menjalankan Aplikasi Secara Lokal

```powershell
npm run dev
```

Buka `http://localhost:5173` di browser. Perintah npm lain yang tersedia:

| Perintah | Kegunaan |
| :--- | :--- |
| `npm run dev` | Menjalankan server development Vite dengan *hot reload* |
| `npm run build` | Membangun aset produksi ke direktori `dist/` |
| `npm run lint` | Menjalankan pemeriksaan kode statis dengan ESLint |
| `npm run preview` | Menjalankan pratinjau lokal dari hasil build `dist/` |

---

## 10. Cara Penggunaan

1. **Login:** Masuk melalui halaman `/login` dengan akun yang terdaftar, atau buat akun baru berperan **Analyst** melalui tab **Daftar**.
2. **Upload Dataset:** Buka menu **Upload Dataset**, pilih jenis input (**Transaksi Mentah** berkolom `InvoiceNo`, `CustomerID`, `InvoiceDate`, `Quantity`, `UnitPrice` atau **Impor RFM Olahan** berkolom `CustomerID`, `Recency`, `Frequency`, `Monetary`), lalu unggah file `.csv` atau `.xlsx`. Batas validasi ukuran di antarmuka saat ini adalah 60 MB, sementara batas efektif penerimaan file bergantung pada konfigurasi `MAX_UPLOAD_MB` di backend.
3. **Eksplorasi Data:** Setelah unggahan selesai, periksa **Data Overview** untuk melihat jumlah baris bersih dan ringkasan pembersihan, lalu buka **EDA** untuk menganalisis histogram RFM skala asli maupun terstandardisasi, jumlah *outlier* IQR, serta korelasi Spearman.
4. **Konfigurasi dan Eksekusi Model:** Masuk ke **Fuzzy Model**, buka tab **FCM**, atur jumlah cluster (`c = 2–8`) dan parameter *fuzzifier* (`m = 1,1–10,0`), lalu klik **Jalankan Model**. Setelah selesai, tinjau kurva konvergensi, pusat cluster, grafik fungsi keanggotaan dan matriks 27 aturan pada tab **Mamdani**, serta metrik evaluasi pada tab **Evaluation**.
5. **Eksplorasi Segmentasi & Detail Pelanggan:** Buka **Customer Segmentation** untuk menelusuri *scatter plot* cluster, mencari `Customer ID`, menyaring segmen/level loyalitas, dan mengurutkan tabel pelanggan. Klik salah satu baris atau titik pelanggan untuk membuka *drawer* detail, lalu klik **Buka Halaman Penuh** untuk melihat rincian derajat keanggotaan FCM, fuzzifikasi input, aturan aktif (`α`), peringatan pelanggan perbatasan, dan rekomendasi.
6. **Customer Insights:** Buka **Customer Insights** untuk melihat ringkasan strategis keseluruhan, rata-rata skor loyalitas tiap segmen, rekomendasi sistem yang diagregasi dari backend, dan saran tindak lanjut bisnis.
7. **Prediksi Pelanggan:** Masuk ke **Customer Prediction**, pilih salah satu model terlatih yang tersedia, masukkan nilai `Recency` (bilangan bulat `≥ 0`), `Frequency` (bilangan bulat `≥ 1`), dan `Monetary` (`≥ 0`), lalu jalankan prediksi untuk melihat hasil segmentasi dan penjelasan aturan aktifnya.
8. **Ekspor Hasil Analisis:** Gunakan tombol **Export CSV / XLSX / PDF** pada **Customer Segmentation** maupun menu **Export Report** pada **Customer Insights** untuk mengunduh laporan analisis lengkap secara terautentikasi.

---

## 11. Peran Pengguna

ORBIT memisahkan hak akses antarmuka menjadi dua peran utama:

| Peran | Akses Halaman | Tanggung Jawab Utama |
| :--- | :--- | :--- |
| **Admin** | `/admin/users` | Mengelola akun pengguna (membuat akun baru, mengubah peran, mengaktifkan/menonaktifkan akun, mereset kata sandi, dan menghapus akun selain akun sendiri). |
| **Analyst** | `/`, `/upload`, `/history`, `/analysis/*` | Mengunggah dan mengelola dataset analisis, melakukan eksplorasi data (Overview & EDA), menjalankan model FCM & Mamdani, menganalisis segmentasi serta insight pelanggan, melakukan prediksi, dan mengekspor laporan. |

---

## 12. Keterbatasan yang Diketahui

- **Batch Prediction Belum Tersedia:** Fitur **Batch Upload** pada halaman **Customer Prediction** saat ini dinonaktifkan dan ditampilkan sebagai belum tersedia karena endpoint backend `POST /api/v1/analyses/{analysis_id}/predict-batch` belum tersedia pada kontrak API backend yang berjalan saat ini (`v0.2.0`). Prediksi tunggal (`POST /analyses/{id}/predict`) tetap tersedia.
- **Ketersediaan Kurva Konvergensi & Tabel Cluster Sweep:** Tampilan grafik kurva konvergensi fungsi objektif serta tabel perbandingan validitas cluster (`c = 2–6`) bergantung pada ketersediaan field `objective_history` dan `sweep` dari endpoint `/evaluation` pada backend; bila backend tidak mengirimkannya, antarmuka akan menampilkan keterangan bahwa data tersebut belum tersedia.
- **Ketergantungan Backend untuk Operasi Online:** Seluruh proses autentikasi, penyimpanan analisis, pemodelan FCM/Mamdani, dan pengunduhan ekspor memerlukan koneksi aktif ke layanan backend ORBIT melalui konfigurasi `VITE_API_BASE_URL` dan pengaturan CORS yang sesuai.
