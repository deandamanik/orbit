/**
 * Centralized mock analysis datasets and formatting helpers for frontend development.
 * Serves as the single source of truth across workspace and analytics pages until
 * replaced by backend API responses.
 */

export function buildDefaultAnalyses() {
  return [
    {
      id: 'ana_uci_01',
      name: 'Analisis Online Retail UCI',
      filename: 'Online_Retail_UCI.xlsx',
      inputType: 'raw',
      uploadDate: '28 Nov 2026',
      period: '01 Des 2010 – 09 Des 2011',
      referenceDate: '10 Des 2011',
      rawRows: 541909,
      cleanRows: 392692,
      removedRows: 149217,
      cleaningDetail: {
        missingCustomerId: 135080,
        cancellations: 8905,
        nonPositiveQtyPrice: 1212,
        duplicates: 4020,
      },
      uniqueInvoices: 18532,
      customerCount: 4338,
      totalMonetary: 8911408,
      currency: 'GBP',
      datasetStatus: 'ready',
      modelStatus: 'completed',
      config: { c: 4, mfClusters: 3, m: 2.0, seed: 42, eps: '1e-5', maxIter: 300 },
      rfmStats: {
        recency: { min: 1, q1: 18, median: 51, mean: 92.5, q3: 142, max: 374, outliers: 0, unit: 'hari' },
        frequency: { min: 1, q1: 1, median: 2, mean: 4.27, q3: 5, max: 209, outliers: 285, unit: 'invoice unik' },
        monetary: { min: 3.75, q1: 307, median: 674.45, mean: 2054.27, q3: 1661, max: 280206, outliers: 425, unit: 'GBP (£)' },
      },
      edaBins: {
        raw: {
          r: { labels: ['0–30', '31–75', '76–150', '151–250', '251+'], data: [1420, 1080, 890, 560, 388] },
          f: { labels: ['1', '2–3', '4–7', '8–15', '16+'], data: [1490, 1340, 820, 460, 228] },
          m: { labels: ['<£300', '£300–1k', '£1k–3k', '£3k–10k', '>£10k'], data: [1080, 1520, 1110, 480, 148] },
        },
        scaled: {
          r: { labels: ['-2σ', '-1σ', '0σ', '+1σ', '+2σ'], data: [420, 1020, 1490, 990, 418] },
          f: { labels: ['-2σ', '-1σ', '0σ', '+1σ', '+2σ'], data: [510, 1180, 1390, 890, 368] },
          m: { labels: ['-2σ', '-1σ', '0σ', '+1σ', '+2σ'], data: [390, 1060, 1540, 960, 388] },
        },
      },
      correlations: { rf: -0.26, rm: -0.21, fm: 0.55 },
      monthlyPattern: [
        { m: 'Jan', v: 475 },
        { m: 'Feb', v: 436 },
        { m: 'Mar', v: 580 },
        { m: 'Apr', v: 426 },
        { m: 'Mei', v: 648 },
        { m: 'Jun', v: 608 },
        { m: 'Jul', v: 574 },
        { m: 'Agu', v: 616 },
        { m: 'Sep', v: 931 },
        { m: 'Okt', v: 974 },
        { m: 'Nov', v: 1132 },
        { m: 'Des', v: 518 },
      ],
      mfPeaks: { recency: [18, 110, 270], frequency: [2, 14, 65], monetary: [450, 3200, 14500] },
      mfDomains: { recency: [0, 374], frequency: [1, 209], monetary: [0, 25000] },
      clusters: [
        {
          code: 'C1',
          segment: 'High Value',
          count: 694,
          center: { recency: 12, frequency: 14.8, monetary: 6840 },
          avgScore: 84.6,
          interpretation: 'Pelanggan aktif dengan frekuensi tinggi dan total belanja terbesar.',
          strategy: 'Pertahankan keterlibatan dengan program loyalitas prioritas dan penawaran katalog awal.',
        },
        {
          code: 'C2',
          segment: 'Loyal',
          count: 1475,
          center: { recency: 34, frequency: 5.6, monetary: 1920 },
          avgScore: 71.4,
          interpretation: 'Pelanggan konsisten bertransaksi dengan nilai belanja menengah ke atas.',
          strategy: 'Terapkan rekomendasi produk komplementer dan pengingat pembelian ulang berkala.',
        },
        {
          code: 'C3',
          segment: 'Occasional',
          count: 1258,
          center: { recency: 112, frequency: 2.1, monetary: 610 },
          avgScore: 49.8,
          interpretation: 'Pelanggan yang berbelanja sesekali dengan jeda antar-transaksi cukup panjang.',
          strategy: 'Dorong transaksi ulang dengan paket bundling pada periode musiman.',
        },
        {
          code: 'C4',
          segment: 'At-Risk',
          count: 911,
          center: { recency: 268, frequency: 1.2, monetary: 290 },
          avgScore: 24.5,
          interpretation: 'Pelanggan yang sudah lama tidak bertransaksi dengan frekuensi sangat rendah.',
          strategy: 'Pisahkan penanganan: pendekatan personal untuk nilai belanja besar dan kampanye reaktivasi ringan untuk nilai kecil.',
        },
      ],
      loyaltyDist: [
        { level: 'Sangat Tinggi', range: '80 – 100', count: 668 },
        { level: 'Tinggi', range: '60 – 79,9', count: 1340 },
        { level: 'Sedang', range: '40 – 59,9', count: 1210 },
        { level: 'Rendah', range: '20 – 39,9', count: 740 },
        { level: 'Sangat Rendah', range: '0 – 19,9', count: 380 },
      ],
      evaluation: {
        fpc: 0.742,
        pe: 0.418,
        xieBeni: 0.184,
        silhouette: 0.492,
        dbi: 0.781,
        iterations: 38,
        convergenceLabels: ['1', '5', '10', '15', '20', '25', '30', '35', '38'],
        convergence: [4820, 3190, 2210, 1740, 1520, 1445, 1422, 1418, 1417],
        sweep: [
          { c: 2, fpc: 0.812, pe: 0.312, xb: 0.152, sil: 0.534, dbi: 0.692 },
          { c: 3, fpc: 0.774, pe: 0.378, xb: 0.169, sil: 0.511, dbi: 0.734 },
          { c: 4, fpc: 0.742, pe: 0.418, xb: 0.184, sil: 0.492, dbi: 0.781 },
          { c: 5, fpc: 0.695, pe: 0.489, xb: 0.221, sil: 0.446, dbi: 0.865 },
        ],
        mamdani: {
          spearmanR: -0.74,
          spearmanF: 0.81,
          spearmanM: 0.79,
          sensitivityShiftPct: 4.2,
          ruleCoveragePct: 100,
          minScore: 11.4,
          maxScore: 96.2,
        },
      },
      customers: [
        {
          id: '12346',
          recency: 326,
          frequency: 1,
          monetary: 77184,
          mu: [0.30, 0.06, 0.18, 0.46],
          score: 38,
          rec: 'Nilai transaksi sangat tinggi namun hanya bertransaksi sekali dan lama tidak kembali. Prioritaskan penawaran reaktivasi personal.',
        },
        {
          id: '14646',
          recency: 2,
          frequency: 74,
          monetary: 280206,
          mu: [0.89, 0.08, 0.02, 0.01],
          score: 94,
          rec: 'Pertahankan dengan program VIP, prioritas ketersediaan stok, dan layanan akun khusus.',
        },
        {
          id: '17850',
          recency: 302,
          frequency: 34,
          monetary: 5391,
          mu: [0.14, 0.32, 0.41, 0.13],
          score: 52,
          rec: 'Pernah sangat aktif namun mulai pasif. Kirim penawaran bundling berbasis katalog produk favorit.',
        },
        {
          id: '14911',
          recency: 1,
          frequency: 201,
          monetary: 143825,
          mu: [0.91, 0.07, 0.01, 0.01],
          score: 96,
          rec: 'Tawarkan kontrak grosir berjenjang dan program retensi tahunan.',
        },
        {
          id: '13089',
          recency: 3,
          frequency: 97,
          monetary: 58826,
          mu: [0.38, 0.51, 0.08, 0.03],
          score: 86,
          rec: 'Memiliki keanggotaan cukup kuat pada C1 High Value. Arahkan penawaran cross-sell produk bernilai tinggi.',
        },
        {
          id: '16029',
          recency: 39,
          frequency: 63,
          monetary: 81025,
          mu: [0.42, 0.44, 0.10, 0.04],
          score: 74,
          rec: 'Berada di area transisi C1 dan C2. Jaga frekuensi transaksi dengan insentif pengiriman bersyarat.',
        },
        {
          id: '15311',
          recency: 1,
          frequency: 91,
          monetary: 60768,
          mu: [0.31, 0.58, 0.08, 0.03],
          score: 84,
          rec: 'Pertahankan ritme pembelian rutin dengan pengingat restock berkala dan poin loyalitas.',
        },
        {
          id: '12748',
          recency: 1,
          frequency: 209,
          monetary: 33720,
          mu: [0.22, 0.69, 0.07, 0.02],
          score: 88,
          rec: 'Frekuensi tertinggi pada sampel dataset. Libatkan pada program referral pelanggan setia.',
        },
        {
          id: '18102',
          recency: 245,
          frequency: 2,
          monetary: 412,
          mu: [0.02, 0.05, 0.19, 0.74],
          score: 18,
          rec: 'Sertakan pada kampanye reaktivasi otomatis berbiaya rendah dengan kupon pembuka.',
        },
        {
          id: '15061',
          recency: 118,
          frequency: 3,
          monetary: 890,
          mu: [0.05, 0.18, 0.62, 0.15],
          score: 45,
          rec: 'Berikan penawaran pengingat berkala untuk mendorong pembelian ulang kuartal berikutnya.',
        },
      ],
    },
    {
      id: 'ana_q3_02',
      name: 'Analisis Transaksi Kuartal 3',
      filename: 'Retail_Q3_Sample.csv',
      inputType: 'raw',
      uploadDate: '19 Nov 2026',
      period: '01 Jul 2026 – 30 Sep 2026',
      referenceDate: '01 Okt 2026',
      rawRows: 142310,
      cleanRows: 108450,
      removedRows: 33860,
      cleaningDetail: {
        missingCustomerId: 28100,
        cancellations: 3240,
        nonPositiveQtyPrice: 820,
        duplicates: 1700,
      },
      uniqueInvoices: 6210,
      customerCount: 1842,
      totalMonetary: 2415800,
      currency: 'GBP',
      datasetStatus: 'ready',
      modelStatus: 'not_run',
      config: { c: 4, mfClusters: 3, m: 2.0, seed: 42, eps: '1e-5', maxIter: 300 },
      rfmStats: {
        recency: { min: 1, q1: 14, median: 38, mean: 43.2, q3: 68, max: 92, outliers: 0, unit: 'hari' },
        frequency: { min: 1, q1: 1, median: 2, mean: 3.37, q3: 4, max: 48, outliers: 94, unit: 'invoice unik' },
        monetary: { min: 8.5, q1: 240, median: 590, mean: 1311.5, q3: 1420, max: 64200, outliers: 118, unit: 'GBP (£)' },
      },
      edaBins: {
        raw: {
          r: { labels: ['0–20', '21–40', '41–60', '61–80', '81+'], data: [520, 490, 410, 260, 162] },
          f: { labels: ['1', '2–3', '4–6', '7–12', '13+'], data: [640, 560, 350, 202, 90] },
          m: { labels: ['<£250', '£250–750', '£750–2k', '£2k–6k', '>£6k'], data: [480, 650, 430, 202, 80] },
        },
        scaled: {
          r: { labels: ['-2σ', '-1σ', '0σ', '+1σ', '+2σ'], data: [180, 440, 632, 410, 180] },
          f: { labels: ['-2σ', '-1σ', '0σ', '+1σ', '+2σ'], data: [210, 490, 602, 380, 160] },
          m: { labels: ['-2σ', '-1σ', '0σ', '+1σ', '+2σ'], data: [170, 460, 642, 400, 170] },
        },
      },
      correlations: { rf: -0.22, rm: -0.19, fm: 0.51 },
      monthlyPattern: [
        { m: 'Jul', v: 740 },
        { m: 'Agu', v: 810 },
        { m: 'Sep', v: 865 },
      ],
      mfPeaks: null,
      mfDomains: { recency: [0, 92], frequency: [1, 48], monetary: [0, 12000] },
      clusters: null,
      loyaltyDist: null,
      evaluation: null,
      customers: [],
    },
    {
      id: 'ana_rfm_03',
      name: 'Impor RFM Olahan 2025',
      filename: 'RFM_Processed_2025.csv',
      inputType: 'rfm',
      uploadDate: '04 Nov 2026',
      period: 'Tidak tersedia (impor RFM)',
      referenceDate: 'Sesuai file RFM',
      rawRows: null,
      cleanRows: null,
      removedRows: null,
      cleaningDetail: null,
      uniqueInvoices: null,
      customerCount: 3120,
      totalMonetary: 5124900,
      currency: 'GBP',
      datasetStatus: 'ready',
      modelStatus: 'completed',
      config: { c: 3, mfClusters: 3, m: 2.0, seed: 42, eps: '1e-5', maxIter: 300 },
      rfmStats: {
        recency: { min: 1, q1: 22, median: 64, mean: 88.4, q3: 138, max: 360, outliers: 0, unit: 'hari' },
        frequency: { min: 1, q1: 1, median: 3, mean: 4.8, q3: 6, max: 140, outliers: 190, unit: 'invoice unik' },
        monetary: { min: 12, q1: 350, median: 810, mean: 1642.6, q3: 1890, max: 112400, outliers: 240, unit: 'GBP (£)' },
      },
      edaBins: {
        raw: {
          r: { labels: ['0–30', '31–75', '76–150', '151–250', '251+'], data: [980, 760, 640, 430, 310] },
          f: { labels: ['1', '2–3', '4–7', '8–15', '16+'], data: [1010, 940, 620, 360, 190] },
          m: { labels: ['<£350', '£350–1k', '£1k–3k', '£3k–10k', '>£10k'], data: [760, 1080, 790, 370, 120] },
        },
        scaled: {
          r: { labels: ['-2σ', '-1σ', '0σ', '+1σ', '+2σ'], data: [310, 740, 1060, 710, 300] },
          f: { labels: ['-2σ', '-1σ', '0σ', '+1σ', '+2σ'], data: [340, 810, 1020, 670, 280] },
          m: { labels: ['-2σ', '-1σ', '0σ', '+1σ', '+2σ'], data: [290, 760, 1090, 690, 290] },
        },
      },
      correlations: { rf: -0.29, rm: -0.24, fm: 0.58 },
      monthlyPattern: null,
      mfPeaks: { recency: [20, 105, 255], frequency: [2, 12, 52], monetary: [420, 2800, 11500] },
      mfDomains: { recency: [0, 360], frequency: [1, 140], monetary: [0, 18000] },
      clusters: [
        {
          code: 'C1',
          segment: 'High Value',
          count: 780,
          center: { recency: 18, frequency: 12.4, monetary: 4820 },
          avgScore: 81.2,
          interpretation: 'Kelompok pelanggan bernilai tinggi dengan intensitas transaksi paling kuat.',
          strategy: 'Pertahankan kepuasan melalui layanan prioritas dan program retensi jangka panjang.',
        },
        {
          code: 'C2',
          segment: 'Mid-Tier Active',
          count: 1404,
          center: { recency: 72, frequency: 3.8, monetary: 1180 },
          avgScore: 56.5,
          interpretation: 'Pelanggan menengah yang stabil dan memiliki peluang peningkatan frekuensi.',
          strategy: 'Dorong transaksi ulang melalui paket bundling dan penawaran kategori relevan.',
        },
        {
          code: 'C3',
          segment: 'Low Engagement',
          count: 936,
          center: { recency: 238, frequency: 1.3, monetary: 340 },
          avgScore: 26.8,
          interpretation: 'Pelanggan dengan jarak transaksi panjang dan keterlibatan rendah.',
          strategy: 'Jalankan kampanye reaktivasi bertahap yang sesuai dengan kapasitas anggaran.',
        },
      ],
      loyaltyDist: [
        { level: 'Sangat Tinggi', range: '80 – 100', count: 468 },
        { level: 'Tinggi', range: '60 – 79,9', count: 936 },
        { level: 'Sedang', range: '40 – 59,9', count: 842 },
        { level: 'Rendah', range: '20 – 39,9', count: 562 },
        { level: 'Sangat Rendah', range: '0 – 19,9', count: 312 },
      ],
      evaluation: {
        fpc: 0.774,
        pe: 0.378,
        xieBeni: 0.169,
        silhouette: 0.511,
        dbi: 0.734,
        iterations: 31,
        convergenceLabels: ['1', '5', '10', '15', '20', '25', '30', '31'],
        convergence: [3650, 2410, 1680, 1320, 1180, 1135, 1122, 1120],
        sweep: [
          { c: 2, fpc: 0.820, pe: 0.298, xb: 0.148, sil: 0.541, dbi: 0.680 },
          { c: 3, fpc: 0.774, pe: 0.378, xb: 0.169, sil: 0.511, dbi: 0.734 },
          { c: 4, fpc: 0.728, pe: 0.435, xb: 0.198, sil: 0.470, dbi: 0.802 },
        ],
        mamdani: {
          spearmanR: -0.76,
          spearmanF: 0.83,
          spearmanM: 0.80,
          sensitivityShiftPct: 3.8,
          ruleCoveragePct: 100,
          minScore: 12.1,
          maxScore: 94.6,
        },
      },
      customers: [
        {
          id: '20411',
          recency: 10,
          frequency: 28,
          monetary: 16400,
          mu: [0.82, 0.15, 0.03],
          score: 91,
          rec: 'Pertahankan keterlibatan dengan layanan VIP dan penawaran katalog eksklusif.',
        },
        {
          id: '20892',
          recency: 88,
          frequency: 4,
          monetary: 1350,
          mu: [0.16, 0.68, 0.16],
          score: 54,
          rec: 'Dorong frekuensi transaksi melalui pengingat berkala dan penawaran bundling.',
        },
        {
          id: '21105',
          recency: 262,
          frequency: 1,
          monetary: 290,
          mu: [0.03, 0.14, 0.83],
          score: 19,
          rec: 'Sertakan pada program reaktivasi otomatis berbiaya rendah.',
        },
        {
          id: '21440',
          recency: 195,
          frequency: 2,
          monetary: 9800,
          mu: [0.39, 0.19, 0.42],
          score: 42,
          rec: 'Nilai belanja besar namun lama tidak kembali. Tindak lanjuti dengan penawaran reaktivasi personal.',
        },
      ],
    },
  ];
}

export function modelStatusLabel(status) {
  if (status === 'completed') return 'Selesai';
  if (status === 'running') return 'Sedang diproses';
  if (status === 'failed') return 'Gagal';
  return 'Belum dijalankan';
}

export function stripFileExtension(filename = '') {
  return filename.replace(/\.(csv|xlsx|xls)$/i, '');
}

export function formatAnalysisTitle(analysis) {
  if (!analysis) return '';
  return analysis.name || stripFileExtension(analysis.filename);
}

export function formatNumber(value) {
  if (value === null || value === undefined) return '—';
  return Number(value).toLocaleString('id-ID');
}

export function formatDecimal(value, decimals = 2) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '—';
  return Number(value).toFixed(decimals).replace('.', ',');
}

export function formatGBP(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '—';
  return `£${Number(value).toLocaleString('id-ID', { maximumFractionDigits: 2 })}`;
}

export const CLUSTER_PALETTE = ['#3155E7', '#0D9488', '#8B5CF6', '#F58A42', '#64748B'];

export function getClusterColor(index) {
  return CLUSTER_PALETTE[index % CLUSTER_PALETTE.length];
}

export const LEVEL_STYLES = {
  'Sangat Tinggi': { badge: 'text-[#0F766E] bg-teal-50 border-teal-200/70', badgeVariant: 'very-high', bar: '#0F766E' },
  Tinggi: { badge: 'text-[#3155E7] bg-[#EEF1FF] border-cobalt-border', badgeVariant: 'high', bar: '#3155E7' },
  Sedang: { badge: 'text-[#A16207] bg-yellow-50 border-yellow-200/80', badgeVariant: 'medium', bar: '#EAB308' },
  Rendah: { badge: 'text-[#C9621C] bg-[#FFF2E7] border-[#FDD7B8]', badgeVariant: 'low', bar: '#F58A42' },
  'Sangat Rendah': { badge: 'text-[#DC2626] bg-red-50 border-red-200/80', badgeVariant: 'very-low', bar: '#DC2626' },
};

export function scoreToLevel(score) {
  if (score >= 80) return 'Sangat Tinggi';
  if (score >= 60) return 'Tinggi';
  if (score >= 40) return 'Sedang';
  if (score >= 20) return 'Rendah';
  return 'Sangat Rendah';
}

export function mamdaniConsequent(recLabel, freqLabel, monLabel) {
  const rGood = recLabel === 'Rendah' ? 2 : recLabel === 'Sedang' ? 1 : 0;
  const fGood = freqLabel === 'Tinggi' ? 2 : freqLabel === 'Sedang' ? 1 : 0;
  const mGood = monLabel === 'Tinggi' ? 2 : monLabel === 'Sedang' ? 1 : 0;
  const sum = rGood + fGood + mGood;
  if (sum === 6) return 'Sangat Tinggi';
  if (sum >= 4) return 'Tinggi';
  if (sum === 3) return 'Sedang';
  if (sum >= 1) return 'Rendah';
  return 'Sangat Rendah';
}

export function evalThreeMF(x, peaks) {
  if (!Array.isArray(peaks) || peaks.length < 3) {
    return { Rendah: 0, Sedang: 0, Tinggi: 0 };
  }
  const [pLow, pMid, pHigh] = peaks;
  const low = x <= pLow ? 1 : x >= pMid ? 0 : (pMid - x) / (pMid - pLow);
  const mid =
    x <= pLow || x >= pHigh
      ? 0
      : x <= pMid
      ? (x - pLow) / (pMid - pLow)
      : (pHigh - x) / (pHigh - pMid);
  const high = x <= pMid ? 0 : x >= pHigh ? 1 : (x - pMid) / (pHigh - pMid);
  return {
    Rendah: Math.max(0, Math.min(1, low)),
    Sedang: Math.max(0, Math.min(1, mid)),
    Tinggi: Math.max(0, Math.min(1, high)),
  };
}

export function dominantTerm(mfObj) {
  return Object.entries(mfObj).sort((a, b) => b[1] - a[1])[0][0];
}

export function deriveRuleIllustration(customer, mfPeaks) {
  if (!mfPeaks || !customer) return null;
  const rTerm = dominantTerm(evalThreeMF(customer.recency, mfPeaks.recency));
  const fTerm = dominantTerm(evalThreeMF(customer.frequency, mfPeaks.frequency));
  const mTerm = dominantTerm(evalThreeMF(customer.monetary, mfPeaks.monetary));
  const cons = mamdaniConsequent(rTerm, fTerm, mTerm);
  return {
    rTerm,
    fTerm,
    mTerm,
    cons,
    text: `IF Recency = ${rTerm} AND Frequency = ${fTerm} AND Monetary = ${mTerm} → THEN Loyalitas = ${cons}`,
  };
}

export function exportSampleCsv(analysis) {
  if (!analysis || !analysis.customers?.length || !analysis.clusters?.length) return 0;
  const header =
    'CustomerID,Recency_Days,Frequency_Invoices,Monetary_GBP,DominantCluster,Segment,MamdaniScore,MamdaniLevel';
  const lines = analysis.customers.map((c) => {
    const idx = c.mu.indexOf(Math.max(...c.mu));
    const cl = analysis.clusters[idx] || analysis.clusters[0];
    return [
      c.id,
      c.recency,
      c.frequency,
      c.monetary,
      cl.code,
      cl.segment,
      c.score,
      scoreToLevel(c.score),
    ].join(',');
  });
  const blob = new Blob([[header, ...lines].join('\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `sample_${analysis.id}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  return analysis.customers.length;
}

export function getAnalysisTargetRoute(analysis) {
  return analysis?.modelStatus === 'completed'
    ? '/analysis/customers'
    : '/analysis/overview';
}

export function getAnalysisActionLabel(analysis) {
  return analysis?.modelStatus === 'completed'
    ? 'Lanjutkan ke Segmentasi'
    : 'Lanjutkan ke Data Overview';
}

export const MAX_UPLOAD_SIZE_MB = 60;
export const MAX_UPLOAD_SIZE_BYTES = MAX_UPLOAD_SIZE_MB * 1024 * 1024;
export const ALLOWED_UPLOAD_EXTENSIONS = ['.csv', '.xlsx'];

export const REQUIRED_UPLOAD_COLUMNS = {
  raw: [
    { name: 'InvoiceNo', type: 'Teks / ID' },
    { name: 'CustomerID', type: 'Teks / ID' },
    { name: 'InvoiceDate', type: 'Tanggal' },
    { name: 'Quantity', type: 'Numerik > 0' },
    { name: 'UnitPrice', type: 'Numerik > 0' },
  ],
  rfm: [
    { name: 'CustomerID', type: 'Teks / ID' },
    { name: 'Recency', type: 'Numerik > 0' },
    { name: 'Frequency', type: 'Numerik > 0' },
    { name: 'Monetary', type: 'Numerik > 0' },
  ],
};

export const UPLOAD_DEMO_FIXTURES = {
  valid_raw: {
    inputType: 'raw',
    filename: 'Retail_Demo_Batch.xlsx',
    fileSize: '4,8 MB',
    rawRows: 96400,
    cleanRows: 74120,
    removedRows: 22280,
    customerCount: 1420,
    previewCols: ['InvoiceNo', 'CustomerID', 'InvoiceDate', 'Quantity', 'UnitPrice'],
    previewRows: [
      ['581492', '14646', '2026-11-12', '24', '£4,25'],
      ['581493', '12346', '2026-11-12', '10', '£12,50'],
      ['581494', '17850', '2026-11-13', '6', '£3,95'],
      ['581495', '15311', '2026-11-14', '18', '£6,40'],
    ],
  },
  valid_rfm: {
    inputType: 'rfm',
    filename: 'RFM_Demo_Import.csv',
    fileSize: '184 KB',
    rawRows: null,
    cleanRows: null,
    removedRows: null,
    customerCount: 1240,
    previewCols: ['CustomerID', 'Recency', 'Frequency', 'Monetary'],
    previewRows: [
      ['30102', '14', '9', '£2.840'],
      ['30115', '96', '2', '£510'],
      ['30188', '240', '1', '£185'],
      ['30204', '6', '22', '£9.420'],
    ],
  },
  invalid: {
    filename: 'Retail_Invalid_Sample.csv',
    errors: [
      'Kolom wajib CustomerID tidak ditemukan pada header file.',
      'Kolom InvoiceDate mengandung 42 baris dengan format tanggal tidak valid.',
      'Ditemukan nilai non-numerik pada kolom UnitPrice.',
    ],
  },
};

export function formatFileSize(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 KB';
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2).replace('.', ',')} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function buildUploadedAnalysisRecord(fixture) {
  const newId = `ana_new_${Date.now()}`;
  const isRaw = fixture.inputType === 'raw';

  const bins =
    fixture.customerCount === 1240
      ? {
          raw: {
            r: { labels: ['0–30', '31–75', '76–150', '151–250', '251+'], data: [380, 310, 260, 170, 120] },
            f: { labels: ['1', '2–3', '4–7', '8–15', '16+'], data: [410, 380, 240, 140, 70] },
            m: { labels: ['<£300', '£300–1k', '£1k–3k', '£3k–10k', '>£10k'], data: [310, 440, 310, 130, 50] },
          },
          scaled: {
            r: { labels: ['-2σ', '-1σ', '0σ', '+1σ', '+2σ'], data: [120, 290, 430, 280, 120] },
            f: { labels: ['-2σ', '-1σ', '0σ', '+1σ', '+2σ'], data: [140, 310, 410, 260, 120] },
            m: { labels: ['-2σ', '-1σ', '0σ', '+1σ', '+2σ'], data: [110, 300, 440, 270, 120] },
          },
        }
      : {
          raw: {
            r: { labels: ['0–30', '31–75', '76–150', '151–250', '251+'], data: [450, 360, 290, 190, 130] },
            f: { labels: ['1', '2–3', '4–7', '8–15', '16+'], data: [480, 430, 270, 150, 90] },
            m: { labels: ['<£300', '£300–1k', '£1k–3k', '£3k–10k', '>£10k'], data: [350, 500, 360, 150, 60] },
          },
          scaled: {
            r: { labels: ['-2σ', '-1σ', '0σ', '+1σ', '+2σ'], data: [140, 330, 490, 320, 140] },
            f: { labels: ['-2σ', '-1σ', '0σ', '+1σ', '+2σ'], data: [160, 350, 470, 300, 140] },
            m: { labels: ['-2σ', '-1σ', '0σ', '+1σ', '+2σ'], data: [130, 340, 500, 310, 140] },
          },
        };

  return {
    id: newId,
    name: `Analisis ${stripFileExtension(fixture.filename)}`,
    filename: fixture.filename,
    inputType: fixture.inputType,
    uploadDate: '28 Nov 2026',
    period: isRaw ? 'Data Demo Batch' : 'Tidak tersedia (impor RFM)',
    referenceDate: isRaw ? '29 Nov 2026' : 'Sesuai file RFM',
    rawRows: fixture.rawRows,
    cleanRows: fixture.cleanRows,
    removedRows: fixture.removedRows,
    cleaningDetail: isRaw
      ? { missingCustomerId: 18400, cancellations: 2100, nonPositiveQtyPrice: 680, duplicates: 1100 }
      : null,
    uniqueInvoices: isRaw ? 4180 : null,
    customerCount: fixture.customerCount,
    totalMonetary: isRaw ? 1924600 : 1648200,
    currency: 'GBP',
    datasetStatus: 'ready',
    modelStatus: 'not_run',
    config: { c: 4, mfClusters: 3, m: 2.0, seed: 42, eps: '1e-5', maxIter: 300 },
    rfmStats: {
      recency: { min: 1, q1: 16, median: 44, mean: 68.4, q3: 112, max: 295, outliers: 0, unit: 'hari' },
      frequency: { min: 1, q1: 1, median: 2, mean: 3.9, q3: 5, max: 82, outliers: 68, unit: 'invoice unik' },
      monetary: { min: 10, q1: 280, median: 620, mean: 1355.3, q3: 1480, max: 52400, outliers: 92, unit: 'GBP (£)' },
    },
    edaBins: bins,
    correlations: { rf: -0.24, rm: -0.20, fm: 0.53 },
    monthlyPattern: isRaw
      ? [
          { m: 'Sep', v: 580 },
          { m: 'Okt', v: 640 },
          { m: 'Nov', v: 704 },
        ]
      : null,
    mfPeaks: null,
    mfDomains: { recency: [0, 295], frequency: [1, 82], monetary: [0, 15000] },
    clusters: null,
    loyaltyDist: null,
    evaluation: null,
    customers: [],
  };
}
