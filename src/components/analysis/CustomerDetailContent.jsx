import { useEffect, useState } from 'react';
import { AlertTriangle, Lightbulb } from 'lucide-react';
import { Badge, Card } from '../ui';
import { ErrorCard, Spinner } from '../feedback/LoadingState';
import { toCustomerExplanation } from '../../lib/adapters';
import { analysesApi } from '../../lib/endpoints';
import {
  LEVEL_STYLES,
  formatAnalysisTitle,
  formatDecimal,
  formatGBP,
  formatNumber,
  getClusterColor,
} from '../../lib/format';

const TERM_COLORS = { Rendah: '#F58A42', Sedang: '#0D9488', Tinggi: '#3155E7' };
const VARIABLE_LABELS = { recency: 'Recency', frequency: 'Frequency', monetary: 'Monetary' };

/**
 * GET /analyses/{id}/customers/{customerId} → RFM, keanggotaan FCM, derajat fuzzifikasi,
 * aturan Mamdani yang aktif, skor & level loyalitas, serta rekomendasi.
 */
function useCustomerDetail(analysisId, customerId) {
  const key = `${analysisId || ''}|${customerId || ''}`;
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState({ key: null, data: null, error: null });

  useEffect(() => {
    if (!analysisId || !customerId) return undefined;
    let cancelled = false;
    const requestKey = `${analysisId}|${customerId}`;
    analysesApi
      .customer(analysisId, customerId)
      .then((data) => {
        if (!cancelled) setResult({ key: requestKey, data: toCustomerExplanation(data), error: null });
      })
      .catch((error) => {
        if (!cancelled) setResult({ key: requestKey, data: null, error });
      });
    return () => {
      cancelled = true;
    };
  }, [analysisId, customerId, attempt]);

  const isCurrent = result.key === key;
  return {
    loading: Boolean(analysisId && customerId) && !isCurrent,
    data: isCurrent ? result.data : null,
    error: isCurrent ? result.error : null,
    retry: () => {
      setResult({ key: null, data: null, error: null });
      setAttempt((n) => n + 1);
    },
  };
}

export default function CustomerDetailContent({ analysis, customerId }) {
  const { loading, data: customer, error, retry } = useCustomerDetail(analysis?.id, customerId);
  const loadedIdentity = customer ? `${analysis?.id || ''}|${customer.id ?? customerId}` : '';
  const [animatedIdentity, setAnimatedIdentity] = useState('');

  useEffect(() => {
    if (!loadedIdentity) return undefined;
    const raf = window.requestAnimationFrame(() => setAnimatedIdentity(loadedIdentity));
    return () => window.cancelAnimationFrame(raf);
  }, [loadedIdentity]);

  if (!analysis) return null;

  if (!customerId) {
    return (
      <Card padding="p-8" className="text-center">
        <h3 className="font-display text-[18px] font-bold text-ink">Pilih pelanggan</h3>
        <p className="text-[13.5px] text-ink-muted mt-1.5">
          Masukkan Customer ID atau pilih pelanggan dari tabel Customer Segmentation.
        </p>
      </Card>
    );
  }

  if (loading) {
    return (
      <Card padding="p-8" className="text-center" role="status">
        <Spinner className="w-6 h-6 mx-auto" />
        <p className="text-[13px] text-ink-muted mt-3">Memuat detail pelanggan #{customerId}...</p>
      </Card>
    );
  }

  if (error?.status === 404) {
    return (
      <Card padding="p-8" className="text-center">
        <h3 className="font-display text-[18px] font-bold text-ink">
          Customer ID #{customerId} Tidak Ditemukan
        </h3>
        <p className="text-[13.5px] text-ink-muted mt-1.5 max-w-lg mx-auto leading-relaxed">
          ID tersebut tidak ada di antara {formatNumber(analysis.customerCount)} pelanggan pada{' '}
          <strong className="text-ink font-medium">{formatAnalysisTitle(analysis)}</strong>. Periksa kembali penulisan ID.
        </p>
      </Card>
    );
  }

  if (error?.status === 409 || customer?.isPending) {
    return (
      <Card padding="p-8" className="text-center">
        <h3 className="font-display text-[18px] font-bold text-ink">
          Hasil Model Belum Tersedia
        </h3>
        <p className="text-[13.5px] text-ink-muted mt-1.5 max-w-lg mx-auto leading-relaxed">
          {customer?.note || 'Jalankan Fuzzy Model untuk analisis ini agar penjelasan segmen dan loyalitas pelanggan tersedia.'}
        </p>
      </Card>
    );
  }

  if (error) {
    return <ErrorCard title="Gagal memuat detail pelanggan" message={error.message} onRetry={retry} className="mt-0" />;
  }

  if (!customer) return null;

  const isAnimated = animatedIdentity === loadedIdentity;
  const clusterNames = Object.keys(customer.clusterMemberships || {});
  const levelStyle = LEVEL_STYLES[customer.level] || LEVEL_STYLES.Sedang;
  const arcTotal = 125.6;
  const safeScore = Math.max(0, Math.min(100, customer.score ?? 0));
  const arcOffset = (arcTotal - (safeScore / 100) * arcTotal).toFixed(1);

  const variableActuals = {
    recency: `${formatNumber(customer.recency)} hari`,
    frequency: `${formatNumber(customer.frequency)} invoice`,
    monetary: formatGBP(customer.monetary),
  };

  return (
    <div key={loadedIdentity} className="space-y-4">
      {/* RFM Metrics Strip */}
      <div
        className="drawer-stagger grid grid-cols-1 sm:grid-cols-3 border border-line rounded-2xl divide-y sm:divide-y-0 sm:divide-x divide-line bg-surface shadow-card tabular overflow-hidden"
        style={{ animationDelay: '0ms' }}
      >
        <div className="px-4 py-3.5">
          <div className="text-[11.5px] font-medium text-ink-muted">Recency</div>
          <div className="mt-1 flex items-baseline gap-1">
            <span className="font-kpi text-[21px] text-ink leading-none">
              {formatNumber(customer.recency)}
            </span>
            <span className="text-[12px] text-ink-muted">hari</span>
          </div>
        </div>
        <div className="px-4 py-3.5">
          <div className="text-[11.5px] font-medium text-ink-muted">Frequency</div>
          <div className="mt-1 flex items-baseline gap-1">
            <span className="font-kpi text-[21px] text-ink leading-none">
              {formatNumber(customer.frequency)}
            </span>
            <span className="text-[12px] text-ink-muted">invoice</span>
          </div>
        </div>
        <div className="px-4 py-3.5">
          <div className="text-[11.5px] font-medium text-ink-muted">Monetary</div>
          <div className="font-kpi text-[21px] text-ink leading-none mt-1">
            {formatGBP(customer.monetary)}
          </div>
        </div>
      </div>

      {/* Dominant Segment & Mamdani Loyalty Gauge */}
      <div
        className="drawer-stagger grid grid-cols-1 sm:grid-cols-2 gap-3.5"
        style={{ animationDelay: '45ms' }}
      >
        <Card padding="p-4 flex flex-col justify-between">
          <div>
            <div className="text-[11.5px] font-medium text-ink-muted">Segmen Pelanggan (FCM)</div>
            <div className="font-display text-[17px] font-bold text-ink mt-1.5 flex items-center gap-2">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: getClusterColor(customer.domIdx) }}
                aria-hidden="true"
              />
              <span>{customer.segment}</span>
            </div>
            <div className="text-[12px] text-ink-muted tabular mt-1">
              Keanggotaan dominan: <strong className="text-ink font-medium">{formatDecimal(customer.segmentDegree, 2)}</strong>{' '}
              <span className="text-[11px]">(bukan probabilitas)</span>
            </div>
          </div>
          {customer.segmentDegree != null && customer.segmentDegree < 0.5 && (
            <div className="mt-2.5 flex items-start gap-1.5 text-[11.5px] text-amber-800 bg-amber-50/90 rounded-lg px-2.5 py-1.5 leading-snug">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-600" aria-hidden="true" />
              <span>Pelanggan perbatasan: keanggotaan tersebar di beberapa segmen.</span>
            </div>
          )}
        </Card>

        <Card padding="p-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[11.5px] font-medium text-ink-muted">Skor Loyalitas Mamdani</div>
            <div className="flex items-baseline gap-1 mt-1.5">
              <span className="font-kpi text-[28px] text-cobalt tabular leading-none">
                {formatDecimal(customer.score, 1)}
              </span>
              <span className="text-[12px] text-ink-muted">/ 100</span>
            </div>
            <div className="mt-2">
              <Badge variant={levelStyle.badgeVariant} size="sm">
                {customer.level}
              </Badge>
            </div>
          </div>

          <svg
            width="96"
            height="56"
            viewBox="0 0 100 58"
            className="shrink-0"
            role="img"
            aria-label={`Skor loyalitas ${formatDecimal(customer.score, 1)} dari 100`}
          >
            <path d="M 10 50 A 40 40 0 0 1 90 50" fill="none" stroke="#EEF1FF" strokeWidth="10" strokeLinecap="round" />
            <path
              d="M 10 50 A 40 40 0 0 1 90 50"
              fill="none"
              stroke={levelStyle.bar}
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={String(arcTotal)}
              strokeDashoffset={isAnimated ? arcOffset : String(arcTotal)}
              className="transition-[stroke-dashoffset] duration-500 ease-out motion-reduce:transition-none"
            />
          </svg>
        </Card>
      </div>

      {/* Cluster Membership Distribution */}
      <Card
        padding="p-4 sm:p-5 drawer-stagger"
        style={{ animationDelay: '90ms' }}
      >
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="font-display text-[15px] font-bold text-ink">Keanggotaan Cluster FCM</h3>
          <span className="text-[11.5px] text-ink-muted">Jumlah seluruh derajat = 1</span>
        </div>

        <div className="mt-3 h-2.5 w-full rounded-full overflow-hidden flex gap-0.5 bg-canvas">
          {customer.mu.map((m, idx) => (
            <div
              key={clusterNames[idx] || idx}
              className="h-full transition-[width] duration-500 ease-out motion-reduce:transition-none"
              style={{
                width: isAnimated ? `${Math.round(m * 100)}%` : '0%',
                backgroundColor: getClusterColor(idx),
              }}
            />
          ))}
        </div>

        <div className="mt-3.5 space-y-2 text-[12.5px] tabular">
          {clusterNames.map((name, idx) => {
            const muVal = customer.mu[idx] ?? 0;
            const widthPct = Math.round(muVal * 100);
            return (
              <div key={name} className="grid grid-cols-12 items-center gap-2.5">
                <span className="col-span-5 flex items-center gap-2 text-ink min-w-0">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: getClusterColor(idx) }}
                    aria-hidden="true"
                  />
                  <span className="truncate">{name}</span>
                </span>
                <div className="col-span-4 h-1.5 rounded-full bg-canvas overflow-hidden">
                  <div
                    className="h-full rounded-full transition-[width] duration-500 ease-out motion-reduce:transition-none"
                    style={{
                      width: isAnimated ? `${widthPct}%` : '0%',
                      backgroundColor: getClusterColor(idx),
                    }}
                  />
                </div>
                <span className="col-span-3 text-right font-medium text-ink">
                  μ = {formatDecimal(muVal, 2)}
                </span>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Input Fuzzification */}
      <Card
        padding="p-4 sm:p-5 drawer-stagger"
        style={{ animationDelay: '135ms' }}
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-display text-[15px] font-bold text-ink">Fuzzifikasi Input Mamdani</h3>
          <span className="text-[11.5px] text-ink-muted">Derajat himpunan R / S / T</span>
        </div>

        <div className="mt-3 divide-y divide-line/70">
          {Object.entries(customer.inputMemberships || {}).map(([variable, terms]) => (
            <div key={variable} className="py-2.5 first:pt-0 last:pb-0 space-y-1.5">
              <div className="flex items-baseline justify-between gap-2 text-[12px]">
                <span className="font-medium text-ink">{VARIABLE_LABELS[variable] || variable}</span>
                {variableActuals[variable] && (
                  <span className="text-[11px] text-ink-muted tabular">{variableActuals[variable]}</span>
                )}
              </div>
              <div className="grid grid-cols-3 gap-2.5 text-[11.5px] tabular">
                {Object.entries(terms).map(([term, degree]) => (
                  <div key={term}>
                    <div className="flex justify-between text-ink-muted">
                      <span>{term}</span>
                      <span className="text-ink font-medium">{formatDecimal(degree, 2)}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-canvas overflow-hidden mt-1">
                      <div
                        className="h-full rounded-full transition-[width] duration-500 ease-out motion-reduce:transition-none"
                        style={{
                          width: isAnimated ? `${Math.round(degree * 100)}%` : '0%',
                          backgroundColor: TERM_COLORS[term],
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Active Rules & Recommendation */}
      <Card
        padding="p-4 sm:p-5 space-y-4 drawer-stagger"
        style={{ animationDelay: '180ms' }}
      >
        <div>
          <h3 className="font-display text-[14.5px] font-bold text-ink">
            Aturan Mamdani yang Aktif ({customer.activeRules.length})
          </h3>
          {customer.activeRules.length === 0 ? (
            <p className="mt-2 text-[12.5px] text-ink-muted">Tidak ada aturan aktif yang dikembalikan backend.</p>
          ) : (
            <div className="mt-2.5 space-y-2">
              {customer.activeRules.map((rule) => {
                const style = LEVEL_STYLES[rule.level] || LEVEL_STYLES.Sedang;
                return (
                  <div
                    key={rule.id}
                    className="px-3.5 py-2.5 rounded-xl bg-canvas/80 border border-line/70 hover:border-line-hover transition-colors text-[12.5px] text-ink"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="leading-snug">
                        <span className="text-[11.5px] font-medium text-ink-muted mr-1.5 tabular">
                          #{rule.id}
                        </span>
                        IF R = <strong>{rule.recency}</strong> · F = <strong>{rule.frequency}</strong> · M ={' '}
                        <strong>{rule.monetary}</strong>
                      </span>
                      <Badge variant={style.badgeVariant} size="sm">
                        {rule.level}
                      </Badge>
                    </div>
                    <div className="mt-2 flex items-center gap-2.5">
                      <div className="h-1.5 flex-1 rounded-full bg-surface overflow-hidden">
                        <div
                          className="h-full rounded-full bg-cobalt transition-[width] duration-500 ease-out motion-reduce:transition-none"
                          style={{ width: isAnimated ? `${Math.round(rule.activation * 100)}%` : '0%' }}
                        />
                      </div>
                      <span className="text-[11.5px] text-ink-muted tabular w-16 text-right shrink-0">
                        α = {formatDecimal(rule.activation, 2)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          <p className="text-[11.5px] text-ink-muted mt-2.5 leading-relaxed">
            Kekuatan α = min(derajat R, F, M). Semua aturan aktif digabung (agregasi max) lalu di-defuzzifikasi dengan
            metode centroid menjadi skor {formatDecimal(customer.score, 1)}.
          </p>
        </div>

        <div className="rounded-xl bg-cobalt-soft/45 px-3.5 py-3 space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-cobalt">
            <Lightbulb className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Rekomendasi Pelanggan</span>
          </div>
          <p className="text-[13px] text-ink leading-relaxed">{customer.rec || '—'}</p>
        </div>
      </Card>
    </div>
  );
}
