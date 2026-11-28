import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowUpRight,
  Download,
  Info,
  ScatterChart,
  Search,
} from 'lucide-react';
import CustomerDetailDrawer from '../components/analysis/CustomerDetailDrawer';
import { ClusterScatterPlot } from '../components/charts/OrbitCharts';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  PageHeader,
  SegmentedControl,
  Select,
} from '../components/ui';
import { useAnalysis } from '../context/useAnalysis';
import { useAuth } from '../context/useAuth';
import { downloadAnalysisExport, requestBackend } from '../lib/backendApi';
import {
  LEVEL_STYLES,
  formatAnalysisTitle,
  formatDecimal,
  formatGBP,
  formatNumber,
  getClusterColor,
} from '../data/mockAnalyses';

const PER_PAGE = 5;

export default function CustomerAnalysisPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    activeAnalysis,
    selectedCustomerId,
    setSelectedCustomerId,
    showToast,
  } = useAnalysis();
  const { session } = useAuth();

  const [apiState, setApiState] = useState({
    key: '',
    loading: false,
    data: null,
    mfData: null,
    error: '',
  });
  const [retryCount, setRetryCount] = useState(0);
  const [scatterAxis, setScatterAxis] = useState('rm');
  const [searchId, setSearchId] = useState('');
  const [levelFilter, setLevelFilter] = useState('ALL');
  const [sortKey, setSortKey] = useState('score');
  const [sortDir, setSortDir] = useState('desc');
  const [page, setPage] = useState(1);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [prevAnalysisId, setPrevAnalysisId] = useState(activeAnalysis?.id);
  const analysisId = activeAnalysis?.id;
  const token = session?.accessToken;
  const resourceKey = `${analysisId || ''}:${token || ''}:${retryCount}`;

  useEffect(() => {
    if (!analysisId) return undefined;

    let cancelled = false;

    const loadSegments = async () => {
      try {
        const data = await requestBackend(
          `/analyses/${encodeURIComponent(analysisId)}/segments?limit=5000`,
          { token }
        );
        const mfData =
          data.status === 'completed'
            ? await requestBackend(
                `/analyses/${encodeURIComponent(analysisId)}/membership-functions`,
                { token }
              )
            : null;
        if (!cancelled) {
          setApiState({ key: resourceKey, loading: false, data, mfData, error: '' });
        }
      } catch (error) {
        if (!cancelled) {
          setApiState({
            key: resourceKey,
            loading: false,
            data: null,
            mfData: null,
            error: error.message,
          });
        }
      }
    };

    loadSegments();
    return () => {
      cancelled = true;
    };
  }, [analysisId, token, resourceKey, retryCount]);

  const currentApiState =
    apiState.key === resourceKey ? apiState : { loading: Boolean(analysisId) };
  const analysisView = useMemo(() => {
    if (currentApiState.data?.status !== 'completed') return null;

    const data = currentApiState.data;
    const customers = (data.items || []).map((item) => ({
      id: String(item.customer_id),
      recency: item.recency,
      frequency: item.frequency,
      monetary: item.monetary,
      score: item.loyalty_score,
      level: item.level,
      mu: item.membership || [],
      rec: item.recommended_action || '',
    }));
    const clusters = (data.names || []).map((segment, index) => {
      const members = (data.items || []).filter(
        (item) => item.segment === segment
      );
      const center = data.centers?.[index] || [0, 0, 0];
      return {
        code: segment,
        segment,
        count:
          data.summary?.segments?.find((item) => item.name === segment)?.customers ||
          0,
        center: {
          recency: center[0],
          frequency: center[1],
          monetary: center[2],
        },
        avgScore: members.length
          ? members.reduce((sum, customer) => sum + customer.loyalty_score, 0) /
            members.length
          : null,
      };
    });

    return {
      ...activeAnalysis,
      customerCount: data.total,
      clusters,
      customers,
      loyaltyDist: (data.summary?.levels || []).map((item) => ({
        level: item.name,
        count: item.customers,
        pct: item.pct,
        range: '',
      })),
      evaluation: {
        mamdani: {
          minScore: data.metrics?.score_range?.[0],
          maxScore: data.metrics?.score_range?.[1],
        },
      },
      mfPeaks: currentApiState.mfData?.peaks,
    };
  }, [activeAnalysis, currentApiState.data, currentApiState.mfData]);

  if (activeAnalysis?.id !== prevAnalysisId) {
    setPrevAnalysisId(activeAnalysis?.id);
    setSearchId('');
    setLevelFilter('ALL');
    setPage(1);
    setDrawerOpen(false);
  }

  const isModelReady =
    currentApiState.data?.status === 'completed' &&
    Array.isArray(analysisView?.clusters) &&
    analysisView.clusters.length > 0;

  const queryCluster = searchParams.get('cluster');
  const clusterFilter =
    queryCluster &&
    analysisView?.clusters?.some((cl) => cl.code === queryCluster)
      ? queryCluster
      : 'ALL';

  const handleClusterFilterChange = (nextCluster) => {
    const nextParams = new URLSearchParams(searchParams);
    if (nextCluster === 'ALL') {
      nextParams.delete('cluster');
    } else {
      nextParams.set('cluster', nextCluster);
    }
    setSearchParams(nextParams, { replace: true });
    setPage(1);
  };

  const enrichedCustomers = useMemo(() => {
    if (!isModelReady) return [];
    const clusters = analysisView.clusters;
    return (analysisView.customers || []).map((c) => {
      const domIdx = c.mu.indexOf(Math.max(...c.mu));
      const cl = clusters[domIdx] || clusters[0];
      return {
        ...c,
        domIdx,
        clusterCode: cl.code,
        segment: cl.segment,
        level: c.level,
        maxMu: Math.max(...c.mu),
      };
    });
  }, [analysisView, isModelReady]);

  const filteredCustomers = useMemo(() => {
    const q = searchId.trim().toLowerCase();
    const list = enrichedCustomers.filter((c) => {
      if (q && !c.id.toLowerCase().includes(q)) return false;
      if (clusterFilter !== 'ALL' && c.clusterCode !== clusterFilter) return false;
      if (levelFilter !== 'ALL' && c.level !== levelFilter) return false;
      return true;
    });
    const mult = sortDir === 'asc' ? 1 : -1;
    return [...list].sort((a, b) => (a[sortKey] - b[sortKey]) * mult);
  }, [enrichedCustomers, searchId, clusterFilter, levelFilter, sortKey, sortDir]);

  if (!activeAnalysis) {
    return (
      <div className="space-y-6 page-animate">
        <PageHeader
          title="Customer Segmentation"
          description="Segmentasi pelanggan dan tingkat loyalitas."
        />
        <EmptyState
          icon={ScatterChart}
          title="Membutuhkan Dataset Aktif"
          description="Unggah dataset baru atau pilih analisis dari riwayat untuk melihat hasil segmentasi pelanggan."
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
          title="Customer Segmentation"
          description={`Memuat hasil segmentasi untuk ${formatAnalysisTitle(activeAnalysis)} dari backend.`}
        />
        <Card padding="p-8 text-center text-[13px] text-ink-muted">
          Mengambil data pelanggan dari API...
        </Card>
      </div>
    );
  }

  if (currentApiState.error) {
    return (
      <div className="space-y-6 page-animate">
        <PageHeader
          title="Customer Segmentation"
          description={`Hasil segmentasi untuk ${formatAnalysisTitle(activeAnalysis)}.`}
        />
        <Card padding="p-6" className="space-y-3">
          <div role="alert" className="text-[13px] text-red-700">
            Gagal mengambil segmentasi dari backend: {currentApiState.error}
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

  if (currentApiState.data?.status === 'not_run') {
    return (
      <div className="space-y-6 page-animate">
        <PageHeader
          title="Customer Segmentation"
          description={`Hasil segmentasi untuk ${formatAnalysisTitle(activeAnalysis)}.`}
        />
        <EmptyState
          icon={ScatterChart}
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

  if (!isModelReady) {
    return (
      <div className="space-y-6 page-animate">
        <PageHeader
          title="Customer Segmentation"
          description={`Hasil segmentasi untuk ${formatAnalysisTitle(activeAnalysis)}.`}
        />
        <EmptyState
          icon={ScatterChart}
          title="Hasil Model Belum Tersedia"
          description={`Analisis ${formatAnalysisTitle(activeAnalysis)} belum menyelesaikan pemodelan. Jalankan model terlebih dahulu pada halaman Fuzzy Model.`}
          primaryAction={{
            label: 'Buka Fuzzy Model',
            onClick: () => navigate('/analysis/model'),
          }}
        />
      </div>
    );
  }

  const total = analysisView.customerCount;
  const avgScore = formatDecimal(
    analysisView.customers.reduce((sum, customer) => sum + customer.score, 0) /
      (analysisView.customers.length || 1),
    1
  );
  const dominantCluster = [...analysisView.clusters].sort(
    (a, b) => b.count - a.count
  )[0];
  const dominantClusterIdx = analysisView.clusters.findIndex(
    (c) => c.code === dominantCluster.code
  );
  const highLoyaltyCount = analysisView.loyaltyDist
    .filter((item) => ['Tinggi', 'Sangat Tinggi'].includes(item.level))
    .reduce((acc, item) => acc + item.count, 0);
  const highLoyaltyPct = Math.round((highLoyaltyCount / (total || 1)) * 100);

  const totalPages = Math.max(1, Math.ceil(filteredCustomers.length / PER_PAGE));
  const currentPage = Math.min(page, totalPages);
  const pageRows = filteredCustomers.slice(
    (currentPage - 1) * PER_PAGE,
    currentPage * PER_PAGE
  );

  const toggleSort = (key) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
    setPage(1);
  };

  const handleOpenCustomer = (cid) => {
    setSelectedCustomerId(cid);
    setDrawerOpen(true);
  };

  const handleExport = async (format) => {
    try {
      await downloadAnalysisExport(analysisId, format, token);
      showToast(`Ekspor ${format.toUpperCase()} berhasil diunduh.`);
    } catch (error) {
      showToast(`Gagal mengekspor ${format.toUpperCase()}: ${error.message}`);
    }
  };

  return (
    <div className="space-y-6 page-animate">
      <PageHeader
        title="Customer Segmentation"
        description={
          <>
            Segmentasi pelanggan dan skor loyalitas untuk{' '}
            <strong className="text-ink font-semibold">
              {formatAnalysisTitle(activeAnalysis)}
            </strong>{' '}
            ({analysisView.clusters.length} segmen).
          </>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="primary"
              pill
              size="md"
              icon={ArrowUpRight}
              iconPosition="right"
              onClick={() => navigate('/analysis/insights')}
              className="text-[13px] px-4 py-2 h-auto"
            >
              Buka Insights
            </Button>
            <Button
              variant="outline"
              pill
              size="md"
              icon={Download}
              onClick={() => handleExport('csv')}
              className="text-[13px] px-4 py-2 h-auto"
            >
              Export CSV
            </Button>
            <Button
              variant="outline"
              pill
              size="md"
              onClick={() => handleExport('xlsx')}
              className="text-[13px] px-4 py-2 h-auto"
            >
              Export XLSX
            </Button>
            <Button
              variant="outline"
              pill
              size="md"
              onClick={() => handleExport('pdf')}
              className="text-[13px] px-4 py-2 h-auto"
            >
              Export PDF
            </Button>
          </div>
        }
      />

      {/* Bento KPI Row: Clean 4-Card Analytical Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 tabular">
        <Card padding="p-5 flex flex-col justify-between min-h-[136px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-medium text-ink">
              Total Pelanggan
            </span>
            <span
              className="w-2.5 h-2.5 rounded-full bg-cobalt shrink-0"
              aria-hidden="true"
            />
          </div>
          <div className="font-kpi text-[36px] text-cobalt leading-none mt-3">
            {formatNumber(total)}
          </div>
          <div className="text-[12px] text-ink-muted mt-2">
            {analysisView.clusters.length} segmen pelanggan aktif
          </div>
        </Card>

        <Card padding="p-5 flex flex-col justify-between min-h-[136px]">
          <span className="text-[13px] font-medium text-ink">
            Rata-rata Skor Sampel
          </span>
          <div className="flex items-baseline gap-1.5 mt-3">
            <span className="font-kpi text-[34px] text-ink leading-none">
              {avgScore}
            </span>
            <span className="text-[13px] text-ink-muted">/100</span>
          </div>
          <div className="text-[12px] text-ink-muted mt-2">
            Rentang {analysisView.evaluation?.mamdani?.minScore ?? '—'} –{' '}
            {analysisView.evaluation?.mamdani?.maxScore ?? '—'} ·{' '}
            {formatNumber(analysisView.customers.length)} baris API
          </div>
        </Card>

        <Card padding="p-5 flex flex-col justify-between min-h-[136px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-medium text-ink">
              Segmen Terbesar
            </span>
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{
                backgroundColor: getClusterColor(
                  dominantClusterIdx >= 0 ? dominantClusterIdx : 0
                ),
              }}
              aria-hidden="true"
            />
          </div>
          <div className="font-kpi text-[24px] text-ink leading-tight mt-3">
            {dominantCluster.segment}
          </div>
          <div className="text-[12px] text-ink-muted mt-2">
            {formatNumber(dominantCluster.count)} pelanggan (
            {formatDecimal((dominantCluster.count / (total || 1)) * 100, 1)}%)
          </div>
        </Card>

        <Card padding="p-5 flex flex-col justify-between min-h-[136px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-medium text-ink">
              Loyalitas Tinggi &amp; Sangat Tinggi
            </span>
            <span
              className="w-2.5 h-2.5 rounded-full bg-tangerine shrink-0"
              aria-hidden="true"
            />
          </div>
          <div className="font-kpi text-[34px] text-ink leading-none mt-3">
            {highLoyaltyPct}%
          </div>
          <div className="text-[12px] text-ink-muted mt-2">
            {formatNumber(highLoyaltyCount)} pelanggan (skor ≥ 60)
          </div>
        </Card>
      </div>

      {/* 8/4 Analytical Row: Scatter Plot + Composition & Loyalty Distribution */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <Card
          padding="p-5 flex flex-col justify-between h-full"
          className="xl:col-span-8"
        >
          <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
            <div>
              <h2 className="font-display text-[17px] font-bold text-ink">
                Scatter Plot Cluster FCM
              </h2>
              <p className="text-[12.5px] text-ink-muted mt-0.5">
                Memuat {analysisView.customers.length} dari {formatNumber(total)} pelanggan; pencarian dan filter menggunakan baris yang dimuat. Pusat cluster FCM ditampilkan sebagai belah ketupat hitam.
              </p>
            </div>
            <SegmentedControl
              shape="pill"
              size="sm"
              ariaLabel="Pilih sumbu scatter plot"
              value={scatterAxis}
              onChange={setScatterAxis}
              options={[
                { value: 'rm', label: 'Recency vs Monetary' },
                { value: 'fm', label: 'Frequency vs Monetary' },
              ]}
            />
          </div>

          <ClusterScatterPlot
            clusters={analysisView.clusters}
            customers={analysisView.customers}
            axisMode={scatterAxis}
            onSelectCustomer={handleOpenCustomer}
          />
        </Card>

        <Card
          padding="p-5 flex flex-col justify-between space-y-5 h-full"
          className="xl:col-span-4"
        >
          <div>
            <h2 className="font-display text-[17px] font-bold text-ink">
              Komposisi Segmen
            </h2>
            <p className="text-[12px] text-ink-muted mt-0.5 tabular">
              Total {formatNumber(total)} pelanggan
            </p>
            <div className="mt-3 h-3 w-full rounded-full overflow-hidden flex gap-0.5 bg-canvas">
              {analysisView.clusters.map((cl, idx) => (
                <div
                  key={cl.code}
                  style={{
                    width: `${(cl.count / (total || 1)) * 100}%`,
                    backgroundColor: getClusterColor(idx),
                  }}
                />
              ))}
            </div>
            <div className="mt-3.5 space-y-2 text-[13px] tabular">
              {analysisView.clusters.map((cl, idx) => (
                <div key={cl.code} className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-ink">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: getClusterColor(idx) }}
                      aria-hidden="true"
                    />
                    {cl.segment}
                  </span>
                  <span className="text-ink-muted">
                    <strong className="text-ink font-medium">
                      {formatNumber(cl.count)}
                    </strong>{' '}
                    ({formatDecimal((cl.count / (total || 1)) * 100, 1)}%)
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-line">
            <div className="flex items-baseline justify-between mb-2">
              <h3 className="font-display text-[15px] font-bold text-ink">
                Distribusi Level Loyalitas
              </h3>
              <span className="text-[11px] text-ink-muted tabular">0–100</span>
            </div>
            <div className="space-y-2 text-[12px] tabular">
              {analysisView.loyaltyDist.map((ld) => {
                const pct = (ld.count / (total || 1)) * 100;
                const style = LEVEL_STYLES[ld.level] || LEVEL_STYLES.Sedang;
                return (
                  <div
                    key={ld.level}
                    className="grid grid-cols-12 items-center gap-2"
                  >
                    <span
                      className="col-span-5 text-ink-muted truncate"
                      title={`Skor ${ld.range}`}
                    >
                      {ld.level}
                    </span>
                    <div className="col-span-5 h-2 rounded-full bg-canvas overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${pct.toFixed(1)}%`,
                          backgroundColor: style.bar,
                        }}
                      />
                    </div>
                    <span className="col-span-2 text-right text-ink">
                      {pct.toFixed(0)}%
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </Card>
      </div>

      {/* Segment RFM Characteristics Table */}
      <Card
        padding="p-0"
        header={
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-[17px] font-bold text-ink">
              Karakteristik RFM per Segmen
            </h2>
            <span
              className="inline-flex items-center gap-1.5 text-[12px] text-ink-muted"
              title="Nilai pusat segmen berasal dari transformasi balik ruang ter-scale pada FCM, berbeda dengan rata-rata aritmetika langsung."
            >
              <Info className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Nilai pusat segmen hasil pemodelan FCM</span>
            </span>
          </div>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[13px] tabular">
            <thead>
              <tr className="border-b border-line text-[12px] text-ink-muted">
                <th scope="col" className="py-2.5 px-5 font-medium">
                  Segmen
                </th>
                <th scope="col" className="py-2.5 px-4 font-medium text-right">
                  Pelanggan
                </th>
                <th scope="col" className="py-2.5 px-4 font-medium text-right">
                  Pusat Recency
                </th>
                <th scope="col" className="py-2.5 px-4 font-medium text-right">
                  Pusat Frequency
                </th>
                <th scope="col" className="py-2.5 px-4 font-medium text-right">
                  Pusat Monetary
                </th>
                <th scope="col" className="py-2.5 px-5 font-medium text-right">
                  Rata-rata Skor Sampel
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {analysisView.clusters.map((cl, idx) => (
                <tr key={cl.code}>
                  <td className="py-3 px-5 font-medium text-ink">
                    <span
                      className="inline-block w-2 h-2 rounded-full mr-2"
                      style={{ backgroundColor: getClusterColor(idx) }}
                      aria-hidden="true"
                    />
                    {cl.segment}
                  </td>
                  <td className="py-3 px-4 text-right">
                    {formatNumber(cl.count)}
                  </td>
                  <td className="py-3 px-4 text-right">
                    {cl.center.recency} hari
                  </td>
                  <td className="py-3 px-4 text-right">
                    {cl.center.frequency} invoice
                  </td>
                  <td className="py-3 px-4 text-right">
                    {formatGBP(cl.center.monetary)}
                  </td>
                  <td className="py-3 px-5 text-right font-semibold text-cobalt">
                    {cl.avgScore === null ? '—' : formatDecimal(cl.avgScore, 1)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Customer Sample Table */}
      <Card
        padding="p-0"
        header={
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-[17px] font-bold text-ink">
                Daftar Pelanggan
              </h2>
              <p className="text-[12.5px] text-ink-muted mt-0.5">
                Klik baris untuk melihat detail keanggotaan cluster dan rekomendasi pelanggan.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search
                  className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={searchId}
                  onChange={(e) => {
                    setSearchId(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Cari Customer ID..."
                  aria-label="Cari Customer ID"
                  className="text-[13px] border border-line rounded-full pl-8 pr-3.5 py-1.5 w-44 bg-surface text-ink focus:outline-none"
                />
              </div>

              <Select
                size="sm"
                pill
                wrapperClassName="w-auto"
                value={clusterFilter}
                onChange={(e) => handleClusterFilterChange(e.target.value)}
                aria-label="Filter segmen"
                options={[
                  { value: 'ALL', label: 'Semua Segmen' },
                  ...analysisView.clusters.map((cl) => ({
                    value: cl.code,
                    label: cl.segment,
                  })),
                ]}
              />

              <Select
                size="sm"
                pill
                wrapperClassName="w-auto"
                value={levelFilter}
                onChange={(e) => {
                  setLevelFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter level loyalitas"
                options={[
                  { value: 'ALL', label: 'Semua Level Loyalitas' },
                  ...[
                    'Sangat Tinggi',
                    'Tinggi',
                    'Sedang',
                    'Rendah',
                    'Sangat Rendah',
                  ].map((lvl) => ({ value: lvl, label: lvl })),
                ]}
              />
            </div>
          </div>
        }
        footer={
          <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-ink-muted">
            <span className="tabular">
              Menampilkan {pageRows.length} dari {filteredCustomers.length} sampel pelanggan (total {formatNumber(total)})
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-2.5 py-1 rounded border border-line bg-surface hover:bg-canvas disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                Sebelumnya
              </button>
              <span className="px-2 tabular text-ink font-medium">
                Hal {currentPage}/{totalPages}
              </span>
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-2.5 py-1 rounded border border-line bg-surface hover:bg-canvas disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                Berikutnya
              </button>
            </div>
          </div>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-line text-[12px] text-ink-muted">
                <th scope="col" className="py-3 px-4 font-medium">
                  Customer ID
                </th>
                <th scope="col" className="py-3 px-4 font-medium">
                  Segmen
                </th>
                <th scope="col" className="py-3 px-4 font-medium">
                  Keanggotaan Cluster
                </th>
                <th scope="col" className="py-3 px-4 font-medium">
                  <button
                    type="button"
                    onClick={() => toggleSort('recency')}
                    className="hover:text-ink cursor-pointer font-medium"
                  >
                    Recency ↕
                  </button>
                </th>
                <th scope="col" className="py-3 px-4 font-medium">
                  <button
                    type="button"
                    onClick={() => toggleSort('frequency')}
                    className="hover:text-ink cursor-pointer font-medium"
                  >
                    Frequency ↕
                  </button>
                </th>
                <th scope="col" className="py-3 px-4 font-medium">
                  <button
                    type="button"
                    onClick={() => toggleSort('monetary')}
                    className="hover:text-ink cursor-pointer font-medium"
                  >
                    Monetary (GBP) ↕
                  </button>
                </th>
                <th scope="col" className="py-3 px-4 font-medium text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('score')}
                    className="hover:text-ink cursor-pointer font-medium"
                  >
                    Skor &amp; Level ↕
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line text-[13.5px] tabular">
              {pageRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-8 px-4 text-center text-ink-muted"
                  >
                    Tidak ada pelanggan sampel yang cocok dengan filter.
                  </td>
                </tr>
              ) : (
                pageRows.map((c) => {
                  const style = LEVEL_STYLES[c.level] || LEVEL_STYLES.Sedang;
                  return (
                    <tr
                      key={c.id}
                      onClick={() => handleOpenCustomer(c.id)}
                      className="hover:bg-canvas/70 cursor-pointer transition-colors"
                    >
                      <td className="py-3 px-4">
                        <span className="inline-block px-2 py-0.5 rounded-md bg-[#F4F5F8] font-medium text-ink text-[13px]">
                          #{c.id}
                        </span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className="inline-block w-2 h-2 rounded-full mr-1.5"
                          style={{ backgroundColor: getClusterColor(c.domIdx) }}
                          aria-hidden="true"
                        />
                        {c.segment}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <div className="w-24 h-2 rounded-full bg-canvas overflow-hidden flex shrink-0">
                            {c.mu.map((m, idx) => (
                              <div
                                key={idx}
                                style={{
                                  width: `${Math.round(m * 100)}%`,
                                  backgroundColor: getClusterColor(idx),
                                }}
                              />
                            ))}
                          </div>
                          <span className="text-[12px] text-ink-muted whitespace-nowrap">
                            Keanggotaan: {formatDecimal(c.maxMu, 2)}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-ink-muted whitespace-nowrap">
                        {c.recency} hari
                      </td>
                      <td className="py-3 px-4 text-ink-muted whitespace-nowrap">
                        {c.frequency} invoice
                      </td>
                      <td className="py-3 px-4 text-ink whitespace-nowrap">
                        {formatGBP(c.monetary)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <span className="font-semibold text-ink mr-2">
                          {c.score}
                        </span>
                        <Badge variant={style.badgeVariant} size="sm">
                          {c.level}
                        </Badge>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Slide-Over Quick Detail Drawer */}
      <CustomerDetailDrawer
        open={drawerOpen}
        analysis={analysisView}
        customerId={selectedCustomerId}
        onClose={() => setDrawerOpen(false)}
        onOpenFullPage={() => {
          setDrawerOpen(false);
          navigate(
            `/analysis/customer-detail?id=${encodeURIComponent(
              selectedCustomerId
            )}`
          );
        }}
      />
    </div>
  );
}
