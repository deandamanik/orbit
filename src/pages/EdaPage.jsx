import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BarChart3 } from 'lucide-react';
import {
  DistributionHistogramChart,
  LineTrendChart,
} from '../components/charts/OrbitCharts';
import { Button, Card, EmptyState, PageHeader, SegmentedControl } from '../components/ui';
import { useAnalysis } from '../context/useAnalysis';
import { formatDecimal, formatGBP, formatNumber } from '../data/mockAnalyses';

export default function EdaPage() {
  const navigate = useNavigate();
  const { activeAnalysis } = useAnalysis();
  const [edaScale, setEdaScale] = useState('raw'); // raw | scaled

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

      {/* 3 Distribution Histograms */}
      {!bins ? (
        <Card padding="p-8" className="text-center">
          <h2 className="font-display text-[16px] font-bold text-ink">
            Data Distribusi EDA Belum Tersedia
          </h2>
          <p className="text-[13px] text-ink-muted mt-1">
            Ringkasan histogram untuk dataset ini belum tersedia.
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
                ? 'Skala hasil log1p + StandardScaler'
                : 'Satuan: hari sejak transaksi terakhir'}
            </p>
            <DistributionHistogramChart
              labels={bins.r.labels}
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
                ? 'Skala hasil log1p + StandardScaler'
                : 'Satuan: jumlah invoice unik'}
            </p>
            <DistributionHistogramChart
              labels={bins.f.labels}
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
              {isScaled ? 'Skala hasil log1p + StandardScaler' : 'Satuan: GBP (£)'}
            </p>
            <DistributionHistogramChart
              labels={bins.m.labels}
              data={bins.m.data}
              color="#F58A42"
              tint="#FFF2E7"
              ariaLabel="Histogram distribusi Monetary"
            />
          </Card>
        </div>
      )}

      {/* Quartile/Outlier Table & RFM Correlation Heatmap */}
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
                  <td className="py-3 px-3 text-right">{recency.q1}</td>
                  <td className="py-3 px-3 text-right">{recency.median}</td>
                  <td className="py-3 px-3 text-right">{recency.q3}</td>
                  <td className="py-3 px-3 text-right">{recency.max}</td>
                  <td className="py-3 px-5 text-right text-ink-muted">
                    {recency.outliers}
                  </td>
                </tr>
                <tr>
                  <td className="py-3 px-5 font-medium text-ink">
                    Frequency (invoice)
                  </td>
                  <td className="py-3 px-3 text-right">{frequency.q1}</td>
                  <td className="py-3 px-3 text-right">{frequency.median}</td>
                  <td className="py-3 px-3 text-right">{frequency.q3}</td>
                  <td className="py-3 px-3 text-right">{frequency.max}</td>
                  <td className="py-3 px-5 text-right text-tangerine-dark font-medium">
                    {frequency.outliers}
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
                    {monetary.outliers}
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
            Korelasi antar-variabel sebelum pemodelan
          </p>

          <div className="mt-4 grid grid-cols-4 gap-1.5 text-center text-[12px] tabular">
            <div />
            <div className="font-medium text-ink-muted py-1">Recency</div>
            <div className="font-medium text-ink-muted py-1">Frequency</div>
            <div className="font-medium text-ink-muted py-1">Monetary</div>

            <div className="font-medium text-ink-muted text-right pr-2 py-2.5">
              Recency
            </div>
            <div className="py-2.5 rounded bg-cobalt text-white font-semibold">
              1,00
            </div>
            <div className="py-2.5 rounded bg-tangerine-soft text-tangerine-dark">
              {formatDecimal(rf, 2)}
            </div>
            <div className="py-2.5 rounded bg-tangerine-soft text-tangerine-dark">
              {formatDecimal(rm, 2)}
            </div>

            <div className="font-medium text-ink-muted text-right pr-2 py-2.5">
              Frequency
            </div>
            <div className="py-2.5 rounded bg-tangerine-soft text-tangerine-dark">
              {formatDecimal(rf, 2)}
            </div>
            <div className="py-2.5 rounded bg-cobalt text-white font-semibold">
              1,00
            </div>
            <div className="py-2.5 rounded bg-cobalt-soft text-cobalt font-semibold">
              +{formatDecimal(fm, 2)}
            </div>

            <div className="font-medium text-ink-muted text-right pr-2 py-2.5">
              Monetary
            </div>
            <div className="py-2.5 rounded bg-tangerine-soft text-tangerine-dark">
              {formatDecimal(rm, 2)}
            </div>
            <div className="py-2.5 rounded bg-cobalt-soft text-cobalt font-semibold">
              +{formatDecimal(fm, 2)}
            </div>
            <div className="py-2.5 rounded bg-cobalt text-white font-semibold">
              1,00
            </div>
          </div>
        </Card>
      </div>

      {/* Monthly Transaction Pattern (Only for Raw Datasets With Monthly Data) */}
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
    </div>
  );
}
