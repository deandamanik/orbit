import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Cpu } from 'lucide-react';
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
import {
  LEVEL_STYLES,
  deriveRuleIllustration,
  formatAnalysisTitle,
  formatDecimal,
  getClusterColor,
} from '../data/mockAnalyses';

const LEVEL_RANGES = {
  'Sangat Rendah': '0 – 19,9',
  Rendah: '20 – 39,9',
  Sedang: '40 – 59,9',
  Tinggi: '60 – 79,9',
  'Sangat Tinggi': '80 – 100',
};

function buildIllustrativePrediction(modelAna, { recency, frequency, monetary }) {
  const clusters = modelAna.clusters || [];
  const ruleInfo = deriveRuleIllustration(
    { recency, frequency, monetary },
    modelAna.mfPeaks
  );
  const level = ruleInfo?.cons || 'Sedang';

  let domIdx = 0;
  if (clusters.length === 3) {
    domIdx =
      level === 'Sangat Tinggi' || level === 'Tinggi'
        ? 0
        : level === 'Sedang'
        ? 1
        : 2;
  } else if (clusters.length >= 4) {
    domIdx =
      level === 'Sangat Tinggi'
        ? 0
        : level === 'Tinggi'
        ? 1
        : level === 'Sedang'
        ? 2
        : 3;
  }

  const weights = clusters.map((_, idx) =>
    idx === domIdx ? 0.68 : 0.32 / Math.max(1, clusters.length - 1)
  );
  const domCluster = clusters[domIdx] || clusters[0];

  return {
    segment: domCluster.segment,
    domIdx,
    mu: weights,
    scoreLabel: `Rentang ${LEVEL_RANGES[level] || '40 – 59,9'}`,
    level,
    ruleText: ruleInfo
      ? ruleInfo.text
      : 'Aturan Mamdani terkait belum tersedia.',
    rec: domCluster.strategy,
  };
}

export default function CustomerPredictionPage() {
  const navigate = useNavigate();
  const { analyses, activeAnalysisId } = useAnalysis();

  const trainedModels = useMemo(
    () =>
      analyses.filter(
        (item) =>
          item.modelStatus === 'completed' &&
          Array.isArray(item.clusters) &&
          item.clusters.length > 0
      ),
    [analyses]
  );

  const [selectedModelId, setSelectedModelId] = useState(
    () =>
      trainedModels.find((m) => m.id === activeAnalysisId)?.id ||
      trainedModels[0]?.id ||
      ''
  );
  const [predTab, setPredTab] = useState('manual');
  const [recencyInput, setRecencyInput] = useState('25');
  const [frequencyInput, setFrequencyInput] = useState('12');
  const [monetaryInput, setMonetaryInput] = useState('4200');
  const [formError, setFormError] = useState('');
  const [predResult, setPredResult] = useState(null);
  const [batchPreview, setBatchPreview] = useState(false);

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
    trainedModels.find((item) => item.id === selectedModelId) || trainedModels[0];

  const batchExamples =
    modelAna.clusters.length === 3
      ? [
          {
            id: 'NEW-01',
            rfm: '10 hari / 18 invoice / £7.200',
            seg: modelAna.clusters[0].segment,
            score: '87 (Sangat Tinggi)',
          },
          {
            id: 'NEW-02',
            rfm: '65 hari / 4 invoice / £1.150',
            seg: modelAna.clusters[1].segment,
            score: '56 (Sedang)',
          },
          {
            id: 'NEW-03',
            rfm: '280 hari / 1 invoice / £210',
            seg: modelAna.clusters[2].segment,
            score: '17 (Sangat Rendah)',
          },
        ]
      : [
          {
            id: 'NEW-01',
            rfm: '10 hari / 18 invoice / £7.200',
            seg: modelAna.clusters[0].segment,
            score: '87 (Sangat Tinggi)',
          },
          {
            id: 'NEW-02',
            rfm: '38 hari / 5 invoice / £1.850',
            seg: modelAna.clusters[1].segment,
            score: '68 (Tinggi)',
          },
          {
            id: 'NEW-03',
            rfm: '280 hari / 1 invoice / £210',
            seg: modelAna.clusters[3].segment,
            score: '17 (Sangat Rendah)',
          },
        ];

  const handleModelChange = (nextId) => {
    setSelectedModelId(nextId);
    setPredResult(null);
    setBatchPreview(false);
    setFormError('');
  };

  const handleManualSubmit = (event) => {
    event.preventDefault();
    const r = Number(recencyInput);
    const f = Number(frequencyInput);
    const m = Number(monetaryInput);

    if (
      recencyInput.trim() === '' ||
      frequencyInput.trim() === '' ||
      monetaryInput.trim() === '' ||
      Number.isNaN(r) ||
      r < 0 ||
      Number.isNaN(f) ||
      f < 1 ||
      Number.isNaN(m) ||
      m <= 0
    ) {
      setFormError(
        'Pastikan Recency ≥ 0 hari, Frequency ≥ 1 invoice, dan Monetary > 0 GBP.'
      );
      return;
    }

    setFormError('');
    setPredResult(
      buildIllustrativePrediction(modelAna, {
        recency: r,
        frequency: f,
        monetary: m,
      })
    );
  };

  return (
    <div className="space-y-6 page-animate">
      <PageHeader
        title="Customer Prediction"
        description="Analisis karakteristik dan tingkat loyalitas pelanggan baru menggunakan model yang tersedia."
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Left Panel: Model Selector & Input Mode */}
        <Card padding="p-5 space-y-4" className="xl:col-span-5 h-fit">
          <Select
            label="Pilih Model Tersedia"
            value={modelAna.id}
            onChange={(e) => handleModelChange(e.target.value)}
            options={trainedModels.map((item) => ({
              value: item.id,
              label: `${item.name} (${item.clusters.length} Cluster)`,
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
                value={recencyInput}
                onChange={(e) => setRecencyInput(e.target.value)}
                className="tabular"
              />

              <Input
                id="pred-frequency"
                label="Frequency (jumlah invoice unik, ≥ 1)"
                type="number"
                min="1"
                value={frequencyInput}
                onChange={(e) => setFrequencyInput(e.target.value)}
                className="tabular"
              />

              <Input
                id="pred-monetary"
                label="Monetary (total belanja dalam GBP, > 0)"
                type="number"
                min="1"
                value={monetaryInput}
                onChange={(e) => setMonetaryInput(e.target.value)}
                className="tabular"
              />

              <Button
                type="submit"
                variant="primary"
                pill
                size="md"
                className="w-full text-[13px]"
              >
                Jalankan Prediksi (Simulasi)
              </Button>
            </form>
          ) : (
            <div className="border-2 border-dashed border-line rounded-xl p-6 text-center bg-canvas/40 space-y-3">
              <div className="text-[13.5px] font-medium text-ink">
                Unggah CSV/XLSX berisi kolom CustomerID, Recency, Frequency, Monetary
              </div>
              <p className="text-[12px] text-ink-muted leading-relaxed">
                Pemrosesan file belum tersedia. Gunakan tombol di bawah untuk melihat contoh hasil batch.
              </p>
              <Button
                variant="primary"
                size="md"
                onClick={() => setBatchPreview(true)}
                className="text-[13px]"
              >
                Tampilkan Contoh Batch (3 Pelanggan)
              </Button>
            </div>
          )}
        </Card>

        {/* Right Panel: Illustrative Result Panel */}
        <Card padding="p-5" className="xl:col-span-7">
          {predTab === 'batch' && batchPreview ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-display text-[18px] font-bold text-ink">
                  Contoh Hasil Batch (Simulasi)
                </h2>
                <span className="text-[12px] text-ink-muted">
                  Model: {formatAnalysisTitle(modelAna)} ({modelAna.clusters.length} Cluster)
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-[13px] tabular">
                  <thead>
                    <tr className="border-b border-line text-[12px] text-ink-muted">
                      <th scope="col" className="py-2.5 px-3 font-medium">ID</th>
                      <th scope="col" className="py-2.5 px-3 font-medium">R / F / M</th>
                      <th scope="col" className="py-2.5 px-3 font-medium">Segmen</th>
                      <th scope="col" className="py-2.5 px-3 font-medium text-right">
                        Contoh Skor &amp; Level
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {batchExamples.map((row) => (
                      <tr key={row.id}>
                        <td className="py-2.5 px-3 font-medium text-ink">{row.id}</td>
                        <td className="py-2.5 px-3 text-ink-muted">{row.rfm}</td>
                        <td className="py-2.5 px-3 text-ink">{row.seg}</td>
                        <td className="py-2.5 px-3 text-right font-semibold text-ink">
                          {row.score}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : !predResult ? (
            <div className="py-12 text-center">
              <h2 className="font-display text-[16px] font-bold text-ink">
                Hasil Penilaian Pelanggan
              </h2>
              <p className="text-[13px] text-ink-muted mt-1 max-w-md mx-auto leading-relaxed">
                Masukkan nilai Recency, Frequency, dan Monetary untuk melihat estimasi segmen dan tingkat loyalitas pelanggan.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-display text-[18px] font-bold text-ink">
                  Hasil Penilaian (Simulasi)
                </h2>
                <span className="text-[12px] text-ink-muted">
                  Model: {formatAnalysisTitle(modelAna)} ({modelAna.clusters.length} Cluster)
                </span>
              </div>

              <p className="text-[12px] text-tangerine-dark bg-tangerine-soft/60 rounded-lg px-3 py-2 leading-relaxed">
                Hasil ini merupakan contoh simulasi berdasarkan model yang dipilih.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="border border-line rounded-lg p-4">
                  <div className="text-[12px] text-ink-muted">
                    Segmen Pelanggan
                  </div>
                  <div className="font-display text-[18px] font-bold text-ink mt-1 flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: getClusterColor(predResult.domIdx) }}
                      aria-hidden="true"
                    />
                    <span>{predResult.segment}</span>
                  </div>
                </div>

                <div className="border border-line rounded-lg p-4">
                  <div className="text-[12px] text-ink-muted">
                    Tingkat Loyalitas
                  </div>
                  <div className="flex flex-wrap items-baseline gap-2 mt-1">
                    <span className="font-kpi text-[22px] text-cobalt tabular">
                      {predResult.scoreLabel}
                    </span>
                    <Badge
                      variant={
                        (LEVEL_STYLES[predResult.level] || LEVEL_STYLES.Sedang)
                          .badgeVariant
                      }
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
                {modelAna.clusters.map((cl, idx) => (
                  <div key={cl.code} className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-ink">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: getClusterColor(idx) }}
                        aria-hidden="true"
                      />
                      {cl.segment}
                    </span>
                    <span className="font-medium text-ink">
                      μ = {formatDecimal(predResult.mu[idx] ?? 0, 2)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="p-3 rounded-lg bg-canvas border border-line text-[13px] text-ink">
                <span className="block text-[11.5px] font-medium text-ink-muted mb-0.5">
                  Aturan Mamdani Terkait
                </span>
                {predResult.ruleText}
              </div>

              <div className="text-[13px] text-ink-muted leading-relaxed">
                <strong className="text-ink">Rekomendasi:</strong>{' '}
                {predResult.rec}
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
