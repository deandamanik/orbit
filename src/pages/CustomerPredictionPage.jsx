import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Cpu } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  PageHeader,
} from '../components/ui';
import { useAnalysis } from '../context/useAnalysis';
import { useAuth } from '../context/useAuth';
import { requestBackend } from '../lib/backendApi';
import {
  LEVEL_STYLES,
  formatAnalysisTitle,
  formatDecimal,
  getClusterColor,
} from '../data/mockAnalyses';

export default function CustomerPredictionPage() {
  const navigate = useNavigate();
  const { activeAnalysis } = useAnalysis();
  const { session } = useAuth();

  const [apiState, setApiState] = useState({
    key: '',
    loading: false,
    model: null,
    error: '',
  });
  const [retryCount, setRetryCount] = useState(0);
  const [recencyInput, setRecencyInput] = useState('25');
  const [frequencyInput, setFrequencyInput] = useState('12');
  const [monetaryInput, setMonetaryInput] = useState('4200');
  const [formError, setFormError] = useState('');
  const [predError, setPredError] = useState('');
  const [predLoading, setPredLoading] = useState(false);
  const [predResult, setPredResult] = useState(null);
  const analysisId = activeAnalysis?.id;
  const token = session?.accessToken;
  const resourceKey = `${analysisId || ''}:${token || ''}:${retryCount}`;

  useEffect(() => {
    if (!analysisId) return undefined;

    let cancelled = false;

    requestBackend(
      `/analyses/${encodeURIComponent(analysisId)}/segments?limit=1`,
      { token }
    )
      .then((model) => {
        if (!cancelled) {
          setApiState({
            key: resourceKey,
            loading: false,
            model,
            error: '',
          });
        }
      })
      .catch((error) => {
        if (!cancelled) {
          setApiState({
            key: resourceKey,
            loading: false,
            model: null,
            error: error.message,
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [analysisId, token, resourceKey, retryCount]);

  const currentApiState =
    apiState.key === resourceKey ? apiState : { loading: Boolean(analysisId) };

  if (!activeAnalysis) {
    return (
      <div className="space-y-6 page-animate">
        <PageHeader
          title="Customer Prediction"
          description="Prediksi segmentasi dan loyalitas pelanggan melalui model backend."
        />
        <EmptyState
          icon={Cpu}
          title="Membutuhkan Dataset Aktif"
          description="Pilih analisis backend yang sudah memiliki model fuzzy untuk menjalankan prediksi."
          primaryAction={{
            label: 'Buka Fuzzy Model',
            onClick: () => navigate('/analysis/model'),
          }}
        />
      </div>
    );
  }

  if (currentApiState.loading) {
    return (
      <div className="space-y-6 page-animate">
        <PageHeader
          title="Customer Prediction"
          description={`Memeriksa model backend untuk ${formatAnalysisTitle(activeAnalysis)}.`}
        />
        <Card padding="p-8 text-center text-[13px] text-ink-muted">
          Memeriksa ketersediaan model...
        </Card>
      </div>
    );
  }

  if (currentApiState.error) {
    return (
      <div className="space-y-6 page-animate">
        <PageHeader
          title="Customer Prediction"
          description={`Model untuk ${formatAnalysisTitle(activeAnalysis)}.`}
        />
        <Card padding="p-6" className="space-y-3">
          <div role="alert" className="text-[13px] text-red-700">
            Gagal memeriksa model backend: {currentApiState.error}
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setRetryCount((count) => count + 1)}
          >
            Coba lagi
          </Button>
        </Card>
      </div>
    );
  }

  if (currentApiState.model?.status === 'not_run') {
    return (
      <div className="space-y-6 page-animate">
        <PageHeader
          title="Customer Prediction"
          description={`Model untuk ${formatAnalysisTitle(activeAnalysis)}.`}
        />
        <EmptyState
          icon={Cpu}
          title="Model Belum Dijalankan"
          description="Backend menyatakan model fuzzy untuk analisis ini belum dijalankan."
          primaryAction={{
            label: 'Buka Fuzzy Model',
            onClick: () => navigate('/analysis/model'),
          }}
        />
      </div>
    );
  }

  const model = currentApiState.model;
  const clusters = model?.names || [];

  const handleManualSubmit = async (event) => {
    event.preventDefault();
    const recency = Number(recencyInput);
    const frequency = Number(frequencyInput);
    const monetary = Number(monetaryInput);

    if (
      recencyInput.trim() === '' ||
      frequencyInput.trim() === '' ||
      monetaryInput.trim() === '' ||
      !Number.isInteger(recency) ||
      recency < 0 ||
      !Number.isInteger(frequency) ||
      frequency < 1 ||
      !Number.isFinite(monetary) ||
      monetary < 0
    ) {
      setFormError(
        'Recency harus bilangan bulat ≥ 0, Frequency bilangan bulat ≥ 1, dan Monetary ≥ 0 GBP.'
      );
      return;
    }

    setFormError('');
    setPredError('');
    setPredResult(null);
    setPredLoading(true);
    try {
      const result = await requestBackend(
        `/analyses/${encodeURIComponent(analysisId)}/predict`,
        {
          token,
          method: 'POST',
          body: { recency, frequency, monetary },
        }
      );
      setPredResult(result);
    } catch (error) {
      setPredError(error.message);
    } finally {
      setPredLoading(false);
    }
  };

  const dominantIndex = Number.isInteger(predResult?.fcm_label)
    ? predResult.fcm_label
    : 0;
  const levelStyle =
    LEVEL_STYLES[predResult?.level] || LEVEL_STYLES.Sedang;

  return (
    <div className="space-y-6 page-animate">
      <PageHeader
        title="Customer Prediction"
        description="Prediksi segmentasi dan tingkat loyalitas menggunakan model dari backend."
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <Card padding="p-5 space-y-4" className="xl:col-span-5 h-fit">
          <div>
            <div className="text-[12px] text-ink-muted">Model aktif</div>
            <div className="text-[14px] font-semibold text-ink mt-1">
              {formatAnalysisTitle(activeAnalysis)} · {clusters.length} segmen
            </div>
          </div>

          <div
            role="tablist"
            aria-label="Mode input penilaian pelanggan"
            className="flex w-full rounded-full border border-line bg-canvas p-0.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected="true"
              className="flex-1 rounded-full bg-surface px-3.5 py-1.5 text-[12.5px] font-medium text-ink shadow-sm"
            >
              Input RFM Manual
            </button>
            <button
              type="button"
              role="tab"
              aria-selected="false"
              aria-disabled="true"
              disabled
              title="Backend belum menyediakan prediksi batch"
              className="flex-1 rounded-full px-3.5 py-1.5 text-[12.5px] text-ink-muted opacity-60 cursor-not-allowed"
            >
              Batch Upload
            </button>
          </div>

          <form onSubmit={handleManualSubmit} className="space-y-3.5" noValidate>
              {formError && (
                <div
                  role="alert"
                  className="text-[12.5px] text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2"
                >
                  {formError}
                </div>
              )}
              {predError && (
                <div
                  role="alert"
                  className="text-[12.5px] text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2"
                >
                  Prediksi gagal: {predError}
                </div>
              )}

              <Input
                id="pred-recency"
                label="Recency (hari sejak transaksi terakhir, bilangan bulat ≥ 0)"
                type="number"
                min="0"
                step="1"
                value={recencyInput}
                onChange={(event) => setRecencyInput(event.target.value)}
                className="tabular"
              />
              <Input
                id="pred-frequency"
                label="Frequency (jumlah invoice unik, bilangan bulat ≥ 1)"
                type="number"
                min="1"
                step="1"
                value={frequencyInput}
                onChange={(event) => setFrequencyInput(event.target.value)}
                className="tabular"
              />
              <Input
                id="pred-monetary"
                label="Monetary (total belanja dalam GBP, ≥ 0)"
                type="number"
                min="0"
                step="any"
                value={monetaryInput}
                onChange={(event) => setMonetaryInput(event.target.value)}
                className="tabular"
              />

              <Button
                type="submit"
                variant="primary"
                pill
                size="md"
                disabled={predLoading}
                className="w-full text-[13px]"
              >
                {predLoading ? 'Memproses Prediksi...' : 'Jalankan Prediksi'}
              </Button>

              <p className="text-[12px] text-ink-muted leading-relaxed">
                Batch Upload belum tersedia karena backend belum memiliki endpoint prediksi batch.
              </p>
          </form>
        </Card>

        <Card padding="p-5" className="xl:col-span-7">
          {!predResult ? (
            <div className="py-12 text-center">
              <h2 className="font-display text-[16px] font-bold text-ink">
                Hasil Penilaian Pelanggan
              </h2>
              <p className="text-[13px] text-ink-muted mt-1 max-w-md mx-auto leading-relaxed">
                Masukkan Recency, Frequency, dan Monetary untuk meminta hasil prediksi aktual dari backend.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-display text-[18px] font-bold text-ink">
                  Hasil Prediksi Backend
                </h2>
                <span className="text-[12px] text-ink-muted">
                  Model: {formatAnalysisTitle(activeAnalysis)}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="border border-line rounded-lg p-4">
                  <div className="text-[12px] text-ink-muted">
                    Segmen Pelanggan
                  </div>
                  <div className="font-display text-[18px] font-bold text-ink mt-1 flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: getClusterColor(dominantIndex) }}
                      aria-hidden="true"
                    />
                    <span>{predResult.segment}</span>
                  </div>
                  <div className="text-[12px] text-ink-muted mt-1">
                    Derajat segmen: {formatDecimal(predResult.segment_degree, 3)}
                  </div>
                </div>

                <div className="border border-line rounded-lg p-4">
                  <div className="text-[12px] text-ink-muted">
                    Tingkat Loyalitas
                  </div>
                  <div className="flex flex-wrap items-baseline gap-2 mt-1">
                    <span className="font-kpi text-[24px] text-cobalt tabular">
                      {formatDecimal(predResult.loyalty_score, 2)} / 100
                    </span>
                    <Badge variant={levelStyle.badgeVariant} size="sm">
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
                {clusters.map((segment, index) => (
                  <div key={segment} className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-ink">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: getClusterColor(index) }}
                        aria-hidden="true"
                      />
                      {segment}
                    </span>
                    <span className="font-medium text-ink">
                      μ = {formatDecimal(predResult.membership?.[index] ?? 0, 3)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="p-3 rounded-lg bg-canvas border border-line text-[13px] text-ink">
                <span className="block text-[11.5px] font-medium text-ink-muted mb-0.5">
                  Aturan Mamdani Dominan
                </span>
                Aturan #{predResult.dominant_rule} · aktivasi{' '}
                {formatDecimal(predResult.activation, 4)}
              </div>

              <div className="space-y-2">
                <h3 className="text-[12px] font-semibold text-ink">
                  Aturan Aktif dari API
                </h3>
                {predResult.explanation?.active_rules?.length ? (
                  <ul className="space-y-1.5 text-[12.5px] text-ink-muted">
                    {predResult.explanation.active_rules.map((rule) => (
                      <li key={rule.id}>
                        #{rule.id}: IF Recency {rule.recency}, Frequency{' '}
                        {rule.frequency}, Monetary {rule.monetary} THEN{' '}
                        {rule.level} (aktivasi {formatDecimal(rule.activation, 4)})
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-[12.5px] text-ink-muted">
                    Backend tidak mengembalikan aturan aktif.
                  </p>
                )}
              </div>

              <div className="text-[13px] text-ink-muted leading-relaxed">
                <strong className="text-ink">Rekomendasi:</strong>{' '}
                {predResult.recommended_action}
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
