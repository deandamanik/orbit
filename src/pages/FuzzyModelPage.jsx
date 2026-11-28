import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { SlidersHorizontal } from 'lucide-react';
import { LinearMfChart } from '../components/charts/OrbitCharts';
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
import { useAuth } from '../context/useAuth';
import {
  LEVEL_STYLES,
  formatDecimal,
  formatGBP,
  formatNumber,
  getClusterColor,
  modelStatusLabel,
} from '../data/mockAnalyses';

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api/v1'
).replace(/\/$/, '');

const OUTPUT_MF_SERIES = [
  { label: 'Sangat Rendah', color: '#DC2626', points: [{ x: 0, y: 1 }, { x: 25, y: 0 }] },
  { label: 'Rendah', color: '#F58A42', points: [{ x: 0, y: 0 }, { x: 25, y: 1 }, { x: 50, y: 0 }] },
  { label: 'Sedang', color: '#EAB308', points: [{ x: 25, y: 0 }, { x: 50, y: 1 }, { x: 75, y: 0 }] },
  { label: 'Tinggi', color: '#3155E7', points: [{ x: 50, y: 0 }, { x: 75, y: 1 }, { x: 100, y: 0 }] },
  { label: 'Sangat Tinggi', color: '#0F766E', points: [{ x: 75, y: 0 }, { x: 100, y: 1 }] },
];

const TERM_COLORS = {
  Rendah: '#F58A42',
  Sedang: '#0D9488',
  Tinggi: '#3155E7',
};

async function requestApi(path, { token, method = 'GET', body } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  const options = { method, headers };

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, options);
  if (response.status === 204) return null;

  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('application/json')
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const detail = payload?.detail;
    const message = Array.isArray(detail)
      ? detail.map((item) => item.msg || JSON.stringify(item)).join(', ')
      : typeof detail === 'string'
      ? detail
      : `Permintaan API gagal (${response.status}).`;
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }

  return payload;
}

async function loadFuzzyResults(analysisId, token) {
  const segments = await requestApi(
    `/analyses/${encodeURIComponent(analysisId)}/segments?limit=1`,
    { token }
  );
  if (segments.status !== 'completed') return null;

  const encodedId = encodeURIComponent(analysisId);
  const [membership, rules, evaluation] = await Promise.all([
    requestApi(`/analyses/${encodedId}/membership-functions`, { token }),
    requestApi(`/analyses/${encodedId}/rules`, { token }),
    requestApi(`/analyses/${encodedId}/evaluation`, { token }),
  ]);
  return { segments, membership, rules: rules.items, evaluation };
}

function getClusterRows(modelData) {
  if (!modelData) return [];
  const { names = [], centers = [], summary } = modelData.segments;
  return names.map((segment, index) => {
    const center = centers[index] || [];
    const share = summary?.segments?.find((item) => item.name === segment);
    return {
      code: `C${index + 1}`,
      segment,
      count: share?.customers ?? 0,
      center: {
        recency: center[0],
        frequency: center[1],
        monetary: center[2],
      },
    };
  });
}

function asPercent(value) {
  return value == null ? null : value * 100;
}

export default function FuzzyModelPage() {
  const navigate = useNavigate();
  const { session } = useAuth();
  const { activeAnalysis, updateAnalysis } = useAnalysis();
  const [activeTab, setActiveTab] = useState('overview');
  const [configByAnalysis, setConfigByAnalysis] = useState({});
  const [runNotices, setRunNotices] = useState({});
  const [runningAnalysisId, setRunningAnalysisId] = useState(null);
  const [remoteState, setRemoteState] = useState({
    analysisId: null,
    token: null,
    data: null,
    error: '',
    loading: false,
  });
  const [mfVar, setMfVar] = useState('recency');
  const [ruleRec, setRuleRec] = useState('Rendah');
  const [selRule, setSelRule] = useState({ freq: 'Tinggi', mon: 'Tinggi' });

  useEffect(() => {
    let cancelled = false;
    const analysisId = activeAnalysis?.id;
    const token = session?.accessToken;

    if (!analysisId || !token) return undefined;

    const fetchModel = async () => {
      setRemoteState({
        analysisId,
        token,
        data: null,
        error: '',
        loading: true,
      });

      try {
        if (token.startsWith('mock-token-')) {
          throw new Error(
            'Fuzzy Model API memerlukan JWT dari backend; sesi login frontend saat ini masih berupa simulasi.'
          );
        }

        const result = await loadFuzzyResults(analysisId, token);
        if (cancelled) return;
        setRemoteState({
          analysisId,
          token,
          data: result,
          error: '',
          loading: false,
        });

        if (result) {
          const config = result.membership.config;
          updateAnalysis(analysisId, {
            modelStatus: 'completed',
            config: {
              c: config.fcm.c,
              m: config.fcm.m,
              seed: config.fcm.seed,
              mfClusters: config.mf_clusters,
            },
          });
        } else {
          updateAnalysis(analysisId, { modelStatus: 'not_run' });
        }
      } catch (error) {
        if (!cancelled) {
          setRemoteState({
            analysisId,
            token,
            data: null,
            error: error.message,
            loading: false,
          });
        }
      }
    };

    fetchModel();
    return () => {
      cancelled = true;
    };
  }, [activeAnalysis?.id, session?.accessToken, updateAnalysis]);

  const stateMatches =
    remoteState.analysisId === activeAnalysis?.id &&
    remoteState.token === session?.accessToken;
  const modelData = stateMatches ? remoteState.data : null;
  const modelError = stateMatches ? remoteState.error : '';
  const isLoading = stateMatches
    ? remoteState.loading
    : Boolean(activeAnalysis?.id && session?.accessToken);
  const isRunning = runningAnalysisId === activeAnalysis?.id;
  const runNotice = runNotices[activeAnalysis?.id] || '';

  if (!activeAnalysis) {
    return (
      <div className="space-y-6 page-animate">
        <PageHeader
          title="Fuzzy Model"
          description="Konfigurasi dan evaluasi Fuzzy C-Means serta inferensi loyalitas FIS Mamdani."
        />
        <EmptyState
          icon={SlidersHorizontal}
          title="Membutuhkan Dataset Aktif"
          description="Pilih analisis terlebih dahulu untuk menjalankan Fuzzy Model."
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
    m: activeAnalysis.config?.m ?? 2,
  };
  const pendingC = pendingConfig.c;
  const pendingM = pendingConfig.m;
  const mDone = Boolean(modelData);
  const clusters = getClusterRows(modelData);

  const setPendingField = (field, value) => {
    setRunNotices((previous) => ({
      ...previous,
      [activeAnalysis.id]: '',
    }));
    setRemoteState((current) =>
      current.analysisId === activeAnalysis.id
        ? { ...current, error: '' }
        : current
    );
    setConfigByAnalysis((previous) => ({
      ...previous,
      [activeAnalysis.id]: {
        c: previous[activeAnalysis.id]?.c ?? activeAnalysis.config?.c ?? 4,
        m: previous[activeAnalysis.id]?.m ?? activeAnalysis.config?.m ?? 2,
        [field]: value,
      },
    }));
  };

  const runModel = async () => {
    const analysisId = activeAnalysis.id;
    const token = session?.accessToken;
    if (!token || token.startsWith('mock-token-')) {
      setRemoteState({
        analysisId,
        token: token ?? null,
        data: modelData,
        error: 'Jalankan Fuzzy Model memerlukan JWT backend. Login frontend saat ini masih menggunakan autentikasi simulasi.',
        loading: false,
      });
      return;
    }

    setRunningAnalysisId(analysisId);
    setRunNotices((previous) => ({ ...previous, [analysisId]: '' }));
    setRemoteState({
      analysisId,
      token,
      data: modelData,
      error: '',
      loading: false,
    });
    updateAnalysis(analysisId, { modelStatus: 'running' });

    try {
      await requestApi(`/analyses/${encodeURIComponent(analysisId)}/run`, {
        method: 'POST',
        token,
        body: {
          fcm: {
            c: pendingC,
            m: pendingM,
            seed: activeAnalysis.config?.seed ?? 42,
          },
          mf_clusters: 3,
        },
      });

      const result = await loadFuzzyResults(analysisId, token);
      if (!result) {
        throw new Error('Backend tidak mengembalikan hasil model yang selesai.');
      }

      setRemoteState({
        analysisId,
        token,
        data: result,
        error: '',
        loading: false,
      });
      const config = result.membership.config;
      updateAnalysis(analysisId, {
        modelStatus: 'completed',
        config: {
          c: config.fcm.c,
          m: config.fcm.m,
          seed: config.fcm.seed,
          mfClusters: config.mf_clusters,
        },
      });
      setRunNotices((previous) => ({
        ...previous,
        [analysisId]: `Model selesai untuk ${formatNumber(result.segments.total)} pelanggan.`,
      }));
    } catch (error) {
      setRemoteState((current) => ({
        ...current,
        analysisId,
        token,
        error: error.message,
      }));
      updateAnalysis(analysisId, {
        modelStatus: modelData ? 'completed' : 'failed',
      });
    } finally {
      setRunningAnalysisId((current) =>
        current === analysisId ? null : current
      );
    }
  };

  const config = modelData?.membership.config;
  const metric = modelData?.evaluation;
  const mfCurves = modelData?.membership.curves?.[mfVar] || [];
  const mfTerms = modelData?.membership.terms || ['Rendah', 'Sedang', 'Tinggi'];
  const mfMaxX = mfCurves.length
    ? Math.max(...mfCurves.map((point) => point.x))
    : 100;
  const mfChartProps = mfVar === 'output'
    ? {
        maxX: 100,
        xAxisTitle: 'Skor Loyalitas (0–100)',
        series: OUTPUT_MF_SERIES,
        note: `Level keluaran: ${config?.levels?.join(', ') || 'Sangat Rendah hingga Sangat Tinggi'}.`,
      }
    : modelData
    ? {
        maxX: mfMaxX,
        xAxisTitle: mfVar === 'recency'
          ? 'Recency (hari)'
          : mfVar === 'frequency'
          ? 'Frequency (invoice unik)'
          : 'Monetary (satuan dataset)',
        series: mfTerms.map((term) => ({
          label: term,
          color: TERM_COLORS[term],
          points: mfCurves.map((point) => ({ x: point.x, y: point[term] })),
        })),
        note: `Titik fungsi keanggotaan dari API: ${(modelData.membership.peaks[mfVar] || []).join(', ')}.`,
      }
    : null;

  const selectedRule = modelData?.rules?.find(
    (rule) =>
      rule.recency === ruleRec &&
      rule.frequency === selRule.freq &&
      rule.monetary === selRule.mon
  );
  const scoreRange = metric?.score_range || [];
  const sensitivity = metric?.fraction_changed_level || {};
  const spearman = metric?.spearman || {};

  const overviewTabContent = (
    <Card padding="p-5 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl">
          <h2 className="font-display text-[18px] font-bold text-ink">
            Alur Pemodelan Fuzzy
          </h2>
          <p className="text-[13.5px] text-ink-muted mt-1 leading-relaxed">
            Data RFM diproses dengan Fuzzy C-Means. Tiga pusat kalibrasi membentuk fungsi keanggotaan input, lalu 27 aturan Mamdani menghitung skor loyalitas 0–100.
          </p>
        </div>
        <Button
          variant="primary"
          pill
          size="md"
          onClick={() => setActiveTab(mDone ? 'evaluation' : 'fcm')}
          className="text-[13px] px-4 py-2 h-auto shrink-0"
        >
          {mDone ? 'Lihat Evaluasi →' : 'Jalankan Model →'}
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-[13px]">
        {[
          ['Tahap 01', 'Input Fitur RFM', `${formatNumber(activeAnalysis.customerCount)} pelanggan`],
          ['Tahap 02', `Pengelompokan FCM (${config?.fcm.c ?? pendingC} cluster)`, 'Derajat keanggotaan tiap cluster'],
          ['Tahap 03', 'Fungsi Keanggotaan', 'Rendah / Sedang / Tinggi dari pusat FCM'],
          ['Tahap 04', 'Penilaian FIS Mamdani', '27 aturan dan skor loyalitas'],
        ].map(([step, title, detail], index) => (
          <div key={step} className="border border-line rounded-xl p-3.5 bg-canvas/50">
            <span className={`inline-flex text-[11px] font-semibold px-2 py-0.5 rounded-md ${
              index === 2 ? 'text-tangerine-dark bg-tangerine-soft' : 'text-cobalt bg-cobalt-soft'
            }`}>
              {step}
            </span>
            <div className="font-display font-bold text-ink mt-2">{title}</div>
            <div className="text-[12px] text-ink-muted mt-1">{detail}</div>
          </div>
        ))}
      </div>
    </Card>
  );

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
          onChange={(event) => setPendingField('c', Number(event.target.value))}
          options={Array.from({ length: 7 }, (_, index) => {
            const count = index + 2;
            return { value: String(count), label: `${count} Cluster` };
          })}
        />

        <div>
          <div className="flex justify-between text-[12px] mb-1">
            <label htmlFor="fcm-fuzzifier" className="font-medium text-ink">
              Fuzzifier (m)
            </label>
            <span className="tabular font-semibold text-cobalt">{pendingM.toFixed(1)}</span>
          </div>
          <input
            id="fcm-fuzzifier"
            type="range"
            min="1.1"
            max="10"
            step="0.1"
            value={pendingM}
            onChange={(event) => setPendingField('m', Number(event.target.value))}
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
              <span className="text-ink">{config?.mf_clusters ?? 3} (Rendah/Sedang/Tinggi)</span>
            </div>
            <div className="flex justify-between">
              <span>Random seed</span>
              <span className="text-ink">{config?.fcm.seed ?? activeAnalysis.config?.seed ?? 42}</span>
            </div>
          </div>
        </details>

        {runNotice && (
          <p role="status" className="text-[12px] text-teal-800 bg-teal-50 border border-teal-200 rounded-lg px-3 py-2">
            {runNotice}
          </p>
        )}

        <Button
          variant="primary"
          pill
          size="md"
          onClick={runModel}
          loading={isRunning}
          disabled={isLoading || isRunning}
          className="w-full text-[13px]"
        >
          {isRunning ? 'Menjalankan Model...' : 'Jalankan Model'}
        </Button>
      </Card>

      <div className="xl:col-span-8 space-y-5">
        {isLoading || isRunning ? (
          <Card padding="p-8 text-center space-y-3">
            <div className="text-[15px] font-semibold text-ink">
              {isRunning ? 'Backend sedang menjalankan FCM & Mamdani...' : 'Memuat hasil model dari API...'}
            </div>
            <div className="h-2 max-w-md mx-auto rounded-full bg-canvas overflow-hidden">
              <div className="h-full bg-cobalt w-3/4 animate-pulse rounded-full" />
            </div>
          </Card>
        ) : !modelData ? (
          <Card padding="p-8 text-center">
            <h3 className="font-display text-[16px] font-bold text-ink">
              Model Belum Dijalankan
            </h3>
            <p className="text-[13px] text-ink-muted mt-1">
              Jalankan model untuk meminta pemrosesan FCM dan Mamdani pada backend.
            </p>
          </Card>
        ) : (
          <>
            <Card padding="p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-display text-[18px] font-bold text-ink">
                  Ringkasan Hasil FCM
                </h2>
                <span className="text-[12px] text-ink-muted tabular">
                  {formatNumber(modelData.segments.total)} pelanggan · {clusters.length} cluster · m = {config.fcm.m}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4">
                {[
                  ['FPC', metric?.fpc, 'Ketegasan partisi fuzzy'],
                  ['Silhouette', metric?.silhouette, 'Kecocokan cluster dominan'],
                  ['Xie-Beni', metric?.xie_beni, 'Kepadatan terhadap jarak pusat'],
                ].map(([label, value, description]) => (
                  <div key={label} className="border border-line rounded-xl p-4 bg-canvas/50">
                    <div className="text-[12px] text-ink-muted">{label}</div>
                    <div className="font-kpi text-[23px] text-ink mt-1">{formatDecimal(value, 3)}</div>
                    <div className="text-[11px] text-ink-muted mt-1">{description}</div>
                  </div>
                ))}
              </div>
              <p className="text-[12px] text-ink-muted mt-4">
                API menyediakan metrik akhir dan pusat cluster, bukan riwayat objective per iterasi; kurva konvergensi tidak ditampilkan.
              </p>
            </Card>

            <Card
              padding="p-0"
              header={
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-display text-[15px] font-bold text-ink">
                    Pusat Cluster FCM (Skala RFM Asli)
                  </h3>
                  <span className="text-[12px] text-ink-muted">
                    Data pusat dan jumlah anggota dari endpoint segments
                  </span>
                </div>
              }
            >
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-[13px] tabular">
                  <thead>
                    <tr className="border-b border-line text-[12px] text-ink-muted">
                      <th scope="col" className="py-2.5 px-5 font-medium">Cluster &amp; Segmen</th>
                      <th scope="col" className="py-2.5 px-3 font-medium text-right">Pelanggan</th>
                      <th scope="col" className="py-2.5 px-3 font-medium text-right">Recency (hari)</th>
                      <th scope="col" className="py-2.5 px-3 font-medium text-right">Frequency</th>
                      <th scope="col" className="py-2.5 px-5 font-medium text-right">Monetary (GBP)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {clusters.map((cluster, index) => (
                      <tr key={cluster.code}>
                        <td className="py-2.5 px-5 font-medium text-ink">
                          <span
                            className="inline-block w-2 h-2 rounded-full mr-2"
                            style={{ backgroundColor: getClusterColor(index) }}
                            aria-hidden="true"
                          />
                          {cluster.segment} ({cluster.code})
                        </td>
                        <td className="py-2.5 px-3 text-right">{formatNumber(cluster.count)}</td>
                        <td className="py-2.5 px-3 text-right">{formatDecimal(cluster.center.recency, 2)}</td>
                        <td className="py-2.5 px-3 text-right">{formatDecimal(cluster.center.frequency, 2)}</td>
                        <td className="py-2.5 px-5 text-right">{formatGBP(cluster.center.monetary)}</td>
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

  const hasMF = mDone && Boolean(modelData.membership);
  const mamdaniTabContent = (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
      <Card padding="p-5" className="xl:col-span-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h2 className="font-display text-[18px] font-bold text-ink">
              Fungsi Keanggotaan (MF)
            </h2>
            <p className="text-[12px] text-ink-muted mt-0.5">
              {hasMF ? 'Kurva input diambil langsung dari API' : 'Tersedia setelah model FCM dijalankan'}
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
              Jalankan model pada tab FCM untuk mengambil kurva hasil kalibrasi backend.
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
              <p className="mt-3 text-[12px] text-ink-muted tabular">{mfChartProps.note}</p>
            </>
          )
        )}
      </Card>

      <Card padding="p-5 flex flex-col justify-between" className="xl:col-span-6">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="font-display text-[18px] font-bold text-ink">Aturan Mamdani</h2>
              <p className="text-[12px] text-ink-muted mt-0.5">
                Konsekuen dan statistik aturan berasal dari endpoint rules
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
            {['Rendah', 'Sedang', 'Tinggi'].map((frequency) => (
              <div key={frequency} className="font-medium text-ink pb-1">{frequency}</div>
            ))}

            {['Tinggi', 'Sedang', 'Rendah'].map((monetary) => (
              <div key={monetary} className="contents">
                <div className="font-medium text-ink flex items-center justify-end pr-2">{monetary}</div>
                {['Rendah', 'Sedang', 'Tinggi'].map((frequency) => {
                  const rule = modelData?.rules?.find(
                    (item) =>
                      item.recency === ruleRec &&
                      item.frequency === frequency &&
                      item.monetary === monetary
                  );
                  const selected = selRule.freq === frequency && selRule.mon === monetary;
                  const style = LEVEL_STYLES[rule?.level] || LEVEL_STYLES.Sedang;
                  return (
                    <button
                      key={`${monetary}-${frequency}`}
                      type="button"
                      onClick={() => setSelRule({ freq: frequency, mon: monetary })}
                      disabled={!rule}
                      className={`py-3 px-2 rounded-lg text-[12px] font-medium border transition-all cursor-pointer disabled:cursor-not-allowed ${style.badge} ${
                        selected ? 'ring-2 ring-offset-1 ring-ink' : ''
                      }`}
                    >
                      {rule?.level || '—'}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        <div className="mt-4 p-3 rounded-lg bg-canvas border border-line text-[13px] text-ink">
          Jika Recency <strong>{ruleRec}</strong>, Frequency <strong>{selRule.freq}</strong>, dan Monetary{' '}
          <strong>{selRule.mon}</strong>, maka Loyalitas ={' '}
          <span className="text-cobalt font-semibold">{selectedRule?.level || '—'}</span>.
          {selectedRule && (
            <span className="block text-[11px] text-ink-muted mt-1">
              {formatNumber(selectedRule.active_customers)} pelanggan mengaktifkan aturan ini; aktivasi maksimum {formatDecimal(selectedRule.max_activation, 3)}.
            </span>
          )}
        </div>
      </Card>
    </div>
  );

  const evaluationTabContent = !mDone || !metric ? (
    <Card padding="p-8 text-center">
      <h3 className="font-display text-[16px] font-bold text-ink">
        Belum Ada Metrik Evaluasi
      </h3>
      <p className="text-[13px] text-ink-muted mt-1">
        Jalankan model terlebih dahulu untuk mengambil evaluasi FCM dan Mamdani dari backend.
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
            {config.fcm.c} cluster, m = {config.fcm.m}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 tabular">
          {[
            ['FPC', metric.fpc, '↑ lebih tinggi baik', 'Ketegasan pembagian cluster'],
            ['Partition Entropy', metric.pe, '↓ lebih rendah baik', 'Ketidakpastian partisi'],
            ['Xie-Beni Index', metric.xie_beni, '↓ lebih rendah baik', 'Kepadatan terhadap jarak pusat'],
            ['Silhouette Score', metric.silhouette, '↑ lebih tinggi baik', 'Kecocokan dengan cluster dominan'],
            ['Davies-Bouldin', metric.dbi, '↓ lebih rendah baik', 'Kemiripan antar-cluster'],
          ].map(([name, value, direction, description], index) => (
            <div
              key={name}
              className={index === 0
                ? 'bento-featured p-4'
                : 'border border-line rounded-2xl p-4 bg-shell'}
            >
              <div className={`text-[12px] font-medium ${index === 0 ? 'text-blue-100' : 'text-ink'}`}>
                {name}
              </div>
              <div className={`font-kpi text-[24px] mt-1.5 ${index === 0 ? 'text-white' : 'text-ink'}`}>
                {formatDecimal(value, 3)}
              </div>
              <div className={`text-[11px] mt-0.5 ${index === 0 ? 'text-blue-200' : 'text-cobalt'}`}>
                {direction}
              </div>
              <div className={`text-[11px] mt-1.5 leading-snug ${index === 0 ? 'text-blue-100/90' : 'text-ink-muted'}`}>
                {description}
              </div>
            </div>
          ))}
        </div>
        <p className="text-[12px] text-ink-muted mt-4">
          API mengevaluasi konfigurasi cluster yang dijalankan dan tidak menyediakan sweep per nilai c.
        </p>
      </Card>

      <Card padding="p-5">
        <h3 className="font-display text-[16px] font-bold text-ink">
          Evaluasi Skor Loyalitas Mamdani
        </h3>
        <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-x-8 text-[13px] tabular">
          {[
            ['Korelasi Spearman vs Recency', spearman.recency],
            ['Korelasi Spearman vs Frequency', spearman.frequency],
            ['Korelasi Spearman vs Monetary', spearman.monetary],
            ['Sensitivitas (pusat MF × 0,9)', asPercent(sensitivity['0.9']), '%'],
            ['Sensitivitas (pusat MF × 1,1)', asPercent(sensitivity['1.1']), '%'],
            ['Cakupan Aturan (≥ 1 aturan aktif)', asPercent(metric.rule_coverage), '%'],
          ].map(([label, value, suffix = '']) => (
            <div key={label} className="flex justify-between py-2 border-b border-line gap-3">
              <span className="text-ink-muted">{label}</span>
              <span className="font-semibold text-ink">{formatDecimal(value, 2)}{suffix}</span>
            </div>
          ))}
          <div className="flex justify-between py-2 gap-3">
            <span className="text-ink-muted">Rentang Skor Aktual</span>
            <span className="font-semibold text-ink">
              {formatDecimal(scoreRange[0], 2)} – {formatDecimal(scoreRange[1], 2)}
            </span>
          </div>
        </div>
      </Card>
    </div>
  );

  const badgeStatus = isRunning
    ? 'running'
    : isLoading
    ? activeAnalysis.modelStatus
    : mDone
    ? 'completed'
    : modelError
    ? 'failed'
    : activeAnalysis.modelStatus;

  return (
    <div className="space-y-6 page-animate">
      <PageHeader
        title="Fuzzy Model"
        description={
          <>
            Konfigurasi dan evaluasi segmentasi Fuzzy C-Means serta penilaian loyalitas FIS Mamdani untuk{' '}
            <strong className="text-ink font-semibold">{activeAnalysis.filename}</strong>.
          </>
        }
        actions={
          <Badge
            variant={badgeStatus === 'completed' ? 'success' : badgeStatus === 'failed' ? 'danger' : 'warning'}
            dot
          >
            {modelStatusLabel(badgeStatus)}
          </Badge>
        }
      />

      {modelError && (
        <div
          role="alert"
          className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-[13px] text-red-700"
        >
          Gagal mengambil hasil Fuzzy Model dari backend: {modelError}
        </div>
      )}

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
