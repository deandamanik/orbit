import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  FileSpreadsheet,
  Info,
} from 'lucide-react';
import { Button, Card, PageHeader, SegmentedControl } from '../components/ui';
import { useAnalysis } from '../context/useAnalysis';
import {
  ALLOWED_UPLOAD_EXTENSIONS,
  MAX_UPLOAD_SIZE_BYTES,
  MAX_UPLOAD_SIZE_MB,
  REQUIRED_UPLOAD_COLUMNS,
  UPLOAD_DEMO_FIXTURES,
  buildUploadedAnalysisRecord,
  formatFileSize,
  formatNumber,
} from '../data/mockAnalyses';

function hasAllowedExtension(filename = '') {
  const lower = filename.toLowerCase();
  return ALLOWED_UPLOAD_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

export default function UploadPage() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const timerRef = useRef(null);

  const { uploadInputType, setUploadInputType, addAnalysis } = useAnalysis();

  const [uploadStage, setUploadStage] = useState('idle'); // idle | uploading | local_selected | local_error | invalid | ready
  const [uploadFixture, setUploadFixture] = useState(null);
  const [localFileMeta, setLocalFileMeta] = useState(null);
  const [localErrorMsg, setLocalErrorMsg] = useState('');
  const [isDragging, setIsDragging] = useState(false);

  const isRaw = uploadInputType === 'raw';
  const requiredCols = REQUIRED_UPLOAD_COLUMNS[isRaw ? 'raw' : 'rfm'];

  const clearTimer = () => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => clearTimer, []);

  const resetUpload = () => {
    clearTimer();
    setUploadStage('idle');
    setUploadFixture(null);
    setLocalFileMeta(null);
    setLocalErrorMsg('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSelectType = (nextType) => {
    setUploadInputType(nextType);
    resetUpload();
  };

  const processLocalFile = (file) => {
    if (!file) return;
    clearTimer();
    setUploadFixture(null);

    if (!hasAllowedExtension(file.name)) {
      setLocalFileMeta({ name: file.name, size: formatFileSize(file.size) });
      setLocalErrorMsg(
        `Format file tidak didukung. Gunakan file dengan ekstensi ${ALLOWED_UPLOAD_EXTENSIONS.join(' atau ')}.`
      );
      setUploadStage('local_error');
      return;
    }

    if (file.size > MAX_UPLOAD_SIZE_BYTES) {
      setLocalFileMeta({ name: file.name, size: formatFileSize(file.size) });
      setLocalErrorMsg(
        `Ukuran file melebihi batas maksimum ${MAX_UPLOAD_SIZE_MB} MB.`
      );
      setUploadStage('local_error');
      return;
    }

    setLocalErrorMsg('');
    setLocalFileMeta({
      name: file.name,
      size: formatFileSize(file.size),
    });
    setUploadStage('local_selected');
  };

  const handleFileInputChange = (event) => {
    const file = event.target.files?.[0];
    processLocalFile(file);
  };

  const handleDragOver = (event) => {
    event.preventDefault();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (event) => {
    event.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer?.files?.[0];
    processLocalFile(file);
  };

  const simulateUpload = (kind) => {
    clearTimer();
    setUploadStage('uploading');
    setLocalFileMeta(null);
    setLocalErrorMsg('');

    timerRef.current = window.setTimeout(() => {
      if (kind === 'invalid') {
        setUploadFixture(null);
        setUploadStage('invalid');
      } else if (kind === 'valid_rfm') {
        setUploadInputType('rfm');
        setUploadFixture(UPLOAD_DEMO_FIXTURES.valid_rfm);
        setUploadStage('ready');
      } else {
        setUploadInputType('raw');
        setUploadFixture(UPLOAD_DEMO_FIXTURES.valid_raw);
        setUploadStage('ready');
      }
      timerRef.current = null;
    }, 450);
  };

  const handleCommitUploadedAnalysis = () => {
    if (!uploadFixture) return;
    const newRecord = buildUploadedAnalysisRecord(uploadFixture);
    addAnalysis(newRecord);
    resetUpload();
    navigate('/analysis/overview');
  };

  return (
    <div className="space-y-6 page-animate">
      {/* Page Header */}
      <PageHeader
        title="Upload Dataset"
        description="Unggah dataset transaksi atau data RFM untuk memulai analisis."
      />

      {/* Main Upload Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Left Column: Dataset Selector + Dropzone + Stage Output */}
        <div className="xl:col-span-8 space-y-5">
          <Card padding="p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-[14px] font-semibold text-ink">
                Jenis Dataset
              </span>
              <SegmentedControl
                shape="pill"
                size="md"
                ariaLabel="Pilih jenis dataset"
                value={uploadInputType}
                onChange={handleSelectType}
                options={[
                  { value: 'raw', label: 'Raw Transaction (CSV/XLSX)' },
                  { value: 'rfm', label: 'Processed RFM' },
                ]}
              />
            </div>

            {/* Drag & Drop Zone */}
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors ${
                isDragging
                  ? 'border-cobalt bg-cobalt-soft/45'
                  : 'border-line hover:border-cobalt/60 bg-canvas/40'
              }`}
            >
              <div className="w-10 h-10 rounded-lg bg-cobalt-soft text-cobalt flex items-center justify-center mx-auto">
                <FileSpreadsheet className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="text-[14px] font-medium text-ink mt-3">
                Tarik &amp; lepas file CSV atau XLSX ke sini
              </div>
              <p className="text-[12.5px] text-ink-muted mt-1">
                Ukuran maksimum {MAX_UPLOAD_SIZE_MB} MB. Kolom wajib:{' '}
                {requiredCols.map((col) => col.name).join(', ')}.
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                <label className="cursor-pointer bg-surface hover:bg-canvas border border-line hover:border-line-hover text-ink text-[13px] font-medium px-3.5 py-1.5 rounded-lg transition-colors focus-within:ring-2 focus-within:ring-cobalt/35">
                  <span>Pilih File Lokal</span>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept={ALLOWED_UPLOAD_EXTENSIONS.join(',')}
                    className="sr-only"
                    onChange={handleFileInputChange}
                  />
                </label>
              </div>
            </div>

            {/* Demo Trigger Bar */}
            <div className="pt-3 border-t border-line flex flex-wrap items-center justify-between gap-2 text-[12px]">
              <span className="text-ink-muted">
                Dataset contoh (simulasi):
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => simulateUpload('valid_raw')}
                  className="px-2.5 py-1 rounded-md border border-line bg-surface hover:bg-canvas text-ink transition-colors cursor-pointer"
                >
                  Demo Raw Valid
                </button>
                <button
                  type="button"
                  onClick={() => simulateUpload('valid_rfm')}
                  className="px-2.5 py-1 rounded-md border border-line bg-surface hover:bg-canvas text-ink transition-colors cursor-pointer"
                >
                  Demo RFM Valid
                </button>
                <button
                  type="button"
                  onClick={() => simulateUpload('invalid')}
                  className="px-2.5 py-1 rounded-md border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 transition-colors cursor-pointer"
                >
                  Demo Tidak Valid
                </button>
              </div>
            </div>
          </Card>

          {/* Empty Hint State */}
          {uploadStage === 'idle' && (
            <div className="bg-surface border border-dashed border-line rounded-2xl px-5 py-4 text-[13px] text-ink-muted flex items-center justify-between gap-3">
              <span>
                Belum ada file yang diproses. Pilih file lokal atau jalankan simulasi dataset demo di atas untuk melihat hasil validasi dan pratinjau.
              </span>
            </div>
          )}

          {/* Loading State */}
          {uploadStage === 'uploading' && (
            <Card padding="p-6 space-y-3">
              <div className="flex items-center justify-between text-[13px]">
                <span className="font-medium text-ink">
                  Memvalidasi kolom, membersihkan data, dan menghitung RFM pada dataset demo...
                </span>
                <span className="tabular text-cobalt font-medium shrink-0">
                  Memproses
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-canvas overflow-hidden">
                <div className="h-full bg-cobalt w-2/3 animate-pulse rounded-full" />
              </div>
            </Card>
          )}

          {/* Honest Local File Selected State */}
          {uploadStage === 'local_selected' && localFileMeta && (
            <div className="bg-surface border border-amber-200 rounded-2xl p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <Info
                    className="w-5 h-5 text-amber-600 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div>
                    <h3 className="font-display text-[15px] font-bold text-ink">
                      File Lokal Dipilih: {localFileMeta.name} ({localFileMeta.size})
                    </h3>
                    <p className="text-[13px] text-ink-muted mt-1 leading-relaxed">
                      Pemrosesan file lokal belum tersedia. Gunakan tombol{' '}
                      <strong className="text-ink font-semibold">Demo Raw Valid</strong> atau{' '}
                      <strong className="text-ink font-semibold">Demo RFM Valid</strong> di atas untuk menguji alur validasi dan pembersihan dataset simulasi.
                    </p>
                  </div>
                </div>
                <Button variant="outline" size="sm" onClick={resetUpload}>
                  Ganti File
                </Button>
              </div>
            </div>
          )}

          {uploadStage === 'local_error' && (
            <div
              role="alert"
              className="bg-surface border border-red-200 rounded-2xl p-5 space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <AlertCircle
                    className="w-5 h-5 text-red-600 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div>
                    <h3 className="font-display text-[15px] font-bold text-red-800">
                      File Lokal Tidak Memenuhi Batas Unggah
                      {localFileMeta ? `: ${localFileMeta.name} (${localFileMeta.size})` : ''}
                    </h3>
                    <p className="text-[13px] text-red-700 mt-1">{localErrorMsg}</p>
                  </div>
                </div>
                <Button variant="outline" size="sm" onClick={resetUpload}>
                  Ganti File
                </Button>
              </div>
            </div>
          )}

          {/* Invalid Demo Dataset Error State */}
          {uploadStage === 'invalid' && (
            <div
              role="alert"
              className="bg-surface border border-red-200 rounded-2xl p-5 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <AlertCircle
                    className="w-5 h-5 text-red-600 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div>
                    <h3 className="font-display text-[15px] font-bold text-red-800">
                      Validasi Dataset Demo Gagal: {UPLOAD_DEMO_FIXTURES.invalid.filename}
                    </h3>
                    <p className="text-[13px] text-red-700 mt-1">
                      Dataset contoh ini tidak memenuhi skema kolom dan tipe data yang dibutuhkan.
                    </p>
                  </div>
                </div>
                <Button variant="outline" size="sm" onClick={resetUpload}>
                  Coba Lagi
                </Button>
              </div>
              <ul className="text-[13px] text-red-800 space-y-1.5 pl-8 list-disc">
                {UPLOAD_DEMO_FIXTURES.invalid.errors.map((errText) => (
                  <li key={errText}>{errText}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Success / Ready Demo State */}
          {uploadStage === 'ready' && uploadFixture && (
            <Card padding="p-5 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-line">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[14px] font-bold text-ink truncate">
                      {uploadFixture.filename}{' '}
                      <span className="text-[12px] font-normal text-ink-muted">
                        ({uploadFixture.fileSize}, Simulasi)
                      </span>
                    </div>
                    <div className="text-[12px] text-teal-700 font-medium">
                      Validasi lolos, dataset siap dianalisis
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Button variant="outline" size="sm" onClick={resetUpload}>
                    Ganti File
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={handleCommitUploadedAnalysis}
                  >
                    Lanjut ke Data Overview →
                  </Button>
                </div>
              </div>

              {/* Validation & Cleaning Summary KPI Strip */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-[13px]">
                <div className="border border-line rounded-lg p-3.5 bg-canvas/50">
                  <div className="text-[12px] text-ink-muted">
                    {uploadFixture.inputType === 'raw'
                      ? 'Baris Awal → Bersih'
                      : 'Baris RFM Valid'}
                  </div>
                  <div className="font-kpi text-[20px] font-bold text-ink tabular mt-1">
                    {uploadFixture.inputType === 'raw'
                      ? `${formatNumber(uploadFixture.rawRows)} → ${formatNumber(uploadFixture.cleanRows)}`
                      : formatNumber(uploadFixture.customerCount)}
                  </div>
                  {uploadFixture.inputType === 'raw' && uploadFixture.removedRows !== null && (
                    <div className="text-[11.5px] text-ink-muted tabular mt-1">
                      {formatNumber(uploadFixture.removedRows)} baris dibersihkan
                    </div>
                  )}
                </div>

                <div className="border border-line rounded-lg p-3.5 bg-canvas/50">
                  <div className="text-[12px] text-ink-muted">
                    Pelanggan Unik (RFM)
                  </div>
                  <div className="font-kpi text-[20px] font-bold text-cobalt tabular mt-1">
                    {formatNumber(uploadFixture.customerCount)}
                  </div>
                </div>

                <div className="border border-line rounded-lg p-3.5 bg-canvas/50">
                  <div className="text-[12px] text-ink-muted">Status Model</div>
                  <div className="font-kpi text-[16px] font-bold text-tangerine-dark mt-1.5">
                    Belum dijalankan
                  </div>
                </div>
              </div>

              {/* Dataset Preview Table */}
              <div>
                <div className="text-[13px] font-semibold text-ink mb-2">
                  Pratinjau 4 Baris Pertama
                </div>
                <div className="overflow-x-auto border border-line rounded-lg">
                  <table className="w-full text-left border-collapse text-[12.5px] tabular">
                    <thead>
                      <tr className="border-b border-line text-ink-muted bg-canvas/40">
                        {uploadFixture.previewCols.map((colName) => (
                          <th key={colName} scope="col" className="py-2 px-3 font-medium">
                            {colName}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {uploadFixture.previewRows.map((row, rowIdx) => (
                        <tr key={rowIdx}>
                          {row.map((cell, cellIdx) => (
                            <td key={cellIdx} className="py-2 px-3 text-ink">
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </Card>
          )}
        </div>

        {/* Right Column: Required Columns & Cleaning Rules */}
        <Card padding="p-5 space-y-4" className="xl:col-span-4 h-fit">
          <h2 className="font-display text-[16px] font-bold text-ink">
            Kolom Wajib
          </h2>
          <p className="text-[13px] text-ink-muted leading-relaxed">
            Kolom tambahan lain seperti Description atau Country bersifat opsional dan tidak masuk ke model.
          </p>

          <div className="space-y-2 text-[13px]">
            {requiredCols.map((col) => (
              <div
                key={col.name}
                className="flex items-center justify-between py-1.5 border-b border-line last:border-0"
              >
                <span className="font-medium text-ink">{col.name}</span>
                <span className="text-[12px] text-ink-muted">{col.type}</span>
              </div>
            ))}
          </div>

          <div className="p-3 rounded-lg bg-canvas border border-line text-[12px] text-ink-muted leading-relaxed">
            {isRaw
              ? 'Pembersihan otomatis menghapus CustomerID kosong, invoice pembatalan berawalan "C", Quantity atau UnitPrice ≤ 0, dan duplikat.'
              : 'Dataset RFM olahan langsung masuk ke Data Overview, EDA, dan Fuzzy Model tanpa tahap pembersihan transaksi.'}
          </div>
        </Card>
      </div>
    </div>
  );
}
