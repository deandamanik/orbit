/**
 * Adapter: memetakan respons JSON backend (snake_case) ke bentuk record analisis
 * yang digunakan oleh halaman frontend.
 */
import {
  LEVEL_ORDER,
  LEVEL_RANGES,
  formatCompactGBP,
  formatDate,
  formatDecimal,
  formatMonthKey,
  stripFileExtension,
} from './format';

const FEATURES = ['recency', 'frequency', 'monetary'];
const SHORT = { recency: 'r', frequency: 'f', monetary: 'm' };
const DEFAULT_CONFIG = { c: 4, mfClusters: 3, m: 2.0, seed: 42, eps: '1e-5', maxIter: 300 };

const round = (value, digits = 2) =>
  value === null || value === undefined ? null : Math.round(Number(value) * 10 ** digits) / 10 ** digits;

function addDays(iso, days) {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  d.setDate(d.getDate() + days);
  return d.toISOString();
}

export function toAnalysisSummary(item) {
  const isRfm = item.source === 'rfm_import';
  const hasRows = item.raw_rows != null && item.clean_rows != null;
  const hasPeriod = Boolean(item.date_start && item.date_end);

  return {
    id: item.analysis_id,
    name: `Analisis ${stripFileExtension(item.filename)}`,
    filename: item.filename,
    inputType: isRfm ? 'rfm' : 'raw',
    createdAt: item.created_at,
    uploadDate: formatDate(item.created_at),
    period: isRfm
      ? 'Tidak tersedia (impor RFM)'
      : hasPeriod
      ? `${formatDate(item.date_start)} – ${formatDate(item.date_end)}`
      : '—',
    rawRows: isRfm ? null : item.raw_rows ?? null,
    cleanRows: isRfm ? null : item.clean_rows ?? null,
    removedRows: isRfm || !hasRows ? null : item.raw_rows - item.clean_rows,
    customerCount: item.total_customers ?? null,
    totalMonetary: item.total_sales ?? null,
    currency: 'GBP',
    datasetStatus: 'ready',
    modelStatus: item.model_status || 'not_run',
    config: { ...DEFAULT_CONFIG, c: item.n_clusters ?? DEFAULT_CONFIG.c },
    isDetailLoaded: false,
  };
}

function formatValue(feature, value) {
  if (feature === 'monetary') return formatCompactGBP(value);
  return String(Math.round(value));
}

function toHistogram(feature, bins = []) {
  return {
    labels: bins.map((b) =>
      b.tail ? `> ${formatValue(feature, b.min)}` : `${formatValue(feature, b.min)}–${formatValue(feature, b.max)}`
    ),
    axisLabels: bins.map((b) => (b.tail ? `>${formatValue(feature, b.min)}` : formatValue(feature, b.min))),
    data: bins.map((b) => b.count),
  };
}

function toScaledHistogram(bins = []) {
  return {
    labels: bins.map((b) => formatDecimal((b.min + b.max) / 2, 1)),
    data: bins.map((b) => b.count),
  };
}

function toRfmStats(eda) {
  if (!eda?.rfm_distributions) return null;
  const units = { recency: 'hari', frequency: 'invoice unik', monetary: 'GBP (£)' };
  return Object.fromEntries(
    FEATURES.map((f) => {
      const s = eda.rfm_distributions[f]?.stats || {};
      const digits = f === 'recency' ? 1 : 2;
      return [
        f,
        {
          min: round(s.min, digits),
          q1: round(s.p25, digits),
          median: round(s.median, digits),
          mean: round(s.mean, digits),
          q3: round(s.p75, digits),
          p95: round(s.p95, digits),
          max: round(s.max, digits),
          outliers: s.iqr_outliers ?? null,
          unit: units[f],
        },
      ];
    })
  );
}

function toEdaBins(eda) {
  if (!eda?.rfm_distributions) return null;
  const raw = {};
  const scaled = {};
  FEATURES.forEach((f) => {
    raw[SHORT[f]] = toHistogram(f, eda.rfm_distributions[f]?.bins || []);
    scaled[SHORT[f]] = toScaledHistogram(eda.rfm_distributions_scaled?.[f] || []);
  });
  return { raw, scaled };
}

function toCustomer(item) {
  return {
    id: item.customer_id,
    recency: Math.round(item.recency),
    frequency: Math.round(item.frequency),
    monetary: round(item.monetary, 2),
    mu: (item.membership || []).map((u) => round(u, 4)),
    domIdx: item.fcm_label,
    segment: item.segment,
    segmentDegree: round(item.segment_degree, 4),
    score: round(item.loyalty_score, 1),
    level: item.level,
    dominantRule: item.dominant_rule,
    activation: round(item.activation, 4),
    rec: item.recommended_action,
  };
}

function mostCommon(values) {
  const counts = new Map();
  values.forEach((v) => counts.set(v, (counts.get(v) || 0) + 1));
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
}

function describeCenter(center, stats) {
  if (!stats) return '';
  const rel = (f) => {
    const v = center[f];
    if (v <= stats[f].q1) return 'rendah';
    if (v >= stats[f].q3) return 'tinggi';
    return 'sedang';
  };
  return `Recency ${rel('recency')} (${Math.round(center.recency)} hari), frekuensi ${rel('frequency')} (${formatDecimal(
    center.frequency,
    1
  )} invoice), dan nilai belanja ${rel('monetary')} dibanding seluruh pelanggan.`;
}

function toClusters(segments, customers, rfmStats) {
  return (segments.names || []).map((name, idx) => {
    const members = customers.filter((c) => c.domIdx === idx);
    const summaryMatch = segments.summary?.segments?.find((item) => item.name === name);
    const [r, f, m] = segments.centers?.[idx] || [0, 0, 0];
    const center = { recency: round(r, 1), frequency: round(f, 2), monetary: round(m, 2) };
    const avgScore = members.length
      ? members.reduce((acc, c) => acc + c.score, 0) / members.length
      : null;
    return {
      code: `C${idx + 1}`,
      segment: name,
      count: summaryMatch?.customers ?? members.length,
      center,
      avgScore: round(avgScore, 1),
      interpretation: describeCenter(center, rfmStats),
      strategy: mostCommon(members.map((c) => c.rec)),
    };
  });
}

function toLoyaltyDist(summaryLevels = []) {
  const byName = Object.fromEntries(summaryLevels.map((l) => [l.name, l]));
  return LEVEL_ORDER.map((level) => ({
    level,
    range: LEVEL_RANGES[level],
    count: byName[level]?.customers ?? 0,
    pct: byName[level]?.pct ?? 0,
  }));
}

function sampleConvergence(history = []) {
  if (!history.length) return { labels: [], data: [] };
  if (history.length <= 12) {
    return { labels: history.map((_, i) => String(i + 1)), data: history.map((v) => round(v, 1)) };
  }
  const step = (history.length - 1) / 11;
  const idx = [...new Set(Array.from({ length: 12 }, (_, i) => Math.round(i * step)))];
  return { labels: idx.map((i) => String(i + 1)), data: idx.map((i) => round(history[i], 1)) };
}

function toEvaluation(ev) {
  if (!ev) return null;
  const conv = sampleConvergence(ev.objective_history);
  const shifts = Object.values(ev.fraction_changed_level || {});
  return {
    fpc: ev.fpc,
    pe: ev.pe,
    xieBeni: ev.xie_beni,
    silhouette: ev.silhouette,
    dbi: ev.dbi,
    iterations: ev.iterations ?? null,
    converged: ev.converged ?? null,
    convergenceLabels: conv.labels,
    convergence: conv.data,
    sweep: (ev.sweep || []).map((row) => ({
      c: row.c,
      fpc: row.fpc,
      pe: row.pe,
      xb: row.xie_beni,
      sil: row.silhouette,
      dbi: row.dbi,
    })),
    mamdani: {
      spearmanR: ev.spearman?.recency,
      spearmanF: ev.spearman?.frequency,
      spearmanM: ev.spearman?.monetary,
      sensitivityShiftPct: shifts.length ? formatDecimal(Math.max(...shifts) * 100, 1) : '—',
      sensitivity09Pct:
        ev.fraction_changed_level?.['0.9'] != null
          ? formatDecimal(ev.fraction_changed_level['0.9'] * 100, 1)
          : null,
      sensitivity11Pct:
        ev.fraction_changed_level?.['1.1'] != null
          ? formatDecimal(ev.fraction_changed_level['1.1'] * 100, 1)
          : null,
      ruleCoveragePct: round((ev.rule_coverage ?? 0) * 100, 1),
      minScore: formatDecimal(ev.score_range?.[0], 1),
      maxScore: formatDecimal(ev.score_range?.[1], 1),
    },
  };
}

function toMfDomains(peaks, rfmStats) {
  return Object.fromEntries(
    FEATURES.map((f) => {
      const high = peaks?.[f]?.[2] ?? 0;
      const stats = rfmStats?.[f] || {};
      const max =
        f === 'recency'
          ? stats.max ?? high * 2
          : Math.min(stats.max ?? Infinity, Math.max(stats.p95 ?? 0, high * 1.5));
      return [f, [0, Math.max(1, Math.ceil(max))]];
    })
  );
}

function toScatterSample(customers, rfmStats, perSegment = 70) {
  const limit = rfmStats?.monetary?.p95 ?? Infinity;
  const groups = new Map();
  customers
    .filter((c) => c.monetary <= limit)
    .forEach((c) => {
      if (!groups.has(c.domIdx)) groups.set(c.domIdx, []);
      groups.get(c.domIdx).push(c);
    });
  const sample = [];
  groups.forEach((list) => {
    const n = Math.min(perSegment, list.length);
    for (let k = 0; k < n; k += 1) sample.push(list[Math.floor((k * list.length) / n)]);
  });
  return sample;
}

export function buildAnalysisRecord(summary, parts) {
  const { overview, dashboard, eda, segments, mf, rules, evaluation } = parts;
  const isRfm =
    (overview?.source ??
      (dashboard && !dashboard.date_start ? 'rfm_import' : null) ??
      (summary.inputType === 'rfm' ? 'rfm_import' : 'transactions')) === 'rfm_import';
  const rfmStats = toRfmStats(eda);
  const modelStatus =
    overview?.model_status ??
    (segments?.status === 'completed' ? 'completed' : summary.modelStatus || 'not_run');
  const completed = modelStatus === 'completed' && segments?.status === 'completed';

  const rawRows = isRfm ? null : overview?.raw_rows ?? summary.rawRows;
  const cleanRows = isRfm ? null : overview?.clean_rows ?? summary.cleanRows;
  const removedRows = isRfm
    ? null
    : overview?.removed_rows ?? (rawRows != null && cleanRows != null ? rawRows - cleanRows : null);

  const period = isRfm
    ? 'Tidak tersedia (impor RFM)'
    : dashboard?.date_start && dashboard?.date_end
    ? `${formatDate(dashboard.date_start)} – ${formatDate(dashboard.date_end)}`
    : summary.period || '—';

  const record = {
    ...summary,
    isDetailLoaded: true,
    modelStatus,
    inputType: isRfm ? 'rfm' : 'raw',
    period,
    referenceDate: isRfm
      ? 'Sesuai file RFM'
      : dashboard?.date_end
      ? formatDate(addDays(dashboard.date_end, 1))
      : '—',
    rawRows,
    cleanRows,
    removedRows,
    cleaningDetail: overview?.cleaning
      ? {
          missingValues: overview.cleaning.missing_values,
          cancellations: overview.cleaning.cancellations,
          nonPositiveQtyPrice: overview.cleaning.non_positive,
          duplicates: overview.cleaning.duplicates,
        }
      : null,
    importReport: overview?.import_report
      ? {
          inputRows: overview.import_report.input_rows,
          removedMissing: overview.import_report.removed_missing,
          removedInvalid: overview.import_report.removed_invalid,
          removedDuplicates: overview.import_report.removed_duplicates,
        }
      : null,
    uniqueInvoices: isRfm ? null : dashboard?.total_orders ?? null,
    customerCount: dashboard?.total_customers ?? summary.customerCount,
    totalMonetary: dashboard?.total_sales ?? summary.totalMonetary,
    averageOrderValue: isRfm ? null : dashboard?.average_order_value ?? null,
    repeatPurchaseRate: dashboard?.repeat_purchase_rate ?? null,
    rfmStats,
    edaBins: toEdaBins(eda),
    edaAvailable: Boolean(eda),
    correlations: eda?.correlations ?? null,
    monthlyPattern:
      !isRfm && dashboard?.monthly_sales?.length
        ? dashboard.monthly_sales.map((x) => ({ m: formatMonthKey(x.month), v: round(x.sales / 1000, 1) }))
        : null,
    monthlyOrders: eda?.monthly_orders ?? [],
    topProducts: eda?.top_products_by_quantity ?? [],
    topCountries: eda?.top_countries_by_orders ?? [],
    mfPeaks: null,
    mfDomains: null,
    clusters: null,
    loyaltyDist: null,
    evaluation: null,
    rules: [],
    customers: [],
    scatterSample: [],
  };

  if (!completed) return record;

  const customers = (segments.items || []).map(toCustomer);
  const peaks = mf?.peaks
    ? Object.fromEntries(FEATURES.map((f) => [f, mf.peaks[f].map((v) => round(v, 2))]))
    : null;

  return {
    ...record,
    config: {
      ...DEFAULT_CONFIG,
      c: mf?.config?.fcm?.c ?? segments.names.length,
      m: mf?.config?.fcm?.m ?? DEFAULT_CONFIG.m,
      seed: mf?.config?.fcm?.seed ?? DEFAULT_CONFIG.seed,
      mfClusters: mf?.config?.mf_clusters ?? DEFAULT_CONFIG.mfClusters,
    },
    mfPeaks: peaks,
    mfDomains: peaks ? toMfDomains(peaks, rfmStats) : null,
    clusters: toClusters(segments, customers, rfmStats),
    loyaltyDist: toLoyaltyDist(segments.summary?.levels),
    evaluation: toEvaluation(evaluation || segments.metrics),
    rules: (rules?.items || []).map((r) => ({
      id: r.id,
      recency: r.recency,
      frequency: r.frequency,
      monetary: r.monetary,
      level: r.level,
      activeCustomers: r.active_customers,
      maxActivation: r.max_activation,
    })),
    customers,
    scatterSample: toScatterSample(customers, rfmStats),
  };
}

export function toCustomerExplanation(data) {
  const ex = data?.explanation || {};
  const isPending = data?.segment == null || data?.loyalty_score == null;
  return {
    id: data?.customer_id ?? null,
    isPending,
    note: data?.note || '',
    recency: Math.round(data?.recency ?? 0),
    frequency: Math.round(data?.frequency ?? 0),
    monetary: round(data?.monetary, 2),
    mu: (data?.membership || []).map((u) => round(u, 4)),
    domIdx: data?.fcm_label ?? 0,
    segment: data?.segment || '',
    segmentDegree: round(data?.segment_degree, 4),
    score: round(data?.loyalty_score, 1),
    level: data?.level || '',
    rec: data?.recommended_action || '',
    dominantRule: data?.dominant_rule ?? null,
    inputMemberships: ex.input_memberships || {},
    activeRules: (ex.active_rules || []).map((r) => ({ ...r, activation: round(r.activation, 4) })),
    clusterMemberships: ex.cluster_memberships || {},
  };
}
