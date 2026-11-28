import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  FileSpreadsheet,
  UploadCloud,
  X,
} from 'lucide-react';
import { Button, Card, PageHeader, SegmentedControl } from '../components/ui';
import { useAnalysis } from '../context/useAnalysis';
import {
  ALLOWED_UPLOAD_EXTENSIONS,
  MAX_UPLOAD_SIZE_BYTES,
  MAX_UPLOAD_SIZE_MB,
  REQUIRED_UPLOAD_COLUMNS,
  formatFileSize,
  formatNumber,
  hasAllowedExtension,
} from '../lib/format';

const PREVIEW_ROWS = 4;

async function readCsvPreview(file) {
  const text = await file.slice(0, 64 * 1024).text();
  const lines = text.split(/\r?\n/).filter((line) => line.trim() !== '');
  if (lines.length < 2) return null;
  const split = (line) => line.split(',').map((cell) => cell.replace(/^"|"$/g, '').trim());
  return { cols: split(lines[0]), rows: lines.slice(1, PREVIEW_ROWS + 1).map(split) };
}

export default function UploadPage() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const abortRef = useRef(null);

  const { uploadInputType, setUploadInputType, uploadDataset, showToast } = useAnalysis();

  const [stage, setStage] = useState('idle');
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState(null);
  const [isDragging, setIsDragging] = useState(false);

  const isRaw = uploadInputType === 'raw';
  const requiredCols = REQUIRED_UPLOAD_COLUMNS[isRaw ? 'raw' : 'rfm'];
  const isBusy = stage === 'uploading' || stage === 'processing';

  useEffect(() => () => abortRef.current?.abort(), []);

  useEffect(() => {
    if (!isBusy) return undefined;
    const handler = (event) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [isBusy]);

  const resetUpload = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setStage('idle');
    setFile(null);
    setPreview(null);
    setErrorMsg('');
    setProgress(0);
    setResult(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSelectType = (nextType) => {
    if (isBusy) return;
    setUploadInputType(nextType);
    resetUpload();
  };

  const processLocalFile = async (nextFile) => {
    if (!nextFile || isBusy) return;
    setResult(null);
    setFile(nextFile);
    setPreview(null);

    if (!hasAllowedExtension(nextFile.name)) {
      setErrorMsg(`Format file tidak didukung. Gunakan file ${ALLOWED_UPLOAD_EXTENSIONS.join(' atau ')}.`);
      setStage('local_error');
      return;
    }
    if (nextFile.size > MAX_UPLOAD_SIZE_BYTES) {
      setErrorMsg(`Ukuran file melebihi batas maksimum ${MAX_UPLOAD_SIZE_MB} MB.`);
      setStage('local_error');
      return;
    }

    setErrorMsg('');
    setStage('selected');
    if (nextFile.name.toLowerCase().endsWith('.csv')) {
      try {
        setPreview(await readCsvPreview(nextFile));
      } catch {
        setPreview(null);
      }
    }
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);
    processLocalFile(event.dataTransfer?.files?.[0]);
  };

  const handleUpload = async () => {
    if (!file) return;
    const controller = new AbortController();
    abortRef.current = controller;
    setStage('uploading');
    setProgress(0);
    setErrorMsg('');
    try {
      const created = await uploadDataset({
        file,
        inputType: uploadInputType,
        signal: controller.signal,
        onProgress: (pct) => {
          setProgress(pct);
          if (pct >= 100) setStage('processing');
        },
      });
      setResult(created);
      setStage('done');
      showToast(`Dataset ${file.name} berhasil diproses.`);
    } catch (err) {
      if (err.name === 'AbortError') {
        setStage('selected');
        return;
      }
      setErrorMsg(err.message || 'Upload gagal diproses.');
      setStage('server_error');
    } finally {
      abortRef.current = null;
    }
  };

  return (
    <div className="space-y-6 page-animate">
      <PageHeader
        title="Upload Dataset"
        description="Unggah dataset transaksi atau data RFM untuk memulai analisis baru."
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-8 space-y-5">
          <Card padding="p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-[14px] font-semibold text-ink">Jenis Dataset</span>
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

            <div
              onDragOver={(event) => {
                event.preventDefault();
                if (!isDragging) setIsDragging(true);
              }}
              onDragLeave={(event) => {
                event.preventDefault();
                setIsDragging(false);
              }}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors ${
                isBusy
                  ? 'border-line bg-canvas/40 opacity-60'
                  : isDragging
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
                <label
                  className={`bg-surface hover:bg-canvas border border-line hover:border-line-hover text-ink text-[13px] font-medium px-3.5 py-1.5 rounded-lg transition-colors focus-within:ring-2 focus-within:ring-cobalt/35 ${
                    isBusy ? 'pointer-events-none' : 'cursor-pointer'
                  }`}
                >
                  <span>Pilih File Lokal</span>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept={ALLOWED_UPLOAD_EXTENSIONS.join(',')}
                    className="sr-only"
                    disabled={isBusy}
                    onChange={(event) => processLocalFile(event.target.files?.[0])}
                  />
                </label>
              </div>
            </div>
          </Card>

          {stage === 'idle' && (
            <div className="bg-surface border border-dashed border-line rounded-2xl px-5 py-4 text-[13px] text-ink-muted">
              Belum ada file dipilih. File akan divalidasi, dibersihkan, dan diringkas menjadi fitur RFM oleh server.
            </div>
          )}

          {stage === 'selected' && file && (
            <Card padding="p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-cobalt-soft text-cobalt flex items-center justify-center shrink-0">
                    <FileSpreadsheet className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[14px] font-bold text-ink truncate">{file.name}</div>
                    <div className="text-[12px] text-ink-muted">
                      {formatFileSize(file.size)} · {isRaw ? 'Transaksi mentah' : 'Data RFM olahan'}
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Button variant="outline" size="sm" onClick={resetUpload}>
                    Ganti File
                  </Button>
                  <Button variant="primary" size="sm" icon={UploadCloud} onClick={handleUpload}>
                    Unggah &amp; Proses
                  </Button>
                </div>
              </div>

              {preview ? (
                <div>
                  <div className="text-[13px] font-semibold text-ink mb-2">
                    Pratinjau {preview.rows.length} baris pertama
                  </div>
                  <div className="overflow-x-auto border border-line rounded-lg">
                    <table className="w-full text-left border-collapse text-[12.5px] tabular">
                      <thead>
                        <tr className="border-b border-line text-ink-muted bg-canvas/40">
                          {preview.cols.map((col) => (
                            <th key={col} scope="col" className="py-2 px-3 font-medium whitespace-nowrap">
                              {col}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {preview.rows.map((row, rowIdx) => (
                          <tr key={rowIdx}>
                            {row.map((cell, cellIdx) => (
                              <td key={cellIdx} className="py-2 px-3 text-ink whitespace-nowrap">
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <p className="text-[12.5px] text-ink-muted">
                  Pratinjau hanya tersedia untuk file CSV. File XLSX langsung divalidasi oleh server.
                </p>
              )}
            </Card>
          )}

          {isBusy && (
            <Card padding="p-6 space-y-3" aria-live="polite">
              <div className="flex items-center justify-between gap-3 text-[13px]">
                <span className="font-medium text-ink">
                  {stage === 'uploading'
                    ? `Mengunggah ${file?.name}...`
                    : isRaw
                    ? 'Server memvalidasi kolom, membersihkan transaksi, dan menghitung RFM...'
                    : 'Server memvalidasi dan menyimpan data RFM...'}
                </span>
                <span className="tabular text-cobalt font-medium shrink-0">
                  {stage === 'uploading' ? `${progress}%` : 'Memproses'}
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-canvas overflow-hidden">
                {stage === 'uploading' ? (
                  <div className="h-full bg-cobalt rounded-full transition-all" style={{ width: `${progress}%` }} />
                ) : (
                  <div className="h-full bg-cobalt w-2/3 animate-pulse rounded-full" />
                )}
              </div>
              <div className="flex items-center justify-between gap-3">
                <p className="text-[12px] text-ink-muted">
                  {stage === 'processing'
                    ? 'Dataset besar membutuhkan beberapa puluh detik. Jangan tutup halaman ini.'
                    : 'Kecepatan bergantung pada koneksi jaringan Anda.'}
                </p>
                {stage === 'uploading' && (
                  <Button variant="ghost" size="sm" icon={X} onClick={() => abortRef.current?.abort()}>
                    Batalkan
                  </Button>
                )}
              </div>
            </Card>
          )}

          {(stage === 'local_error' || stage === 'server_error') && (
            <div role="alert" className="bg-surface border border-red-200 rounded-2xl p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="min-w-0">
                    <h3 className="font-display text-[15px] font-bold text-red-800">
                      {stage === 'local_error' ? 'File tidak memenuhi batas unggah' : 'Dataset gagal diproses'}
                      {file ? `: ${file.name}` : ''}
                    </h3>
                    <p className="text-[13px] text-red-700 mt-1 break-words">{errorMsg}</p>
                    {stage === 'server_error' && (
                      <p className="text-[12px] text-red-700/80 mt-1">
                        Periksa nama kolom wajib di panel kanan, lalu coba lagi.
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex gap-2 shrink-0">
                  {stage === 'server_error' && (
                    <Button variant="outline" size="sm" onClick={handleUpload}>
                      Coba Lagi
                    </Button>
                  )}
                  <Button variant="outline" size="sm" onClick={resetUpload}>
                    Ganti File
                  </Button>
                </div>
              </div>
            </div>
          )}

          {stage === 'done' && result && (
            <Card padding="p-5 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-line">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[14px] font-bold text-ink truncate">{file?.name}</div>
                    <div className="text-[12px] text-teal-700 font-medium">
                      Validasi lolos, dataset tersimpan dan menjadi analisis aktif
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Button variant="outline" size="sm" onClick={resetUpload}>
                    Unggah File Lain
                  </Button>
                  <Button variant="primary" size="sm" onClick={() => navigate('/analysis/overview')}>
                    Lanjut ke Data Overview →
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-[13px]">
                <div className="border border-line rounded-lg p-3.5 bg-canvas/50">
                  <div className="text-[12px] text-ink-muted">{isRaw ? 'Baris Awal → Bersih' : 'Baris File → Valid'}</div>
                  <div className="font-kpi text-[20px] font-bold text-ink tabular mt-1">
                    {formatNumber(result.raw_rows)} → {formatNumber(result.clean_rows)}
                  </div>
                  <div className="text-[11.5px] text-ink-muted tabular mt-1">
                    {formatNumber(result.raw_rows - result.clean_rows)} baris dibersihkan
                  </div>
                </div>
                <div className="border border-line rounded-lg p-3.5 bg-canvas/50">
                  <div className="text-[12px] text-ink-muted">Pelanggan Unik (RFM)</div>
                  <div className="font-kpi text-[20px] font-bold text-cobalt tabular mt-1">
                    {formatNumber(result.total_customers)}
                  </div>
                </div>
                <div className="border border-line rounded-lg p-3.5 bg-canvas/50">
                  <div className="text-[12px] text-ink-muted">Langkah Berikutnya</div>
                  <button
                    type="button"
                    onClick={() => navigate('/analysis/model')}
                    className="font-kpi text-[15px] font-bold text-tangerine-dark mt-1.5 hover:underline cursor-pointer text-left"
                  >
                    Jalankan Fuzzy Model →
                  </button>
                </div>
              </div>
            </Card>
          )}
        </div>

        <Card padding="p-5 space-y-4" className="xl:col-span-4 h-fit">
          <h2 className="font-display text-[16px] font-bold text-ink">Kolom Wajib</h2>
          <p className="text-[13px] text-ink-muted leading-relaxed">
            {isRaw
              ? 'Kolom lain seperti Description, StockCode, atau Country bersifat opsional; StockCode & Country dipakai untuk EDA.'
              : 'Nama kolom tidak peka huruf besar/kecil. File hasil ekspor ORBIT dapat langsung diimpor kembali.'}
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
              ? 'Pembersihan otomatis menghapus baris kosong/tidak valid (termasuk CustomerID kosong), invoice pembatalan berawalan "C", Quantity atau UnitPrice ≤ 0, dan duplikat.'
              : 'Baris kosong, nilai negatif, Frequency < 1, dan CustomerID duplikat dibuang otomatis.'}
          </div>
        </Card>
      </div>
    </div>
  );
}
