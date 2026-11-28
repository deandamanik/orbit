import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  Compass,
  Download,
  Lightbulb,
} from 'lucide-react';
import { Button, Card, EmptyState, PageHeader } from '../components/ui';
import { useAnalysis } from '../context/useAnalysis';
import {
  exportSampleCsv,
  formatAnalysisTitle,
  formatDecimal,
  formatGBP,
  formatNumber,
  getClusterColor,
} from '../data/mockAnalyses';
import {
  buildCustomerInsightsModel,
  buildSegmentActionDetails,
} from '../lib/insights';

export default function CustomerInsightsPage() {
  const navigate = useNavigate();
  const { activeAnalysis, showToast } = useAnalysis();

  const [exportOpen, setExportOpen] = useState(false);
  const exportMenuRef = useRef(null);

  useEffect(() => {
    if (!exportOpen) return undefined;
    const handleOutside = (event) => {
      if (
        exportMenuRef.current &&
        !exportMenuRef.current.contains(event.target)
      ) {
        setExportOpen(false);
      }
    };
    const handleKey = (event) => {
      if (event.key === 'Escape') setExportOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [exportOpen]);

  const clusters = useMemo(
    () => activeAnalysis?.clusters || [],
    [activeAnalysis]
  );

  const insights = useMemo(
    () => buildCustomerInsightsModel(activeAnalysis),
    [activeAnalysis]
  );

  if (!activeAnalysis) {
    return (
      <div className="space-y-6 page-animate">
        <PageHeader
          title="Customer Insights"
          description="Strategi pelanggan berdasarkan hasil analisis Anda."
        />
        <EmptyState
          icon={Compass}
          title="Membutuhkan Dataset Aktif"
          description="Unggah dataset baru atau pilih analisis dari riwayat untuk melihat Customer Insights."
          primaryAction={{
            label: 'Upload Dataset',
            onClick: () => navigate('/upload'),
          }}
          secondaryAction={{
            label: 'Buka Riwayat Analisis',
            onClick: () => navigate('/history'),
          }}
        />
      </div>
    );
  }

  if (activeAnalysis.modelStatus === 'running') {
    return (
      <div className="space-y-6 page-animate">
        <PageHeader
          title="Customer Insights"
          description="Strategi pelanggan berdasarkan hasil analisis Anda."
        />
        <Card padding="p-8 text-center space-y-3 max-w-xl mx-auto">
          <div className="text-[15px] font-semibold text-ink">
            Model sedang diproses...
          </div>
          <div className="h-2 max-w-md mx-auto rounded-full bg-canvas overflow-hidden">
            <div className="h-full bg-cobalt w-3/4 animate-pulse rounded-full" />
          </div>
          <p className="text-[13px] text-ink-muted">
            Ringkasan insight akan tersedia setelah pemodelan selesai.
          </p>
        </Card>
      </div>
    );
  }

  if (activeAnalysis.modelStatus === 'failed') {
    return (
      <div className="space-y-6 page-animate">
        <PageHeader
          title="Customer Insights"
          description="Strategi pelanggan berdasarkan hasil analisis Anda."
        />
        <EmptyState
          icon={Compass}
          title="Pemodelan Gagal Diselesaikan"
          description={`Pemodelan pada ${formatAnalysisTitle(activeAnalysis)} gagal diselesaikan. Periksa pengaturan dan jalankan ulang melalui Fuzzy Model.`}
          primaryAction={{
            label: 'Buka Fuzzy Model',
            onClick: () => navigate('/analysis/model'),
          }}
        />
      </div>
    );
  }

  if (
    activeAnalysis.modelStatus !== 'completed' ||
    !insights ||
    clusters.length === 0
  ) {
    return (
      <div className="space-y-6 page-animate">
        <PageHeader
          title="Customer Insights"
          description="Strategi pelanggan berdasarkan hasil analisis Anda."
        />
        <EmptyState
          icon={Compass}
          title="Hasil Model Belum Tersedia"
          description={`Analisis ${formatAnalysisTitle(activeAnalysis)} belum memiliki hasil segmentasi. Jalankan model terlebih dahulu untuk menyusun strategi pelanggan.`}
          primaryAction={{
            label: 'Buka Fuzzy Model',
            onClick: () => navigate('/analysis/model'),
          }}
        />
      </div>
    );
  }

  const handleExportCsv = () => {
    setExportOpen(false);
    const count = exportSampleCsv(activeAnalysis);
    if (count > 0) {
      showToast(
        `Mengunduh CSV sampel (${count} pelanggan). Ekspor penuh belum tersedia.`
      );
    } else {
      showToast('Ekspor CSV sampel belum tersedia karena belum ada sampel pelanggan.');
    }
  };

  const handleUnavailableExport = (formatName) => {
    setExportOpen(false);
    showToast(`Ekspor ${formatName} belum tersedia.`);
  };

  const goToSegmentCustomers = (clusterCode) => {
    navigate(`/analysis/customers?cluster=${encodeURIComponent(clusterCode)}`);
  };

  return (
    <div className="space-y-6 page-animate">
      {/* 1. Page Header */}
      <PageHeader
        title="Customer Insights"
        description={
          <>
            Strategi pelanggan berdasarkan hasil analisis Anda (
            <span className="text-ink font-medium">
              {formatAnalysisTitle(activeAnalysis)}
            </span>
            ).
          </>
        }
        actions={
          <div ref={exportMenuRef} className="relative">
            <Button
              variant="outline"
              pill
              size="md"
              onClick={() => setExportOpen((prev) => !prev)}
              aria-expanded={exportOpen}
              aria-haspopup="menu"
              className="text-[13px] px-4 py-2 h-auto gap-2"
            >
              <Download className="w-3.5 h-3.5 text-ink-muted" aria-hidden="true" />
              <span>Export Report</span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-ink-muted transition-transform ${
                  exportOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </Button>

            {exportOpen && (
              <div
                role="menu"
                aria-label="Pilihan ekspor laporan"
                className="absolute right-0 mt-2 w-48 rounded-xl bg-surface border border-line shadow-dropdown py-1.5 z-30 text-[13px]"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={handleExportCsv}
                  className="w-full text-left px-3.5 py-2 text-ink hover:bg-canvas transition-colors cursor-pointer"
                >
                  CSV (Sampel)
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => handleUnavailableExport('XLSX')}
                  className="w-full text-left px-3.5 py-2 text-ink-muted hover:bg-canvas transition-colors cursor-pointer flex items-center justify-between"
                >
                  <span>XLSX</span>
                  <span className="text-[11px]">Belum tersedia</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => handleUnavailableExport('PDF')}
                  className="w-full text-left px-3.5 py-2 text-ink-muted hover:bg-canvas transition-colors cursor-pointer flex items-center justify-between"
                >
                  <span>PDF</span>
                  <span className="text-[11px]">Belum tersedia</span>
                </button>
              </div>
            )}
          </div>
        }
      />

      {/* 2. Compact Analysis Summary */}
      <Card padding="p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="max-w-xl space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-[12px] font-medium text-cobalt">
              <Lightbulb className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Ringkasan Analisis</span>
            </div>
            <p className="text-[14px] text-ink leading-relaxed">
              {insights.summaryText}
            </p>
          </div>

          <div className="grid grid-cols-3 divide-x divide-line lg:shrink-0 pt-4 lg:pt-0 border-t lg:border-t-0 lg:border-l border-line lg:pl-6 tabular">
            <div className="pr-4 sm:pr-6">
              <div className="text-[11.5px] text-ink-muted">Total Pelanggan</div>
              <div className="font-kpi text-[22px] sm:text-[24px] text-ink mt-0.5 leading-tight">
                {formatNumber(insights.total)}
              </div>
            </div>

            <div className="px-4 sm:px-6">
              <div className="text-[11.5px] text-ink-muted">
                {insights.hasLoyaltyDist
                  ? 'Loyalitas Tinggi'
                  : 'Rata-rata Loyalitas'}
              </div>
              <div className="font-kpi text-[22px] sm:text-[24px] text-cobalt mt-0.5 leading-tight">
                {insights.hasLoyaltyDist
                  ? `${insights.highLoyaltyPct}%`
                  : insights.avgLoyaltyScore}
              </div>
            </div>

            <div className="pl-4 sm:pl-6">
              <div className="text-[11.5px] text-ink-muted">
                {insights.reactivationTarget
                  ? 'Segmen Reaktivasi'
                  : 'Jumlah Segmen'}
              </div>
              <div className="font-kpi text-[22px] sm:text-[24px] text-tangerine-dark mt-0.5 leading-tight">
                {insights.reactivationTarget
                  ? `${insights.reactivationPct}%`
                  : insights.clusterCount}
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* 3. Segment Strategy Cards */}
      <section aria-label="Strategi Pelanggan" className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-[18px] font-bold text-ink">
            Strategi Pelanggan
          </h2>
          <span className="text-[12px] text-ink-muted">
            Nilai Recency, Frequency, dan Monetary merupakan pusat cluster FCM, bukan rata-rata aritmetika langsung.
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
          {clusters.map((cl, idx) => {
            const pct = formatDecimal((cl.count / insights.total) * 100, 1);
            const hasScore =
              cl.avgScore !== null && cl.avgScore !== undefined;
            const clusterColor = getClusterColor(idx);
            const details = buildSegmentActionDetails(cl);

            return (
              <Card key={cl.code} padding="p-5 space-y-4">
                {/* A. Segment Header */}
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: clusterColor }}
                      aria-hidden="true"
                    />
                    <h3 className="font-display text-[18px] font-bold text-ink truncate">
                      {cl.segment}
                    </h3>
                  </div>
                  <span className="text-[12.5px] text-ink-muted tabular shrink-0">
                    {pct}% dari total
                  </span>
                </div>

                {/* B. Key Metrics */}
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <div className="font-kpi text-[26px] text-ink leading-none tabular">
                      {formatNumber(cl.count)}
                    </div>
                    <div className="text-[12px] text-ink-muted mt-1">
                      pelanggan
                    </div>
                  </div>

                  {hasScore && (
                    <div className="w-40 space-y-1.5">
                      <div className="flex items-baseline justify-between text-[12px] tabular">
                        <span className="text-ink-muted">Skor loyalitas</span>
                        <span className="font-semibold text-ink">
                          {formatDecimal(cl.avgScore, 1)}
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-canvas overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.min(100, Math.max(0, cl.avgScore)).toFixed(1)}%`,
                            backgroundColor: clusterColor,
                          }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* C. RFM Characteristics (Single Line) */}
                <div className="grid grid-cols-3 gap-3 py-3 border-y border-line text-[12.5px] tabular">
                  <div>
                    <span className="text-ink-muted block text-[11.5px]">
                      Recency
                    </span>
                    <span className="font-medium text-ink">
                      {cl.center.recency} hari
                    </span>
                  </div>
                  <div>
                    <span className="text-ink-muted block text-[11.5px]">
                      Frequency
                    </span>
                    <span className="font-medium text-ink">
                      {formatDecimal(cl.center.frequency, 1)} invoice
                    </span>
                  </div>
                  <div>
                    <span className="text-ink-muted block text-[11.5px]">
                      Monetary
                    </span>
                    <span className="font-medium text-ink">
                      {formatGBP(cl.center.monetary)}
                    </span>
                  </div>
                </div>

                {/* D. Strategic Recommendation */}
                <div className="rounded-xl bg-canvas p-4 space-y-2">
                  <div className="font-display text-[14px] font-bold text-ink">
                    {details.objective}
                  </div>
                  <p className="text-[12.5px] text-ink-muted leading-relaxed">
                    {details.rationale}
                  </p>
                  <ul className="text-[12.5px] text-ink space-y-1 list-disc pl-4 pt-0.5 leading-relaxed">
                    {details.actions.map((actionText) => (
                      <li key={actionText}>{actionText}</li>
                    ))}
                  </ul>
                </div>

                {/* E. Customer Action */}
                <div className="pt-0.5 flex justify-end">
                  <button
                    type="button"
                    onClick={() => goToSegmentCustomers(cl.code)}
                    className="text-[13px] font-medium text-cobalt hover:underline cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-cobalt/35 rounded"
                  >
                    Lihat Pelanggan →
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      </section>
    </div>
  );
}
