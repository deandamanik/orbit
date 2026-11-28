import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { History, Plus, Search } from 'lucide-react';
import { Button, Card, EmptyState, PageHeader, Select } from '../components/ui';
import { useAnalysis } from '../context/useAnalysis';
import { formatNumber, modelStatusLabel } from '../data/mockAnalyses';

export default function HistoryPage() {
  const navigate = useNavigate();
  const {
    analyses,
    activeAnalysisId,
    selectAnalysis,
    setUploadInputType,
  } = useAnalysis();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const filteredAnalyses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return analyses.filter((item) => {
      const matchesSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.filename.toLowerCase().includes(q);
      const matchesStatus =
        statusFilter === 'ALL' || item.modelStatus === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [analyses, searchQuery, statusFilter]);

  const handleCreateNew = () => {
    setUploadInputType('raw');
    navigate('/upload');
  };

  const handleOpenAnalysis = (analysisId) => {
    selectAnalysis(analysisId);
    navigate('/analysis/overview');
  };

  return (
    <div className="space-y-6 page-animate">
      <PageHeader
        title="Riwayat Analisis"
        description="Buka kembali analisis sebelumnya untuk melihat dataset, konfigurasi, dan hasilnya."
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

      {analyses.length === 0 ? (
        <EmptyState
          icon={History}
          title="Belum Ada Riwayat Analisis"
          description="Unggah dataset transaksi retail atau data RFM olahan terlebih dahulu untuk mencatat riwayat analisis di workspace Anda."
          primaryAction={{
            label: 'Buat Analisis Pertama',
            icon: Plus,
            onClick: handleCreateNew,
          }}
        />
      ) : (
        <Card padding="p-0">
          {/* Search & Status Filter Bar */}
          <div className="p-4 border-b border-line flex flex-wrap items-center justify-between gap-3">
            <div className="relative w-full sm:w-64">
              <Search
                className="w-3.5 h-3.5 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama analisis atau file..."
                aria-label="Cari nama analisis atau file"
                className="w-full text-[13px] border border-line rounded-full pl-9 pr-4 py-1.5 bg-surface text-ink placeholder:text-ink-muted focus:outline-none"
              />
            </div>

            <Select
              size="sm"
              pill
              wrapperClassName="w-auto"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter status model"
              options={[
                { value: 'ALL', label: 'Semua Status Model' },
                { value: 'completed', label: 'Selesai' },
                { value: 'not_run', label: 'Belum dijalankan' },
                { value: 'running', label: 'Sedang diproses' },
                { value: 'failed', label: 'Gagal' },
              ]}
            />
          </div>

          {/* History Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[13.5px]">
              <thead>
                <tr className="border-b border-line text-[12px] text-ink-muted">
                  <th scope="col" className="py-3 px-5 font-medium">
                    Nama Analisis
                  </th>
                  <th scope="col" className="py-3 px-4 font-medium">
                    File Dataset
                  </th>
                  <th scope="col" className="py-3 px-4 font-medium">
                    Tanggal Unggah
                  </th>
                  <th scope="col" className="py-3 px-4 font-medium text-right">
                    Pelanggan
                  </th>
                  <th scope="col" className="py-3 px-4 font-medium">
                    Status Dataset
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
                {filteredAnalyses.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="py-10 px-5 text-center text-ink-muted"
                    >
                      Tidak ada riwayat analisis yang cocok.
                    </td>
                  </tr>
                ) : (
                  filteredAnalyses.map((item) => {
                    const isActive = item.id === activeAnalysisId;
                    const modelColor =
                      item.modelStatus === 'completed'
                        ? 'text-cobalt'
                        : item.modelStatus === 'failed'
                        ? 'text-red-600'
                        : 'text-tangerine-dark';

                    return (
                      <tr
                        key={item.id}
                        className={
                          isActive
                            ? 'bg-cobalt-soft/40 transition-colors'
                            : 'hover:bg-canvas/60 transition-colors'
                        }
                      >
                        <td className="py-3 px-5 font-medium text-ink">
                          <span>{item.name}</span>
                          {isActive && (
                            <span className="ml-1.5 text-[11px] text-cobalt font-medium">
                              (Aktif)
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-ink-muted">
                          {item.filename}
                        </td>
                        <td className="py-3 px-4 text-ink-muted">
                          {item.uploadDate}
                        </td>
                        <td className="py-3 px-4 text-right text-ink">
                          {formatNumber(item.customerCount)}
                        </td>
                        <td className="py-3 px-4 text-[12px] text-teal-700 font-medium">
                          {item.inputType === 'rfm'
                            ? 'Impor RFM'
                            : 'Siap dianalisis'}
                        </td>
                        <td className={`py-3 px-4 text-[12px] font-medium ${modelColor}`}>
                          {modelStatusLabel(item.modelStatus)}
                        </td>
                        <td className="py-3 px-5 text-right">
                          <button
                            type="button"
                            onClick={() => handleOpenAnalysis(item.id)}
                            className="text-[13px] font-medium text-cobalt hover:underline cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-cobalt/35 rounded"
                          >
                            Buka Analisis
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
