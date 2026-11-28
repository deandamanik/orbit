import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, SlidersHorizontal } from 'lucide-react';
import {
  LinearMfChart,
  LineTrendChart,
} from '../components/charts/OrbitCharts';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  PageHeader,
  SegmentedControl,
  Select,
  Tabs,
} from '../components/ui';
import { useAnalysis } from '../context/useAnalysis';
import {
  LEVEL_STYLES,
  buildDefaultAnalyses,
  formatAnalysisTitle,
  formatDecimal,
  formatGBP,
  formatNumber,
  getClusterColor,
  mamdaniConsequent,
  modelStatusLabel,
} from '../data/mockAnalyses';

const OUTPUT_MF_SERIES = [
  { label: 'Sangat Rendah', color: '#DC2626', points: [{ x: 0, y: 1 }, { x: 25, y: 0 }] },
  { label: 'Rendah', color: '#F58A42', points: [{ x: 0, y: 0 }, { x: 25, y: 1 }, { x: 50, y: 0 }] },
  { label: 'Sedang', color: '#EAB308', points: [{ x: 25, y: 0 }, { x: 50, y: 1 }, { x: 75, y: 0 }] },
  { label: 'Tinggi', color: '#3155E7', points: [{ x: 50, y: 0 }, { x: 75, y: 1 }, { x: 100, y: 0 }] },
  { label: 'Sangat Tinggi', color: '#0F766E', points: [{ x: 75, y: 0 }, { x: 100, y: 1 }] },
];

export default function FuzzyModelPage() {
  const navigate = useNavigate();
  const { activeAnalysis, updateAnalysis, setSelectedCustomerId } = useAnalysis();
  const simTimerRef = useRef(null);

  const [activeTab, setActiveTab] = useState('overview');
  const [configByAnalysis, setConfigByAnalysis] = useState({});
  const [simNotice, setSimNotice] = useState('');
  const [mfVar, setMfVar] = useState('recency');
  const [ruleRec, setRuleRec] = useState('Rendah');
  const [selRule, setSelRule] = useState({ freq: 'Tinggi', mon: 'Tinggi' });

  useEffect(() => {
    return () => {
      if (simTimerRef.current) {
        window.clearTimeout(simTimerRef.current);
      }
    };
  }, []);

  if (!activeAnalysis) {
    return (
      <div className="space-y-6 page-animate">
        <PageHeader
          title="Fuzzy Model"
          description="Konfigurasi segmentasi Fuzzy C-Means dan sistem inferensi loyalitas FIS Mamdani."
        />
        <EmptyState
          icon={SlidersHorizontal}
          title="Membutuhkan Dataset Aktif"
          description="Unggah dataset baru atau pilih analisis dari riwayat untuk mengonfigurasi dan menjalankan Fuzzy Model."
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

  const pendingConfig = configByAnalysis[activeAnalysis.id] || {
    c: activeAnalysis.config?.c ?? 4,
    m: activeAnalysis.config?.m ?? 2.0,
  };
  const pendingC = pendingConfig.c;
  const pendingM = pendingConfig.m;

  const setPendingField = (field, val) => {
    setSimNotice('');
    setConfigByAnalysis((prev) => ({
      ...prev,
      [activeAnalysis.id]: {
        c: prev[activeAnalysis.id]?.c ?? activeAnalysis.config?.c ?? 4,
        m: prev[activeAnalysis.id]?.m ?? activeAnalysis.config?.m ?? 2.0,
        [field]: val,
      },
    }));
  };

  const mDone = activeAnalysis.modelStatus === 'completed';

  const simulateRunModel = () => {
    if (Math.abs(pendingM - 2.0) > 0.01) {
      setSimNotice(
        'Simulasi tersedia untuk fuzzifier m = 2,0 agar nilai evaluasi tetap konsisten.'
      );
      return;
    }

    setSimNotice('');
    if (simTimerRef.current) {
      window.clearTimeout(simTimerRef.current);
    }

    const targetId = activeAnalysis.id;
    const targetLabel = formatAnalysisTitle(activeAnalysis);
    const chosenC = pendingC;

    updateAnalysis(targetId, { modelStatus: 'running' });

    simTimerRef.current = window.setTimeout(() => {
      const defaults = buildDefaultAnalyses();
      const ref = defaults[chosenC === 3 ? 2 : 0];

      updateAnalysis(targetId, (item) => {
        let remClusters = item.customerCount;
        const scaledClusters = ref.clusters.map((cl, idx, arr) => {
          const count =
            idx === arr.length - 1
              ? remClusters
              : Math.round((cl.count / ref.customerCount) * item.customerCount);
          remClusters -= count;
          return { ...cl, count };
        });

        let remLoyalty = item.customerCount;
        const scaledLoyalty = ref.loyaltyDist.map((ld, idx, arr) => {
          const count =
            idx === arr.length - 1
              ? remLoyalty
              : Math.round((ld.count / ref.customerCount) * item.customerCount);
          remLoyalty -= count;
          return { ...ld, count };
        });

        return {
          ...item,
          config: { ...item.config, c: chosenC, m: 2.0 },
          modelStatus: 'completed',
          mfPeaks: JSON.parse(JSON.stringify(ref.mfPeaks)),
          clusters: scaledClusters,
          loyaltyDist: scaledLoyalty,
          evaluation: JSON.parse(JSON.stringify(ref.evaluation)),
          customers: JSON.parse(JSON.stringify(ref.customers)),
        };
      });

      const defaultsRefCustomer = defaults[chosenC === 3 ? 2 : 0].customers[0]?.id;
      if (defaultsRefCustomer) {
        setSelectedCustomerId(defaultsRefCustomer);
      }
      setSimNotice(
        `Pemodelan simulasi selesai (${chosenC} Cluster) untuk ${targetLabel}.`
      );
      simTimerRef.current = null;
    }, 550);
  };

  // Tab 1: Model Overview
  const overviewTabContent = (
    <Card padding="p-5 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl">
          <h2 className="font-display text-[18px] font-bold text-ink">
            Alur Pemodelan Fuzzy
          </h2>
          <p className="text-[13.5px] text-ink-muted mt-1 leading-relaxed">
            Data RFM dikelompokkan oleh Fuzzy C-Means untuk menghasilkan derajat keanggotaan cluster dan titik referensi batas rendah, sedang, dan tinggi. Titik referensi tersebut kemudian dipakai oleh 27 aturan Mamdani untuk menghitung skor loyalitas 0–100.
          </p>
        </div>
        <Button
          variant="primary"
          pill
          size="md"
          onClick={() =>
            mDone ? navigate('/analysis/customers') : setActiveTab('fcm')
          }
          className="text-[13px] px-4 py-2 h-auto shrink-0"
        >
          {mDone ? 'Lihat Hasil Segmentasi →' : 'Jalankan Model →'}
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-[13px]">
        <div className="relative border border-line rounded-xl p-3.5 bg-canvas/50">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-cobalt bg-cobalt-soft px-2 py-0.5 rounded-md">
              Tahap 01
            </span>
            <ArrowRight className="hidden md:block w-3.5 h-3.5 text-ink-muted/60" aria-hidden="true" />
          </div>
          <div className="font-display font-bold text-ink mt-2">Input Fitur RFM</div>
          <div className="text-[12px] text-ink-muted mt-1 tabular">
            {formatNumber(activeAnalysis.customerCount)} pelanggan
          </div>
        </div>

        <div className="relative border border-line rounded-xl p-3.5 bg-canvas/50">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-cobalt bg-cobalt-soft px-2 py-0.5 rounded-md">
              Tahap 02
            </span>
            <ArrowRight className="hidden md:block w-3.5 h-3.5 text-ink-muted/60" aria-hidden="true" />
          </div>
          <div className="font-display font-bold text-ink mt-2">
            Pengelompokan FCM ({activeAnalysis.config?.c ?? 4} cluster)
          </div>
          <div className="text-[12px] text-ink-muted mt-1">
            Derajat keanggotaan tiap cluster
          </div>
        </div>

        <div className="relative border border-line rounded-xl p-3.5 bg-canvas/50">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-tangerine-dark bg-tangerine-soft px-2 py-0.5 rounded-md">
              Tahap 03
            </span>
            <ArrowRight className="hidden md:block w-3.5 h-3.5 text-ink-muted/60" aria-hidden="true" />
          </div>
          <div className="font-display font-bold text-ink mt-2">
            Fungsi Keanggotaan
          </div>
          <div className="text-[12px] text-ink-muted mt-1">
            3 Tingkat R/S/T dari pusat FCM
          </div>
        </div>

        <div className="border border-line rounded-xl p-3.5 bg-canvas/50">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-cobalt bg-cobalt-soft px-2 py-0.5 rounded-md">
            Tahap 04
          </span>
          <div className="font-display font-bold text-ink mt-2">
            Penilaian FIS Mamdani
          </div>
          <div className="text-[12px] text-ink-muted mt-1">
            27 aturan menjadi skor 0–100
          </div>
        </div>
      </div>
    </Card>
  );

  // Tab 2: FCM
  const fcmTabContent = (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
      <Card padding="p-5 space-y-4" className="xl:col-span-4 h-fit">
        <h2 className="font-display text-[18px] font-bold text-ink">
          Pengaturan FCM
        </h2>

        <Select
          label="Jumlah Cluster"
          size="md"
          value={String(pendingC)}
          onChange={(e) => setPendingField('c', Number(e.target.value))}
          options={[
            { value: '3', label: '3 Cluster' },
            { value: '4', label: '4 Cluster' },
          ]}
        />

        <div>
          <div className="flex justify-between text-[12px] mb-1">
            <label htmlFor="fcm-fuzzifier" className="font-medium text-ink">
              Fuzzifier (m)
            </label>
            <span className="tabular font-semibold text-cobalt">
              {pendingM.toFixed(1)}
            </span>
          </div>
          <input
            id="fcm-fuzzifier"
            type="range"
            min="1.5"
            max="2.5"
            step="0.1"
            value={pendingM}
            onChange={(e) => setPendingField('m', Number(e.target.value))}
            className="w-full accent-[#3155E7] cursor-pointer"
          />
        </div>

        <details className="pt-2 border-t border-line text-[12px]">
          <summary className="cursor-pointer font-medium text-ink-muted hover:text-ink">
            Advanced Settings
          </summary>
          <div className="mt-3 space-y-2 text-ink-muted tabular">
            <div className="flex justify-between">
              <span>Cluster fungsi keanggotaan</span>
              <span className="text-ink">
                {activeAnalysis.config?.mfClusters ?? 3} (Rendah/Sedang/Tinggi)
              </span>
            </div>
            <div className="flex justify-between">
              <span>Random seed</span>
              <span className="text-ink">{activeAnalysis.config?.seed ?? 42}</span>
            </div>
            <div className="flex justify-between">
              <span>Toleransi konvergensi (eps)</span>
              <span className="text-ink">{activeAnalysis.config?.eps ?? '1e-5'}</span>
            </div>
            <div className="flex justify-between">
              <span>Maksimum iterasi</span>
              <span className="text-ink">
                {activeAnalysis.config?.maxIter ?? 300}
              </span>
            </div>
          </div>
        </details>

        {simNotice && (
          <p className="text-[12px] text-ink bg-canvas border border-line rounded-lg px-3 py-2 leading-relaxed">
            {simNotice}
          </p>
        )}

        <div className="pt-1">
          <Button
            variant="primary"
            pill
            size="md"
            onClick={simulateRunModel}
            disabled={activeAnalysis.modelStatus === 'running'}
            className="w-full text-[13px]"
          >
            Jalankan Model (Simulasi)
          </Button>
        </div>
      </Card>

      <div className="xl:col-span-8 space-y-5">
        {activeAnalysis.modelStatus === 'running' ? (
          <Card padding="p-8 text-center space-y-3">
            <div className="text-[15px] font-semibold text-ink">
              Sedang menjalankan pemodelan FCM &amp; Mamdani...
            </div>
            <div className="h-2 max-w-md mx-auto rounded-full bg-canvas overflow-hidden">
              <div className="h-full bg-cobalt w-3/4 animate-pulse rounded-full" />
            </div>
            <p className="text-[12px] text-ink-muted">Memproses contoh simulasi model.</p>
          </Card>
        ) : activeAnalysis.modelStatus === 'failed' ? (
          <div
            role="alert"
            className="bg-surface border border-red-200 rounded-2xl p-6 space-y-2"
          >
            <h3 className="font-display text-[16px] font-bold text-red-800">
              Pemodelan Gagal
            </h3>
            <p className="text-[13px] text-red-700 leading-relaxed">
              Proses pemodelan tidak berhasil diselesaikan. Silakan periksa pengaturan parameter lalu jalankan ulang.
            </p>
          </div>
        ) : !mDone || !activeAnalysis.clusters || !activeAnalysis.evaluation ? (
          <Card padding="p-8 text-center">
            <h3 className="font-display text-[16px] font-bold text-ink">
              Model Belum Dijalankan
            </h3>
            <p className="text-[13px] text-ink-muted mt-1">
              Klik <strong className="text-ink">Jalankan Model (Simulasi)</strong> untuk melihat pusat cluster dan kurva konvergensi.
            </p>
          </Card>
        ) : (
          <>
            <Card padding="p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
                <h2 className="font-display text-[18px] font-bold text-ink">
                  Kurva Konvergensi
                </h2>
                <span className="text-[12px] text-ink-muted tabular">
                  Konvergen dalam {activeAnalysis.evaluation.iterations} iterasi
                </span>
              </div>
              <LineTrendChart
                labels={activeAnalysis.evaluation.convergenceLabels}
                data={activeAnalysis.evaluation.convergence}
                xAxisLabel="Iterasi"
                ariaLabel="Kurva konvergensi fungsi objektif FCM"
              />
            </Card>

            <Card
              padding="p-0"
              header={
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-display text-[15px] font-bold text-ink">
                    Pusat Cluster FCM (Skala RFM Asli)
                  </h3>
                  <span className="text-[12px] text-ink-muted">
                    Ditampilkan sebagai penanda pusat segmen pada scatter plot
                  </span>
                </div>
              }
            >
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-[13px] tabular">
                  <thead>
                    <tr className="border-b border-line text-[12px] text-ink-muted">
                      <th scope="col" className="py-2.5 px-5 font-medium">
                        Cluster &amp; Segmen
                      </th>
                      <th scope="col" className="py-2.5 px-4 font-medium text-right">
                        Recency (hari)
                      </th>
                      <th scope="col" className="py-2.5 px-4 font-medium text-right">
                        Frequency (invoice)
                      </th>
                      <th scope="col" className="py-2.5 px-5 font-medium text-right">
                        Monetary (GBP)
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {activeAnalysis.clusters.map((cl, idx) => (
                      <tr key={cl.code}>
                        <td className="py-2.5 px-5 font-medium text-ink">
                          <span
                            className="inline-block w-2 h-2 rounded-full mr-2"
                            style={{ backgroundColor: getClusterColor(idx) }}
                            aria-hidden="true"
                          />
                          {cl.segment} ({cl.code})
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          {cl.center.recency}
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          {cl.center.frequency}
                        </td>
                        <td className="py-2.5 px-5 text-right">
                          {formatGBP(cl.center.monetary)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </>
        )}
      </div>
    </div>
  );

  // Tab 3: Mamdani
  const hasMF = mDone && Boolean(activeAnalysis.mfPeaks);
  let mfChartProps = null;
  if (mfVar === 'output') {
    mfChartProps = {
      maxX: 100,
      xAxisTitle: 'Skor Loyalitas (0–100)',
      series: OUTPUT_MF_SERIES,
      note: 'Output Loyalitas (0–100) dengan lima tingkat penilaian.',
    };
  } else if (hasMF) {
    const [dMin, dMax] = activeAnalysis.mfDomains[mfVar];
    const [pLow, pMid, pHigh] = activeAnalysis.mfPeaks[mfVar];
    mfChartProps = {
      maxX: dMax,
      xAxisTitle:
        mfVar === 'recency'
          ? 'Recency (hari)'
          : mfVar === 'frequency'
          ? 'Frequency (invoice unik)'
          : 'Monetary (GBP, dibatasi p99)',
      series: [
        {
          label: 'Rendah',
          color: '#F58A42',
          points: [
            { x: dMin, y: 1 },
            { x: pLow, y: 1 },
            { x: pMid, y: 0 },
          ],
        },
        {
          label: 'Sedang',
          color: '#0D9488',
          points: [
            { x: pLow, y: 0 },
            { x: pMid, y: 1 },
            { x: pHigh, y: 0 },
          ],
        },
        {
          label: 'Tinggi',
          color: '#3155E7',
          points: [
            { x: pMid, y: 0 },
            { x: pHigh, y: 1 },
            { x: dMax, y: 1 },
          ],
        },
      ],
      note: `Titik referensi pusat FCM: Rendah = ${pLow}, Sedang = ${pMid}, Tinggi = ${pHigh}.`,
    };
  }

  const activeConsequent = mamdaniConsequent(ruleRec, selRule.freq, selRule.mon);

  const mamdaniTabContent = (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
      {/* Left: Membership Function Chart */}
      <Card padding="p-5" className="xl:col-span-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h2 className="font-display text-[18px] font-bold text-ink">
              Fungsi Keanggotaan (MF)
            </h2>
            <p className="text-[12px] text-ink-muted mt-0.5">
              {hasMF
                ? 'Titik puncak diturunkan dari pusat cluster FCM'
                : 'Tersedia setelah model FCM dijalankan'}
            </p>
          </div>
          <SegmentedControl
            shape="rounded"
            size="xs"
            ariaLabel="Pilih variabel fungsi keanggotaan"
            value={mfVar}
            onChange={setMfVar}
            options={[
              { value: 'recency', label: 'Recency' },
              { value: 'frequency', label: 'Frequency' },
              { value: 'monetary', label: 'Monetary' },
              { value: 'output', label: 'Output' },
            ]}
          />
        </div>

        {!hasMF && mfVar !== 'output' ? (
          <div className="h-64 flex flex-col items-center justify-center text-center border border-dashed border-line rounded-lg p-6">
            <div className="text-[14px] font-medium text-ink">
              Fungsi Keanggotaan Input Belum Tersedia
            </div>
            <p className="text-[12.5px] text-ink-muted mt-1 max-w-sm leading-relaxed">
              Karena fungsi keanggotaan Rendah, Sedang, dan Tinggi diturunkan dari pusat FCM, jalankan model terlebih dahulu pada tab FCM.
            </p>
          </div>
        ) : (
          mfChartProps && (
            <>
              <LinearMfChart
                series={mfChartProps.series}
                maxX={mfChartProps.maxX}
                xAxisTitle={mfChartProps.xAxisTitle}
              />
              <p className="mt-3 text-[12px] text-ink-muted tabular">
                {mfChartProps.note}
              </p>
            </>
          )
        )}
      </Card>

      {/* Right: 27 Rules Mamdani Matrix */}
      <Card
        padding="p-5 flex flex-col justify-between"
        className="xl:col-span-6"
      >
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="font-display text-[18px] font-bold text-ink">
                Aturan Mamdani
              </h2>
              <p className="text-[12px] text-ink-muted mt-0.5">
                Pilih kondisi Recency lalu klik sel untuk membaca aturan
              </p>
            </div>
            <SegmentedControl
              shape="rounded"
              size="xs"
              ariaLabel="Pilih kondisi Recency aturan Mamdani"
              value={ruleRec}
              onChange={setRuleRec}
              options={[
                { value: 'Rendah', label: 'R: Rendah' },
                { value: 'Sedang', label: 'R: Sedang' },
                { value: 'Tinggi', label: 'R: Tinggi' },
              ]}
            />
          </div>

          <div className="grid grid-cols-4 gap-2 text-center text-[12px]">
            <div className="text-ink-muted text-[11px] leading-tight self-end pb-1">
              Monetary / Frequency
            </div>
            {['Rendah', 'Sedang', 'Tinggi'].map((f) => (
              <div key={f} className="font-medium text-ink pb-1">
                {f}
              </div>
            ))}

            {['Tinggi', 'Sedang', 'Rendah'].map((mon) => (
              <div key={mon} className="contents">
                <div className="font-medium text-ink flex items-center justify-end pr-2">
                  {mon}
                </div>
                {['Rendah', 'Sedang', 'Tinggi'].map((freq) => {
                  const cons = mamdaniConsequent(ruleRec, freq, mon);
                  const isSel = selRule.freq === freq && selRule.mon === mon;
                  const style = LEVEL_STYLES[cons] || LEVEL_STYLES.Sedang;
                  return (
                    <button
                      key={`${mon}-${freq}`}
                      type="button"
                      onClick={() => setSelRule({ freq, mon })}
                      className={`py-3 px-2 rounded-lg text-[12px] font-medium border transition-all cursor-pointer ${
                        style.badge
                      } ${isSel ? 'ring-2 ring-offset-1 ring-ink' : ''}`}
                    >
                      {cons}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        <div className="mt-4 p-3 rounded-lg bg-canvas border border-line text-[13px] text-ink">
          Jika Recency <strong>{ruleRec}</strong>, Frequency{' '}
          <strong>{selRule.freq}</strong>, dan Monetary{' '}
          <strong>{selRule.mon}</strong>, maka Loyalitas ={' '}
          <span className="text-cobalt font-semibold">{activeConsequent}</span>.
        </div>
      </Card>
    </div>
  );

  // Tab 4: Evaluation
  const ev = activeAnalysis.evaluation;
  const evaluationTabContent =
    !mDone || !ev ? (
      <Card padding="p-8 text-center">
        <h3 className="font-display text-[16px] font-bold text-ink">
          Belum Ada Metrik Evaluasi
        </h3>
        <p className="text-[13px] text-ink-muted mt-1">
          Jalankan model terlebih dahulu untuk melihat evaluasi validitas cluster dan skor loyalitas.
        </p>
      </Card>
    ) : (
      <div className="space-y-5">
        <Card padding="p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-[18px] font-bold text-ink">
              Evaluasi Validitas Cluster FCM
            </h2>
            <span className="text-[12px] text-ink-muted tabular">
              Contoh evaluasi ({activeAnalysis.config.c} Cluster, m ={' '}
              {activeAnalysis.config.m})
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 tabular">
            {[
              ['FPC', ev.fpc, '↑ lebih tinggi baik', 'Mengukur ketegasan pembagian cluster'],
              ['Partition Entropy', ev.pe, '↓ lebih rendah baik', 'Mengukur tingkat ketidakpastian partisi'],
              ['Xie-Beni Index', ev.xieBeni, '↓ lebih rendah baik', 'Rasio kepadatan terhadap jarak antar-pusat'],
              ['Silhouette Score', ev.silhouette, '↑ lebih tinggi baik', 'Kecocokan anggota dengan cluster dominan'],
              ['Davies-Bouldin', ev.dbi, '↓ lebih rendah baik', 'Tingkat kemiripan antar-cluster'],
            ].map(([name, val, dir, desc], idx) =>
              idx === 0 ? (
                <div key={name} className="bento-featured p-4">
                  <div className="text-[12px] font-medium text-blue-100">
                    {name}
                  </div>
                  <div className="font-kpi text-[26px] text-white mt-1.5">
                    {formatDecimal(val, 3)}
                  </div>
                  <div className="text-[11px] text-blue-200 mt-0.5">{dir}</div>
                  <div className="text-[11px] text-blue-100/90 mt-1.5 leading-snug">
                    {desc}
                  </div>
                </div>
              ) : (
                <div
                  key={name}
                  className="border border-line rounded-2xl p-4 bg-shell"
                >
                  <div className="text-[12px] font-medium text-ink">{name}</div>
                  <div className="font-kpi text-[24px] text-ink mt-1.5">
                    {formatDecimal(val, 3)}
                  </div>
                  <div className="text-[11px] text-cobalt mt-0.5">{dir}</div>
                  <div className="text-[11px] text-ink-muted mt-1.5 leading-snug">
                    {desc}
                  </div>
                </div>
              )
            )}
          </div>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Card
            padding="p-0"
            header={
              <h3 className="font-display text-[16px] font-bold text-ink">
                Perbandingan Jumlah Cluster
              </h3>
            }
          >
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[13px] tabular">
                <thead>
                  <tr className="border-b border-line text-[12px] text-ink-muted">
                    <th scope="col" className="py-2.5 px-5 font-medium">Cluster</th>
                    <th scope="col" className="py-2.5 px-3 font-medium text-right">FPC ↑</th>
                    <th scope="col" className="py-2.5 px-3 font-medium text-right">PE ↓</th>
                    <th scope="col" className="py-2.5 px-3 font-medium text-right">XB ↓</th>
                    <th scope="col" className="py-2.5 px-3 font-medium text-right">Sil ↑</th>
                    <th scope="col" className="py-2.5 px-5 font-medium text-right">DBI ↓</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {ev.sweep.map((row) => {
                    const isActive = row.c === activeAnalysis.config.c;
                    return (
                      <tr
                        key={row.c}
                        className={
                          isActive ? 'bg-cobalt-soft/60 font-medium text-ink' : ''
                        }
                      >
                        <td
                          className={`py-2.5 px-5 ${
                            isActive ? 'text-cobalt' : ''
                          }`}
                        >
                          {row.c} Cluster
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          {formatDecimal(row.fpc, 3)}
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          {formatDecimal(row.pe, 3)}
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          {formatDecimal(row.xb, 3)}
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          {formatDecimal(row.sil, 3)}
                        </td>
                        <td className="py-2.5 px-5 text-right">
                          {formatDecimal(row.dbi, 3)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          <Card padding="p-5">
            <h3 className="font-display text-[16px] font-bold text-ink">
              Evaluasi Skor Loyalitas Mamdani
            </h3>
            <div className="mt-3 space-y-2.5 text-[13px] tabular">
              <div className="flex justify-between py-2 border-b border-line gap-3">
                <span className="text-ink-muted">
                  Korelasi Spearman vs Recency
                </span>
                <span className="font-semibold text-ink">
                  {formatDecimal(ev.mamdani.spearmanR, 2)} (arah negatif)
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-line gap-3">
                <span className="text-ink-muted">
                  Korelasi Spearman vs Frequency
                </span>
                <span className="font-semibold text-ink">
                  +{formatDecimal(ev.mamdani.spearmanF, 2)} (arah positif)
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-line gap-3">
                <span className="text-ink-muted">
                  Korelasi Spearman vs Monetary
                </span>
                <span className="font-semibold text-ink">
                  +{formatDecimal(ev.mamdani.spearmanM, 2)} (arah positif)
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-line gap-3">
                <span className="text-ink-muted">
                  Uji Sensitivitas Parameter (±10%)
                </span>
                <span className="font-semibold text-ink">
                  {ev.mamdani.sensitivityShiftPct}% pelanggan berubah level
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-line gap-3">
                <span className="text-ink-muted">
                  Cakupan Aturan (≥ 1 aturan aktif)
                </span>
                <span className="font-semibold text-cobalt">
                  {ev.mamdani.ruleCoveragePct}%
                </span>
              </div>
              <div className="flex justify-between py-2 gap-3">
                <span className="text-ink-muted">Rentang Skor Aktual</span>
                <span className="font-semibold text-ink">
                  {ev.mamdani.minScore} – {ev.mamdani.maxScore}
                </span>
              </div>
            </div>
          </Card>
        </div>
      </div>
    );

  const badgeVariant = mDone
    ? 'success'
    : activeAnalysis.modelStatus === 'failed'
    ? 'danger'
    : 'warning';

  return (
    <div className="space-y-6 page-animate">
      <PageHeader
        title="Fuzzy Model"
        description={
          <>
            Konfigurasi dan evaluasi segmentasi Fuzzy C-Means serta penilaian loyalitas FIS Mamdani untuk{' '}
            <strong className="text-ink font-semibold">
              {activeAnalysis.filename}
            </strong>
            .
          </>
        }
        actions={
          <Badge variant={badgeVariant} dot>
            {modelStatusLabel(activeAnalysis.modelStatus)}
          </Badge>
        }
      />

      <Tabs
        variant="underline"
        value={activeTab}
        onChange={setActiveTab}
        items={[
          { value: 'overview', label: 'Model Overview', content: overviewTabContent },
          { value: 'fcm', label: 'FCM', content: fcmTabContent },
          { value: 'mamdani', label: 'Mamdani', content: mamdaniTabContent },
          { value: 'evaluation', label: 'Evaluation', content: evaluationTabContent },
        ]}
      />
    </div>
  );
}
