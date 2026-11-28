import { useNavigate } from 'react-router-dom';
import { ArrowRight, Plus, UploadCloud } from 'lucide-react';
import { Badge, Button, Card, PageHeader } from '../components/ui';
import { useAnalysis } from '../context/useAnalysis';
import {
  formatNumber,
  getAnalysisActionLabel,
  getAnalysisTargetRoute,
  modelStatusLabel,
} from '../data/mockAnalyses';

export default function HomePage() {
  const navigate = useNavigate();
  const {
    analyses,
    activeAnalysis,
    selectAnalysis,
    setUploadInputType,
  } = useAnalysis();

  const total = analyses.length;
  const completedCount = analyses.filter(
    (item) => item.modelStatus === 'completed'
  ).length;
  const pendingCount = total - completedCount;
  const latest = activeAnalysis || analyses[0] || null;

  const handleCreateNew = () => {
    setUploadInputType('raw');
    navigate('/upload');
  };

  const handleImportRfm = () => {
    setUploadInputType('rfm');
    navigate('/upload');
  };

  const handleOpenAnalysis = (analysis) => {
    if (!analysis) return;
    selectAnalysis(analysis.id);
    navigate(getAnalysisTargetRoute(analysis));
  };

  if (total === 0 || !latest) {
    return (
      <div className="space-y-6 page-animate">
        <PageHeader
          title="Beranda Analisis"
          description="Mulai analisis baru dengan mengunggah dataset transaksi retail atau data RFM."
        />

        <div className="bg-surface border border-dashed border-line rounded-xl py-16 px-6 text-center max-w-2xl mx-auto">
          <div className="w-11 h-11 rounded-xl bg-cobalt-soft text-cobalt flex items-center justify-center mx-auto">
            <UploadCloud className="w-5 h-5" aria-hidden="true" />
          </div>
          <h2 className="font-display text-[20px] font-bold text-ink mt-4">
            Workspace Anda belum memiliki analisis
          </h2>
          <p className="text-[14px] text-ink-muted mt-1.5 max-w-md mx-auto leading-relaxed">
            Unggah file transaksi (CSV/XLSX) atau data RFM yang sudah diolah untuk memulai.
          </p>
          <Button
            variant="primary"
            size="md"
            icon={Plus}
            onClick={handleCreateNew}
            className="mt-5"
          >
            Buat Analisis Pertama
          </Button>
        </div>
      </div>
    );
  }

  const latestActionLabel = getAnalysisActionLabel(latest);
  const isLatestCompleted = latest.modelStatus === 'completed';

  return (
    <div className="space-y-6 page-animate">
      {/* Page Header */}
      <PageHeader
        title="Beranda Analisis"
        description="Kelola dataset, lanjutkan analisis aktif, atau buka kembali riwayat sebelumnya."
        actions={
          <Button
            variant="primary"
            pill
            size="md"
            icon={Plus}
            onClick={handleCreateNew}
            className="text-[13px] px-4 py-2 h-auto"
          >
            Buat Analisis Baru
          </Button>
        }
      />

      {/* Active Analysis + Workspace Summary Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card
          padding="p-6 flex flex-col justify-between h-full"
          className="lg:col-span-7"
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-medium text-cobalt">
                Analisis Aktif
              </span>
              <span className="text-[12px] text-ink-muted tabular">
                {latest.uploadDate}
              </span>
            </div>
            <h2 className="font-display text-[22px] font-bold text-ink mt-2">
              {latest.name}
            </h2>
            <p className="text-[13.5px] text-ink-muted mt-1 tabular">
              {latest.filename} ({formatNumber(latest.customerCount)} pelanggan)
            </p>
          </div>

          <div className="mt-5 pt-4 border-t border-line flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                variant={latest.datasetStatus === 'ready' ? 'success' : 'neutral'}
                dot
                size="sm"
              >
                {latest.datasetStatus === 'ready' ? 'Dataset siap' : 'Dataset belum siap'}
              </Badge>
              <Badge
                variant={
                  isLatestCompleted
                    ? 'cobalt'
                    : latest.modelStatus === 'failed'
                    ? 'danger'
                    : 'warning'
                }
                dot
                size="sm"
              >
                {modelStatusLabel(latest.modelStatus)}
              </Badge>
            </div>

            <Button
              variant="primary"
              pill
              size="sm"
              icon={ArrowRight}
              iconPosition="right"
              onClick={() => handleOpenAnalysis(latest)}
            >
              {latestActionLabel}
            </Button>
          </div>
        </Card>

        <Card
          padding="p-5 grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-line gap-5 sm:gap-0 h-full"
          className="lg:col-span-5"
        >
          <div className="pb-4 sm:pb-0 sm:pr-5 flex flex-col justify-between">
            <div>
              <span className="text-[12px] text-ink-muted">
                Ringkasan Workspace
              </span>
              <div className="flex items-baseline gap-1.5 mt-2">
                <span className="font-kpi text-[32px] text-ink tabular leading-none">
                  {total}
                </span>
                <span className="text-[12.5px] text-ink-muted">analisis</span>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-line space-y-1.5 text-[12px] tabular">
              <div className="flex items-center justify-between">
                <span className="text-ink-muted">Model selesai</span>
                <span className="font-medium text-cobalt">{completedCount}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-ink-muted">Belum dijalankan</span>
                <span className="font-medium text-tangerine-dark">{pendingCount}</span>
              </div>
            </div>
          </div>

          <div className="pt-4 sm:pt-0 sm:pl-5 flex flex-col justify-between">
            <div>
              <span className="text-[12px] text-ink-muted">
                Impor Data RFM
              </span>
              <p className="text-[13px] text-ink-muted mt-2 leading-relaxed">
                Unggah data RFM olahan langsung tanpa tahap pembersihan transaksi.
              </p>
            </div>
            <button
              type="button"
              onClick={handleImportRfm}
              className="mt-4 text-left text-[13px] font-medium text-cobalt hover:underline cursor-pointer w-fit focus:outline-none focus-visible:ring-2 focus-visible:ring-cobalt/35 rounded"
            >
              Impor RFM →
            </button>
          </div>
        </Card>
      </div>

      {/* Recent Analyses Table */}
      <Card
        padding="p-0"
        header={
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-[18px] font-bold text-ink">
              Analisis Terbaru
            </h2>
            <button
              type="button"
              onClick={() => navigate('/history')}
              className="text-[13px] text-cobalt hover:underline cursor-pointer font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-cobalt/35 rounded"
            >
              Lihat semua riwayat
            </button>
          </div>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[13.5px]">
            <thead>
              <tr className="border-b border-line text-[12px] text-ink-muted">
                <th scope="col" className="py-3 px-5 font-medium">
                  Nama Analisis
                </th>
                <th scope="col" className="py-3 px-4 font-medium">
                  Dataset
                </th>
                <th scope="col" className="py-3 px-4 font-medium">
                  Tanggal
                </th>
                <th scope="col" className="py-3 px-4 font-medium text-right">
                  Pelanggan
                </th>
                <th scope="col" className="py-3 px-4 font-medium">
                  Status Model
                </th>
                <th scope="col" className="py-3 px-5 font-medium text-right">
                  Aksi
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line tabular">
              {analyses.map((analysis) => {
                const statusColor =
                  analysis.modelStatus === 'completed'
                    ? 'text-cobalt'
                    : analysis.modelStatus === 'failed'
                    ? 'text-red-600'
                    : 'text-tangerine-dark';

                return (
                  <tr key={analysis.id} className="hover:bg-canvas/60 transition-colors">
                    <td className="py-3 px-5 font-medium text-ink">
                      {analysis.name}
                    </td>
                    <td className="py-3 px-4 text-ink-muted">
                      {analysis.filename}
                    </td>
                    <td className="py-3 px-4 text-ink-muted">
                      {analysis.uploadDate}
                    </td>
                    <td className="py-3 px-4 text-right text-ink">
                      {formatNumber(analysis.customerCount)}
                    </td>
                    <td className={`py-3 px-4 text-[12px] font-medium ${statusColor}`}>
                      {modelStatusLabel(analysis.modelStatus)}
                    </td>
                    <td className="py-3 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => handleOpenAnalysis(analysis)}
                        className="text-[13px] font-medium text-cobalt hover:underline cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-cobalt/35 rounded"
                      >
                        Buka
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
