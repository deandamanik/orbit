import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Cpu, FileSpreadsheet } from 'lucide-react';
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
  LEVEL_STYLES,
  formatAnalysisTitle,
  formatDecimal,
  getClusterColor,
} from '../lib/format';

export default function CustomerPredictionPage() {
  const navigate = useNavigate();
  const { analyses, activeAnalysisId } = useAnalysis();
  const predictRequestRef = useRef(0);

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

  const handleModelChange = (nextId) => {
    predictRequestRef.current += 1;
    setSelectedModelId(nextId);
    setPredState({ signature: '', result: null });
    setFormError('');
    setPredicting(false);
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
            <div className="border-2 border-dashed border-line rounded-xl p-6 text-center bg-canvas/40 space-y-3">
              <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center mx-auto">
                <FileSpreadsheet className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="text-[13.5px] font-medium text-ink">
                Batch Upload Belum Tersedia
              </div>
              <p className="text-[12px] text-ink-muted leading-relaxed">
                Endpoint backend <code className="font-mono">POST /analyses/{'{id}'}/predict-batch</code> belum tersedia pada kontrak backend saat ini. Gunakan tab <strong className="text-ink">Input RFM Manual</strong> untuk prediksi tunggal.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled
                aria-disabled="true"
                className="opacity-60 cursor-not-allowed"
              >
                Pilih File (Menunggu Endpoint Backend)
              </Button>
            </div>
          )}
        </Card>

        {/* Panel kanan: hasil */}
        <Card padding="p-5" className="xl:col-span-7">
          {predTab === 'batch' ? (
            <div className="py-12 text-center space-y-2">
              <h2 className="font-display text-[16px] font-bold text-ink">
                Prediksi Batch Menunggu Dukungan Backend
              </h2>
              <p className="text-[13px] text-ink-muted mt-1 max-w-md mx-auto leading-relaxed">
                Prediksi massal memerlukan endpoint <code className="font-mono">POST /api/v1/analyses/{'{analysis_id}'}/predict-batch</code> pada backend ORBIT yang saat ini belum tersedia.
              </p>
            </div>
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
