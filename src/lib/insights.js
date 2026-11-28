import { formatDecimal, formatGBP, formatNumber } from './format';

function resolveSegmentRole(cluster) {
  const name = (cluster?.segment || '').toLowerCase();
  if (name.includes('high value')) return 'high-value';
  if (name.includes('loyal')) return 'loyal';
  if (name.includes('occasional') || name.includes('mid-tier')) return 'growth';
  if (name.includes('risk') || name.includes('low engagement')) return 'reactivation';

  const rec = cluster?.center?.recency ?? 60;
  const freq = cluster?.center?.frequency ?? 2;
  const score = cluster?.avgScore ?? 50;
  if (score >= 75 && freq >= 8) return 'high-value';
  if (score >= 60) return 'loyal';
  if (rec >= 150 || score < 35) return 'reactivation';
  return 'growth';
}

export function buildSegmentActionDetails(cluster) {
  const role = resolveSegmentRole(cluster);
  const { recency, frequency, monetary } = cluster.center;
  const hasScore = cluster.avgScore !== null && cluster.avgScore !== undefined;
  const scorePhrase = hasScore ? ` dengan skor loyalitas ${formatDecimal(cluster.avgScore, 1)}` : '';

  if (role === 'high-value') {
    return {
      role,
      objective: 'Pertahankan pelanggan bernilai tinggi.',
      rationale: `Frekuensi belanja tertinggi (${formatDecimal(frequency, 1)} invoice) dan nilai transaksi rata-rata ${formatGBP(monetary)}${scorePhrase}.`,
      actions: [
        'Program loyalitas prioritas untuk menjaga keterlibatan berkelanjutan.',
        'Akses awal terhadap katalog atau produk terbaru.',
        'Layanan pelanggan yang lebih personal.',
      ],
    };
  }

  if (role === 'loyal') {
    return {
      role,
      objective: 'Dorong pembelian berulang.',
      rationale: `Transaksi rutin (${formatDecimal(frequency, 1)} invoice, jarak ${formatDecimal(recency, 0)} hari)${scorePhrase}.`,
      actions: [
        'Rekomendasi produk komplementer sesuai riwayat belanja.',
        'Pengingat pembelian ulang berkala.',
        'Program penghargaan pelanggan loyal.',
      ],
    };
  }

  if (role === 'reactivation') {
    return {
      role,
      objective: 'Reaktivasi pelanggan.',
      rationale: `Jarak transaksi terpanjang (${formatDecimal(recency, 0)} hari) dan frekuensi rendah (${formatDecimal(frequency, 1)} invoice)${scorePhrase}.`,
      actions: [
        'Kampanye reaktivasi bertahap dengan pesan pengingat.',
        'Penawaran pembelian kembali yang ringan.',
        'Pendekatan personal untuk pelanggan bernilai belanja historis besar.',
      ],
    };
  }

  return {
    role,
    objective: 'Tingkatkan keterlibatan pelanggan.',
    rationale: `Jeda antar-transaksi ${formatDecimal(recency, 0)} hari dengan frekuensi ${formatDecimal(frequency, 1)} invoice${scorePhrase}.`,
    actions: [
      'Penawaran paket bundling untuk meningkatkan nilai transaksi.',
      'Kampanye musiman pada periode belanja ramai.',
      'Pengingat produk relevan berbasis kategori favorit.',
    ],
  };
}

/**
 * Agregasi rekomendasi nyata backend (`recommended_action`) per kode segmen dari data pelanggan lengkap.
 */
export function buildBackendRecommendationsBySegment(customers = [], clusters = []) {
  const grouped = new Map();
  clusters.forEach((cl) => grouped.set(cl.code, new Map()));

  customers.forEach((customer) => {
    const cl = clusters[customer.domIdx];
    const action = customer.rec?.trim();
    if (!cl || !action) return;
    const actionCounts = grouped.get(cl.code);
    actionCounts.set(action, (actionCounts.get(action) || 0) + 1);
  });

  return Object.fromEntries(
    clusters.map((cl) => {
      const entries = [...(grouped.get(cl.code)?.entries() || [])]
        .map(([action, count]) => ({ action, customers: count }))
        .sort((a, b) => b.customers - a.customers);
      return [cl.code, entries];
    })
  );
}

export function buildCustomerInsightsModel(analysis) {
  const clusters = analysis?.clusters || [];
  if (!analysis || clusters.length === 0) return null;

  const total =
    analysis.customerCount ||
    clusters.reduce((acc, item) => acc + item.count, 0) ||
    1;

  const sortedByCount = [...clusters].sort((a, b) => b.count - a.count);
  const sortedByMonetary = [...clusters].sort(
    (a, b) => (b.center?.monetary ?? 0) - (a.center?.monetary ?? 0)
  );
  const sortedByInactivity = [...clusters].sort(
    (a, b) =>
      (b.center?.recency ?? 0) - (a.center?.recency ?? 0) ||
      (a.avgScore ?? 0) - (b.avgScore ?? 0)
  );

  const largest = sortedByCount[0];
  const highestValue = sortedByMonetary[0];
  const reactivationTarget =
    clusters.find((c) => resolveSegmentRole(c) === 'reactivation') ||
    (sortedByInactivity[0]?.code !== highestValue.code
      ? sortedByInactivity[0]
      : null);

  const loyaltyDist = analysis.loyaltyDist || [];
  const highLoyaltyCount = loyaltyDist
    .filter((item) => item.level === 'Sangat Tinggi' || item.level === 'Tinggi')
    .reduce((acc, item) => acc + item.count, 0);
  const hasLoyaltyDist = loyaltyDist.length > 0;
  const highLoyaltyPct = Math.round((highLoyaltyCount / total) * 100);

  const avgLoyaltyScore = formatDecimal(
    clusters.reduce((acc, item) => acc + (item.avgScore ?? 0) * item.count, 0) /
      total,
    1
  );

  const largestPct = Math.round((largest.count / total) * 100);
  const reactivationPct = reactivationTarget
    ? Math.round((reactivationTarget.count / total) * 100)
    : null;

  let summaryText;
  if (!reactivationTarget) {
    summaryText = `Segmen ${largest.segment} merupakan kelompok terbesar (${largestPct}% dari ${formatNumber(total)} pelanggan). Segmen ${highestValue.segment} mencatat nilai belanja tertinggi untuk diprioritaskan pada strategi retensi.`;
  } else if (largest.code === reactivationTarget.code) {
    summaryText = `Segmen ${largest.segment} merupakan kelompok terbesar (${largestPct}%) dengan jarak transaksi terpanjang (${formatDecimal(largest.center.recency, 0)} hari) sehingga relevan untuk strategi reaktivasi.`;
  } else {
    summaryText = `Segmen ${largest.segment} merupakan kelompok terbesar (${largestPct}%). Pelanggan ${reactivationTarget.segment} dapat menjadi sasaran strategi reaktivasi.`;
  }

  return {
    total,
    clusterCount: clusters.length,
    largest,
    largestPct,
    hasLoyaltyDist,
    highLoyaltyPct,
    avgLoyaltyScore,
    reactivationTarget,
    reactivationPct,
    summaryText,
  };
}
