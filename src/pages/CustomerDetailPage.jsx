import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, UserCheck } from 'lucide-react';
import CustomerDetailContent from '../components/analysis/CustomerDetailContent';
import { Button, EmptyState, PageHeader } from '../components/ui';
import { useAnalysis } from '../context/useAnalysis';

export default function CustomerDetailPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    activeAnalysis,
    selectedCustomerId,
    setSelectedCustomerId,
  } = useAnalysis();

  const currentCid =
    searchParams.get('id') ||
    selectedCustomerId ||
    activeAnalysis?.customers?.[0]?.id ||
    '';

  const [lookupInput, setLookupInput] = useState(currentCid);
  const [prevCid, setPrevCid] = useState(currentCid);

  if (currentCid !== prevCid) {
    setPrevCid(currentCid);
    setLookupInput(currentCid);
  }

  if (!activeAnalysis) {
    return (
      <div className="space-y-6 page-animate">
        <PageHeader
          title="Customer Detail"
          description="Detail keanggotaan FCM dan skor loyalitas Mamdani per pelanggan."
        />
        <EmptyState
          icon={UserCheck}
          title="Membutuhkan Dataset Aktif"
          description="Unggah dataset baru atau pilih analisis dari riwayat untuk melihat detail pelanggan."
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

  if (
    activeAnalysis.modelStatus !== 'completed' ||
    !activeAnalysis.clusters?.length
  ) {
    return (
      <div className="space-y-6 page-animate">
        <PageHeader
          title="Customer Detail"
          description={`Detail pelanggan untuk ${activeAnalysis.filename}.`}
        />
        <EmptyState
          icon={UserCheck}
          title="Hasil Model Belum Tersedia"
          description={`Jalankan pemodelan FCM dan Mamdani pada ${activeAnalysis.filename} terlebih dahulu sebelum membuka detail pelanggan.`}
          primaryAction={{
            label: 'Buka Fuzzy Model',
            onClick: () => navigate('/analysis/model'),
          }}
        />
      </div>
    );
  }

  const handleLookupSubmit = (event) => {
    event.preventDefault();
    const nextId = lookupInput.trim();
    if (!nextId) return;
    setSelectedCustomerId(nextId);
    setSearchParams({ id: nextId }, { replace: true });
  };

  return (
    <div className="space-y-6 page-animate">
      <PageHeader
        title={`Customer Detail #${currentCid || '—'}`}
        backAction={
          <button
            type="button"
            onClick={() => navigate('/analysis/customers')}
            className="text-[12.5px] text-cobalt hover:underline inline-flex items-center gap-1 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-cobalt/35 rounded"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Kembali ke Customer Segmentation</span>
          </button>
        }
        actions={
          <form onSubmit={handleLookupSubmit} className="flex items-center gap-2">
            <input
              type="text"
              value={lookupInput}
              onChange={(e) => setLookupInput(e.target.value)}
              placeholder="Cari ID (mis. 99999)"
              aria-label="Cari Customer ID"
              className="text-[13px] border border-line rounded-lg px-3 py-1.5 w-44 bg-surface text-ink focus:outline-none tabular"
            />
            <Button type="submit" variant="outline" size="sm">
              Cari ID
            </Button>
          </form>
        }
      />

      <CustomerDetailContent analysis={activeAnalysis} customerId={currentCid} />
    </div>
  );
}
