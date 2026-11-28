import { useEffect, useState } from 'react';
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

  const clusterNames = Object.keys(customer.clusterMemberships || {});
  const levelStyle = LEVEL_STYLES[customer.level] || LEVEL_STYLES.Sedang;
  const arcTotal = 125.6;
  const safeScore = Math.max(0, Math.min(100, customer.score ?? 0));
  const arcOffset = (arcTotal - (safeScore / 100) * arcTotal).toFixed(1);

  return (
    <div className="space-y-5">
      {/* RFM Metrics Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 border border-line rounded-2xl divide-y sm:divide-y-0 sm:divide-x divide-line bg-surface tabular overflow-hidden">
        <div className="p-4">
          <div className="text-[12px] text-ink-muted">Recency</div>
          <div className="font-kpi text-[22px] text-ink mt-1">{formatNumber(customer.recency)} hari</div>
        </div>
        <div className="p-4">
          <div className="text-[12px] text-ink-muted">Frequency</div>
          <div className="font-kpi text-[22px] text-ink mt-1">{formatNumber(customer.frequency)} invoice</div>
        </div>
        <div className="p-4">
          <div className="text-[12px] text-ink-muted">Monetary</div>
          <div className="font-kpi text-[22px] text-ink mt-1">{formatGBP(customer.monetary)}</div>
        </div>
      </div>

      {/* Dominant Segment & Mamdani Loyalty Gauge */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Card padding="p-4">
          <div className="text-[12px] text-ink-muted">Segmen Pelanggan (FCM)</div>
          <div className="font-display text-[18px] font-bold text-ink mt-1 flex items-center gap-2">
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{ backgroundColor: getClusterColor(customer.domIdx) }}
              aria-hidden="true"
            />
            <span>{customer.segment}</span>
          </div>
          <div className="text-[12px] text-ink-muted tabular mt-1">
            Keanggotaan dominan: {formatDecimal(customer.segmentDegree, 2)} (bukan probabilitas)
          </div>
          {customer.segmentDegree != null && customer.segmentDegree < 0.5 && (
            <div className="mt-2 text-[11.5px] text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-2 py-1">
              Pelanggan perbatasan: keanggotaan tersebar di beberapa segmen.
            </div>
          )}
        </Card>

        <Card padding="p-4 flex items-center justify-between gap-3">
          <div>
            <div className="text-[12px] text-ink-muted">Skor Loyalitas Mamdani</div>
            <div className="flex items-baseline gap-1.5 mt-1">
              <span className="font-kpi text-[28px] text-cobalt tabular leading-none">
                {formatDecimal(customer.score, 1)}
              </span>
              <span className="text-[12px] text-ink-muted">/ 100</span>
            </div>
            <div className="mt-1.5">
              <Badge variant={levelStyle.badgeVariant} size="sm">
                {customer.level}
              </Badge>
            </div>
          </div>

          <svg
            width="92"
            height="54"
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
              strokeDashoffset={arcOffset}
            />
          </svg>
        </Card>
      </div>

      {/* Cluster Membership Distribution */}
      <Card padding="p-5">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="font-display text-[15px] font-bold text-ink">Keanggotaan Cluster FCM</h3>
          <span className="text-[11.5px] text-ink-muted">Jumlah seluruh derajat = 1</span>
        </div>
        <div className="mt-3 h-3 w-full rounded-full overflow-hidden flex gap-0.5 bg-canvas">
          {customer.mu.map((m, idx) => (
            <div
              key={clusterNames[idx] || idx}
              style={{ width: `${Math.round(m * 100)}%`, backgroundColor: getClusterColor(idx) }}
            />
          ))}
        </div>
        <div className="mt-3.5 space-y-2 text-[13px] tabular">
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
              <span className="font-medium text-ink">μ = {formatDecimal(customer.mu[idx] ?? 0, 2)}</span>
            </div>
          ))}
        </div>
      </Card>

      {/* Input Fuzzification */}
      <Card padding="p-5">
        <h3 className="font-display text-[15px] font-bold text-ink">Fuzzifikasi Input Mamdani</h3>
        <p className="text-[12px] text-ink-muted mt-0.5">
          Derajat keanggotaan nilai RFM pelanggan pada himpunan Rendah, Sedang, dan Tinggi.
        </p>
        <div className="mt-3 space-y-3">
          {Object.entries(customer.inputMemberships || {}).map(([variable, terms]) => (
            <div key={variable}>
              <div className="text-[12.5px] font-medium text-ink mb-1">{VARIABLE_LABELS[variable] || variable}</div>
              <div className="grid grid-cols-3 gap-2 text-[11.5px] tabular">
                {Object.entries(terms).map(([term, degree]) => (
                  <div key={term}>
                    <div className="flex justify-between text-ink-muted">
                      <span>{term}</span>
                      <span className="text-ink font-medium">{formatDecimal(degree, 2)}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-canvas overflow-hidden mt-1">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${Math.round(degree * 100)}%`, backgroundColor: TERM_COLORS[term] }}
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
      <Card padding="p-5 space-y-4">
        <div>
          <h3 className="font-display text-[14px] font-bold text-ink">
            Aturan Mamdani yang Aktif ({customer.activeRules.length})
          </h3>
          {customer.activeRules.length === 0 ? (
            <p className="mt-2 text-[12.5px] text-ink-muted">Tidak ada aturan aktif yang dikembalikan backend.</p>
          ) : (
            <div className="mt-2 space-y-2">
              {customer.activeRules.map((rule) => {
                const style = LEVEL_STYLES[rule.level] || LEVEL_STYLES.Sedang;
                return (
                  <div key={rule.id} className="p-3 rounded-lg bg-canvas border border-line text-[12.5px] text-ink">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span>
                        <span className="text-ink-muted">#{rule.id}</span> IF R = <strong>{rule.recency}</strong> AND F ={' '}
                        <strong>{rule.frequency}</strong> AND M = <strong>{rule.monetary}</strong>
                      </span>
                      <Badge variant={style.badgeVariant} size="sm">
                        {rule.level}
                      </Badge>
                    </div>
                    <div className="mt-2 flex items-center gap-2">
                      <div className="h-1.5 flex-1 rounded-full bg-surface overflow-hidden border border-line">
                        <div className="h-full rounded-full bg-cobalt" style={{ width: `${Math.round(rule.activation * 100)}%` }} />
                      </div>
                      <span className="text-[11.5px] text-ink-muted tabular w-24 text-right">
                        α = {formatDecimal(rule.activation, 2)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          <p className="text-[11.5px] text-ink-muted mt-2 leading-relaxed">
            Kekuatan α = min(derajat R, F, M). Semua aturan aktif digabung (agregasi max) lalu di-defuzzifikasi dengan
            metode centroid menjadi skor {formatDecimal(customer.score, 1)}.
          </p>
        </div>

        <div className="pt-3 border-t border-line">
          <h3 className="font-display text-[14px] font-bold text-ink">Rekomendasi Pelanggan</h3>
          <p className="mt-1 text-[13.5px] text-ink-muted leading-relaxed">{customer.rec || '—'}</p>
        </div>
      </Card>
    </div>
  );
}
