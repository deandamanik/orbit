import { Badge, Card } from '../ui';
import {
  LEVEL_STYLES,
  deriveRuleIllustration,
  formatAnalysisTitle,
  formatDecimal,
  formatGBP,
  formatNumber,
  getClusterColor,
  scoreToLevel,
} from '../../data/mockAnalyses';

export default function CustomerDetailContent({ analysis, customerId }) {
  if (!analysis) return null;

  const customer = analysis.customers?.find((item) => item.id === customerId);

  if (!customer) {
    return (
      <Card padding="p-8" className="text-center">
        <h3 className="font-display text-[18px] font-bold text-ink">
          Customer ID #{customerId || '—'} Tidak Ditemukan
        </h3>
        <p className="text-[13.5px] text-ink-muted mt-1.5 max-w-lg mx-auto leading-relaxed">
          Saat ini tersedia {analysis.customers?.length || 0} sampel pelanggan dari total{' '}
          {formatNumber(analysis.customerCount)} pelanggan pada{' '}
          <strong className="text-ink font-medium">
            {formatAnalysisTitle(analysis)}
          </strong>
          . Pencarian seluruh ID belum tersedia.
        </p>
      </Card>
    );
  }

  const domIdx = customer.mu.indexOf(Math.max(...customer.mu));
  const domCluster = analysis.clusters?.[domIdx];
  const level = scoreToLevel(customer.score);
  const levelStyle = LEVEL_STYLES[level] || LEVEL_STYLES.Sedang;
  const ruleInfo = deriveRuleIllustration(customer, analysis.mfPeaks);
  const arcTotal = 125.6;
  const arcOffset = (arcTotal - (customer.score / 100) * arcTotal).toFixed(1);

  return (
    <div className="space-y-5">
      {/* RFM Metrics Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 border border-line rounded-2xl divide-y sm:divide-y-0 sm:divide-x divide-line bg-surface tabular overflow-hidden">
        <div className="p-4">
          <div className="text-[12px] text-ink-muted">Recency</div>
          <div className="font-kpi text-[22px] text-ink mt-1">
            {customer.recency} hari
          </div>
        </div>
        <div className="p-4">
          <div className="text-[12px] text-ink-muted">Frequency</div>
          <div className="font-kpi text-[22px] text-ink mt-1">
            {customer.frequency} invoice
          </div>
        </div>
        <div className="p-4">
          <div className="text-[12px] text-ink-muted">Monetary</div>
          <div className="font-kpi text-[22px] text-ink mt-1">
            {formatGBP(customer.monetary)}
          </div>
        </div>
      </div>

      {/* Dominant Segment & Mamdani Loyalty Gauge */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Card padding="p-4">
          <div className="text-[12px] text-ink-muted">Segmen Pelanggan</div>
          <div className="font-display text-[18px] font-bold text-ink mt-1 flex items-center gap-2">
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{ backgroundColor: getClusterColor(domIdx) }}
              aria-hidden="true"
            />
            <span>{domCluster ? domCluster.segment : '—'}</span>
          </div>
          <div className="text-[12px] text-ink-muted tabular mt-1">
            Keanggotaan Dominan: {formatDecimal(Math.max(...customer.mu), 2)} (bukan probabilitas)
          </div>
        </Card>

        <Card padding="p-4 flex items-center justify-between gap-3">
          <div>
            <div className="text-[12px] text-ink-muted">
              Skor Loyalitas Mamdani
            </div>
            <div className="flex items-baseline gap-1.5 mt-1">
              <span className="font-kpi text-[28px] text-cobalt tabular leading-none">
                {customer.score}
              </span>
              <span className="text-[12px] text-ink-muted">/ 100</span>
            </div>
            <div className="mt-1.5">
              <Badge variant={levelStyle.badgeVariant} size="sm">
                {level}
              </Badge>
            </div>
          </div>

          <svg
            width="92"
            height="54"
            viewBox="0 0 100 58"
            className="shrink-0"
            role="img"
            aria-label={`Skor loyalitas ${customer.score} dari 100`}
          >
            <path
              d="M 10 50 A 40 40 0 0 1 90 50"
              fill="none"
              stroke="#EEF1FF"
              strokeWidth="10"
              strokeLinecap="round"
            />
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
          <h3 className="font-display text-[15px] font-bold text-ink">
            Keanggotaan Cluster
          </h3>
          <span className="text-[11.5px] text-ink-muted">
            Bukan probabilitas
          </span>
        </div>
        <div className="mt-3 h-3 w-full rounded-full overflow-hidden flex gap-0.5 bg-canvas">
          {customer.mu.map((m, idx) => (
            <div
              key={analysis.clusters?.[idx]?.code || idx}
              style={{
                width: `${Math.round(m * 100)}%`,
                backgroundColor: getClusterColor(idx),
              }}
            />
          ))}
        </div>
        <div className="mt-3.5 space-y-2 text-[13px] tabular">
          {(analysis.clusters || []).map((cl, idx) => (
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
                μ = {formatDecimal(customer.mu[idx] ?? 0, 2)}
              </span>
            </div>
          ))}
        </div>
      </Card>

      {/* Mamdani Rule & Recommendation */}
      <Card padding="p-5 space-y-4">
        <div>
          <h3 className="font-display text-[14px] font-bold text-ink">
            Aturan Mamdani Terkait
          </h3>
          <div className="mt-2 p-3 rounded-lg bg-canvas border border-line text-[13px] text-ink">
            {ruleInfo
              ? ruleInfo.text
              : 'Aturan Mamdani terkait belum tersedia.'}
          </div>
          <p className="text-[11.5px] text-ink-muted mt-1.5 leading-relaxed">
            Catatan: Contoh aturan utama di atas bersifat ilustratif; hasil inferensi aktual dapat melibatkan kombinasi beberapa aturan.
          </p>
        </div>

        <div className="pt-3 border-t border-line">
          <h3 className="font-display text-[14px] font-bold text-ink">
            Rekomendasi Pelanggan
          </h3>
          <p className="mt-1 text-[13.5px] text-ink-muted leading-relaxed">
            {customer.rec}
          </p>
        </div>
      </Card>
    </div>
  );
}
