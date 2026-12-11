import React, { useMemo } from 'react';
import { Bar } from 'react-chartjs-2';
import {
  AnalyticsResult,
  ExperienceComparison,
  GroupAttritionStat,
  formatNum,
  formatPct,
} from '../utils/analytics';
import { CHART_COLORS } from './ChartRegistry';

interface WorkforceSignalsSectionProps {
  analytics: AnalyticsResult;
}

const prefersReducedMotion =
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

const CHART_ANIMATION = {
  duration: prefersReducedMotion ? 0 : 450,
  easing: 'easeOutQuart' as const,
};

const CAUSATION_LABEL = 'Observed association, not proof of causation.';

function pickHighestAndLowest<T extends { headcount: number; attritionRate: number }>(items: T[]) {
  const active = items.filter((item) => item.headcount > 0);
  if (active.length === 0) return { active, highest: null as T | null, lowest: null as T | null };
  const sorted = [...active].sort((a, b) => b.attritionRate - a.attritionRate);
  return {
    active,
    highest: sorted[0],
    lowest: sorted[sorted.length - 1],
  };
}

interface SignalCardShellProps {
  title: string;
  countSummary: string;
  rateSummary: string;
  rateAccent?: 'violet' | 'cyan' | 'neutral';
  interpretation: string;
  children: React.ReactNode;
  className?: string;
}

const SignalCardShell: React.FC<SignalCardShellProps> = ({
  title,
  countSummary,
  rateSummary,
  rateAccent = 'violet',
  interpretation,
  children,
  className = '',
}) => {
  const rateColor =
    rateAccent === 'cyan'
      ? 'text-cyan-800'
      : rateAccent === 'neutral'
      ? 'text-slate-900'
      : 'text-violet-700';

  return (
    <article
      className={`bg-[#FAFBFD] border border-slate-200/90 rounded-2xl p-6 shadow-sm transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md flex flex-col justify-between ${className}`}
    >
      <div>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="font-editorial text-lg font-semibold text-slate-950 leading-snug">
              {title}
            </h3>
            <p className="mt-1 text-xs text-slate-500 tabular-nums">{countSummary}</p>
          </div>
          <span className={`text-base sm:text-lg font-semibold tabular-figures shrink-0 ${rateColor}`}>
            {rateSummary}
          </span>
        </div>

        <div className="mt-4">{children}</div>
      </div>

      <div className="mt-4 pt-3.5 border-t border-slate-200/80 space-y-2">
        <p className="text-xs sm:text-[13px] text-slate-700 leading-relaxed">{interpretation}</p>
        <p className="text-[11px] font-medium text-slate-500">{CAUSATION_LABEL}</p>
      </div>
    </article>
  );
};

interface RatingBarChartProps {
  items: { label: string; headcount: number; exits: number; attritionRate: number }[];
  heightClass?: string;
  accentColor?: string;
  hoverAccentColor?: string;
}

const CompactRateBarChart: React.FC<RatingBarChartProps> = ({
  items,
  heightClass = 'h-48',
  accentColor = CHART_COLORS.violet,
  hoverAccentColor = '#5B21B6',
}) => {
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
              ? accentColor
              : CHART_COLORS.cyanDark
          ),
          hoverBackgroundColor: items.map((i) =>
            maxRate > 0 && Math.abs(i.attritionRate - maxRate) < 1e-9
              ? hoverAccentColor
              : '#0E7490'
          ),
          borderColor: 'transparent',
          hoverBorderColor: '#070C1A',
          hoverBorderWidth: 2,
          borderRadius: 6,
          maxBarThickness: 44,
        },
      ],
    }),
    [items, maxRate, accentColor, hoverAccentColor]
  );

  const options = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      animation: CHART_ANIMATION,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (ctx: { dataIndex: number }) => {
              const item = items[ctx.dataIndex];
              if (!item) return '';
              return [
                `Attrition Rate: ${formatPct(item.attritionRate)}`,
                `Exits: ${item.exits.toLocaleString()} of ${item.headcount.toLocaleString()} employees`,
              ];
            },
          },
        },
      },
      scales: {
        y: {
          beginAtZero: true,
          suggestedMax: Math.max(35, Math.ceil(maxRate / 5) * 5),
          ticks: {
            callback: (v: number | string) => `${v}%`,
            font: { size: 11 },
          },
          grid: { color: CHART_COLORS.grid },
        },
        x: {
          grid: { display: false },
          ticks: {
            color: '#0F172A',
            font: { size: 11 },
          },
        },
      },
    }),
    [items, maxRate]
  );

  return (
    <div className={`relative ${heightClass}`}>
      <Bar data={data} options={options} />
    </div>
  );
};

function buildExperienceInterpretation(
  labelLower: string,
  exp: ExperienceComparison,
  totalHeadcount: number,
  totalExits: number
): string {
  const { active, highest, lowest } = pickHighestAndLowest(exp.ratings);
  if (totalExits === 0) {
    return `Across ${totalHeadcount.toLocaleString()} employees in this filtered cohort, 0 exits were recorded across all ${labelLower} scores (0.00% attrition).`;
  }
  if (active.length <= 1 && highest) {
    return `Only ${labelLower} score ${highest.rating} is present in this filtered slice, showing ${formatPct(highest.attritionRate)} attrition (${highest.exits} exits out of ${highest.headcount} employees).`;
  }
  if (highest && lowest) {
    return `Employees with ${labelLower} score ${highest.rating} recorded the highest observed attrition at ${formatPct(highest.attritionRate)} (${highest.exits}/${highest.headcount}), compared with ${formatPct(lowest.attritionRate)} (${lowest.exits}/${lowest.headcount}) at score ${lowest.rating}, while leavers averaged ${formatNum(exp.leaversAvg)}/5 versus ${formatNum(exp.stayersAvg)}/5 for stayers.`;
  }
  return `No ${labelLower} ratings are available in the current selection.`;
}

function buildBracketInterpretation(
  noun: string,
  brackets: GroupAttritionStat[],
  leaversAvg: number,
  stayersAvg: number,
  totalHeadcount: number,
  totalExits: number
): string {
  const { active, highest, lowest } = pickHighestAndLowest(brackets);
  if (totalExits === 0) {
    return `Zero exits were recorded across ${totalHeadcount.toLocaleString()} employees regardless of ${noun} bracket (0.00% attrition).`;
  }
  if (active.length <= 1 && highest) {
    return `All ${highest.headcount.toLocaleString()} employees in this view fall into the ${highest.label} ${noun} bracket with ${formatPct(highest.attritionRate)} attrition (${highest.exits} exits).`;
  }
  if (highest && lowest) {
    return `The ${highest.label} ${noun} group showed the highest attrition at ${formatPct(highest.attritionRate)} (${highest.exits}/${highest.headcount}) versus ${formatPct(lowest.attritionRate)} (${lowest.exits}/${lowest.headcount}) in ${lowest.label}, with leavers averaging ${formatNum(leaversAvg)} years compared to ${formatNum(stayersAvg)} years for stayers.`;
  }
  return `No ${noun} bracket records are available in this slice.`;
}

export const WorkforceSignalsSection: React.FC<WorkforceSignalsSectionProps> = ({
  analytics,
}) => {
  const {
    totalHeadcount,
    totalExits,
    overtimeYes,
    overtimeNo,
    highPerformers,
    compensation,
    promotion,
    tenure,
    performanceStats,
    jobSatisfaction,
    workLifeBalance,
    managerRating,
  } = analytics;

  // High Performer Spotlight Chart (Performance Ratings 1-5, highlighting 4 & 5)
  const hpChartData = useMemo(() => {
    return {
      labels: performanceStats.map((p) => `Rating ${p.rating}`),
      datasets: [
        {
          label: 'Attrition Rate (%)',
          data: performanceStats.map((p) => Number(p.attritionRate.toFixed(2))),
          backgroundColor: performanceStats.map((p) =>
            p.rating >= 4 ? '#8B5CF6' : '#22D3EE'
          ),
          hoverBackgroundColor: performanceStats.map((p) =>
            p.rating >= 4 ? '#A78BFA' : '#67E8F9'
          ),
          borderColor: 'transparent',
          hoverBorderColor: '#FFFFFF',
          hoverBorderWidth: 2,
          borderRadius: 6,
          maxBarThickness: 46,
        },
      ],
    };
  }, [performanceStats]);

  const hpChartOptions = useMemo(() => {
    const maxPerfRate = Math.max(0, ...performanceStats.map((p) => p.attritionRate));
    return {
      responsive: true,
      maintainAspectRatio: false,
      animation: CHART_ANIMATION,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            title: (items: { dataIndex: number }[]) => {
              const p = performanceStats[items[0]?.dataIndex ?? -1];
              return p ? p.label : '';
            },
            label: (ctx: { dataIndex: number }) => {
              const p = performanceStats[ctx.dataIndex];
              if (!p) return '';
              return [
                `Attrition Rate: ${formatPct(p.attritionRate)}`,
                `Exits: ${p.exits.toLocaleString()} of ${p.headcount.toLocaleString()} employees`,
              ];
            },
          },
        },
      },
      scales: {
        y: {
          beginAtZero: true,
          suggestedMax: Math.max(35, Math.ceil(maxPerfRate / 5) * 5),
          ticks: {
            color: '#94A3B8',
            callback: (v: number | string) => `${v}%`,
            font: { size: 11 },
          },
          grid: { color: 'rgba(148, 163, 184, 0.14)' },
        },
        x: {
          grid: { display: false },
          ticks: {
            color: '#E2E8F0',
            font: { size: 11 },
          },
        },
      },
    };
  }, [performanceStats]);

  // Overtime Horizontal Chart
  const overtimeItems = useMemo(
    () => [overtimeYes, overtimeNo].filter((g) => g.headcount > 0),
    [overtimeYes, overtimeNo]
  );

  const overtimeChartData = useMemo(
    () => ({
      labels: overtimeItems.map((g) => g.label),
      datasets: [
        {
          label: 'Attrition Rate (%)',
          data: overtimeItems.map((g) => Number(g.attritionRate.toFixed(2))),
          backgroundColor: overtimeItems.map((g) =>
            g.label.includes('Yes') ? CHART_COLORS.violet : CHART_COLORS.cyanDark
          ),
          hoverBackgroundColor: overtimeItems.map((g) =>
            g.label.includes('Yes') ? '#5B21B6' : '#0E7490'
          ),
          borderColor: 'transparent',
          hoverBorderColor: '#070C1A',
          hoverBorderWidth: 2,
          borderRadius: 6,
          maxBarThickness: 32,
        },
      ],
    }),
    [overtimeItems]
  );

  const overtimeChartOptions = useMemo(
    () => ({
      indexAxis: 'y' as const,
      responsive: true,
      maintainAspectRatio: false,
      animation: CHART_ANIMATION,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (ctx: { dataIndex: number }) => {
              const item = overtimeItems[ctx.dataIndex];
              if (!item) return '';
              return [
                `Attrition Rate: ${formatPct(item.attritionRate)}`,
                `Exits: ${item.exits.toLocaleString()} of ${item.headcount.toLocaleString()} employees`,
              ];
            },
          },
        },
      },
      scales: {
        x: {
          beginAtZero: true,
          suggestedMax: Math.max(
            40,
            Math.ceil(Math.max(0, ...overtimeItems.map((i) => i.attritionRate)) / 5) * 5
          ),
          ticks: { callback: (v: number | string) => `${v}%`, font: { size: 11 } },
          grid: { color: CHART_COLORS.grid },
        },
        y: {
          grid: { display: false },
          ticks: { color: '#0F172A', font: { size: 12 } },
        },
      },
    }),
    [overtimeItems]
  );

  // Compensation Level Grouped Chart
  const compLevelData = useMemo(
    () => ({
      labels: compensation.byJobLevel.map((l) => l.jobLevel),
      datasets: [
        {
          label: 'Leavers Avg CTC (₹L)',
          data: compensation.byJobLevel.map((l) => Number(l.leaversAvgCtc.toFixed(2))),
          backgroundColor: CHART_COLORS.violet,
          hoverBackgroundColor: '#5B21B6',
          borderRadius: 5,
        },
        {
          label: 'Stayers Avg CTC (₹L)',
          data: compensation.byJobLevel.map((l) => Number(l.stayersAvgCtc.toFixed(2))),
          backgroundColor: CHART_COLORS.cyanDark,
          hoverBackgroundColor: '#0E7490',
          borderRadius: 5,
        },
      ],
    }),
    [compensation.byJobLevel]
  );

  const compLevelOptions = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      animation: CHART_ANIMATION,
      plugins: {
        legend: {
          position: 'top' as const,
          align: 'end' as const,
          labels: { boxWidth: 11, padding: 12, font: { size: 11 } },
        },
        tooltip: {
          callbacks: {
            label: (ctx: { datasetIndex: number; dataIndex: number; parsed: { y: number | null } }) => {
              const lvl = compensation.byJobLevel[ctx.dataIndex];
              if (!lvl) return '';
              const isLeaver = ctx.datasetIndex === 0;
              const count = isLeaver ? lvl.leaversCount : lvl.stayersCount;
              const med = isLeaver ? lvl.leaversMedianCtc : lvl.stayersMedianCtc;
              const role = isLeaver ? 'Leavers' : 'Stayers';
              return `${role} (${count}): Avg ₹${formatNum(ctx.parsed.y ?? 0)}L · Median ₹${formatNum(med)}L`;
            },
          },
        },
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: { callback: (v: number | string) => `₹${v}L`, font: { size: 11 } },
          grid: { color: CHART_COLORS.grid },
        },
        x: {
          grid: { display: false },
          ticks: { color: '#0F172A', font: { size: 11 } },
        },
      },
    }),
    [compensation.byJobLevel]
  );

  if (totalHeadcount === 0) {
    return (
      <section aria-labelledby="workforce-signals-heading" className="space-y-4">
        <div className="px-1">
          <h2 id="workforce-signals-heading" className="font-editorial text-2xl font-semibold text-white">
            Workforce Signals
          </h2>
          <p className="mt-1 text-sm text-slate-300">
            Observed association, not proof of causation.
          </p>
        </div>
        <div className="bg-[#FAFBFD] border border-slate-200/90 rounded-2xl p-10 text-center shadow-sm">
          <h3 className="font-editorial text-xl font-semibold text-slate-950">
            No Records in Filtered Cohort
          </h3>
          <p className="mt-2 text-sm text-slate-500">
            Adjust or reset your filters to inspect workforce attrition signals.
          </p>
        </div>
      </section>
    );
  }

  // Dynamic One-Sentence Interpretations & Key Summaries
  const topHpReason = highPerformers.topReasons[0];
  let hpInterpretation = '';
  if (highPerformers.totalHighPerformers === 0) {
    hpInterpretation =
      'No employees with performance ratings of 4 or 5 appear in the current filtered cohort.';
  } else if (highPerformers.highPerformerExits === 0) {
    hpInterpretation = `None of the ${highPerformers.totalHighPerformers.toLocaleString()} employees with performance ratings of 4 or 5 exited in this filtered cohort (0.00% attrition).`;
  } else if (topHpReason) {
    hpInterpretation = `Out of ${highPerformers.totalHighPerformers.toLocaleString()} employees rated 4 or 5 in performance, ${highPerformers.highPerformerExits.toLocaleString()} exited (${formatPct(highPerformers.highPerformerAttritionRate)} attrition, ${formatPct(highPerformers.shareOfAllExits)} of all exits), with "${topHpReason.reason}" as the most frequent recorded exit reason (${topHpReason.count} exits, ${formatPct(topHpReason.shareOfExits)}).`;
  } else {
    hpInterpretation = `Out of ${highPerformers.totalHighPerformers.toLocaleString()} employees rated 4 or 5 in performance, ${highPerformers.highPerformerExits.toLocaleString()} exited (${formatPct(highPerformers.highPerformerAttritionRate)} attrition, representing ${formatPct(highPerformers.shareOfAllExits)} of cohort exits).`;
  }

  // Overtime interpretation
  let overtimeInterpretation = '';
  if (totalExits === 0) {
    overtimeInterpretation = `Across ${totalHeadcount.toLocaleString()} employees in this filtered cohort, 0 exits occurred regardless of overtime status (0.00% attrition).`;
  } else if (overtimeYes.headcount > 0 && overtimeNo.headcount > 0) {
    overtimeInterpretation = `Employees assigned overtime recorded ${formatPct(overtimeYes.attritionRate)} attrition (${overtimeYes.exits}/${overtimeYes.headcount}), compared with ${formatPct(overtimeNo.attritionRate)} (${overtimeNo.exits}/${overtimeNo.headcount}) among employees without overtime.`;
  } else {
    const activeOt = overtimeYes.headcount > 0 ? overtimeYes : overtimeNo;
    overtimeInterpretation = `In this filtered view of ${activeOt.headcount.toLocaleString()} employees (${activeOt.label}), ${activeOt.exits.toLocaleString()} exited for an attrition rate of ${formatPct(activeOt.attritionRate)}.`;
  }
  const overtimeSpread = overtimeYes.attritionRate - overtimeNo.attritionRate;
  const overtimeRateLabel =
    overtimeYes.headcount > 0 && overtimeNo.headcount > 0
      ? `${overtimeSpread >= 0 ? '+' : ''}${formatNum(overtimeSpread)} pp spread`
      : formatPct((overtimeYes.headcount > 0 ? overtimeYes : overtimeNo).attritionRate);

  // Experience cards
  const jobSatDisplay = jobSatisfaction.ratings.map((r) => ({
    label: `Score ${r.rating}`,
    headcount: r.headcount,
    exits: r.exits,
    attritionRate: r.attritionRate,
  }));
  const wlbDisplay = workLifeBalance.ratings.map((r) => ({
    label: `Score ${r.rating}`,
    headcount: r.headcount,
    exits: r.exits,
    attritionRate: r.attritionRate,
  }));
  const mgrDisplay = managerRating.ratings.map((r) => ({
    label: `Score ${r.rating}`,
    headcount: r.headcount,
    exits: r.exits,
    attritionRate: r.attritionRate,
  }));

  const jobSatPeak = pickHighestAndLowest(jobSatisfaction.ratings).highest;
  const wlbPeak = pickHighestAndLowest(workLifeBalance.ratings).highest;
  const mgrPeak = pickHighestAndLowest(managerRating.ratings).highest;
  const tenurePeak = pickHighestAndLowest(tenure.byBracket).highest;
  const promoPeak = pickHighestAndLowest(promotion.byBracket).highest;
  const compPeak = pickHighestAndLowest(compensation.byBracket).highest;

  // Compensation interpretation
  let compInterpretation = '';
  if (totalExits === 0) {
    compInterpretation = `All ${totalHeadcount.toLocaleString()} filtered employees remained active across compensation bands (average CTC ₹${formatNum(compensation.stayersAvgCtc)}L, 0.00% attrition).`;
  } else if (compPeak) {
    compInterpretation = `Departing employees averaged ₹${formatNum(compensation.leaversAvgCtc)}L Annual CTC (median ₹${formatNum(compensation.leaversMedianCtc)}L) versus ₹${formatNum(compensation.stayersAvgCtc)}L (median ₹${formatNum(compensation.stayersMedianCtc)}L) for stayers, while the ${compPeak.label} band recorded ${formatPct(compPeak.attritionRate)} attrition (${compPeak.exits}/${compPeak.headcount}).`;
  } else {
    compInterpretation = `Departing employees averaged ₹${formatNum(compensation.leaversAvgCtc)}L Annual CTC compared with ₹${formatNum(compensation.stayersAvgCtc)}L for stayers.`;
  }

  return (
    <section aria-labelledby="workforce-signals-heading" className="space-y-6">
      {/* Section Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 px-1">
        <div>
          <p className="text-xs font-semibold text-cyan-300 tracking-wide">
            RetenSight · Retention Diagnostics
          </p>
          <h2
            id="workforce-signals-heading"
            className="mt-1 font-editorial text-2xl sm:text-3xl font-semibold text-white"
          >
            Workforce Signals
          </h2>
          <p className="mt-1 text-sm text-slate-300 max-w-2xl">
            Eight analytical signal views tracking workload, workplace experience, compensation,
            progression, and high-performer exits across the active cohort.
          </p>
        </div>
        <p className="text-xs font-medium text-slate-400 shrink-0">{CAUSATION_LABEL}</p>
      </div>

      {/* Special Visual Emphasis Spotlight Card: High-Performing Employees Who Exited */}
      <article className="bg-[#0C142B] border border-violet-500/40 rounded-2xl p-6 sm:p-7 text-slate-100 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-cyan-300 tracking-wide">
              Priority Signal · Performance Ratings 4 &amp; 5
            </p>
            <h3 className="mt-1 font-editorial text-xl sm:text-2xl font-semibold text-white">
              High-Performing Employees Who Exited
            </h3>
            <p className="mt-1 text-xs text-slate-300 tabular-nums">
              {highPerformers.highPerformerExits.toLocaleString()} exits out of{' '}
              {highPerformers.totalHighPerformers.toLocaleString()} high-performing employees
              ({formatPct(highPerformers.highPerformerAttritionRate)} attrition ·{' '}
              {formatPct(highPerformers.shareOfAllExits)} of all cohort exits)
            </p>
          </div>

          <div className="flex items-baseline gap-6 shrink-0">
            <div>
              <span className="text-[11px] text-slate-400">Rated 4–5 Exits</span>
              <p className="text-2xl sm:text-3xl font-semibold text-violet-300 tabular-figures">
                {highPerformers.highPerformerExits.toLocaleString()}
              </p>
            </div>
            <div>
              <span className="text-[11px] text-slate-400">HP Attrition Rate</span>
              <p className="text-2xl sm:text-3xl font-semibold text-cyan-300 tabular-figures">
                {formatPct(highPerformers.highPerformerAttritionRate)}
              </p>
            </div>
          </div>
        </div>

        {/* Hairline Metric Strip (no nested boxes) */}
        <div className="mt-5 py-4 border-y border-slate-800 grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <span className="text-xs text-slate-400">High Performers (4–5)</span>
            <p className="mt-1 text-lg font-semibold text-white tabular-figures">
              {highPerformers.totalHighPerformers.toLocaleString()}
            </p>
          </div>
          <div>
            <span className="text-xs text-slate-400">Exits (Vol / Invol)</span>
            <p className="mt-1 text-lg font-semibold text-white tabular-figures">
              {highPerformers.highPerformerExits.toLocaleString()}{' '}
              <span className="text-xs font-normal text-slate-400">
                ({highPerformers.voluntaryExits} vol · {highPerformers.involuntaryExits} invol)
              </span>
            </p>
          </div>
          <div>
            <span className="text-xs text-slate-400">Share of All Cohort Exits</span>
            <p className="mt-1 text-lg font-semibold text-cyan-300 tabular-figures">
              {formatPct(highPerformers.shareOfAllExits)}
            </p>
          </div>
          <div>
            <span className="text-xs text-slate-400">Most Frequent Exit Reason</span>
            <p className="mt-1 text-base font-semibold text-violet-300 truncate">
              {topHpReason ? topHpReason.reason : 'None recorded'}
            </p>
            {topHpReason && (
              <span className="text-[11px] text-slate-400 tabular-nums">
                {topHpReason.count} exits ({formatPct(topHpReason.shareOfExits)})
              </span>
            )}
          </div>
        </div>

        {/* Dual Visual Comparison: Performance Ratings 1-5 Bar Chart + Top Exit Reasons */}
        <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
              <p className="text-xs font-medium text-slate-300">
                Attrition Rate Across Performance Ratings (1–5)
              </p>
              <div className="flex items-center gap-4 text-[11px] text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#8B5CF6]" aria-hidden="true" />
                  High Performers (4–5)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#22D3EE]" aria-hidden="true" />
                  Ratings 1–3
                </span>
              </div>
            </div>
            <div className="relative h-48">
              <Bar data={hpChartData} options={hpChartOptions} />
            </div>
          </div>

          <div className="lg:col-span-5 lg:pl-6 lg:border-l lg:border-slate-800">
            <p className="text-xs font-medium text-slate-300 mb-3">
              Recorded Exit Reasons Among Rating 4–5 Leavers
            </p>
            {highPerformers.topReasons.length === 0 ? (
              <p className="text-xs text-slate-400 py-6">
                No recorded exit reasons for high performers in the active filter slice.
              </p>
            ) : (
              <div className="space-y-3">
                {highPerformers.topReasons.slice(0, 5).map((r, idx) => (
                  <div key={r.reason} className="space-y-1">
                    <div className="flex items-center justify-between gap-3 text-xs">
                      <span
                        className={`font-medium truncate ${
                          idx === 0 ? 'text-violet-200' : 'text-slate-200'
                        }`}
                      >
                        {r.reason}
                        {idx === 0 && (
                          <span className="ml-1.5 text-[11px] font-normal text-cyan-300">
                            (Most Frequent)
                          </span>
                        )}
                      </span>
                      <span className="tabular-figures text-slate-300 shrink-0">
                        {r.count} ({formatPct(r.shareOfExits)})
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          idx === 0 ? 'bg-violet-400' : 'bg-cyan-400/80'
                        }`}
                        style={{ width: `${Math.max(4, Math.min(100, r.shareOfExits))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <p className="text-xs sm:text-[13px] text-slate-200 leading-relaxed">
            {hpInterpretation}
          </p>
          <span className="text-[11px] font-medium text-slate-400 whitespace-nowrap shrink-0">
            {CAUSATION_LABEL}
          </span>
        </div>
      </article>

      {/* Remaining 7 Analytical Signal Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 1. Overtime and attrition */}
        <SignalCardShell
          title="Overtime and Attrition"
          countSummary={`OT Yes: ${overtimeYes.exits}/${overtimeYes.headcount} (${formatPct(overtimeYes.attritionRate)}) · OT No: ${overtimeNo.exits}/${overtimeNo.headcount} (${formatPct(overtimeNo.attritionRate)})`}
          rateSummary={overtimeRateLabel}
          rateAccent="violet"
          interpretation={overtimeInterpretation}
        >
          <div className="relative h-44">
            <Bar data={overtimeChartData} options={overtimeChartOptions} />
          </div>
        </SignalCardShell>

        {/* 2. Job satisfaction and attrition */}
        <SignalCardShell
          title="Job Satisfaction and Attrition"
          countSummary={`${totalExits.toLocaleString()} exits across ${totalHeadcount.toLocaleString()} employees · Leavers avg ${formatNum(jobSatisfaction.leaversAvg)}/5 vs Stayers ${formatNum(jobSatisfaction.stayersAvg)}/5`}
          rateSummary={
            jobSatPeak
              ? `Peak S${jobSatPeak.rating}: ${formatPct(jobSatPeak.attritionRate)}`
              : formatPct(analytics.overallAttritionRate)
          }
          rateAccent="violet"
          interpretation={buildExperienceInterpretation(
            'job satisfaction',
            jobSatisfaction,
            totalHeadcount,
            totalExits
          )}
        >
          <CompactRateBarChart items={jobSatDisplay} heightClass="h-44" />
        </SignalCardShell>

        {/* 3. Work-life balance and attrition */}
        <SignalCardShell
          title="Work-Life Balance and Attrition"
          countSummary={`${totalExits.toLocaleString()} exits across ${totalHeadcount.toLocaleString()} employees · Leavers avg ${formatNum(workLifeBalance.leaversAvg)}/5 vs Stayers ${formatNum(workLifeBalance.stayersAvg)}/5`}
          rateSummary={
            wlbPeak
              ? `Peak S${wlbPeak.rating}: ${formatPct(wlbPeak.attritionRate)}`
              : formatPct(analytics.overallAttritionRate)
          }
          rateAccent="cyan"
          interpretation={buildExperienceInterpretation(
            'work-life balance',
            workLifeBalance,
            totalHeadcount,
            totalExits
          )}
        >
          <CompactRateBarChart
            items={wlbDisplay}
            heightClass="h-44"
            accentColor={CHART_COLORS.cyanDark}
            hoverAccentColor="#0E7490"
          />
        </SignalCardShell>

        {/* 4. Manager rating and attrition */}
        <SignalCardShell
          title="Manager Rating and Attrition"
          countSummary={`${totalExits.toLocaleString()} exits across ${totalHeadcount.toLocaleString()} employees · Leavers avg ${formatNum(managerRating.leaversAvg)}/5 vs Stayers ${formatNum(managerRating.stayersAvg)}/5`}
          rateSummary={
            mgrPeak
              ? `Peak R${mgrPeak.rating}: ${formatPct(mgrPeak.attritionRate)}`
              : formatPct(analytics.overallAttritionRate)
          }
          rateAccent="violet"
          interpretation={buildExperienceInterpretation(
            'manager rating',
            managerRating,
            totalHeadcount,
            totalExits
          )}
        >
          <CompactRateBarChart items={mgrDisplay} heightClass="h-44" />
        </SignalCardShell>

        {/* 5. Tenure and attrition */}
        <SignalCardShell
          title="Tenure and Attrition"
          countSummary={`Leavers avg ${formatNum(tenure.leaversAvgYears)} yrs · Stayers avg ${formatNum(tenure.stayersAvgYears)} yrs (${totalExits}/${totalHeadcount} exits)`}
          rateSummary={
            tenurePeak
              ? `${tenurePeak.label}: ${formatPct(tenurePeak.attritionRate)}`
              : formatPct(analytics.overallAttritionRate)
          }
          rateAccent="violet"
          interpretation={buildBracketInterpretation(
            'tenure',
            tenure.byBracket,
            tenure.leaversAvgYears,
            tenure.stayersAvgYears,
            totalHeadcount,
            totalExits
          )}
        >
          <CompactRateBarChart items={tenure.byBracket} heightClass="h-44" />
        </SignalCardShell>

        {/* 6. Years since last promotion and attrition */}
        <SignalCardShell
          title="Years Since Last Promotion and Attrition"
          countSummary={`Leavers avg ${formatNum(promotion.leaversAvgYears)} yrs · Stayers avg ${formatNum(promotion.stayersAvgYears)} yrs (${totalExits}/${totalHeadcount} exits)`}
          rateSummary={
            promoPeak
              ? `${promoPeak.label}: ${formatPct(promoPeak.attritionRate)}`
              : formatPct(analytics.overallAttritionRate)
          }
          rateAccent="cyan"
          interpretation={buildBracketInterpretation(
            'promotion wait',
            promotion.byBracket,
            promotion.leaversAvgYears,
            promotion.stayersAvgYears,
            totalHeadcount,
            totalExits
          )}
        >
          <CompactRateBarChart
            items={promotion.byBracket}
            heightClass="h-44"
            accentColor={CHART_COLORS.cyanDark}
            hoverAccentColor="#0E7490"
          />
        </SignalCardShell>

        {/* 7. Annual compensation and attrition (Full-width dual view) */}
        <SignalCardShell
          className="lg:col-span-2"
          title="Annual Compensation and Attrition"
          countSummary={`Leavers avg ₹${formatNum(compensation.leaversAvgCtc)}L (median ₹${formatNum(compensation.leaversMedianCtc)}L) · Stayers avg ₹${formatNum(compensation.stayersAvgCtc)}L (median ₹${formatNum(compensation.stayersMedianCtc)}L) · ${totalExits.toLocaleString()}/${totalHeadcount.toLocaleString()} exits`}
          rateSummary={
            compPeak
              ? `Peak ${compPeak.label}: ${formatPct(compPeak.attritionRate)}`
              : formatPct(analytics.overallAttritionRate)
          }
          rateAccent="violet"
          interpretation={compInterpretation}
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5">
              <p className="text-xs font-medium text-slate-600 mb-2">
                Attrition Rate by Annual CTC Band
              </p>
              <CompactRateBarChart items={compensation.byBracket} heightClass="h-52" />
            </div>

            <div className="lg:col-span-7 lg:pl-6 lg:border-l lg:border-slate-200/80">
              <p className="text-xs font-medium text-slate-600 mb-1">
                Average Annual CTC (₹ Lakh) by Job Level: Leavers vs. Stayers
              </p>
              <div className="relative h-52">
                <Bar data={compLevelData} options={compLevelOptions} />
              </div>
            </div>
          </div>
        </SignalCardShell>
      </div>
    </section>
  );
};
