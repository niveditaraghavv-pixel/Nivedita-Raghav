import React, { useMemo, useState } from 'react';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import type { ChartEvent, ActiveElement } from 'chart.js';
import { AnalyticsResult, formatNum, formatPct } from '../utils/analytics';
import { CHART_COLORS } from './ChartRegistry';

interface ChartProps {
  analytics: AnalyticsResult;
}

export type SignalDimension = 'overtime' | 'satisfaction' | 'jobLevel';

const prefersReducedMotion =
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

const BASE_ANIMATION = {
  duration: prefersReducedMotion ? 0 : 450,
  easing: 'easeOutQuart' as const,
};

const EmptyChartState: React.FC<{ title: string; message: string }> = ({ title, message }) => (
  <div className="h-full flex flex-col">
    <h3 className="font-editorial text-lg font-semibold text-slate-950">{title}</h3>
    <div className="mt-4 flex-1 min-h-[240px] flex items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white/80 p-6 text-center">
      <p className="text-sm text-slate-500 max-w-sm">{message}</p>
    </div>
  </div>
);

const InsightCaption: React.FC<{ text: string }> = ({ text }) => (
  <div className="mt-4 pt-3.5 border-t border-violet-200/75 text-xs text-slate-600 leading-relaxed">
    <span className="font-semibold text-indigo-950">Observed Pattern: </span>
    <span>{text}</span>
  </div>
);

/* --------------------------------------------------------------------------
 * 1. Department Attrition — Horizontal Bar Chart (Highest -> Lowest)
 * -------------------------------------------------------------------------- */
export const DepartmentAttritionChart: React.FC<ChartProps> = ({ analytics }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const stats = analytics.departmentStats; // already sorted highest -> lowest attritionRate

  const data = useMemo(
    () => ({
      labels: stats.map((d) => d.label),
      datasets: [
        {
          label: 'Attrition Rate (%)',
          data: stats.map((d) => Number(d.attritionRate.toFixed(2))),
          backgroundColor: stats.map((d) =>
            d.isHighest ? CHART_COLORS.violet : CHART_COLORS.cyanDark
          ),
          hoverBackgroundColor: stats.map((d) =>
            d.isHighest ? '#5B21B6' : '#0E7490'
          ),
          borderColor: 'transparent',
          hoverBorderColor: '#070C1A',
          hoverBorderWidth: 2,
          borderRadius: 6,
          maxBarThickness: 28,
        },
      ],
    }),
    [stats]
  );

  if (stats.length === 0) {
    return (
      <EmptyChartState
        title="Department Attrition"
        message="No employee records match the current filters."
      />
    );
  }

  const options = {
    indexAxis: 'y' as const,
    responsive: true,
    maintainAspectRatio: false,
    animation: BASE_ANIMATION,
    onHover: (_event: ChartEvent, elements: ActiveElement[]) => {
      const next = elements.length > 0 ? elements[0].index : null;
      setHoveredIdx((prev) => (prev === next ? prev : next));
    },
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          title: (items: { dataIndex: number }[]) => {
            const idx = items[0]?.dataIndex;
            return idx !== undefined ? stats[idx].label : '';
          },
          label: (ctx: { dataIndex: number }) => {
            const item = stats[ctx.dataIndex];
            return [
              `Attrition Rate: ${formatPct(item.attritionRate)}`,
              `Exits: ${item.exits.toLocaleString()} of ${item.headcount.toLocaleString()} employees`,
              `Retained: ${item.stayed.toLocaleString()} (${item.voluntaryExits} vol · ${item.involuntaryExits} invol)`,
            ];
          },
        },
      },
    },
    scales: {
      x: {
        beginAtZero: true,
        suggestedMax: Math.max(
          42,
          Math.ceil(Math.max(...stats.map((s) => s.attritionRate)) / 5) * 5
        ),
        title: {
          display: true,
          text: 'Attrition Rate (%)',
          color: '#64748B',
          font: { size: 11, weight: 600 },
        },
        ticks: { callback: (val: number | string) => `${val}%` },
        grid: { color: CHART_COLORS.grid },
      },
      y: {
        grid: { display: false },
        ticks: { color: '#0F172A', font: { size: 12, weight: 500 } },
      },
    },
  };

  const highest = stats[0];
  const lowest = stats[stats.length - 1];
  const hovered = hoveredIdx !== null && hoveredIdx < stats.length ? stats[hoveredIdx] : null;

  let insightText = '';
  if (analytics.totalExits === 0) {
    insightText = `All ${stats.length} department(s) in this cohort recorded 0.00% attrition across ${analytics.totalHeadcount.toLocaleString()} employees.`;
  } else if (stats.length === 1) {
    insightText = `${highest.label} records ${formatPct(highest.attritionRate)} attrition (${highest.exits} exits out of ${highest.headcount} employees).`;
  } else {
    const gap = highest.attritionRate - lowest.attritionRate;
    insightText = `${highest.label} ranks highest in observed attrition at ${formatPct(highest.attritionRate)} (${highest.exits}/${highest.headcount}), ${formatNum(gap)} percentage points above ${lowest.label} at ${formatPct(lowest.attritionRate)} (${lowest.exits}/${lowest.headcount}).`;
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div>
          <h3 className="font-editorial text-lg font-semibold text-slate-950">
            Department Attrition
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            {hovered
              ? `Highlighted: ${hovered.label} · ${formatPct(hovered.attritionRate)} (${hovered.exits}/${hovered.headcount} employees)`
              : 'Departments ranked from highest to lowest attrition rate'}
          </p>
        </div>

        <div className="flex items-center gap-4 text-xs text-slate-500 shrink-0">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#7C3AED]" aria-hidden="true" />
            Highest Dept
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#0891B2]" aria-hidden="true" />
            Other Depts
          </span>
        </div>
      </div>

      <div className="relative h-72 flex-1">
        <Bar data={data} options={options} />
      </div>

      <InsightCaption text={insightText} />
    </div>
  );
};

/* --------------------------------------------------------------------------
 * 2. Workforce Exit Composition — Donut Chart (Voluntary vs Involuntary)
 * -------------------------------------------------------------------------- */
export const ExitTypeDoughnutChart: React.FC<ChartProps> = ({ analytics }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const data = useMemo(
    () => ({
      labels: ['Voluntary Exits', 'Involuntary Exits'],
      datasets: [
        {
          data: [analytics.voluntaryExits, analytics.involuntaryExits],
          backgroundColor: [CHART_COLORS.cyanDark, CHART_COLORS.violet],
          hoverBackgroundColor: ['#0E7490', '#5B21B6'],
          borderColor: '#FAF7FF',
          hoverBorderColor: '#1E1B4B',
          borderWidth: 3,
          hoverBorderWidth: 2,
          hoverOffset: 8,
        },
      ],
    }),
    [analytics.voluntaryExits, analytics.involuntaryExits]
  );

  if (analytics.totalExits === 0) {
    return (
      <EmptyChartState
        title="Workforce Exit Composition"
        message="No employee exits recorded in the selected filter slice."
      />
    );
  }

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '68%',
    animation: BASE_ANIMATION,
    onHover: (_event: ChartEvent, elements: ActiveElement[]) => {
      const next = elements.length > 0 ? elements[0].index : null;
      setHoveredIdx((prev) => (prev === next ? prev : next));
    },
    plugins: {
      legend: {
        position: 'bottom' as const,
        labels: {
          boxWidth: 12,
          padding: 16,
        },
      },
      tooltip: {
        callbacks: {
          label: (ctx: { dataIndex: number; label: string; parsed: number }) => {
            const pct =
              ctx.dataIndex === 0 ? analytics.voluntaryShare : analytics.involuntaryShare;
            return `${ctx.label}: ${ctx.parsed.toLocaleString()} exits (${formatPct(pct)} of exits)`;
          },
        },
      },
    },
  };

  const centerTitle =
    hoveredIdx === 0
      ? 'Voluntary'
      : hoveredIdx === 1
      ? 'Involuntary'
      : 'Total Exits';
  const centerValue =
    hoveredIdx === 0
      ? formatPct(analytics.voluntaryShare)
      : hoveredIdx === 1
      ? formatPct(analytics.involuntaryShare)
      : analytics.totalExits.toLocaleString();
  const centerSub =
    hoveredIdx === 0
      ? `${analytics.voluntaryExits.toLocaleString()} exits`
      : hoveredIdx === 1
      ? `${analytics.involuntaryExits.toLocaleString()} exits`
      : `${formatPct(analytics.overallAttritionRate)} of cohort`;

  const insightText =
    analytics.voluntaryExits >= analytics.involuntaryExits
      ? `Voluntary exits represent ${formatPct(analytics.voluntaryShare)} of total separations (${analytics.voluntaryExits.toLocaleString()} of ${analytics.totalExits.toLocaleString()}), compared to ${formatPct(analytics.involuntaryShare)} involuntary (${analytics.involuntaryExits.toLocaleString()}).`
      : `Involuntary exits account for ${formatPct(analytics.involuntaryShare)} of separations (${analytics.involuntaryExits.toLocaleString()} of ${analytics.totalExits.toLocaleString()}), exceeding voluntary exits at ${formatPct(analytics.voluntaryShare)}.`;

  return (
    <div className="flex flex-col h-full">
      <div className="mb-3">
        <h3 className="font-editorial text-lg font-semibold text-slate-950">
          Workforce Exit Composition
        </h3>
        <p className="text-xs text-slate-500 mt-0.5">
          Voluntary vs involuntary separation breakdown ({analytics.totalExits.toLocaleString()} exits)
        </p>
      </div>

      <div className="relative h-56 flex-1 my-1">
        <Doughnut data={data} options={options} />
        {/* Center Readout (pointer-events-none so hover passes directly to canvas) */}
        <div className="pointer-events-none absolute inset-0 bottom-8 flex flex-col items-center justify-center text-center">
          <span className="text-[11px] font-medium text-slate-500">{centerTitle}</span>
          <span className="text-xl font-semibold text-slate-950 tabular-figures">
            {centerValue}
          </span>
          <span className="text-[11px] text-slate-500 tabular-nums">{centerSub}</span>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
        <div
          className={`p-2.5 rounded-xl border transition-colors ${
            hoveredIdx === 0
              ? 'border-cyan-500 bg-cyan-50/70'
              : 'border-slate-200/80 bg-white'
          }`}
        >
          <span className="text-slate-500">Voluntary</span>
          <p className="font-semibold text-cyan-800 tabular-figures mt-0.5">
            {analytics.voluntaryExits.toLocaleString()} ({formatPct(analytics.voluntaryShare)})
          </p>
        </div>
        <div
          className={`p-2.5 rounded-xl border transition-colors ${
            hoveredIdx === 1
              ? 'border-violet-500 bg-violet-50/70'
              : 'border-slate-200/80 bg-white'
          }`}
        >
          <span className="text-slate-500">Involuntary</span>
          <p className="font-semibold text-violet-700 tabular-figures mt-0.5">
            {analytics.involuntaryExits.toLocaleString()} ({formatPct(analytics.involuntaryShare)})
          </p>
        </div>
      </div>

      <InsightCaption text={insightText} />
    </div>
  );
};

/* --------------------------------------------------------------------------
 * 3. Attrition Signals — Interactive Switchable Comparison Chart
 *    (Overtime Status | Job Satisfaction | Job Level)
 * -------------------------------------------------------------------------- */
export const AttritionSignalsChart: React.FC<ChartProps> = ({ analytics }) => {
  const [dimension, setDimension] = useState<SignalDimension>('overtime');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const items = useMemo(() => {
    if (dimension === 'overtime') {
      return [analytics.overtimeYes, analytics.overtimeNo]
        .filter((item) => item.headcount > 0)
        .map((item) => ({
          label: item.label,
          headcount: item.headcount,
          exits: item.exits,
          stayed: item.stayed,
          attritionRate: item.attritionRate,
          voluntaryExits: item.voluntaryExits,
          involuntaryExits: item.involuntaryExits,
        }));
    }
    if (dimension === 'satisfaction') {
      return analytics.jobSatisfaction.ratings
        .filter((r) => r.headcount > 0)
        .map((r) => ({
          label: r.label,
          headcount: r.headcount,
          exits: r.exits,
          stayed: r.headcount - r.exits,
          attritionRate: r.attritionRate,
          voluntaryExits: undefined as number | undefined,
          involuntaryExits: undefined as number | undefined,
        }));
    }
    return analytics.jobLevelStats.map((lvl) => ({
      label: lvl.label,
      headcount: lvl.headcount,
      exits: lvl.exits,
      stayed: lvl.stayed,
      attritionRate: lvl.attritionRate,
      voluntaryExits: lvl.voluntaryExits,
      involuntaryExits: lvl.involuntaryExits,
    }));
  }, [dimension, analytics]);

  const maxRate = items.length > 0 ? Math.max(...items.map((i) => i.attritionRate)) : 0;

  const data = useMemo(
    () => ({
      labels: items.map((i) => i.label),
      datasets: [
        {
          label: 'Attrition Rate (%)',
          data: items.map((i) => Number(i.attritionRate.toFixed(2))),
          backgroundColor: items.map((i) =>
            maxRate > 0 && Math.abs(i.attritionRate - maxRate) < 1e-9
              ? CHART_COLORS.violet
              : CHART_COLORS.cyanDark
          ),
          hoverBackgroundColor: items.map((i) =>
            maxRate > 0 && Math.abs(i.attritionRate - maxRate) < 1e-9
              ? '#5B21B6'
              : '#0E7490'
          ),
          borderColor: 'transparent',
          hoverBorderColor: '#070C1A',
          hoverBorderWidth: 2,
          borderRadius: 7,
          maxBarThickness: 56,
        },
      ],
    }),
    [items, maxRate]
  );

  if (analytics.totalHeadcount === 0 || items.length === 0) {
    return (
      <EmptyChartState
        title="Attrition Signals"
        message="No employee records match the current filters."
      />
    );
  }

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    animation: BASE_ANIMATION,
    onHover: (_event: ChartEvent, elements: ActiveElement[]) => {
      const next = elements.length > 0 ? elements[0].index : null;
      setHoveredIdx((prev) => (prev === next ? prev : next));
    },
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (ctx: { dataIndex: number }) => {
            const item = items[ctx.dataIndex];
            const lines = [
              `Attrition Rate: ${formatPct(item.attritionRate)}`,
              `Exits: ${item.exits.toLocaleString()} of ${item.headcount.toLocaleString()} employees`,
              `Retained: ${item.stayed.toLocaleString()} employees`,
            ];
            if (
              item.voluntaryExits !== undefined &&
              item.involuntaryExits !== undefined
            ) {
              lines.push(
                `Split: ${item.voluntaryExits} voluntary · ${item.involuntaryExits} involuntary`
              );
            }
            return lines;
          },
        },
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        suggestedMax: Math.max(40, Math.ceil(maxRate / 5) * 5),
        title: {
          display: true,
          text: 'Attrition Rate (%)',
          color: '#64748B',
          font: { size: 11, weight: 600 },
        },
        ticks: { callback: (v: number | string) => `${v}%` },
        grid: { color: CHART_COLORS.grid },
      },
      x: {
        grid: { display: false },
        ticks: { color: '#0F172A', font: { size: 12, weight: 500 } },
      },
    },
  };

  // Dynamic observational insight based on active signal dimension
  const sortedByRate = [...items].sort((a, b) => b.attritionRate - a.attritionRate);
  const topItem = sortedByRate[0];
  const bottomItem = sortedByRate[sortedByRate.length - 1];
  const hovered = hoveredIdx !== null && hoveredIdx < items.length ? items[hoveredIdx] : null;

  let insightText = '';
  if (analytics.totalExits === 0) {
    insightText = `All groups in this dimension show 0.00% attrition across ${analytics.totalHeadcount.toLocaleString()} retained employees.`;
  } else if (dimension === 'overtime') {
    if (analytics.overtimeYes.headcount > 0 && analytics.overtimeNo.headcount > 0) {
      const spread = analytics.overtimeYes.attritionRate - analytics.overtimeNo.attritionRate;
      insightText = `Employees assigned overtime exhibit an observed attrition rate of ${formatPct(analytics.overtimeYes.attritionRate)} (${analytics.overtimeYes.exits}/${analytics.overtimeYes.headcount}) compared to ${formatPct(analytics.overtimeNo.attritionRate)} (${analytics.overtimeNo.exits}/${analytics.overtimeNo.headcount}) without overtime—a ${formatNum(Math.abs(spread))} percentage-point ${spread >= 0 ? 'higher' : 'lower'} rate.`;
    } else {
      insightText = `The active filter slice includes ${topItem.label} only, showing ${formatPct(topItem.attritionRate)} attrition (${topItem.exits}/${topItem.headcount}).`;
    }
  } else if (dimension === 'satisfaction') {
    insightText =
      items.length > 1
        ? `Job Satisfaction "${topItem.label}" shows the highest observed attrition at ${formatPct(topItem.attritionRate)} (${topItem.exits}/${topItem.headcount}), versus ${formatPct(bottomItem.attritionRate)} (${bottomItem.exits}/${bottomItem.headcount}) in "${bottomItem.label}". Departing staff averaged ${formatNum(analytics.jobSatisfaction.leaversAvg)}/5 vs ${formatNum(analytics.jobSatisfaction.stayersAvg)}/5 for stayers.`
        : `Job Satisfaction "${topItem.label}" records ${formatPct(topItem.attritionRate)} attrition (${topItem.exits}/${topItem.headcount}).`;
  } else {
    insightText =
      items.length > 1
        ? `${topItem.label} records the highest observed attrition among job tiers at ${formatPct(topItem.attritionRate)} (${topItem.exits}/${topItem.headcount}), compared to ${bottomItem.label} at ${formatPct(bottomItem.attritionRate)} (${bottomItem.exits}/${bottomItem.headcount}).`
        : `${topItem.label} records ${formatPct(topItem.attritionRate)} attrition (${topItem.exits}/${topItem.headcount}).`;
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
        <div>
          <h3 className="font-editorial text-lg font-semibold text-slate-950">
            Attrition Signals Comparison
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            {hovered
              ? `Highlighted: ${hovered.label} · ${formatPct(hovered.attritionRate)} (${hovered.exits}/${hovered.headcount} employees)`
              : 'Compare observed attrition rates across overtime status, job satisfaction, or job level'}
          </p>
        </div>

        {/* Segmented Signal Selector */}
        <div
          role="group"
          aria-label="Select attrition signal dimension"
          className="inline-flex items-center p-1 rounded-2xl bg-violet-100/80 border border-violet-200/80 self-start md:self-auto"
        >
          {(
            [
              { id: 'overtime', label: 'Overtime Status' },
              { id: 'satisfaction', label: 'Job Satisfaction' },
              { id: 'jobLevel', label: 'Job Level' },
            ] as const
          ).map((tab) => {
            const active = dimension === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setDimension(tab.id);
                  setHoveredIdx(null);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-white text-violet-700 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex items-center justify-end gap-4 text-xs text-slate-500 mb-2">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-xs bg-[#7C3AED]" aria-hidden="true" />
          Highest Rate Group
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-xs bg-[#0891B2]" aria-hidden="true" />
          Other Groups
        </span>
      </div>

      <div className="relative h-68">
        <Bar data={data} options={options} />
      </div>

      <InsightCaption text={insightText} />
    </div>
  );
};

/* --------------------------------------------------------------------------
 * 4. Monthly Employee Exits — Line Chart (used in Attrition Explorer)
 * -------------------------------------------------------------------------- */
export const MonthlyExitsLineChart: React.FC<ChartProps> = ({ analytics }) => {
  const series = analytics.monthlyExits;

  const data = useMemo(
    () => ({
      labels: series.map((m) => m.label),
      datasets: [
        {
          label: 'Total Exits',
          data: series.map((m) => m.total),
          borderColor: CHART_COLORS.violet,
          backgroundColor: CHART_COLORS.violetSoft,
          fill: true,
          tension: 0.28,
          pointRadius: 4,
          pointHoverRadius: 7,
          pointHoverBackgroundColor: CHART_COLORS.violet,
        },
        {
          label: 'Voluntary Exits',
          data: series.map((m) => m.voluntary),
          borderColor: CHART_COLORS.cyanDark,
          backgroundColor: 'transparent',
          borderDash: [4, 4],
          tension: 0.28,
          pointRadius: 3,
          pointHoverRadius: 6,
        },
        {
          label: 'Involuntary Exits',
          data: series.map((m) => m.involuntary),
          borderColor: CHART_COLORS.midnight,
          backgroundColor: 'transparent',
          tension: 0.28,
          pointRadius: 3,
          pointHoverRadius: 6,
        },
      ],
    }),
    [series]
  );

  if (analytics.totalHeadcount === 0 || series.length === 0) {
    return (
      <EmptyChartState
        title="Monthly Employee Exits"
        message="No monthly exit timeline available for the current filters."
      />
    );
  }

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    animation: BASE_ANIMATION,
    interaction: {
      mode: 'index' as const,
      intersect: false,
    },
    plugins: {
      legend: {
        position: 'top' as const,
        align: 'end' as const,
        labels: { boxWidth: 12, padding: 14 },
      },
      tooltip: {
        callbacks: {
          afterBody: (items: { dataIndex: number }[]) => {
            const idx = items[0]?.dataIndex;
            if (idx === undefined) return '';
            const m = series[idx];
            const share = analytics.totalExits > 0 ? (m.total / analytics.totalExits) * 100 : 0;
            return `Share of period exits: ${formatPct(share)}`;
          },
        },
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        title: {
          display: true,
          text: 'Employee Exits',
          color: '#64748B',
          font: { size: 11, weight: 600 },
        },
        ticks: { precision: 0 },
        grid: { color: CHART_COLORS.grid },
      },
      x: {
        grid: { display: false },
      },
    },
  };

  const sortedMonths = [...series].sort((a, b) => b.total - a.total);
  const peakMonth = sortedMonths[0];
  const lowMonth = sortedMonths[sortedMonths.length - 1];
  const insightText =
    analytics.totalExits === 0
      ? 'Zero separation events occurred across the active reporting months.'
      : `Monthly exit volume peaked in ${peakMonth.label} with ${peakMonth.total} exits (${peakMonth.voluntary} voluntary, ${peakMonth.involuntary} involuntary), compared to a low of ${lowMonth.total} exits in ${lowMonth.label}.`;

  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
        <div>
          <h3 className="font-editorial text-lg font-semibold text-slate-950">
            Monthly Employee Exits Across Reporting Period
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Monthly exit timeline derived from recorded Exit_Date
          </p>
        </div>
      </div>
      <div className="relative h-68">
        <Line data={data} options={options} />
      </div>
      <InsightCaption text={insightText} />
    </div>
  );
};

/* --------------------------------------------------------------------------
 * 5. Job-Level Attrition — Bar Chart (used in Attrition Explorer)
 * -------------------------------------------------------------------------- */
export const JobLevelAttritionChart: React.FC<ChartProps> = ({ analytics }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const stats = analytics.jobLevelStats;

  const data = useMemo(
    () => ({
      labels: stats.map((s) => s.label),
      datasets: [
        {
          label: 'Attrition Rate (%)',
          data: stats.map((s) => Number(s.attritionRate.toFixed(2))),
          backgroundColor: stats.map((s) =>
            s.isHighest ? CHART_COLORS.violet : CHART_COLORS.cyanDark
          ),
          hoverBackgroundColor: stats.map((s) =>
            s.isHighest ? '#5B21B6' : '#0E7490'
          ),
          borderColor: 'transparent',
          hoverBorderColor: '#070C1A',
          hoverBorderWidth: 2,
          borderRadius: 7,
          maxBarThickness: 52,
        },
      ],
    }),
    [stats]
  );

  if (stats.length === 0) {
    return (
      <EmptyChartState
        title="Job-Level Attrition Rate"
        message="No job-level records available for the current filters."
      />
    );
  }

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    animation: BASE_ANIMATION,
    onHover: (_event: ChartEvent, elements: ActiveElement[]) => {
      const next = elements.length > 0 ? elements[0].index : null;
      setHoveredIdx((prev) => (prev === next ? prev : next));
    },
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (ctx: { dataIndex: number }) => {
            const item = stats[ctx.dataIndex];
            return [
              `Attrition Rate: ${formatPct(item.attritionRate)}`,
              `Exits: ${item.exits} of ${item.headcount} employees`,
              `Retained: ${item.stayed} employees`,
            ];
          },
        },
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        suggestedMax: Math.max(
          40,
          Math.ceil(Math.max(...stats.map((s) => s.attritionRate)) / 5) * 5
        ),
        title: {
          display: true,
          text: 'Attrition Rate (%)',
          color: '#64748B',
          font: { size: 11, weight: 600 },
        },
        ticks: { callback: (v: number | string) => `${v}%` },
        grid: { color: CHART_COLORS.grid },
      },
      x: { grid: { display: false } },
    },
  };

  const sorted = [...stats].sort((a, b) => b.attritionRate - a.attritionRate);
  const topLvl = sorted[0];
  const lowLvl = sorted[sorted.length - 1];
  const hovered = hoveredIdx !== null && hoveredIdx < stats.length ? stats[hoveredIdx] : null;
  const insightText =
    analytics.totalExits === 0
      ? 'Zero exits recorded across all job levels in this cohort.'
      : sorted.length > 1
      ? `${topLvl.label} carries the highest observed attrition rate at ${formatPct(topLvl.attritionRate)} (${topLvl.exits}/${topLvl.headcount}), compared to ${lowLvl.label} at ${formatPct(lowLvl.attritionRate)} (${lowLvl.exits}/${lowLvl.headcount}).`
      : `${topLvl.label} shows ${formatPct(topLvl.attritionRate)} attrition (${topLvl.exits}/${topLvl.headcount}).`;

  return (
    <div className="flex flex-col h-full">
      <div className="mb-4">
        <h3 className="font-editorial text-lg font-semibold text-slate-950">
          Job-Level Attrition Rate
        </h3>
        <p className="text-xs text-slate-500 mt-0.5">
          {hovered
            ? `Highlighted: ${hovered.label} · ${formatPct(hovered.attritionRate)} (${hovered.exits}/${hovered.headcount})`
            : 'Comparison across organisational hierarchy tiers'}
        </p>
      </div>
      <div className="relative h-68 flex-1">
        <Bar data={data} options={options} />
      </div>
      <InsightCaption text={insightText} />
    </div>
  );
};

/* --------------------------------------------------------------------------
 * 6. Reasons for Employee Exits — Horizontal Bar Chart
 * -------------------------------------------------------------------------- */
export const ExitReasonsHorizontalChart: React.FC<ChartProps> = ({ analytics }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const reasons = analytics.exitReasons;

  const data = useMemo(
    () => ({
      labels: reasons.map((r) => r.reason),
      datasets: [
        {
          label: 'Exits',
          data: reasons.map((r) => r.count),
          backgroundColor: reasons.map((_, idx) =>
            idx === 0 ? CHART_COLORS.violet : CHART_COLORS.cyanDark
          ),
          hoverBackgroundColor: reasons.map((_, idx) =>
            idx === 0 ? '#5B21B6' : '#0E7490'
          ),
          borderColor: 'transparent',
          hoverBorderColor: '#070C1A',
          hoverBorderWidth: 2,
          borderRadius: 6,
          maxBarThickness: 28,
        },
      ],
    }),
    [reasons]
  );

  if (reasons.length === 0) {
    return (
      <EmptyChartState
        title="Reasons for Employee Exits"
        message="No exit reasons recorded for the current filter selection."
      />
    );
  }

  const options = {
    indexAxis: 'y' as const,
    responsive: true,
    maintainAspectRatio: false,
    animation: BASE_ANIMATION,
    onHover: (_event: ChartEvent, elements: ActiveElement[]) => {
      const next = elements.length > 0 ? elements[0].index : null;
      setHoveredIdx((prev) => (prev === next ? prev : next));
    },
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (ctx: { dataIndex: number }) => {
            const item = reasons[ctx.dataIndex];
            return `${item.count.toLocaleString()} exits (${formatPct(item.shareOfExits)} of total exits)`;
          },
        },
      },
    },
    scales: {
      x: {
        beginAtZero: true,
        title: {
          display: true,
          text: 'Number of Exits',
          color: '#64748B',
          font: { size: 11, weight: 600 },
        },
        ticks: { precision: 0 },
        grid: { color: CHART_COLORS.grid },
      },
      y: {
        grid: { display: false },
      },
    },
  };

  const topReason = reasons[0];
  const secondReason = reasons[1];
  const hovered = hoveredIdx !== null && hoveredIdx < reasons.length ? reasons[hoveredIdx] : null;
  const insightText = secondReason
    ? `"${topReason.reason}" is the most frequently recorded exit reason (${topReason.count} exits, ${formatPct(topReason.shareOfExits)}), followed by "${secondReason.reason}" (${secondReason.count} exits, ${formatPct(secondReason.shareOfExits)}).`
    : `"${topReason.reason}" accounts for ${topReason.count} exit(s) (${formatPct(topReason.shareOfExits)} of exits).`;

  return (
    <div className="flex flex-col h-full">
      <div className="mb-4">
        <h3 className="font-editorial text-lg font-semibold text-slate-950">
          Reasons for Employee Exits
        </h3>
        <p className="text-xs text-slate-500 mt-0.5">
          {hovered
            ? `Highlighted: ${hovered.reason} · ${hovered.count} exits (${formatPct(hovered.shareOfExits)})`
            : `Most frequently recorded separation drivers (${analytics.totalExits} exits)`}
        </p>
      </div>
      <div className="relative h-68 flex-1">
        <Bar data={data} options={options} />
      </div>
      <InsightCaption text={insightText} />
    </div>
  );
};
