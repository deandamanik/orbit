import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Cpu, FileSpreadsheet, UploadCloud, X } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  PageHeader,
  SegmentedControl,
  Select,
} from '../components/ui';
import { useAnalysis } from '../context/useAnalysis';
import { toCustomerExplanation } from '../lib/adapters';
import { analysesApi } from '../lib/endpoints';
import {
  ALLOWED_UPLOAD_EXTENSIONS,
  formatFileSize,
  LEVEL_STYLES,
  formatAnalysisTitle,
  formatDecimal,
  formatNumber,
  getClusterColor,
  hasAllowedExtension,
} from '../lib/format';

const BATCH_PAGE_SIZE = 10;

export default function CustomerPredictionPage() {
  const navigate = useNavigate();
  const { analyses, activeAnalysisId } = useAnalysis();
  const predictRequestRef = useRef(0);
  const batchRequestRef = useRef(0);
  const batchFileInputRef = useRef(null);
  const batchAbortRef = useRef(null);

  const trainedModels = useMemo(
    () => analyses.filter((item) => item.modelStatus === 'completed'),
    [analyses]
  );

  const [selectedModelId, setSelectedModelId] = useState(
    () => trainedModels.find((m) => m.id === activeAnalysisId)?.id || trainedModels[0]?.id || ''
  );
  const [predTab, setPredTab] = useState('manual');
  const [recencyInput, setRecencyInput] = useState('25');
  const [frequencyInput, setFrequencyInput] = useState('12');
  const [monetaryInput, setMonetaryInput] = useState('4200');
  const [formError, setFormError] = useState('');
  const [predicting, setPredicting] = useState(false);
  const [predState, setPredState] = useState({ signature: '', result: null });
  const [batchFile, setBatchFile] = useState(null);
  const [batchError, setBatchError] = useState('');
  const [batchProgress, setBatchProgress] = useState(0);
  const [batchLoading, setBatchLoading] = useState(false);
  const [batchState, setBatchState] = useState({ signature: '', result: null });
  const [batchPage, setBatchPage] = useState(1);

  useEffect(
    () => () => {
      batchRequestRef.current += 1;
      batchAbortRef.current?.abort();
    },
    []
  );

  if (trainedModels.length === 0) {
    return (
      <div className="space-y-6 page-animate">
        <PageHeader
          title="Customer Prediction"
          description="Analisis karakteristik dan tingkat loyalitas pelanggan baru menggunakan model yang tersedia."
        />
        <EmptyState
          icon={Cpu}
          title="Belum Ada Model Selesai"
          description="Customer Prediction memerlukan minimal satu analisis dengan model yang sudah dijalankan."
          primaryAction={{
            label: 'Buka Fuzzy Model',
            onClick: () => navigate('/analysis/model'),
          }}
        />
      </div>
    );
  }

  const modelAna =
    trainedModels.find((item) => item.id === selectedModelId) ||
    trainedModels.find((item) => item.id === activeAnalysisId) ||
    trainedModels[0];

  const modelSignature = `${modelAna.id}:${modelAna.config?.c ?? ''}:${modelAna.config?.m ?? ''}:${modelAna.customerCount ?? ''}`;
  const predResult = predState.signature === modelSignature ? predState.result : null;
  const batchResult =
    batchState.signature === modelSignature ? batchState.result : null;
  const batchItems = batchResult?.items || [];
  const batchTotalPages = Math.max(
    1,
    Math.ceil(batchItems.length / BATCH_PAGE_SIZE)
  );
  const currentBatchPage = Math.min(batchPage, batchTotalPages);
  const batchPageItems = batchItems.slice(
    (currentBatchPage - 1) * BATCH_PAGE_SIZE,
    currentBatchPage * BATCH_PAGE_SIZE
  );

  const handleModelChange = (nextId) => {
    predictRequestRef.current += 1;
    batchRequestRef.current += 1;
    batchAbortRef.current?.abort();
    batchAbortRef.current = null;
    setSelectedModelId(nextId);
    setPredState({ signature: '', result: null });
    setBatchState({ signature: '', result: null });
    setBatchError('');
    setBatchLoading(false);
    setBatchProgress(0);
    setFormError('');
    setPredicting(false);
  };

  const handleBatchFileChange = (event) => {
    const file = event.target.files?.[0] || null;
    event.target.value = '';
    setBatchFile(null);
    setBatchState({ signature: '', result: null });
    setBatchError('');
    setBatchPage(1);

    if (!file) return;
    if (!hasAllowedExtension(file.name)) {
      setBatchError(
        `Format file tidak didukung. Pilih ${ALLOWED_UPLOAD_EXTENSIONS.join(' atau ')}.`
      );
      event.target.value = '';
      return;
    }
    setBatchFile(file);
  };

  const handleBatchUpload = async () => {
    if (!batchFile || batchLoading) return;

    const requestId = ++batchRequestRef.current;
    const targetId = modelAna.id;
    const targetSignature = modelSignature;
    const controller = new AbortController();
    batchAbortRef.current = controller;
    setBatchError('');
    setBatchState({ signature: '', result: null });
    setBatchProgress(0);
    setBatchLoading(true);

    try {
      const result = await analysesApi.predictBatch(targetId, batchFile, {
        signal: controller.signal,
        onProgress: setBatchProgress,
      });
      if (batchRequestRef.current !== requestId) return;
      setBatchState({ signature: targetSignature, result });
      setBatchPage(1);
    } catch (error) {
      if (batchRequestRef.current !== requestId) return;
      if (error.name !== 'AbortError') {
        setBatchError(error.message || 'Prediksi batch gagal dijalankan.');
      }
    } finally {
      if (batchRequestRef.current === requestId) {
        setBatchLoading(false);
        batchAbortRef.current = null;
      }
    }
  };

  const handleBatchCancel = () => {
    batchRequestRef.current += 1;
    batchAbortRef.current?.abort();
    batchAbortRef.current = null;
    setBatchLoading(false);
    setBatchProgress(0);
  };

  const handleBatchClear = () => {
    handleBatchCancel();
    setBatchFile(null);
    setBatchError('');
    setBatchState({ signature: '', result: null });
    setBatchPage(1);
    if (batchFileInputRef.current) batchFileInputRef.current.value = '';
  };

  // POST /analyses/{id}/predict
  const handleManualSubmit = async (event) => {
    event.preventDefault();
    const r = Number(recencyInput);
    const f = Number(frequencyInput);
    const m = Number(monetaryInput);

    if (
      [recencyInput, frequencyInput, monetaryInput].some((v) => v.trim() === '') ||
      !Number.isInteger(r) ||
      r < 0 ||
      !Number.isInteger(f) ||
      f < 1 ||
      !Number.isFinite(m) ||
      m < 0
    ) {
      setFormError(
        'Recency harus bilangan bulat ≥ 0 hari, Frequency bilangan bulat ≥ 1 invoice, dan Monetary ≥ 0 GBP.'
      );
      return;
    }

    const reqId = ++predictRequestRef.current;
    const targetId = modelAna.id;
    const targetSignature = modelSignature;
    setFormError('');
    setPredicting(true);

    try {
      const data = await analysesApi.predict(targetId, {
        recency: r,
        frequency: f,
        monetary: m,
      });
      if (predictRequestRef.current !== reqId) return;
      setPredState({ signature: targetSignature, result: toCustomerExplanation(data) });
    } catch (err) {
      if (predictRequestRef.current !== reqId) return;
      setPredState({ signature: '', result: null });
      setFormError(err.message || 'Prediksi gagal dijalankan.');
    } finally {
      if (predictRequestRef.current === reqId) {
        setPredicting(false);
      }
    }
  };

  const clusterNames = predResult
    ? Object.keys(predResult.clusterMemberships || {})
    : [];

  return (
    <div className="space-y-6 page-animate">
      <PageHeader
        title="Customer Prediction"
        description="Nilai segmen dan tingkat loyalitas pelanggan baru dengan model FCM + Mamdani yang sudah dilatih."
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Panel kiri: model & input */}
        <Card padding="p-5 space-y-4" className="xl:col-span-5 h-fit">
          <Select
            label="Pilih Model Tersedia"
            value={modelAna.id}
            onChange={(e) => handleModelChange(e.target.value)}
            options={trainedModels.map((item) => ({
              value: item.id,
              label: `${item.name} (${item.config?.c ?? 4} Cluster)`,
            }))}
          />

          <SegmentedControl
            shape="pill"
            size="md"
            fullWidth
            ariaLabel="Mode input penilaian pelanggan"
            value={predTab}
            onChange={setPredTab}
            options={[
              { value: 'manual', label: 'Input RFM Manual' },
              { value: 'batch', label: 'Batch Upload' },
            ]}
          />

          {predTab === 'manual' ? (
            <form onSubmit={handleManualSubmit} className="space-y-3.5" noValidate>
              {formError && (
                <div
                  role="alert"
                  className="text-[12.5px] text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2"
                >
                  {formError}
                </div>
              )}

              <Input
                id="pred-recency"
                label="Recency (hari sejak transaksi terakhir, ≥ 0)"
                type="number"
                min="0"
                step="1"
                value={recencyInput}
                onChange={(e) => setRecencyInput(e.target.value)}
                className="tabular"
              />
              <Input
                id="pred-frequency"
                label="Frequency (jumlah invoice unik, ≥ 1)"
                type="number"
                min="1"
                step="1"
                value={frequencyInput}
                onChange={(e) => setFrequencyInput(e.target.value)}
                className="tabular"
              />
              <Input
                id="pred-monetary"
                label="Monetary (total belanja dalam GBP, ≥ 0)"
                type="number"
                min="0"
                step="any"
                value={monetaryInput}
                onChange={(e) => setMonetaryInput(e.target.value)}
                className="tabular"
              />

              <Button
                type="submit"
                variant="primary"
                pill
                size="md"
                loading={predicting}
                disabled={predicting}
                className="w-full text-[13px]"
              >
                {predicting ? 'Memproses Prediksi...' : 'Jalankan Prediksi'}
              </Button>
            </form>
          ) : (
            <div className="border-2 border-dashed border-line rounded-xl p-6 bg-canvas/40 space-y-4">
              <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center mx-auto">
                <FileSpreadsheet className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="text-center">
                <div className="text-[13.5px] font-medium text-ink">
                  Unggah data pelanggan untuk diprediksi
                </div>
                <p className="text-[12px] text-ink-muted mt-1 leading-relaxed">
                  CSV atau XLSX dengan kolom CustomerID, Recency, Frequency, dan Monetary.
                  Maksimal 10.000 baris; ukuran file mengikuti konfigurasi backend.
                </p>
              </div>

              <input
                ref={batchFileInputRef}
                type="file"
                accept={ALLOWED_UPLOAD_EXTENSIONS.join(',')}
                className="sr-only"
                disabled={batchLoading}
                onChange={handleBatchFileChange}
                aria-label="Pilih file batch pelanggan"
              />

              {batchFile && (
                <div className="flex items-center justify-between gap-3 rounded-lg border border-line bg-surface px-3 py-2">
                  <div className="min-w-0">
                    <div className="truncate text-[12.5px] font-medium text-ink">
                      {batchFile.name}
                    </div>
                    <div className="text-[11.5px] text-ink-muted">
                      {formatFileSize(batchFile.size)}
                    </div>
                  </div>
                  {!batchLoading && (
                    <button
                      type="button"
                      onClick={handleBatchClear}
                      aria-label="Hapus file yang dipilih"
                      className="rounded p-1 text-ink-muted hover:bg-canvas hover:text-ink"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              )}

              {batchError && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[12.5px] text-red-700"
                >
                  {batchError}
                </div>
              )}

              {batchLoading && (
                <div className="space-y-1.5" aria-live="polite">
                  <div className="flex justify-between text-[11.5px] text-ink-muted">
                    <span>Mengunggah dan memproses batch...</span>
                    <span>{batchProgress}%</span>
                  </div>
                  <div
                    className="h-2 overflow-hidden rounded-full bg-line"
                    role="progressbar"
                    aria-label="Progres upload batch"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={batchProgress}
                  >
                    <div
                      className="h-full rounded-full bg-cobalt transition-[width]"
                      style={{ width: `${batchProgress}%` }}
                    />
                  </div>
                </div>
              )}

              <div className="flex flex-wrap justify-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  icon={FileSpreadsheet}
                  disabled={batchLoading}
                  onClick={() => batchFileInputRef.current?.click()}
                >
                  {batchFile ? 'Ganti File' : 'Pilih File'}
                </Button>
                {batchLoading ? (
                  <Button
                    type="button"
                    variant="danger"
                    size="sm"
                    onClick={handleBatchCancel}
                  >
                    Batalkan
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    icon={UploadCloud}
                    disabled={!batchFile}
                    onClick={handleBatchUpload}
                  >
                    Jalankan Prediksi Batch
                  </Button>
                )}
              </div>
            </div>
          )}
        </Card>

        {/* Panel kanan: hasil */}
        <Card padding="p-5" className="xl:col-span-7">
          {predTab === 'batch' ? (
            batchResult ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-[18px] font-bold text-ink">
                      Hasil Prediksi Batch
                    </h2>
                    <p className="mt-1 text-[12px] text-ink-muted">
                      Model: {formatAnalysisTitle(modelAna)}
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-[12px] font-medium text-teal-700">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Selesai
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    ['Diprediksi', batchResult.total],
                    ['Baris input', batchResult.report?.input_rows],
                    ['Dihapus', (batchResult.report?.removed_missing || 0) +
                      (batchResult.report?.removed_invalid || 0) +
                      (batchResult.report?.removed_duplicates || 0)],
                    ['Segmen', batchResult.names?.length || 0],
                  ].map(([label, value]) => (
                    <div key={label} className="rounded-lg border border-line p-3">
                      <div className="text-[11px] text-ink-muted">{label}</div>
                      <div className="mt-1 font-kpi text-[20px] text-ink">
                        {formatNumber(value)}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="rounded-lg bg-canvas px-3 py-2 text-[11.5px] text-ink-muted">
                  Baris dibersihkan: {formatNumber(batchResult.report?.removed_missing || 0)} kosong,{' '}
                  {formatNumber(batchResult.report?.removed_invalid || 0)} tidak valid,{' '}
                  {formatNumber(batchResult.report?.removed_duplicates || 0)} duplikat.
                </div>

                <div className="overflow-x-auto rounded-lg border border-line">
                  <table className="w-full min-w-[680px] text-left text-[12px] tabular">
                    <thead className="bg-canvas/70 text-ink-muted">
                      <tr>
                        <th scope="col" className="px-3 py-2.5 font-medium">Customer ID</th>
                        <th scope="col" className="px-3 py-2.5 font-medium">R / F / M</th>
                        <th scope="col" className="px-3 py-2.5 font-medium">Segmen</th>
                        <th scope="col" className="px-3 py-2.5 font-medium">Skor &amp; Level</th>
                        <th scope="col" className="px-3 py-2.5 font-medium">Rekomendasi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {batchPageItems.map((item) => {
                        const segmentIndex = Math.max(
                          0,
                          (batchResult.names || []).indexOf(item.segment)
                        );
                        const levelStyle =
                          LEVEL_STYLES[item.level] || LEVEL_STYLES.Sedang;
                        return (
                          <tr key={item.customer_id}>
                            <td className="px-3 py-2.5 font-medium text-ink">
                              {item.customer_id}
                            </td>
                            <td className="px-3 py-2.5 whitespace-nowrap text-ink-muted">
                              {formatNumber(item.recency)} / {formatNumber(item.frequency)} / {formatDecimal(item.monetary, 2)}
                            </td>
                            <td className="px-3 py-2.5 whitespace-nowrap">
                              <span
                                className="mr-1.5 inline-block h-2 w-2 rounded-full"
                                style={{ backgroundColor: getClusterColor(segmentIndex) }}
                                aria-hidden="true"
                              />
                              {item.segment}
                            </td>
                            <td className="px-3 py-2.5 whitespace-nowrap">
                              <span className="mr-1.5 font-semibold text-ink">
                                {formatDecimal(item.loyalty_score, 1)}
                              </span>
                              <Badge variant={levelStyle.badgeVariant} size="sm">
                                {item.level}
                              </Badge>
                            </td>
                            <td className="max-w-[240px] px-3 py-2.5 text-ink-muted">
                              {item.recommended_action || '—'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-ink-muted">
                  <span>
                    Menampilkan {formatNumber((currentBatchPage - 1) * BATCH_PAGE_SIZE + 1)}–
                    {formatNumber(Math.min(currentBatchPage * BATCH_PAGE_SIZE, batchItems.length))} dari{' '}
                    {formatNumber(batchItems.length)} hasil
                  </span>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={currentBatchPage <= 1}
                      onClick={() => setBatchPage((page) => Math.max(1, page - 1))}
                    >
                      Sebelumnya
                    </Button>
                    <span>{currentBatchPage} / {batchTotalPages}</span>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={currentBatchPage >= batchTotalPages}
                      onClick={() =>
                        setBatchPage((page) => Math.min(batchTotalPages, page + 1))
                      }
                    >
                      Berikutnya
                    </Button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-12 text-center space-y-2">
                <h2 className="font-display text-[16px] font-bold text-ink">
                  Hasil Prediksi Batch
                </h2>
                <p className="text-[13px] text-ink-muted mt-1 max-w-md mx-auto leading-relaxed">
                  Pilih file RFM, lalu jalankan prediksi untuk melihat segmen, skor loyalitas, level, dan rekomendasi setiap pelanggan.
                </p>
              </div>
            )
          ) : !predResult ? (
            <div className="py-12 text-center">
              <h2 className="font-display text-[16px] font-bold text-ink">
                Hasil Penilaian Pelanggan
              </h2>
              <p className="text-[13px] text-ink-muted mt-1 max-w-md mx-auto leading-relaxed">
                Masukkan nilai Recency, Frequency, dan Monetary untuk melihat segmen dan tingkat loyalitas aktual dari backend.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-display text-[18px] font-bold text-ink">
                  Hasil Penilaian
                </h2>
                <span className="text-[12px] text-ink-muted">
                  Model: {formatAnalysisTitle(modelAna)} ({clusterNames.length || (modelAna.config?.c ?? 4)} Cluster)
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="border border-line rounded-lg p-4">
                  <div className="text-[12px] text-ink-muted">
                    Segmen Pelanggan (FCM)
                  </div>
                  <div className="font-display text-[18px] font-bold text-ink mt-1 flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: getClusterColor(predResult.domIdx) }}
                      aria-hidden="true"
                    />
                    <span>{predResult.segment}</span>
                  </div>
                  <div className="text-[12px] text-ink-muted tabular mt-1">
                    Keanggotaan dominan {formatDecimal(predResult.segmentDegree, 3)}
                  </div>
                </div>

                <div className="border border-line rounded-lg p-4">
                  <div className="text-[12px] text-ink-muted">
                    Skor Loyalitas Mamdani
                  </div>
                  <div className="flex flex-wrap items-baseline gap-2 mt-1">
                    <span className="font-kpi text-[24px] text-cobalt tabular">
                      {formatDecimal(predResult.score, 2)} / 100
                    </span>
                    <Badge
                      variant={(LEVEL_STYLES[predResult.level] || LEVEL_STYLES.Sedang).badgeVariant}
                      size="sm"
                    >
                      {predResult.level}
                    </Badge>
                  </div>
                </div>
              </div>

              <div className="space-y-2 text-[13px] tabular">
                <div className="flex items-baseline justify-between text-[12px] text-ink-muted">
                  <span className="font-medium">Keanggotaan Cluster</span>
                  <span>Bukan probabilitas</span>
                </div>
                {clusterNames.map((name, idx) => (
                  <div key={name} className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-ink">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: getClusterColor(idx) }}
                        aria-hidden="true"
                      />
                      {name}
                    </span>
                    <span className="font-medium text-ink">
                      μ = {formatDecimal(predResult.mu[idx] ?? 0, 3)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="p-3 rounded-lg bg-canvas border border-line text-[13px] text-ink space-y-1">
                <span className="block text-[11.5px] font-medium text-ink-muted">
                  Aturan Mamdani yang aktif ({predResult.activeRules.length})
                </span>
                {predResult.activeRules.length > 0 ? (
                  predResult.activeRules.map((rule) => (
                    <div key={rule.id} className="flex flex-wrap justify-between gap-2">
                      <span>
                        #{rule.id} IF R = {rule.recency}, F = {rule.frequency}, M = {rule.monetary} → {rule.level}
                      </span>
                      <span className="text-ink-muted tabular">
                        α = {formatDecimal(rule.activation, 4)}
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="text-[12.5px] text-ink-muted">
                    Backend tidak mengembalikan aturan aktif.
                  </p>
                )}
              </div>

              <div className="text-[13px] text-ink-muted leading-relaxed">
                <strong className="text-ink">Rekomendasi:</strong>{' '}
                {predResult.rec || '—'}
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
