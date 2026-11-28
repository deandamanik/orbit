/**
 * Helper format dan konstanta tampilan yang dipakai lintas halaman.
 */

export const LEVEL_ORDER = ['Sangat Tinggi', 'Tinggi', 'Sedang', 'Rendah', 'Sangat Rendah'];

export const LEVEL_RANGES = {
  'Sangat Tinggi': '80 – 100',
  Tinggi: '60 – 79,9',
  Sedang: '40 – 59,9',
  Rendah: '20 – 39,9',
  'Sangat Rendah': '0 – 19,9',
};

const MONTHS_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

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
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '—';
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

export function formatCompactGBP(value) {
  const v = Number(value);
  if (!Number.isFinite(v)) return '—';
  if (Math.abs(v) >= 1000) {
    const k = v / 1000;
    return `£${(Math.abs(k) >= 10 ? Math.round(k) : k.toFixed(1)).toString().replace('.', ',')}k`;
  }
  return `£${Math.round(v)}`;
}

export function formatDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return `${String(d.getDate()).padStart(2, '0')} ${MONTHS_ID[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatDateTime(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  const time = `${String(d.getHours()).padStart(2, '0')}.${String(d.getMinutes()).padStart(2, '0')}`;
  return `${formatDate(value)}, ${time}`;
}

export function formatMonthKey(key) {
  const [year, month] = String(key).split('-');
  const idx = Number(month) - 1;
  if (!year || idx < 0 || idx > 11) return String(key);
  return `${MONTHS_ID[idx]} ${year.slice(2)}`;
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

export function getAnalysisTargetRoute(analysis) {
  return analysis?.modelStatus === 'completed' ? '/analysis/customers' : '/analysis/overview';
}

export function getAnalysisActionLabel(analysis) {
  return analysis?.modelStatus === 'completed' ? 'Lanjutkan ke Segmentasi' : 'Lanjutkan ke Data Overview';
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
    { name: 'Recency', type: 'Numerik ≥ 0' },
    { name: 'Frequency', type: 'Numerik ≥ 1' },
    { name: 'Monetary', type: 'Numerik ≥ 0' },
  ],
};

export function hasAllowedExtension(filename = '') {
  const lower = filename.toLowerCase();
  return ALLOWED_UPLOAD_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

export function formatFileSize(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 KB';
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2).replace('.', ',')} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
