import { useNavigate } from 'react-router-dom';
import { ArrowRight, Database } from 'lucide-react';
import { Button, Card, EmptyState, PageHeader } from '../components/ui';
import { useAnalysis } from '../context/useAnalysis';
import { formatDecimal, formatGBP, formatNumber } from '../lib/format';

export default function DataOverviewPage() {
  const navigate = useNavigate();
  const { activeAnalysis } = useAnalysis();

  if (!activeAnalysis) {
    return (
      <div className="space-y-6 page-animate">
        <PageHeader
          title="Data Overview"
          description="Ringkasan kualitas dataset dan statistik dasar fitur RFM."
        />
        <EmptyState
          icon={Database}
          title="Membutuhkan Dataset Aktif"
          description="Unggah dataset baru atau pilih analisis dari riwayat untuk melihat Data Overview."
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

  const hasRaw =
    activeAnalysis.rawRows !== null &&
    activeAnalysis.rawRows !== undefined &&
    activeAnalysis.cleanRows !== null &&
    activeAnalysis.cleanRows !== undefined &&
    activeAnalysis.rawRows > 0;
  const retention = hasRaw
    ? `${((activeAnalysis.cleanRows / activeAnalysis.rawRows) * 100)
        .toFixed(1)
        .replace('.', ',')}%`
    : 'Tidak tersedia';

  const recency = activeAnalysis.rfmStats?.recency || {};
  const frequency = activeAnalysis.rfmStats?.frequency || {};
  const monetary = activeAnalysis.rfmStats?.monetary || {};

  return (
    <div className="space-y-6 page-animate">
      <PageHeader
        title="Data Overview"
        description={
          <>
            Ringkasan kualitas data dan statistik dasar RFM untuk{' '}
            <strong className="text-ink font-semibold">
              {activeAnalysis.filename}
            </strong>
            .
          </>
        }
        actions={
          <Button
            variant="primary"
            pill
            size="md"
            icon={ArrowRight}
            iconPosition="right"
            onClick={() => navigate('/analysis/eda')}
            className="text-[13px] px-4 py-2 h-auto"
          >
            Lanjut ke EDA
          </Button>
        }
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-7 space-y-5">
          <Card padding="p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
              <h2 className="font-display text-[18px] font-bold text-ink">
                {activeAnalysis.inputType === 'raw'
                  ? 'Ringkasan Pembersihan Data'
                  : 'Ringkasan Impor Data RFM'}
              </h2>
              <span className="text-[12px] text-ink-muted tabular">
                {hasRaw ? `Retensi: ${retention}` : 'Impor RFM langsung'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pb-4 border-b border-line tabular">
              <div>
                <div className="text-[12px] text-ink-muted">Transaksi Awal</div>
                <div className="font-kpi text-[24px] text-ink mt-0.5">
                  {formatNumber(activeAnalysis.rawRows)}
                </div>
              </div>
              <div>
                <div className="text-[12px] text-ink-muted">Transaksi Bersih</div>
                <div className="font-kpi text-[24px] text-cobalt mt-0.5">
                  {formatNumber(activeAnalysis.cleanRows)}
                </div>
              </div>
              <div>
                <div className="text-[12px] text-ink-muted">Data Dihapus</div>
                <div className="font-kpi text-[24px] text-tangerine-dark mt-0.5">
                  {formatNumber(activeAnalysis.removedRows)}
                </div>
              </div>
            </div>

            {hasRaw && (
              <div className="pt-3.5 pb-1 space-y-1.5">
                <div className="h-2 w-full rounded-full bg-canvas overflow-hidden flex gap-0.5">
                  <div
                    className="h-full bg-cobalt rounded-l-full"
                    style={{
                      width: `${((activeAnalysis.cleanRows / activeAnalysis.rawRows) * 100).toFixed(1)}%`,
                    }}
                  />
                  <div
                    className="h-full bg-tangerine rounded-r-full"
                    style={{
                      width: `${(((activeAnalysis.removedRows ?? 0) / activeAnalysis.rawRows) * 100).toFixed(1)}%`,
                    }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11.5px] text-ink-muted tabular">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-cobalt" aria-hidden="true" />
                    Lolos validasi ({retention})
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-tangerine" aria-hidden="true" />
                    Dihapus saat pembersihan
                  </span>
                </div>
              </div>
            )}

            {activeAnalysis.cleaningDetail ? (
              <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-[12px] tabular">
                <div>
                  <div className="text-ink-muted">Kosong / tidak valid</div>
                  <div className="font-medium text-ink mt-0.5">
                    {formatNumber(activeAnalysis.cleaningDetail.missingValues)}
                  </div>
                </div>
                <div>
                  <div className="text-ink-muted">Pembatalan (&quot;C&quot;)</div>
                  <div className="font-medium text-ink mt-0.5">
                    {formatNumber(activeAnalysis.cleaningDetail.cancellations)}
                  </div>
                </div>
                <div>
                  <div className="text-ink-muted">Qty / Price ≤ 0</div>
                  <div className="font-medium text-ink mt-0.5">
                    {formatNumber(activeAnalysis.cleaningDetail.nonPositiveQtyPrice)}
                  </div>
                </div>
                <div>
                  <div className="text-ink-muted">Duplikat</div>
                  <div className="font-medium text-ink mt-0.5">
                    {formatNumber(activeAnalysis.cleaningDetail.duplicates)}
                  </div>
                </div>
              </div>
            ) : activeAnalysis.importReport ? (
              <div className="mt-4 space-y-3">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[12px] tabular">
                  <div>
                    <div className="text-ink-muted">Baris pada file</div>
                    <div className="font-medium text-ink mt-0.5">
                      {formatNumber(activeAnalysis.importReport.inputRows)}
                    </div>
                  </div>
                  <div>
                    <div className="text-ink-muted">Nilai kosong</div>
                    <div className="font-medium text-ink mt-0.5">
                      {formatNumber(activeAnalysis.importReport.removedMissing)}
                    </div>
                  </div>
                  <div>
                    <div className="text-ink-muted">Nilai tidak valid</div>
                    <div className="font-medium text-ink mt-0.5">
                      {formatNumber(activeAnalysis.importReport.removedInvalid)}
                    </div>
                  </div>
                  <div>
                    <div className="text-ink-muted">CustomerID duplikat</div>
                    <div className="font-medium text-ink mt-0.5">
                      {formatNumber(activeAnalysis.importReport.removedDuplicates)}
                    </div>
                  </div>
                </div>
                <p className="text-[13px] text-ink-muted leading-relaxed">
                  Statistik transaksi mentah tidak tersedia karena dataset diimpor dalam bentuk tabel RFM olahan.
                </p>
              </div>
            ) : (
              <p className="mt-4 text-[13px] text-ink-muted leading-relaxed">
                {activeAnalysis.inputType === 'raw'
                  ? 'Rincian jumlah baris per tahap pembersihan belum tersedia untuk dataset ini.'
                  : 'Statistik transaksi mentah tidak tersedia karena dataset diimpor dalam bentuk tabel RFM olahan.'}
              </p>
            )}
          </Card>

          <Card
            padding="p-0"
            header={
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-display text-[18px] font-bold text-ink">
                  Ringkasan Fitur RFM (Skala Asli)
                </h2>
                <span className="text-[12px] text-ink-muted">
                  Sebelum transformasi log1p + scaling
                </span>
              </div>
            }
          >
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[13px] tabular">
                <thead>
                  <tr className="border-b border-line text-[12px] text-ink-muted">
                    <th scope="col" className="py-2.5 px-5 font-medium">
                      Variabel (Satuan)
                    </th>
                    <th scope="col" className="py-2.5 px-3 font-medium text-right">
                      Min
                    </th>
                    <th scope="col" className="py-2.5 px-3 font-medium text-right">
                      Median
                    </th>
                    <th scope="col" className="py-2.5 px-3 font-medium text-right">
                      Mean
                    </th>
                    <th scope="col" className="py-2.5 px-5 font-medium text-right">
                      Max
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  <tr>
                    <td className="py-3 px-5 font-medium text-ink">
                      Recency (hari)
                    </td>
                    <td className="py-3 px-3 text-right">{formatNumber(recency.min)}</td>
                    <td className="py-3 px-3 text-right">{formatNumber(recency.median)}</td>
                    <td className="py-3 px-3 text-right">{formatDecimal(recency.mean, 1)}</td>
                    <td className="py-3 px-5 text-right">{formatNumber(recency.max)}</td>
                  </tr>
                  <tr>
                    <td className="py-3 px-5 font-medium text-ink">
                      Frequency (invoice unik)
                    </td>
                    <td className="py-3 px-3 text-right">{formatNumber(frequency.min)}</td>
                    <td className="py-3 px-3 text-right">{formatNumber(frequency.median)}</td>
                    <td className="py-3 px-3 text-right">{formatDecimal(frequency.mean, 2)}</td>
                    <td className="py-3 px-5 text-right">{formatNumber(frequency.max)}</td>
                  </tr>
                  <tr>
                    <td className="py-3 px-5 font-medium text-ink">
                      Monetary (GBP)
                    </td>
                    <td className="py-3 px-3 text-right">
                      {formatGBP(monetary.min)}
                    </td>
                    <td className="py-3 px-3 text-right">
                      {formatGBP(monetary.median)}
                    </td>
                    <td className="py-3 px-3 text-right">
                      {formatGBP(monetary.mean)}
                    </td>
                    <td className="py-3 px-5 text-right text-tangerine-dark font-medium">
                      {formatGBP(monetary.max)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </Card>
        </div>

        <div className="xl:col-span-5 space-y-4">
          <Card padding="p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-medium text-ink-muted">
                Total Monetary Value
              </span>
              <span className="w-2 h-2 rounded-full bg-cobalt shrink-0" aria-hidden="true" />
            </div>
            <div className="mt-2 font-kpi text-[34px] text-cobalt tabular leading-none">
              {formatGBP(activeAnalysis.totalMonetary)}
            </div>
            <div className="mt-4 pt-3.5 border-t border-line grid grid-cols-2 gap-4 tabular">
              <div>
                <div className="text-[11.5px] text-ink-muted">
                  Jumlah Pelanggan
                </div>
                <div className="font-kpi text-[20px] text-ink mt-0.5">
                  {formatNumber(activeAnalysis.customerCount)}
                </div>
              </div>
              <div>
                <div className="text-[11.5px] text-ink-muted">Invoice Unik</div>
                <div className="font-kpi text-[20px] text-ink mt-0.5">
                  {formatNumber(activeAnalysis.uniqueInvoices)}
                </div>
              </div>
            </div>
          </Card>

          <Card padding="p-5 space-y-2.5 text-[13px]">
            <h3 className="font-display text-[15px] font-bold text-ink mb-2">
              Metadata Dataset
            </h3>
            <div className="flex justify-between gap-3">
              <span className="text-ink-muted">Periode dataset</span>
              <span className="text-ink font-medium text-right">
                {activeAnalysis.period}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-ink-muted">Tanggal referensi RFM</span>
              <span className="text-ink text-right">
                {activeAnalysis.referenceDate}
              </span>
            </div>
            {activeAnalysis.averageOrderValue !== null &&
              activeAnalysis.averageOrderValue !== undefined && (
                <div className="flex justify-between gap-3">
                  <span className="text-ink-muted">Rata-rata nilai per invoice</span>
                  <span className="text-ink tabular text-right">
                    {formatGBP(activeAnalysis.averageOrderValue)}
                  </span>
                </div>
              )}
            <div className="flex justify-between gap-3">
              <span className="text-ink-muted">Pelanggan belanja ulang (F &gt; 1)</span>
              <span className="text-ink tabular text-right">
                {activeAnalysis.repeatPurchaseRate != null
                  ? `${formatDecimal(activeAnalysis.repeatPurchaseRate, 1)}%`
                  : '—'}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-ink-muted">Outlier Monetary (IQR)</span>
              <span className="text-tangerine-dark font-medium tabular text-right">
                {monetary.outliers != null ? `${formatNumber(monetary.outliers)} pelanggan` : '—'}
              </span>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
