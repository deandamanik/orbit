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
import { useAuth } from '../context/useAuth';
import { downloadAnalysisExport, requestBackend } from '../lib/backendApi';
import {
  formatAnalysisTitle,
  formatDecimal,
  formatGBP,
  formatNumber,
  getClusterColor,
} from '../data/mockAnalyses';

export default function CustomerInsightsPage() {
  const navigate = useNavigate();
  const { activeAnalysis, showToast } = useAnalysis();
  const { session } = useAuth();

  const [exportOpen, setExportOpen] = useState(false);
  const exportMenuRef = useRef(null);
  const [retryCount, setRetryCount] = useState(0);
  const [apiState, setApiState] = useState({
    key: '',
    loading: false,
    insights: null,
    segments: null,
    error: '',
  });
  const analysisId = activeAnalysis?.id;
  const token = session?.accessToken;
  const resourceKey = `${analysisId || ''}:${token || ''}:${retryCount}`;

  useEffect(() => {
    if (!analysisId) return undefined;

    let cancelled = false;

    Promise.all([
      requestBackend(
        `/analyses/${encodeURIComponent(analysisId)}/insights`,
        { token }
      ),
      requestBackend(
        `/analyses/${encodeURIComponent(analysisId)}/segments?limit=1`,
        { token }
      ),
    ])
      .then(([insights, segments]) => {
        if (!cancelled) {
          setApiState({
            key: resourceKey,
            loading: false,
            insights,
            segments,
            error: '',
          });
        }
      })
      .catch((error) => {
        if (!cancelled) {
          setApiState({
            key: resourceKey,
            loading: false,
            insights: null,
            segments: null,
            error: error.message,
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [analysisId, token, resourceKey, retryCount]);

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

  const currentApiState =
    apiState.key === resourceKey ? apiState : { loading: Boolean(analysisId) };
  const apiData = useMemo(() => {
    if (
      currentApiState.insights?.status !== 'completed' ||
      currentApiState.segments?.status !== 'completed'
    ) {
      return null;
    }

    const insightItems = currentApiState.insights.items || [];
    const levels = currentApiState.segments.summary?.levels || [];
    const segments = currentApiState.segments;
    const total = (segments.summary?.segments || []).reduce(
      (sum, item) => sum + item.customers,
      0
    );
    const highLoyalty = levels
      .filter((item) => ['Tinggi', 'Sangat Tinggi'].includes(item.name))
      .reduce((sum, item) => sum + item.customers, 0);
    const clusters = (segments.names || []).map((segment, index) => {
      const center = segments.centers?.[index] || [0, 0, 0];
      const recommendations = insightItems
        .filter((item) => item.segment === segment)
        .map((item) => ({
          action: item.recommended_action,
          customers: item.customers,
        }));
      return {
        code: segment,
        segment,
        count:
          segments.summary?.segments?.find((item) => item.name === segment)
            ?.customers || 0,
        center: {
          recency: center[0],
          frequency: center[1],
          monetary: center[2],
        },
        recommendations,
      };
    });

    return {
      total,
      highLoyaltyPct: total ? Math.round((highLoyalty / total) * 100) : 0,
      clusterCount: clusters.length,
      summaryText:
        `${formatNumber(total)} pelanggan terbagi ke dalam ${clusters.length} segmen. ` +
        'Rekomendasi di bawah merupakan agregasi tindakan yang dikembalikan API Insights.',
      clusters,
    };
  }, [currentApiState.insights, currentApiState.segments]);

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

  if (currentApiState.loading) {
    return (
      <div className="space-y-6 page-animate">
        <PageHeader
          title="Customer Insights"
          description={`Memuat insight untuk ${formatAnalysisTitle(activeAnalysis)} dari backend.`}
        />
        <Card padding="p-8 text-center text-[13px] text-ink-muted">
          Mengambil ringkasan Insights dan distribusi segmentasi dari API...
        </Card>
      </div>
    );
  }

  if (currentApiState.error) {
    return (
      <div className="space-y-6 page-animate">
        <PageHeader
          title="Customer Insights"
          description={`Insight untuk ${formatAnalysisTitle(activeAnalysis)}.`}
        />
        <Card padding="p-6" className="space-y-3">
          <div role="alert" className="text-[13px] text-red-700">
            Gagal mengambil Customer Insights dari backend: {currentApiState.error}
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

  if (
    currentApiState.insights?.status === 'not_run' ||
    currentApiState.segments?.status === 'not_run'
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
          description="Backend menyatakan model fuzzy untuk analisis ini belum dijalankan."
          primaryAction={{
            label: 'Buka Fuzzy Model',
            onClick: () => navigate('/analysis/model'),
          }}
        />
      </div>
    );
  }

  if (!apiData) {
    return (
      <div className="space-y-6 page-animate">
        <PageHeader
          title="Customer Insights"
          description={`Insight untuk ${formatAnalysisTitle(activeAnalysis)}.`}
        />
        <Card padding="p-6" className="text-[13px] text-red-700">
          Backend mengembalikan bentuk data Insights atau Segments yang tidak dikenali.
        </Card>
      </div>
    );
  }

  const handleExport = async (format) => {
    setExportOpen(false);
    try {
      await downloadAnalysisExport(analysisId, format, token);
      showToast(`Ekspor ${format.toUpperCase()} berhasil diunduh.`);
    } catch (error) {
      showToast(`Gagal mengekspor ${format.toUpperCase()}: ${error.message}`);
    }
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
                  onClick={() => handleExport('csv')}
                  className="w-full text-left px-3.5 py-2 text-ink hover:bg-canvas transition-colors cursor-pointer"
                >
                  CSV
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => handleExport('xlsx')}
                  className="w-full text-left px-3.5 py-2 text-ink hover:bg-canvas transition-colors cursor-pointer"
                >
                  XLSX
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => handleExport('pdf')}
                  className="w-full text-left px-3.5 py-2 text-ink hover:bg-canvas transition-colors cursor-pointer"
                >
                  PDF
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
              {apiData.summaryText}
            </p>
          </div>

          <div className="grid grid-cols-3 divide-x divide-line lg:shrink-0 pt-4 lg:pt-0 border-t lg:border-t-0 lg:border-l border-line lg:pl-6 tabular">
            <div className="pr-4 sm:pr-6">
              <div className="text-[11.5px] text-ink-muted">Total Pelanggan</div>
              <div className="font-kpi text-[22px] sm:text-[24px] text-ink mt-0.5 leading-tight">
                {formatNumber(apiData.total)}
              </div>
            </div>

            <div className="px-4 sm:px-6">
              <div className="text-[11.5px] text-ink-muted">
                Loyalitas Tinggi
              </div>
              <div className="font-kpi text-[22px] sm:text-[24px] text-cobalt mt-0.5 leading-tight">
                {apiData.highLoyaltyPct}%
              </div>
            </div>

            <div className="pl-4 sm:pl-6">
              <div className="text-[11.5px] text-ink-muted">
                Jumlah Segmen
              </div>
              <div className="font-kpi text-[22px] sm:text-[24px] text-tangerine-dark mt-0.5 leading-tight">
                {apiData.clusterCount}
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
          {apiData.clusters.map((cl, idx) => {
            const pct = formatDecimal((cl.count / apiData.total) * 100, 1);
            const clusterColor = getClusterColor(idx);
            const actions = cl.recommendations.map((item) =>
              `${formatNumber(item.customers)} pelanggan: ${item.action}`
            );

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
                    Rekomendasi dari backend
                  </div>
                  <p className="text-[12.5px] text-ink-muted leading-relaxed">
                    Agregasi tindakan untuk {formatNumber(cl.count)} pelanggan pada segmen ini.
                  </p>
                  <ul className="text-[12.5px] text-ink space-y-1 list-disc pl-4 pt-0.5 leading-relaxed">
                    {actions.length ? actions.map((actionText) => (
                      <li key={actionText}>{actionText}</li>
                    )) : <li>Belum ada rekomendasi untuk segmen ini.</li>}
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
