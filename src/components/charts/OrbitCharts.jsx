import { useEffect, useId, useRef, useState } from 'react';
import {
  formatGBP,
  formatNumber,
  getClusterColor,
} from '../../lib/format';

function computeNiceMax(maxVal) {
  if (!maxVal || maxVal <= 0) return 10;
  const exp = Math.floor(Math.log10(maxVal));
  const base = 10 ** exp;
  const norm = maxVal / base;
  const steps = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
  const nice = steps.find((s) => norm <= s) || 10;
  return nice * base;
}

function useContainerWidth(defaultWidth = 600) {
  const ref = useRef(null);
  const [width, setWidth] = useState(defaultWidth);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;

    const update = () => {
      const next = Math.round(el.getBoundingClientRect().width);
      if (next > 0) {
        setWidth((prev) => (prev !== next ? next : prev));
      }
    };

    update();
    if (typeof ResizeObserver === 'undefined') return undefined;

    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return [ref, width];
}

function buildSmoothPath(coords) {
  if (!coords.length) return '';
  if (coords.length === 1) return `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;
  let d = `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;
  const tension = 0.25;
  for (let i = 0; i < coords.length - 1; i++) {
    const p0 = coords[i === 0 ? i : i - 1];
    const p1 = coords[i];
    const p2 = coords[i + 1];
    const p3 = coords[i + 2 < coords.length ? i + 2 : i + 1];

    const cp1x = p1.x + (p2.x - p0.x) * tension;
    const cp1y = p1.y + (p2.y - p0.y) * tension;
    const cp2x = p2.x - (p3.x - p1.x) * tension;
    const cp2y = p2.y - (p3.y - p1.y) * tension;

    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

export function DistributionHistogramChart({
  labels = [],
  axisLabels,
  data = [],
  color = '#3155E7',
  tint = '#EEF1FF',
  ariaLabel = 'Grafik distribusi histogram',
}) {
  const uid = useId().replace(/:/g, '');
  const [wrapRef, width] = useContainerWidth(360);
  const [hoveredIdx, setHoveredIdx] = useState(null);

  if (!labels.length || !data.length) {
    return (
      <div className="h-48 flex items-center justify-center text-[12px] text-ink-muted">
        Data distribusi belum tersedia
      </div>
    );
  }

  const height = 192;
  const pad = { top: 14, right: 10, bottom: 26, left: 36 };
  const plotW = Math.max(120, width - pad.left - pad.right);
  const plotH = height - pad.top - pad.bottom;

  const maxRaw = Math.max(...data, 1);
  const yMax = computeNiceMax(maxRaw * 1.05);
  const peakVal = Math.max(...data);
  const slotW = plotW / data.length;
  const barW = Math.min(36, Math.max(18, slotW * 0.62));
  const ticks = [0, 0.25, 0.5, 0.75, 1];
  const patternId = `orbit-hatch-${uid}`;

  return (
    <div ref={wrapRef} className="relative h-48 w-full select-none">
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        className="block w-full h-full overflow-visible"
        role="img"
        aria-label={ariaLabel}
      >
        <defs>
          <pattern
            id={patternId}
            width="8"
            height="8"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <rect width="8" height="8" fill={tint} />
            <line
              x1="0"
              y1="0"
              x2="0"
              y2="8"
              stroke={color}
              strokeOpacity="0.45"
              strokeWidth="2.2"
            />
          </pattern>
        </defs>

        {ticks.map((t) => {
          const y = pad.top + plotH * (1 - t);
          const val = Math.round(yMax * t);
          return (
            <g key={t}>
              <line
                x1={pad.left}
                y1={y}
                x2={width - pad.right}
                y2={y}
                stroke="#F1F2F6"
                strokeWidth="1"
              />
              <text
                x={pad.left - 6}
                y={y + 3.5}
                textAnchor="end"
                className="fill-[#737782] text-[10px] tabular"
              >
                {val >= 1000
                  ? `${(val / 1000).toFixed(val % 1000 === 0 ? 0 : 1)}k`
                  : val}
              </text>
            </g>
          );
        })}

        {data.map((val, idx) => {
          const barH = Math.max(4, (val / yMax) * plotH);
          const x = pad.left + idx * slotW + (slotW - barW) / 2;
          const y = pad.top + plotH - barH;
          const isPeak = val === peakVal;
          const isHovered = hoveredIdx === idx;
          const r = Math.min(10, barW / 2, barH / 2);

          return (
            <g
              key={labels[idx] || idx}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="cursor-pointer"
            >
              <rect
                x={x}
                y={y}
                width={barW}
                height={barH}
                rx={r}
                ry={r}
                fill={isPeak ? color : `url(#${patternId})`}
                stroke={isHovered ? color : 'transparent'}
                strokeWidth={isHovered ? 1.5 : 0}
              />
              {(slotW >= 30 || idx % 2 === 0) && (
                <text
                  x={x + barW / 2}
                  y={height - 7}
                  textAnchor="middle"
                  className="fill-[#737782] text-[10.5px] tabular"
                >
                  {(axisLabels || labels)[idx]}
                </text>
              )}
            </g>
          );
        })}
      </svg>

      {hoveredIdx !== null && (
        <div className="pointer-events-none absolute top-1 right-1 rounded-md bg-ink text-white text-[11px] px-2 py-1 shadow-sm tabular">
          {labels[hoveredIdx]}: <strong>{formatNumber(data[hoveredIdx])}</strong> pelanggan
        </div>
      )}
    </div>
  );
}

export function LineTrendChart({
  labels = [],
  data = [],
  yFormatter = (v) => formatNumber(v),
  xAxisLabel,
  heightClass = 'h-48',
  ariaLabel = 'Grafik garis tren',
}) {
  const uid = useId().replace(/:/g, '');
  const [wrapRef, width] = useContainerWidth(960);
  const [hoveredIdx, setHoveredIdx] = useState(null);

  if (!labels.length || !data.length) {
    return (
      <div className={`${heightClass} flex items-center justify-center text-[12px] text-ink-muted`}>
        Data grafik tidak tersedia
      </div>
    );
  }

  const height = 192;
  const pad = { top: 12, right: 16, bottom: xAxisLabel ? 36 : 24, left: 50 };
  const plotW = Math.max(160, width - pad.left - pad.right);
  const plotH = height - pad.top - pad.bottom;

  const minRaw = Math.min(...data);
  const maxRaw = Math.max(...data);
  const yMin = minRaw >= 0 ? 0 : Math.floor(minRaw * 0.9);
  const yMax = computeNiceMax(maxRaw * 1.05);
  const spanY = Math.max(1, yMax - yMin);

  const coords = data.map((val, idx) => {
    const x =
      data.length === 1
        ? pad.left + plotW / 2
        : pad.left + (idx / (data.length - 1)) * plotW;
    const y = pad.top + plotH - ((val - yMin) / spanY) * plotH;
    return { x, y, val, label: labels[idx] };
  });

  const lineD = buildSmoothPath(coords);
  const areaD = `${lineD} L ${coords[coords.length - 1].x.toFixed(1)} ${(pad.top + plotH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(pad.top + plotH).toFixed(1)} Z`;

  const ticks = [0, 0.25, 0.5, 0.75, 1];
  const gradId = `orbit-area-${uid}`;

  return (
    <div ref={wrapRef} className={`relative ${heightClass} w-full select-none`}>
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        className="block w-full h-full overflow-visible"
        role="img"
        aria-label={ariaLabel}
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3155E7" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#3155E7" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {ticks.map((t) => {
          const y = pad.top + plotH * (1 - t);
          const v = Math.round(yMin + spanY * t);
          return (
            <g key={t}>
              <line
                x1={pad.left}
                y1={y}
                x2={width - pad.right}
                y2={y}
                stroke="#F1F2F6"
                strokeWidth="1"
              />
              <text
                x={pad.left - 8}
                y={y + 3.5}
                textAnchor="end"
                className="fill-[#737782] text-[10.5px] tabular"
              >
                {yFormatter(v)}
              </text>
            </g>
          );
        })}

        <path d={areaD} fill={`url(#${gradId})`} />
        <path
          d={lineD}
          fill="none"
          stroke="#3155E7"
          strokeWidth="2.2"
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {coords.map((p, idx) => (
          <g
            key={p.label || idx}
            onMouseEnter={() => setHoveredIdx(idx)}
            onMouseLeave={() => setHoveredIdx(null)}
            className="cursor-pointer"
          >
            <circle
              cx={p.x}
              cy={p.y}
              r={hoveredIdx === idx ? 5 : 3.2}
              fill="#3155E7"
              stroke="#FFFFFF"
              strokeWidth="1.5"
            />
            <text
              x={p.x}
              y={pad.top + plotH + 16}
              textAnchor="middle"
              className="fill-[#737782] text-[10.5px] tabular"
            >
              {p.label}
            </text>
          </g>
        ))}

        {xAxisLabel && (
          <text
            x={pad.left + plotW / 2}
            y={height - 2}
            textAnchor="middle"
            className="fill-[#737782] text-[11px]"
          >
            {xAxisLabel}
          </text>
        )}
      </svg>

      {hoveredIdx !== null && coords[hoveredIdx] && (
        <div className="pointer-events-none absolute top-1 right-1 rounded-md bg-ink text-white text-[11px] px-2.5 py-1 shadow-sm tabular">
          {coords[hoveredIdx].label}: <strong>{yFormatter(coords[hoveredIdx].val)}</strong>
        </div>
      )}
    </div>
  );
}

export function LinearMfChart({
  series = [],
  maxX = 100,
  xAxisTitle = '',
}) {
  const [wrapRef, width] = useContainerWidth(520);
  const [hovered, setHovered] = useState(null);

  const height = 240;
  const pad = { top: 14, right: 16, bottom: 38, left: 46 };
  const plotW = Math.max(160, width - pad.left - pad.right);
  const plotH = height - pad.top - pad.bottom;

  const toX = (x) =>
    pad.left + (Math.max(0, Math.min(maxX, x)) / (maxX || 1)) * plotW;
  const toY = (y) => pad.top + plotH - Math.max(0, Math.min(1, y)) * plotH;

  const yTicks = [0, 0.25, 0.5, 0.75, 1];
  const xTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(maxX * t));

  return (
    <div className="space-y-3 select-none">
      <div ref={wrapRef} className="relative h-60 w-full">
        <svg
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          className="block w-full h-full overflow-visible"
          role="img"
          aria-label={`Fungsi keanggotaan ${xAxisTitle}`}
        >
          {yTicks.map((t) => {
            const y = toY(t);
            return (
              <g key={t}>
                <line
                  x1={pad.left}
                  y1={y}
                  x2={width - pad.right}
                  y2={y}
                  stroke="#F1F2F6"
                  strokeWidth="1"
                />
                <text
                  x={pad.left - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  className="fill-[#737782] text-[10px] tabular"
                >
                  {t.toFixed(2).replace('.', ',')}
                </text>
              </g>
            );
          })}

          {xTicks.map((xVal, i) => {
            const x = toX(xVal);
            return (
              <g key={`${xVal}-${i}`}>
                <line
                  x1={x}
                  y1={pad.top}
                  x2={x}
                  y2={pad.top + plotH}
                  stroke="#F1F2F6"
                  strokeWidth="1"
                />
                <text
                  x={x}
                  y={pad.top + plotH + 15}
                  textAnchor="middle"
                  className="fill-[#737782] text-[10px] tabular"
                >
                  {formatNumber(xVal)}
                </text>
              </g>
            );
          })}

          {series.map((s) => {
            const pts = s.points.map(
              (p) => `${toX(p.x).toFixed(1)},${toY(p.y).toFixed(1)}`
            );
            const baseY = toY(0).toFixed(1);
            const firstX = toX(s.points[0].x).toFixed(1);
            const lastX = toX(s.points[s.points.length - 1].x).toFixed(1);
            const areaD = `M ${firstX} ${baseY} ${s.points
              .map((p) => `L ${toX(p.x).toFixed(1)} ${toY(p.y).toFixed(1)}`)
              .join(' ')} L ${lastX} ${baseY} Z`;

            return (
              <g key={s.label}>
                <path d={areaD} fill={s.color} fillOpacity="0.08" />
                <polyline
                  fill="none"
                  stroke={s.color}
                  strokeWidth="2.2"
                  strokeLinejoin="miter"
                  points={pts.join(' ')}
                />
                {s.points.map((pt, idx) => (
                  <circle
                    key={`${s.label}-${idx}`}
                    cx={toX(pt.x)}
                    cy={toY(pt.y)}
                    r="3.2"
                    fill={s.color}
                    stroke="#FFFFFF"
                    strokeWidth="1.2"
                    className="cursor-pointer"
                    onMouseEnter={() => setHovered({ label: s.label, ...pt })}
                    onMouseLeave={() => setHovered(null)}
                  />
                ))}
              </g>
            );
          })}

          <text
            x={pad.left + plotW / 2}
            y={height - 4}
            textAnchor="middle"
            className="fill-[#737782] text-[11px]"
          >
            {xAxisTitle}
          </text>
        </svg>

        {hovered && (
          <div className="pointer-events-none absolute top-1 right-1 rounded-md bg-ink text-white text-[11px] px-2.5 py-1 shadow-sm tabular">
            <strong>{hovered.label}</strong>: x = {formatNumber(hovered.x)}, μ ={' '}
            {hovered.y.toFixed(2).replace('.', ',')}
          </div>
        )}
      </div>

      {/* Bottom Legend */}
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[11.5px] text-ink-muted">
        {series.map((s) => (
          <span key={s.label} className="inline-flex items-center gap-1.5">
            <span
              className="w-2.5 h-2.5 rounded-xs shrink-0"
              style={{ backgroundColor: s.color }}
              aria-hidden="true"
            />
            <span>{s.label}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

export function ClusterScatterPlot({
  clusters = [],
  customers = [],
  axisMode = 'rm',
  onSelectCustomer,
}) {
  const [wrapRef, width] = useContainerWidth(680);
  const [hoveredPoint, setHoveredPoint] = useState(null);
  const isRM = axisMode === 'rm';

  const samplePoints = customers.map((c) => {
    const domIdx = c.mu.indexOf(Math.max(...c.mu));
    return {
      kind: 'customer',
      id: c.id,
      clusterIdx: domIdx,
      label: `${clusters[domIdx]?.segment || ''} (${clusters[domIdx]?.code || `C${domIdx + 1}`})`,
      x: isRM ? c.recency : c.frequency,
      y: c.monetary,
    };
  });

  const centerPoints = clusters.map((cl, idx) => ({
    kind: 'center',
    id: cl.code,
    clusterIdx: idx,
    label: `Pusat ${cl.code} (${cl.segment})`,
    x: isRM ? cl.center.recency : cl.center.frequency,
    y: cl.center.monetary,
  }));

  const allPoints = [...samplePoints, ...centerPoints];
  if (!allPoints.length) {
    return (
      <div className="h-[300px] flex items-center justify-center text-[13px] text-ink-muted">
        Titik sampel pelanggan belum tersedia pada dataset ini.
      </div>
    );
  }

  const maxXRaw = Math.max(...allPoints.map((p) => p.x), 1);
  const maxYRaw = Math.max(...allPoints.map((p) => p.y), 1);
  const maxX = computeNiceMax(maxXRaw * 1.08);
  const maxY = computeNiceMax(maxYRaw * 1.08);

  const height = 276;
  const pad = { top: 14, right: 20, bottom: 40, left: 66 };
  const plotW = Math.max(200, width - pad.left - pad.right);
  const plotH = height - pad.top - pad.bottom;

  const toX = (x) => pad.left + (Math.max(0, x) / (maxX || 1)) * plotW;
  const toY = (y) => pad.top + plotH - (Math.max(0, y) / (maxY || 1)) * plotH;

  const xTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(maxX * t));
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(maxY * t));

  return (
    <div className="space-y-3 select-none">
      <div ref={wrapRef} className="relative h-[276px] w-full">
        <svg
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          className="block w-full h-full overflow-visible"
          role="img"
          aria-label={`Scatter plot ${isRM ? 'Recency vs Monetary' : 'Frequency vs Monetary'}`}
        >
          {yTicks.map((yv, i) => {
            const y = toY(yv);
            return (
              <g key={`y-${yv}-${i}`}>
                <line
                  x1={pad.left}
                  y1={y}
                  x2={width - pad.right}
                  y2={y}
                  stroke="#F1F2F6"
                  strokeWidth="1"
                />
                <text
                  x={pad.left - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  className="fill-[#737782] text-[10.5px] tabular"
                >
                  £{formatNumber(yv)}
                </text>
              </g>
            );
          })}

          {xTicks.map((xv, i) => {
            const x = toX(xv);
            return (
              <g key={`x-${xv}-${i}`}>
                <line
                  x1={x}
                  y1={pad.top}
                  x2={x}
                  y2={pad.top + plotH}
                  stroke="#F1F2F6"
                  strokeWidth="1"
                />
                <text
                  x={x}
                  y={pad.top + plotH + 16}
                  textAnchor="middle"
                  className="fill-[#737782] text-[10.5px] tabular"
                >
                  {formatNumber(xv)}
                </text>
              </g>
            );
          })}

          {/* Customer Sample Points */}
          {samplePoints.map((pt) => {
            const color = getClusterColor(pt.clusterIdx);
            const cx = toX(pt.x);
            const cy = toY(pt.y);
            const active =
              hoveredPoint?.id === pt.id && hoveredPoint?.kind === 'customer';
            return (
              <circle
                key={`pt-${pt.id}`}
                cx={cx}
                cy={cy}
                r={active ? 7 : 5.5}
                fill={color}
                fillOpacity="0.8"
                stroke={color}
                strokeWidth="1.5"
                className={onSelectCustomer ? 'cursor-pointer' : ''}
                onClick={() => onSelectCustomer?.(pt.id)}
                onMouseEnter={() => setHoveredPoint(pt)}
                onMouseLeave={() => setHoveredPoint(null)}
              />
            );
          })}

          {/* FCM Cluster Center Diamonds */}
          {centerPoints.map((ct) => {
            const cx = toX(ct.x);
            const cy = toY(ct.y);
            const active =
              hoveredPoint?.id === ct.id && hoveredPoint?.kind === 'center';
            const s = active ? 8.5 : 7;
            return (
              <polygon
                key={`ctr-${ct.id}`}
                points={`${cx},${cy - s} ${cx + s},${cy} ${cx},${cy + s} ${cx - s},${cy}`}
                fill="#171923"
                stroke="#FFFFFF"
                strokeWidth="2"
                className="cursor-default"
                onMouseEnter={() => setHoveredPoint(ct)}
                onMouseLeave={() => setHoveredPoint(null)}
              />
            );
          })}

          <text
            x={pad.left + plotW / 2}
            y={height - 4}
            textAnchor="middle"
            className="fill-[#737782] text-[11.5px]"
          >
            {isRM ? 'Recency (hari)' : 'Frequency (invoice unik)'}
          </text>
        </svg>

        {hoveredPoint && (
          <div className="pointer-events-none absolute top-1 right-1 rounded-lg bg-ink text-white text-[11.5px] px-2.5 py-1.5 shadow-md tabular max-w-xs">
            <div className="font-semibold">
              {hoveredPoint.kind === 'customer'
                ? `Customer #${hoveredPoint.id} (${hoveredPoint.label})`
                : hoveredPoint.label}
            </div>
            <div className="text-slate-200 mt-0.5">
              {isRM ? `${hoveredPoint.x} hari` : `${hoveredPoint.x} invoice`},{' '}
              {formatGBP(hoveredPoint.y)}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Legend */}
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[11.5px] text-ink-muted">
        {clusters.map((cl, idx) => (
          <span key={cl.code} className="inline-flex items-center gap-1.5">
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{ backgroundColor: getClusterColor(idx) }}
              aria-hidden="true"
            />
            <span>
              {cl.segment} ({cl.code})
            </span>
          </span>
        ))}
        <span className="inline-flex items-center gap-1.5">
          <span
            className="w-2.5 h-2.5 rotate-45 bg-ink border border-line inline-block shrink-0"
            aria-hidden="true"
          />
          <span>Pusat Cluster FCM (V)</span>
        </span>
      </div>
    </div>
  );
}
