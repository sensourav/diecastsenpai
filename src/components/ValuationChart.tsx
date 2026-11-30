import React, { useMemo, useState } from 'react';
import { EyeOff } from 'lucide-react';
import type { CurrencyCode, ValuationSnapshot } from '../types/diecast';
import { formatCurrencyCompactFromInr, formatCurrencyFromInr } from '../lib/utils';

interface ValuationChartProps {
  snapshots: ValuationSnapshot[];
  currentTotalPurchase: number;
  currentTotalMarket: number;
  currentItemCount: number;
  currency: CurrencyCode;
  showroomMode?: boolean;
}

type RangeKey = '3M' | '6M' | 'ALL';

export const ValuationChart: React.FC<ValuationChartProps> = ({
  snapshots,
  currentTotalPurchase,
  currentTotalMarket,
  currentItemCount,
  currency,
  showroomMode = false,
}) => {
  const [range, setRange] = useState<RangeKey>('ALL');
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const series = useMemo(() => {
    const sorted = [...snapshots].sort((a, b) => a.recordedDate.localeCompare(b.recordedDate));
    const todayStr = new Date().toISOString().slice(0, 10);

    const points = sorted.map((s) => ({ ...s }));
    if (points.length === 0) {
      points.push({
        id: 'live_today',
        ownerId: 'local',
        recordedDate: todayStr,
        totalPurchaseInr: currentTotalPurchase,
        totalMarketInr: currentTotalMarket,
        itemCount: currentItemCount,
        note: 'Current collection valuation',
      });
    } else {
      const last = points[points.length - 1];
      if (last.recordedDate === todayStr) {
        last.totalPurchaseInr = currentTotalPurchase;
        last.totalMarketInr = currentTotalMarket;
        last.itemCount = currentItemCount;
      } else if (
        last.totalMarketInr !== currentTotalMarket ||
        last.totalPurchaseInr !== currentTotalPurchase
      ) {
        points.push({
          id: 'live_now',
          ownerId: last.ownerId,
          recordedDate: todayStr,
          totalPurchaseInr: currentTotalPurchase,
          totalMarketInr: currentTotalMarket,
          itemCount: currentItemCount,
          note: 'Live valuation',
        });
      }
    }

    if (range === 'ALL' || points.length <= 2) return points;
    const months = range === '3M' ? 3 : 6;
    const cutoff = new Date();
    cutoff.setMonth(cutoff.getMonth() - months);
    const cutoffIso = cutoff.toISOString().slice(0, 10);
    const filtered = points.filter((p) => p.recordedDate >= cutoffIso);
    return filtered.length >= 2 ? filtered : points.slice(-Math.min(points.length, 4));
  }, [snapshots, currentTotalPurchase, currentTotalMarket, currentItemCount, range]);

  const width = 760;
  const height = 270;
  const padLeft = 72;
  const padRight = 24;
  const padTop = 20;
  const padBottom = 38;
  const chartW = width - padLeft - padRight;
  const chartH = height - padTop - padBottom;

  const { minVal, maxVal, marketCoords, costCoords } = useMemo(() => {
    const vals = series.flatMap((p) => [p.totalMarketInr, p.totalPurchaseInr]);
    const rawMin = Math.min(...vals, 0);
    const rawMax = Math.max(...vals, 1000);
    const span = Math.max(rawMax - rawMin, 500);
    const paddedMax = rawMax + span * 0.12;
    const paddedMin = Math.max(0, rawMin - span * 0.08);
    const rangeY = Math.max(paddedMax - paddedMin, 100);

    const xFor = (idx: number) =>
      series.length === 1
        ? padLeft + chartW / 2
        : padLeft + (idx / (series.length - 1)) * chartW;
    const yFor = (v: number) => padTop + chartH - ((v - paddedMin) / rangeY) * chartH;

    return {
      minVal: paddedMin,
      maxVal: paddedMax,
      marketCoords: series.map((p, i) => ({ x: xFor(i), y: yFor(p.totalMarketInr), point: p })),
      costCoords: series.map((p, i) => ({ x: xFor(i), y: yFor(p.totalPurchaseInr), point: p })),
    };
  }, [series, chartW, chartH]);

  const marketPath = marketCoords
    .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ');
  const costPath = costCoords
    .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ');

  const areaPath =
    marketCoords.length > 1
      ? `${marketPath} L ${marketCoords[marketCoords.length - 1].x.toFixed(1)} ${(padTop + chartH).toFixed(1)} L ${marketCoords[0].x.toFixed(1)} ${(padTop + chartH).toFixed(1)} Z`
      : '';

  const yTicks = [0, 0.33, 0.66, 1].map((t) => {
    const val = minVal + (maxVal - minVal) * (1 - t);
    const y = padTop + chartH * t;
    return { val, y };
  });

  const activeIndex = hoverIdx !== null && hoverIdx < series.length ? hoverIdx : series.length - 1;
  const activePoint = series[activeIndex];
  const activeMarket = marketCoords[activeIndex];
  const activeGain = activePoint ? activePoint.totalMarketInr - activePoint.totalPurchaseInr : 0;

  return (
    <div className="rounded-xl border border-hairline bg-surface p-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-[#F3F4F6]">
            Collection Value Over Time
          </h2>
          {showroomMode ? (
            <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-[#9CA3AF]">
              <EyeOff className="h-3.5 w-3.5 text-accent" />
              <span>Valuations hidden in Showroom Mode · {currentItemCount} owned castings</span>
            </p>
          ) : (
            activePoint && (
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 dark:text-[#9CA3AF]">
                <span className="font-mono-tabular">{activePoint.recordedDate}</span>
                <span aria-hidden="true">·</span>
                <span>
                  Market:{' '}
                  <strong className="font-mono-tabular text-slate-900 dark:text-[#F3F4F6]">
                    {formatCurrencyFromInr(activePoint.totalMarketInr, currency)}
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Cost:{' '}
                  <strong className="font-mono-tabular text-slate-700 dark:text-slate-300">
                    {formatCurrencyFromInr(activePoint.totalPurchaseInr, currency)}
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span
                  className={`font-mono-tabular font-medium ${
                    activeGain >= 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-red-600 dark:text-red-400'
                  }`}
                >
                  {activeGain >= 0 ? '+' : ''}
                  {formatCurrencyFromInr(activeGain, currency)}
                </span>
              </div>
            )
          )}
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto">
          <div className="flex items-center gap-3 text-xs text-slate-600 dark:text-[#9CA3AF]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: 'var(--accent)' }} />
              Market
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-3 bg-slate-400 dark:bg-slate-500" />
              Cost
            </span>
          </div>

          <div className="inline-flex items-center rounded-lg bg-canvas p-1 border border-hairline">
            {(['3M', '6M', 'ALL'] as RangeKey[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setRange(key)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  range === key
                    ? 'bg-elevated text-slate-900 dark:text-[#F3F4F6] shadow-xs'
                    : 'text-slate-600 dark:text-[#9CA3AF] hover:text-slate-900 dark:hover:text-[#F3F4F6]'
                }`}
              >
                {key}
              </button>
            ))}
          </div>
        </div>
      </div>

      {!showroomMode && (
        <div className="mt-4 w-full overflow-hidden">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-auto max-h-[290px] select-none"
            role="img"
            aria-label="Collection market value and purchase cost over time"
            onMouseLeave={() => setHoverIdx(null)}
          >
            <defs>
              <linearGradient id="accentValuationFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" style={{ stopColor: 'var(--accent)', stopOpacity: 0.28 }} />
                <stop offset="100%" style={{ stopColor: 'var(--accent)', stopOpacity: 0 }} />
              </linearGradient>
            </defs>

            {yTicks.map((tick, idx) => (
              <g key={idx}>
                <line
                  x1={padLeft}
                  y1={tick.y}
                  x2={width - padRight}
                  y2={tick.y}
                  style={{ stroke: 'var(--hairline)' }}
                  strokeDasharray="3 3"
                />
                <text
                  x={padLeft - 10}
                  y={tick.y + 4}
                  textAnchor="end"
                  className="fill-slate-500 dark:fill-[#9CA3AF] text-[11px] font-mono-tabular"
                >
                  {formatCurrencyCompactFromInr(tick.val, currency)}
                </text>
              </g>
            ))}

            {areaPath && <path d={areaPath} fill="url(#accentValuationFill)" />}

            {costCoords.length > 1 && (
              <path
                d={costPath}
                fill="none"
                stroke="currentColor"
                className="text-slate-400 dark:text-slate-500"
                strokeWidth="2"
                strokeDasharray="5 4"
              />
            )}

            {marketCoords.length > 1 && (
              <path
                d={marketPath}
                fill="none"
                style={{ stroke: 'var(--accent)' }}
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {activeMarket && (
              <line
                x1={activeMarket.x}
                y1={padTop}
                x2={activeMarket.x}
                y2={padTop + chartH}
                style={{ stroke: 'var(--accent)' }}
                strokeOpacity="0.35"
                strokeWidth="1"
              />
            )}

            {marketCoords.map((mc, idx) => {
              const cc = costCoords[idx];
              const isSelected = idx === activeIndex;
              return (
                <g key={mc.point.id}>
                  {cc && (
                    <circle
                      cx={cc.x}
                      cy={cc.y}
                      r={isSelected ? 4 : 2.5}
                      className="fill-slate-500 dark:fill-slate-400"
                    />
                  )}
                  <circle
                    cx={mc.x}
                    cy={mc.y}
                    r={isSelected ? 5.5 : 3.5}
                    style={{ fill: 'var(--accent)', stroke: 'var(--canvas)' }}
                    strokeWidth="1.5"
                  />
                  {(series.length <= 6 ||
                    idx === 0 ||
                    idx === series.length - 1 ||
                    idx === Math.floor(series.length / 2)) && (
                    <text
                      x={mc.x}
                      y={height - 10}
                      textAnchor="middle"
                      className="fill-slate-500 dark:fill-[#9CA3AF] text-[11px] font-mono-tabular"
                    >
                      {mc.point.recordedDate.slice(5)}
                    </text>
                  )}
                  <rect
                    x={mc.x - chartW / Math.max(series.length * 2, 4)}
                    y={padTop}
                    width={chartW / Math.max(series.length, 2)}
                    height={chartH + padBottom}
                    fill="transparent"
                    className="cursor-pointer"
                    onMouseEnter={() => setHoverIdx(idx)}
                    onClick={() => setHoverIdx(idx)}
                  />
                </g>
              );
            })}
          </svg>
        </div>
      )}
    </div>
  );
};
