import { useMemo, useState } from 'react';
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
import {
  LEVEL_ORDER,
  LEVEL_STYLES,
  formatAnalysisTitle,
  formatDecimal,
  formatGBP,
  formatNumber,
  getClusterColor,
} from '../lib/format';

const PER_PAGE = 10;

export default function CustomerAnalysisPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    activeAnalysis,
    selectedCustomerId,
    setSelectedCustomerId,
    showToast,
    exportAnalysis,
  } = useAnalysis();

  const [exportingFormat, setExportingFormat] = useState('');
  const [scatterAxis, setScatterAxis] = useState('rm');
  const [searchId, setSearchId] = useState('');
  const [levelFilter, setLevelFilter] = useState('ALL');
  const [sortKey, setSortKey] = useState('score');
  const [sortDir, setSortDir] = useState('desc');
  const [page, setPage] = useState(1);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [prevAnalysisId, setPrevAnalysisId] = useState(activeAnalysis?.id);

  if (activeAnalysis?.id !== prevAnalysisId) {
    setPrevAnalysisId(activeAnalysis?.id);
    setSearchId('');
    setLevelFilter('ALL');
    setPage(1);
    setDrawerOpen(false);
  }

  const isModelReady =
    activeAnalysis &&
    activeAnalysis.modelStatus === 'completed' &&
    Array.isArray(activeAnalysis.clusters) &&
    activeAnalysis.clusters.length > 0 &&
    Array.isArray(activeAnalysis.loyaltyDist) &&
    activeAnalysis.loyaltyDist.length > 0;

  const queryCluster = searchParams.get('cluster');
  const matchedCluster = queryCluster
    ? activeAnalysis?.clusters?.find(
        (cl) => cl.code === queryCluster || cl.segment === queryCluster
      )
    : null;
  const clusterFilter = matchedCluster ? matchedCluster.code : 'ALL';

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
    const clusters = activeAnalysis.clusters;
    // Segmen, tingkat loyalitas, dan derajat keanggotaan diambil langsung dari backend melalui adapter.
    return (activeAnalysis.customers || []).map((c) => {
      const domIdx = Number.isInteger(c.domIdx)
        ? c.domIdx
        : c.mu?.length
        ? c.mu.indexOf(Math.max(...c.mu))
        : 0;
      const cl = clusters[domIdx] || clusters[0];
      return {
        ...c,
        domIdx,
        clusterCode: cl.code,
        segment: c.segment || cl.segment,
        maxMu: c.segmentDegree ?? (c.mu?.length ? Math.max(...c.mu) : 0),
      };
    });
  }, [activeAnalysis, isModelReady]);

  const filteredCustomers = useMemo(() => {
    const q = searchId.trim().toLowerCase();
    const list = enrichedCustomers.filter((c) => {
      if (q && !String(c.id).toLowerCase().includes(q)) return false;
      if (clusterFilter !== 'ALL' && c.clusterCode !== clusterFilter) return false;
      if (levelFilter !== 'ALL' && c.level !== levelFilter) return false;
      return true;
    });
    const mult = sortDir === 'asc' ? 1 : -1;
    return [...list].sort((a, b) => ((a[sortKey] ?? 0) - (b[sortKey] ?? 0)) * mult);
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

  if (activeAnalysis.modelStatus === 'running') {
    return (
      <div className="space-y-6 page-animate">
        <PageHeader
          title="Customer Segmentation"
          description={`Hasil segmentasi untuk ${formatAnalysisTitle(activeAnalysis)}.`}
        />
        <Card padding="p-8 text-center space-y-3 max-w-xl mx-auto">
          <div className="text-[15px] font-semibold text-ink">
            Model sedang diproses...
          </div>
          <div className="h-2 max-w-md mx-auto rounded-full bg-canvas overflow-hidden">
            <div className="h-full bg-cobalt w-3/4 animate-pulse rounded-full" />
          </div>
          <p className="text-[13px] text-ink-muted">
            Hasil segmentasi pelanggan akan tampil otomatis setelah pemodelan selesai.
          </p>
        </Card>
      </div>
    );
  }

  if (activeAnalysis.modelStatus === 'failed') {
    return (
      <div className="space-y-6 page-animate">
        <PageHeader
          title="Customer Segmentation"
          description={`Hasil segmentasi untuk ${formatAnalysisTitle(activeAnalysis)}.`}
        />
        <EmptyState
          icon={ScatterChart}
          title="Pemodelan Gagal Diselesaikan"
          description={
            activeAnalysis.modelError ||
            `Pemodelan pada ${formatAnalysisTitle(activeAnalysis)} gagal diselesaikan. Periksa pengaturan di Fuzzy Model.`
          }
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

  const total =
    activeAnalysis.customerCount ||
    activeAnalysis.clusters.reduce((acc, item) => acc + item.count, 0);
  const avgScore = formatDecimal(
    activeAnalysis.clusters.reduce((acc, c) => acc + (c.avgScore ?? 0) * c.count, 0) /
      (total || 1),
    1
  );
  const dominantCluster = [...activeAnalysis.clusters].sort(
    (a, b) => b.count - a.count
  )[0];
  const dominantClusterIdx = activeAnalysis.clusters.findIndex(
    (c) => c.code === dominantCluster.code
  );
  const highLoyaltyCount = activeAnalysis.loyaltyDist
    .filter((item) => item.level === 'Sangat Tinggi' || item.level === 'Tinggi')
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

  // GET /analyses/{id}/export?format=csv|xlsx|pdf (terautentikasi, seluruh pelanggan)
  const handleExport = async (format) => {
    if (exportingFormat) return;
    setExportingFormat(format);
    try {
      const filename = await exportAnalysis(activeAnalysis.id, format);
      showToast(
        `File ${filename} berhasil diunduh (${formatNumber(total)} pelanggan).`
      );
    } catch (err) {
      showToast(err.message || `Ekspor ${format.toUpperCase()} gagal.`);
    } finally {
      setExportingFormat('');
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
            ({activeAnalysis.clusters.length} segmen).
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
              loading={exportingFormat === 'csv'}
              disabled={Boolean(exportingFormat)}
              onClick={() => handleExport('csv')}
              className="text-[13px] px-4 py-2 h-auto"
            >
              Export CSV
            </Button>
            <Button
              variant="outline"
              pill
              size="md"
              loading={exportingFormat === 'xlsx'}
              disabled={Boolean(exportingFormat)}
              onClick={() => handleExport('xlsx')}
              className="text-[13px] px-4 py-2 h-auto"
            >
              Export XLSX
            </Button>
            <Button
              variant="outline"
              pill
              size="md"
              loading={exportingFormat === 'pdf'}
              disabled={Boolean(exportingFormat)}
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
            {activeAnalysis.clusters.length} segmen pelanggan aktif
          </div>
        </Card>

        <Card padding="p-5 flex flex-col justify-between min-h-[136px]">
          <span className="text-[13px] font-medium text-ink">
            Rata-rata Loyalitas
          </span>
          <div className="flex items-baseline gap-1.5 mt-3">
            <span className="font-kpi text-[34px] text-ink leading-none">
              {avgScore}
            </span>
            <span className="text-[13px] text-ink-muted">/100</span>
          </div>
          <div className="text-[12px] text-ink-muted mt-2">
            Rentang {activeAnalysis.evaluation?.mamdani?.minScore ?? '—'} –{' '}
            {activeAnalysis.evaluation?.mamdani?.maxScore ?? '—'}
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
                {formatNumber(activeAnalysis.scatterSample?.length || 0)} sampel pelanggan terstratifikasi (maks. 70 per segmen
                {activeAnalysis.rfmStats?.monetary?.p95 != null ? ', Monetary ≤ p95' : ''}) &amp; pusat cluster FCM (belah ketupat hitam).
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
            clusters={activeAnalysis.clusters}
            customers={activeAnalysis.scatterSample || []}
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
              {activeAnalysis.clusters.map((cl, idx) => (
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
              {activeAnalysis.clusters.map((cl, idx) => (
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
              {activeAnalysis.loyaltyDist.map((ld) => {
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
                  Rata-rata Skor
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {activeAnalysis.clusters.map((cl, idx) => (
                <tr key={cl.code}>
                  <td className="py-3 px-5 font-medium text-ink">
                    <span
                      className="inline-block w-2 h-2 rounded-full mr-2"
                      style={{ backgroundColor: getClusterColor(idx) }}
                      aria-hidden="true"
                    />
                    {cl.segment} ({cl.code})
                  </td>
                  <td className="py-3 px-4 text-right">
                    {formatNumber(cl.count)}
                  </td>
                  <td className="py-3 px-4 text-right">
                    {formatDecimal(cl.center.recency, 1)} hari
                  </td>
                  <td className="py-3 px-4 text-right">
                    {formatDecimal(cl.center.frequency, 2)} invoice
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

      {/* Customer Full Table */}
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
                  ...activeAnalysis.clusters.map((cl) => ({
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
                  ...LEVEL_ORDER.map((lvl) => ({ value: lvl, label: lvl })),
                ]}
              />
            </div>
          </div>
        }
        footer={
          <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-ink-muted">
            <span className="tabular">
              Halaman {currentPage} dari {totalPages} · {formatNumber(filteredCustomers.length)} pelanggan cocok (total {formatNumber(total)})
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
                    Tidak ada pelanggan yang cocok dengan filter.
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
                        {formatNumber(c.recency)} hari
                      </td>
                      <td className="py-3 px-4 text-ink-muted whitespace-nowrap">
                        {formatNumber(c.frequency)} invoice
                      </td>
                      <td className="py-3 px-4 text-ink whitespace-nowrap">
                        {formatGBP(c.monetary)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <span className="font-semibold text-ink mr-2">
                          {formatDecimal(c.score, 1)}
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
        analysis={activeAnalysis}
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
