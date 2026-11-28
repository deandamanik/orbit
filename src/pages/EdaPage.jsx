import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BarChart3 } from 'lucide-react';
import {
  DistributionHistogramChart,
  LineTrendChart,
} from '../components/charts/OrbitCharts';
import { Button, Card, EmptyState, PageHeader, SegmentedControl } from '../components/ui';
import { useAnalysis } from '../context/useAnalysis';
import { formatDecimal, formatGBP, formatNumber } from '../lib/format';

function CorrelationCell({ value, diagonal = false }) {
  if (diagonal) {
    return <div className="py-2.5 rounded bg-cobalt text-white font-semibold">1,00</div>;
  }
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return <div className="py-2.5 rounded bg-canvas text-ink-muted">—</div>;
  }
  const positive = value >= 0;
  return (
    <div
      className={`py-2.5 rounded font-semibold ${
        positive ? 'bg-cobalt-soft text-cobalt' : 'bg-tangerine-soft text-tangerine-dark'
      }`}
    >
      {positive ? '+' : ''}
      {formatDecimal(value, 2)}
    </div>
  );
}

export default function EdaPage() {
  const navigate = useNavigate();
  const { activeAnalysis } = useAnalysis();
  const [edaScale, setEdaScale] = useState('raw');

  if (!activeAnalysis) {
    return (
      <div className="space-y-6 page-animate">
        <PageHeader
          title="Exploratory Data Analysis"
          description="Distribusi fitur RFM, outlier, dan korelasi antar-variabel."
        />
        <EmptyState
          icon={BarChart3}
          title="Membutuhkan Dataset Aktif"
          description="Unggah dataset baru atau pilih analisis dari riwayat untuk melihat hasil Exploratory Data Analysis."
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

  const isScaled = edaScale === 'scaled';
  const bins = activeAnalysis.edaBins
    ? isScaled
      ? activeAnalysis.edaBins.scaled
      : activeAnalysis.edaBins.raw
    : null;
  const recency = activeAnalysis.rfmStats?.recency || {};
  const frequency = activeAnalysis.rfmStats?.frequency || {};
  const monetary = activeAnalysis.rfmStats?.monetary || {};
  const rf = activeAnalysis.correlations?.rf;
  const rm = activeAnalysis.correlations?.rm;
  const fm = activeAnalysis.correlations?.fm;

  return (
    <div className="space-y-6 page-animate">
      <PageHeader
        title="Exploratory Data Analysis"
        description={
          <>
            Distribusi RFM, outlier, dan korelasi untuk{' '}
            <strong className="text-ink font-semibold">
              {activeAnalysis.filename}
            </strong>{' '}
            ({formatNumber(activeAnalysis.customerCount)} pelanggan).
          </>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <SegmentedControl
              shape="pill"
              size="md"
              ariaLabel="Pilih skala distribusi RFM"
              value={edaScale}
              onChange={setEdaScale}
              options={[
                { value: 'raw', label: 'Data Asli' },
                { value: 'scaled', label: 'Data Terstandardisasi' },
              ]}
            />

            <Button
              variant="primary"
              pill
              size="md"
              onClick={() => navigate('/analysis/model')}
              className="text-[13px] px-4 py-2 h-auto"
            >
              Lanjut ke Fuzzy Model →
            </Button>
          </div>
        }
      />

      {!bins ? (
        <Card padding="p-8" className="text-center">
          <h2 className="font-display text-[16px] font-bold text-ink">
            Data Distribusi EDA Belum Tersedia
          </h2>
          <p className="text-[13px] text-ink-muted mt-1">
            {activeAnalysis.inputType === 'rfm'
              ? 'EDA tidak tersedia untuk data impor RFM pada konfigurasi backend saat ini.'
              : 'Dataset ini diunggah sebelum fitur EDA terbaru aktif. Unggah ulang dataset untuk melihat histogram.'}
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <Card padding="p-5">
            <h2 className="font-display text-[16px] font-bold text-ink">
              Distribusi Recency
            </h2>
            <p className="text-[12px] text-ink-muted mt-0.5 mb-3">
              {isScaled
                ? 'Skala hasil log1p + StandardScaler (z-score)'
                : 'Satuan: hari sejak transaksi terakhir (bin terakhir = di atas p95)'}
            </p>
            <DistributionHistogramChart
              labels={bins.r.labels}
              axisLabels={bins.r.axisLabels}
              data={bins.r.data}
              color="#3155E7"
              tint="#EEF1FF"
              ariaLabel="Histogram distribusi Recency"
            />
          </Card>

          <Card padding="p-5">
            <h2 className="font-display text-[16px] font-bold text-ink">
              Distribusi Frequency
            </h2>
            <p className="text-[12px] text-ink-muted mt-0.5 mb-3">
              {isScaled
                ? 'Skala hasil log1p + StandardScaler (z-score)'
                : 'Satuan: jumlah invoice unik (bin terakhir = di atas p95)'}
            </p>
            <DistributionHistogramChart
              labels={bins.f.labels}
              axisLabels={bins.f.axisLabels}
              data={bins.f.data}
              color="#0D9488"
              tint="#E6FFFA"
              ariaLabel="Histogram distribusi Frequency"
            />
          </Card>

          <Card padding="p-5">
            <h2 className="font-display text-[16px] font-bold text-ink">
              Distribusi Monetary
            </h2>
            <p className="text-[12px] text-ink-muted mt-0.5 mb-3">
              {isScaled
                ? 'Skala hasil log1p + StandardScaler (z-score)'
                : 'Satuan: GBP (£), bin terakhir = di atas p95'}
            </p>
            <DistributionHistogramChart
              labels={bins.m.labels}
              axisLabels={bins.m.axisLabels}
              data={bins.m.data}
              color="#F58A42"
              tint="#FFF2E7"
              ariaLabel="Histogram distribusi Monetary"
            />
          </Card>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <Card
          padding="p-0"
          className="xl:col-span-7"
          header={
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-[18px] font-bold text-ink">
                Ringkasan Kuartil dan Outlier
              </h2>
              <span className="text-[12px] text-ink-muted">
                Batas 1,5 × IQR pada skala asli
              </span>
            </div>
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[13px] tabular">
              <thead>
                <tr className="border-b border-line text-[12px] text-ink-muted">
                  <th scope="col" className="py-2.5 px-5 font-medium">
                    Variabel
                  </th>
                  <th scope="col" className="py-2.5 px-3 font-medium text-right">
                    Q1
                  </th>
                  <th scope="col" className="py-2.5 px-3 font-medium text-right">
                    Median
                  </th>
                  <th scope="col" className="py-2.5 px-3 font-medium text-right">
                    Q3
                  </th>
                  <th scope="col" className="py-2.5 px-3 font-medium text-right">
                    Max
                  </th>
                  <th scope="col" className="py-2.5 px-5 font-medium text-right">
                    Outlier
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                <tr>
                  <td className="py-3 px-5 font-medium text-ink">
                    Recency (hari)
                  </td>
                  <td className="py-3 px-3 text-right">{formatNumber(recency.q1)}</td>
                  <td className="py-3 px-3 text-right">{formatNumber(recency.median)}</td>
                  <td className="py-3 px-3 text-right">{formatNumber(recency.q3)}</td>
                  <td className="py-3 px-3 text-right">{formatNumber(recency.max)}</td>
                  <td className="py-3 px-5 text-right text-ink-muted">
                    {formatNumber(recency.outliers)}
                  </td>
                </tr>
                <tr>
                  <td className="py-3 px-5 font-medium text-ink">
                    Frequency (invoice)
                  </td>
                  <td className="py-3 px-3 text-right">{formatNumber(frequency.q1)}</td>
                  <td className="py-3 px-3 text-right">{formatNumber(frequency.median)}</td>
                  <td className="py-3 px-3 text-right">{formatNumber(frequency.q3)}</td>
                  <td className="py-3 px-3 text-right">{formatNumber(frequency.max)}</td>
                  <td className="py-3 px-5 text-right text-tangerine-dark font-medium">
                    {formatNumber(frequency.outliers)}
                  </td>
                </tr>
                <tr>
                  <td className="py-3 px-5 font-medium text-ink">
                    Monetary (GBP)
                  </td>
                  <td className="py-3 px-3 text-right">
                    {formatGBP(monetary.q1)}
                  </td>
                  <td className="py-3 px-3 text-right">
                    {formatGBP(monetary.median)}
                  </td>
                  <td className="py-3 px-3 text-right">
                    {formatGBP(monetary.q3)}
                  </td>
                  <td className="py-3 px-3 text-right">
                    {formatGBP(monetary.max)}
                  </td>
                  <td className="py-3 px-5 text-right text-tangerine-dark font-medium">
                    {formatNumber(monetary.outliers)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </Card>

        <Card padding="p-5" className="xl:col-span-5">
          <h2 className="font-display text-[18px] font-bold text-ink">
            Korelasi RFM
          </h2>
          <p className="text-[12px] text-ink-muted mt-0.5">
            Korelasi Spearman antar-variabel sebelum pemodelan
          </p>

          <div className="mt-4 grid grid-cols-4 gap-1.5 text-center text-[12px] tabular">
            <div />
            <div className="font-medium text-ink-muted py-1">Recency</div>
            <div className="font-medium text-ink-muted py-1">Frequency</div>
            <div className="font-medium text-ink-muted py-1">Monetary</div>

            <div className="font-medium text-ink-muted text-right pr-2 py-2.5">Recency</div>
            <CorrelationCell diagonal />
            <CorrelationCell value={rf} />
            <CorrelationCell value={rm} />

            <div className="font-medium text-ink-muted text-right pr-2 py-2.5">Frequency</div>
            <CorrelationCell value={rf} />
            <CorrelationCell diagonal />
            <CorrelationCell value={fm} />

            <div className="font-medium text-ink-muted text-right pr-2 py-2.5">Monetary</div>
            <CorrelationCell value={rm} />
            <CorrelationCell value={fm} />
            <CorrelationCell diagonal />
          </div>
          <p className="mt-3 text-[12px] text-ink-muted leading-relaxed">
            Recency berkorelasi negatif dengan Frequency &amp; Monetary: pelanggan yang baru bertransaksi cenderung lebih sering
            dan lebih besar belanjanya.
          </p>
        </Card>
      </div>

      {activeAnalysis.monthlyPattern && (
        <Card padding="p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
            <h2 className="font-display text-[18px] font-bold text-ink">
              Pola Nilai Transaksi Bulanan
            </h2>
            <span className="text-[12px] text-ink-muted">
              Satuan: £ ribuan
            </span>
          </div>
          <LineTrendChart
            labels={activeAnalysis.monthlyPattern.map((x) => x.m)}
            data={activeAnalysis.monthlyPattern.map((x) => x.v)}
            yFormatter={(v) => `£${v}k`}
            ariaLabel="Grafik pola nilai transaksi bulanan"
          />
        </Card>
      )}

      {(activeAnalysis.topProducts?.length > 0 || activeAnalysis.topCountries?.length > 0) && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          <Card
            padding="p-0"
            header={
              <h2 className="font-display text-[16px] font-bold text-ink">10 Produk Terlaris (Quantity)</h2>
            }
          >
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[13px] tabular">
                <thead>
                  <tr className="border-b border-line text-[12px] text-ink-muted">
                    <th scope="col" className="py-2.5 px-5 font-medium">Produk</th>
                    <th scope="col" className="py-2.5 px-3 font-medium text-right">Quantity</th>
                    <th scope="col" className="py-2.5 px-5 font-medium text-right">Penjualan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {activeAnalysis.topProducts.map((p) => (
                    <tr key={p.stock_code}>
                      <td className="py-2.5 px-5">
                        <div className="font-medium text-ink truncate max-w-[280px]">{p.description || p.stock_code}</div>
                        <div className="text-[11.5px] text-ink-muted">{p.stock_code}</div>
                      </td>
                      <td className="py-2.5 px-3 text-right">{formatNumber(p.quantity)}</td>
                      <td className="py-2.5 px-5 text-right">{formatGBP(p.sales)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <Card
            padding="p-0"
            header={
              <h2 className="font-display text-[16px] font-bold text-ink">10 Negara dengan Invoice Terbanyak</h2>
            }
          >
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[13px] tabular">
                <thead>
                  <tr className="border-b border-line text-[12px] text-ink-muted">
                    <th scope="col" className="py-2.5 px-5 font-medium">Negara</th>
                    <th scope="col" className="py-2.5 px-3 font-medium text-right">Invoice</th>
                    <th scope="col" className="py-2.5 px-3 font-medium text-right">Pelanggan</th>
                    <th scope="col" className="py-2.5 px-5 font-medium text-right">Penjualan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {activeAnalysis.topCountries.map((c) => (
                    <tr key={c.country}>
                      <td className="py-2.5 px-5 font-medium text-ink">{c.country}</td>
                      <td className="py-2.5 px-3 text-right">{formatNumber(c.orders)}</td>
                      <td className="py-2.5 px-3 text-right">{formatNumber(c.customers)}</td>
                      <td className="py-2.5 px-5 text-right">{formatGBP(c.sales)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
