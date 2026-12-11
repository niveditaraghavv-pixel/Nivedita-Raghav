import { FilterState } from '../types/hr';
import { AnalyticsResult, formatNum, formatPct } from './analytics';

export interface HRRecommendation {
  id: string;
  priority: number;
  priorityLabel: string;
  title: string;
  whatToDo: string;
  whyRecommended: string;
  supportingFinding: string;
  measurableSuccessIndicator: string;
  monitoringPeriod: string;
}

export interface InsightHighlight {
  number: string;
  title: string;
  detail: string;
}

export interface HRStory {
  isEmpty: boolean;
  hasExits: boolean;
  scopeLabel: string;
  headlineFinding: string;
  context: {
    summary: string;
    bullets: string[];
  };
  insight: {
    summary: string;
    highlights: InsightHighlight[];
    patterns: { label: string; detail: string }[];
  };
  recommendations: HRRecommendation[];
}

export function describeFilterScope(filters: FilterState): string {
  const parts: string[] = [];
  if (filters.department !== 'All') parts.push(`Department: ${filters.department}`);
  if (filters.jobLevel !== 'All') parts.push(`Job Level: ${filters.jobLevel}`);
  if (filters.location !== 'All') parts.push(`Location: ${filters.location}`);
  if (filters.overtime !== 'All') parts.push(`Overtime: ${filters.overtime}`);
  if (filters.attrition !== 'All') {
    parts.push(`Attrition: ${filters.attrition === 'Yes' ? 'Exited' : 'Active'}`);
  }
  return parts.length > 0
    ? parts.join(' · ')
    : 'Full Organisation (All Departments, Levels, Locations, Overtime & Status)';
}

export function generateHRStory(
  analytics: AnalyticsResult,
  filters: FilterState,
  reportingPeriod: string
): HRStory {
  const scopeLabel = describeFilterScope(filters);

  if (analytics.totalHeadcount === 0) {
    return {
      isEmpty: true,
      hasExits: false,
      scopeLabel,
      headlineFinding: 'No employee records match the currently selected filter combination.',
      context: {
        summary: `Under the active filter selection (${scopeLabel}), there are 0 employee records available for analysis.`,
        bullets: [
          'Total Headcount in view: 0 employees.',
          'Reset one or more active filters to restore workforce visibility and regenerate retention insights.',
        ],
      },
      insight: {
        summary: 'Insufficient records in the filtered slice to observe attrition patterns.',
        highlights: [],
        patterns: [],
      },
      recommendations: [],
    };
  }

  const {
    totalHeadcount,
    totalExits,
    overallAttritionRate,
    voluntaryExits,
    involuntaryExits,
    voluntaryShare,
    avgTenureLeavers,
    highestAttritionDept,
    highestAttritionLevel,
    overtimeYes,
    overtimeNo,
    jobSatisfaction,
    workLifeBalance,
    managerRating,
    highPerformers,
    exitReasons,
    compensation,
    tenure,
    promotion,
  } = analytics;

  if (totalExits === 0) {
    const zeroHighlights: InsightHighlight[] = [
      {
        number: '01',
        title: 'Complete Cohort Retention',
        detail: `All ${totalHeadcount.toLocaleString()} employees in ${scopeLabel} remained active (0.00% attrition) across the observed period.`,
      },
      {
        number: '02',
        title: 'Workload & Satisfaction Baseline',
        detail: `Overtime-assigned staff (${overtimeYes.headcount.toLocaleString()}) and non-overtime staff (${overtimeNo.headcount.toLocaleString()}) both recorded 0 exits, with average Job Satisfaction at ${formatNum(jobSatisfaction.stayersAvg)}/5 and Work-Life Balance at ${formatNum(workLifeBalance.stayersAvg)}/5.`,
      },
      {
        number: '03',
        title: 'High-Performer Stability',
        detail: `All ${highPerformers.totalHighPerformers.toLocaleString()} employees rated 4 or 5 in performance remained retained during this window.`,
      },
    ];

    return {
      isEmpty: false,
      hasExits: false,
      scopeLabel,
      headlineFinding: `Zero employee exits recorded across all ${totalHeadcount.toLocaleString()} employees in the selected view (${scopeLabel}).`,
      context: {
        summary: `During the reporting period (${reportingPeriod}), the selected workforce segment of ${totalHeadcount.toLocaleString()} employees recorded 0 exits (0.00% attrition rate), representing 100.00% workforce retention.`,
        bullets: [
          `Active Headcount: ${totalHeadcount.toLocaleString()} employees`,
          'Total Exits: 0 (0 Voluntary · 0 Involuntary)',
          `High Performers (Rating 4–5): ${highPerformers.totalHighPerformers.toLocaleString()} retained at 0.00% attrition`,
        ],
      },
      insight: {
        summary:
          'No separation events appeared within this filtered segment, indicating stable short-term retention across the observed reporting window.',
        highlights: zeroHighlights,
        patterns: [
          {
            label: 'Overtime Workload Exposure',
            detail: `${overtimeYes.headcount.toLocaleString()} employees worked overtime (0.00% attrition) compared to ${overtimeNo.headcount.toLocaleString()} without overtime (0.00% attrition).`,
          },
          {
            label: 'Employee Experience Baseline',
            detail: `Stayers in this segment recorded an average Job Satisfaction of ${formatNum(jobSatisfaction.stayersAvg)}/5, Work-Life Balance of ${formatNum(workLifeBalance.stayersAvg)}/5, and Manager Rating of ${formatNum(managerRating.stayersAvg)}/5.`,
          },
        ],
      },
      recommendations: [
        {
          id: 'rec-preserve-stability',
          priority: 1,
          priorityLabel: 'Priority 1',
          title: 'Document Retention Practices in Zero-Attrition Teams',
          whatToDo:
            'Conduct structured manager and team retrospectives within this segment to document workload distribution, recognition, and scheduling norms.',
          whyRecommended:
            'Sustained 100.00% retention in this cohort may warrant investigation as an internal benchmark for higher-attrition units.',
          supportingFinding: `0 exits across ${totalHeadcount.toLocaleString()} employees (0.00% attrition rate) in ${scopeLabel}.`,
          measurableSuccessIndicator:
            'Sustain quarterly voluntary attrition below 5.00% while maintaining Job Satisfaction above 3.80/5.',
          monitoringPeriod: '6 months (2 quarterly review cycles)',
        },
        {
          id: 'rec-maintain-progression',
          priority: 2,
          priorityLabel: 'Priority 2',
          title: 'Maintain Transparent Internal Career Mobility Check-Ins',
          whatToDo:
            'Continue biannual career development conversations and role-readiness reviews, especially for employees approaching 2+ years without a promotion.',
          whyRecommended:
            'Proactive progression clarity is associated with stronger multi-year retention before stagnation risks emerge.',
          supportingFinding: `Stayers in view average ${formatNum(promotion.stayersAvgYears)} years since last promotion with ${highPerformers.totalHighPerformers.toLocaleString()} high performers retained.`,
          measurableSuccessIndicator:
            'Achieve >= 90% career-check-in completion and track annual internal promotion/lateral mobility rate.',
          monitoringPeriod: '6 months (mid-year talent review)',
        },
        {
          id: 'rec-workload-guardrails',
          priority: 3,
          priorityLabel: 'Priority 3',
          title: 'Monitor Overtime Hours as an Early Retention Signal',
          whatToDo:
            'Keep monthly tracking on overtime hours and Work-Life Balance pulse ratings to detect workload spikes early.',
          whyRecommended:
            'Monitoring workload balance early helps identify burnout risks before voluntary attrition increases.',
          supportingFinding: `${overtimeYes.headcount.toLocaleString()} employees in this slice worked overtime alongside an average Work-Life Balance score of ${formatNum(workLifeBalance.stayersAvg)}/5.`,
          measurableSuccessIndicator:
            'Keep recurring overtime incidence stable and maintain Work-Life Balance scores at or above current baseline.',
          monitoringPeriod: 'Quarterly pulse monitoring',
        },
      ],
    };
  }

  const topReason = exitReasons[0];
  const secondReason = exitReasons[1];
  const otSpread = overtimeYes.attritionRate - overtimeNo.attritionRate;
  const hasBothOtGroups = overtimeYes.headcount > 0 && overtimeNo.headcount > 0;

  // Headline finding (careful observational wording)
  const headlineParts: string[] = [];
  headlineParts.push(
    `${formatPct(overallAttritionRate)} attrition (${totalExits.toLocaleString()} of ${totalHeadcount.toLocaleString()} employees)`
  );
  if (voluntaryShare >= 65) {
    headlineParts.push(`concentrated largely in voluntary exits (${formatPct(voluntaryShare)})`);
  }
  if (hasBothOtGroups && otSpread >= 5) {
    headlineParts.push(
      `with overtime-assigned staff appearing higher at ${formatPct(overtimeYes.attritionRate)} versus ${formatPct(overtimeNo.attritionRate)} without overtime`
    );
  } else if (highestAttritionDept && analytics.departmentStats.length > 1) {
    headlineParts.push(
      `with ${highestAttritionDept.label} appearing highest at ${formatPct(highestAttritionDept.attritionRate)}`
    );
  } else if (topReason) {
    headlineParts.push(`most frequently accompanied by "${topReason.reason}"`);
  }
  const headlineFinding = `Workforce snapshot records ${headlineParts.join(', ')}.`;

  // 1. CONTEXT
  const contextSummary = `For the reporting window (${reportingPeriod}) within ${scopeLabel}, the organisation recorded ${totalExits.toLocaleString()} total exits out of ${totalHeadcount.toLocaleString()} employees, resulting in an overall attrition rate of ${formatPct(overallAttritionRate)}. Voluntary separations accounted for ${voluntaryExits.toLocaleString()} exits (${formatPct(voluntaryShare)} of total exits), while involuntary separations accounted for ${involuntaryExits.toLocaleString()} exits (${formatPct(analytics.involuntaryShare)}). Departing employees had an average tenure of ${formatNum(avgTenureLeavers)} years compared to ${formatNum(analytics.avgTenureStayers)} years among retained staff.`;

  const contextBullets = [
    `Headcount & Retention: ${totalHeadcount.toLocaleString()} total employees · ${analytics.totalStayed.toLocaleString()} retained · ${totalExits.toLocaleString()} exited (${formatPct(overallAttritionRate)} attrition rate)`,
    `Exit Composition: ${voluntaryExits.toLocaleString()} Voluntary (${formatPct(voluntaryShare)}) · ${involuntaryExits.toLocaleString()} Involuntary (${formatPct(analytics.involuntaryShare)})`,
    `Average Tenure of Leavers: ${formatNum(avgTenureLeavers)} years (Stayers average: ${formatNum(analytics.avgTenureStayers)} years)`,
  ];

  // Shared sub-metrics for Insights & Recommendations
  const lowSatGroup = jobSatisfaction.ratings.filter((r) => r.rating <= 2);
  const lowSatHeadcount = lowSatGroup.reduce((s, r) => s + r.headcount, 0);
  const lowSatExits = lowSatGroup.reduce((s, r) => s + r.exits, 0);
  const lowSatRate = lowSatHeadcount > 0 ? (lowSatExits / lowSatHeadcount) * 100 : 0;

  const lowMgrGroup = managerRating.ratings.filter((r) => r.rating <= 2);
  const lowMgrHeadcount = lowMgrGroup.reduce((s, r) => s + r.headcount, 0);
  const lowMgrExits = lowMgrGroup.reduce((s, r) => s + r.exits, 0);
  const lowMgrRate = lowMgrHeadcount > 0 ? (lowMgrExits / lowMgrHeadcount) * 100 : 0;

  const hpTopReason = highPerformers.topReasons[0];

  // 2. INSIGHT — Three Numbered Insight Highlights
  const highlights: InsightHighlight[] = [];

  if (highestAttritionDept && analytics.departmentStats.length > 1) {
    const lowestDept = analytics.departmentStats[analytics.departmentStats.length - 1];
    highlights.push({
      number: '01',
      title: `${highestAttritionDept.label} Appears Highest in Departmental Attrition`,
      detail: `${highestAttritionDept.label} recorded ${formatPct(highestAttritionDept.attritionRate)} attrition (${highestAttritionDept.exits} of ${highestAttritionDept.headcount} employees)—${formatNum(highestAttritionDept.attritionRate - lowestDept.attritionRate)} percentage points above ${lowestDept.label} (${formatPct(lowestDept.attritionRate)}), which may warrant investigation into unit-level retention conditions.`,
    });
  } else if (highestAttritionLevel && analytics.jobLevelStats.length > 1) {
    highlights.push({
      number: '01',
      title: `${highestAttritionLevel.label} Shows Highest Tier Concentration`,
      detail: `Within the active cohort, ${highestAttritionLevel.label} recorded ${formatPct(highestAttritionLevel.attritionRate)} attrition (${highestAttritionLevel.exits}/${highestAttritionLevel.headcount}) alongside ${formatPct(voluntaryShare)} voluntary separations.`,
    });
  } else {
    highlights.push({
      number: '01',
      title: `Voluntary Exits Account for ${formatPct(voluntaryShare)} of Separations`,
      detail: `Out of ${totalExits.toLocaleString()} total exits in ${scopeLabel}, ${voluntaryExits.toLocaleString()} were voluntary (${formatPct(voluntaryShare)}) and ${involuntaryExits.toLocaleString()} were involuntary (${formatPct(analytics.involuntaryShare)}).`,
    });
  }

  if (hasBothOtGroups && Math.abs(otSpread) >= 3) {
    highlights.push({
      number: '02',
      title: 'Overtime Is Associated With Higher Observed Attrition',
      detail: `Employees working overtime recorded ${formatPct(overtimeYes.attritionRate)} attrition (${overtimeYes.exits}/${overtimeYes.headcount}), which appears ${formatNum(Math.abs(otSpread))} percentage points ${otSpread >= 0 ? 'higher' : 'lower'} than non-overtime staff at ${formatPct(overtimeNo.attritionRate)} (${overtimeNo.exits}/${overtimeNo.headcount}).`,
    });
  } else {
    highlights.push({
      number: '02',
      title: 'Satisfaction and Manager Scores Diverge Between Leavers and Stayers',
      detail: `Low job satisfaction (ratings 1–2) is associated with ${formatPct(lowSatRate)} attrition (${lowSatExits}/${lowSatHeadcount}), while low manager ratings (1–2) appear alongside ${formatPct(lowMgrRate)} attrition (${lowMgrExits}/${lowMgrHeadcount}).`,
    });
  }

  highlights.push({
    number: '03',
    title: 'High-Performer Departures & Primary Exit Themes',
    detail: `${highPerformers.highPerformerExits.toLocaleString()} of ${highPerformers.totalHighPerformers.toLocaleString()} high-performing employees (ratings 4–5) exited (${formatPct(highPerformers.highPerformerAttritionRate)} attrition; ${formatPct(highPerformers.shareOfAllExits)} of cohort exits)${hpTopReason ? `, with "${hpTopReason.reason}" most frequently recorded among them (${hpTopReason.count} exits)` : topReason ? `, while "${topReason.reason}" leads overall exits (${topReason.count})` : ''}.`,
  });

  // Detailed supporting pattern lines
  const patterns: { label: string; detail: string }[] = [];

  if (highestAttritionDept) {
    const deptComparison =
      analytics.departmentStats.length > 1
        ? ` compared to ${analytics.departmentStats[analytics.departmentStats.length - 1].label} at ${formatPct(analytics.departmentStats[analytics.departmentStats.length - 1].attritionRate)}`
        : '';
    patterns.push({
      label: 'Department Concentration',
      detail: `${highestAttritionDept.label} appears highest at ${formatPct(highestAttritionDept.attritionRate)} (${highestAttritionDept.exits} exits out of ${highestAttritionDept.headcount} employees)${deptComparison}.`,
    });
  }

  if (highestAttritionLevel) {
    patterns.push({
      label: 'Job-Level Pattern',
      detail: `${highestAttritionLevel.label} shows the highest observed attrition among job tiers at ${formatPct(highestAttritionLevel.attritionRate)} (${highestAttritionLevel.exits} of ${highestAttritionLevel.headcount} employees).`,
    });
  }

  if (hasBothOtGroups) {
    patterns.push({
      label: 'Overtime Association',
      detail: `Overtime assignment is associated with an attrition rate of ${formatPct(overtimeYes.attritionRate)} (${overtimeYes.exits}/${overtimeYes.headcount}), appearing ${formatNum(Math.abs(otSpread))} percentage points ${otSpread >= 0 ? 'higher' : 'lower'} than non-overtime staff at ${formatPct(overtimeNo.attritionRate)} (${overtimeNo.exits}/${overtimeNo.headcount}).`,
    });
  } else if (overtimeYes.headcount > 0 || overtimeNo.headcount > 0) {
    const activeOt = overtimeYes.headcount > 0 ? overtimeYes : overtimeNo;
    patterns.push({
      label: 'Overtime Scope',
      detail: `All ${activeOt.headcount.toLocaleString()} employees in this filtered selection fall under ${activeOt.label}, showing ${formatPct(activeOt.attritionRate)} attrition (${activeOt.exits} exits).`,
    });
  }

  patterns.push({
    label: 'Employee Experience & Manager Support',
    detail: `Leavers averaged ${formatNum(jobSatisfaction.leaversAvg)}/5 in Job Satisfaction (vs ${formatNum(jobSatisfaction.stayersAvg)}/5 for stayers), ${formatNum(workLifeBalance.leaversAvg)}/5 in Work-Life Balance (vs ${formatNum(workLifeBalance.stayersAvg)}/5), and ${formatNum(managerRating.leaversAvg)}/5 in Manager Rating (vs ${formatNum(managerRating.stayersAvg)}/5).`,
  });

  if (topReason) {
    patterns.push({
      label: 'Primary Recorded Exit Reasons',
      detail: `"${topReason.reason}" is the most frequently recorded exit reason (${topReason.count} exits, ${formatPct(topReason.shareOfExits)} of exits)${secondReason ? `, followed by "${secondReason.reason}" (${secondReason.count} exits, ${formatPct(secondReason.shareOfExits)})` : ''}.`,
    });
  }

  const insightSummary = `Observed patterns suggest attrition is ${voluntaryShare >= 70 ? 'concentrated primarily in voluntary departures' : 'shaped by both voluntary and involuntary movements'} (${formatPct(voluntaryShare)} voluntary) and is associated with distinct workplace signals rather than uniform random turnover${highestAttritionDept ? `—notably appearing higher in ${highestAttritionDept.label} (${formatPct(highestAttritionDept.attritionRate)})` : ''}, overtime exposure, and satisfaction variance.`;

  // 3. ACTION — Three Prioritized HR Recommendations with Measurable Success Indicators
  // (No discrimination by gender or age; strictly observational & pattern-grounded)
  const rawRecs: Omit<HRRecommendation, 'priority' | 'priorityLabel'>[] = [];

  const wlbReason = exitReasons.find((r) => r.reason.toLowerCase().includes('work-life'));
  if (
    (hasBothOtGroups && otSpread > 3) ||
    (wlbReason && wlbReason.shareOfExits >= 12) ||
    overtimeYes.attritionRate > overallAttritionRate
  ) {
    rawRecs.push({
      id: 'rec-overtime-workload',
      title: 'Audit Overtime Scheduling and Rebalance Workload Capacity',
      whatToDo: `Review shift planning, peak-demand staffing, and overtime allocation${highestAttritionDept ? ` beginning with ${highestAttritionDept.label}` : ''}, introducing workload caps, cross-trained coverage buffers, and structured recovery time.`,
      whyRecommended:
        'Recurring overtime exposure is associated with higher attrition and lower Work-Life Balance scores, which may warrant investigation into staffing capacity.',
      supportingFinding: hasBothOtGroups
        ? `Overtime-assigned staff recorded ${formatPct(overtimeYes.attritionRate)} attrition (${overtimeYes.exits}/${overtimeYes.headcount}) versus ${formatPct(overtimeNo.attritionRate)} (${overtimeNo.exits}/${overtimeNo.headcount}) without overtime${wlbReason ? `; "Work-life balance" accounts for ${wlbReason.count} exits (${formatPct(wlbReason.shareOfExits)})` : ''}.`
        : `Overtime cohort recorded ${formatPct(overtimeYes.attritionRate)} attrition (${overtimeYes.exits}/${overtimeYes.headcount})${wlbReason ? ` alongside ${wlbReason.count} Work-life balance exits` : ''}.`,
      measurableSuccessIndicator: `Reduce quarterly attrition rate among overtime-assigned roles by 4–6 percentage points and raise average Work-Life Balance scores toward >= ${formatNum(Math.min(4.2, workLifeBalance.stayersAvg + 0.3))}/5.`,
      monitoringPeriod: '90-day pilot with 6-month attrition checkpoint',
    });
  }

  const payReason = exitReasons.find((r) => r.reason.toLowerCase().includes('better pay'));
  const growthReason = exitReasons.find((r) => r.reason.toLowerCase().includes('career growth'));
  const compDelta = compensation.stayersAvgCtc - compensation.leaversAvgCtc;
  if (payReason || growthReason || compDelta > 0 || highPerformers.highPerformerExits > 0) {
    const targetLevelText = highestAttritionLevel
      ? `prioritising the ${highestAttritionLevel.label} tier (${formatPct(highestAttritionLevel.attritionRate)} attrition)`
      : 'across high-turnover role tiers';
    rawRecs.push({
      id: 'rec-comp-career',
      title: 'Align Pay Benchmarks and Clarify Internal Promotion Pathways',
      whatToDo: `Conduct market compensation benchmarking within equal job tiers and publish transparent 12-to-18 month promotion and skill-progression criteria ${targetLevelText}, paired with career-pathing reviews for high performers (ratings 4–5).`,
      whyRecommended:
        'Pay variance and progression wait times appear higher among departing cohorts and align with frequently cited voluntary exit themes, which may warrant investigation into internal career velocity.',
      supportingFinding: `${payReason ? `"Better pay" (${payReason.count} exits, ${formatPct(payReason.shareOfExits)})` : 'Compensation variance'}${growthReason ? ` and "Career growth" (${growthReason.count} exits, ${formatPct(growthReason.shareOfExits)})` : ''} feature prominently; leavers averaged ₹${formatNum(compensation.leaversAvgCtc)}L CTC vs ₹${formatNum(compensation.stayersAvgCtc)}L for stayers, and ${highPerformers.highPerformerExits} rated high performers exited (${formatPct(highPerformers.highPerformerAttritionRate)} rate).`,
      measurableSuccessIndicator:
        'Increase annual internal promotion/mobility rate by >= 15%, reduce high-performer (4–5) attrition rate by >= 5 percentage points, and track post-review retention.',
      monitoringPeriod: '6 months (aligned to appraisal and pay cycle)',
    });
  }

  const mgrReason = exitReasons.find((r) => r.reason.toLowerCase().includes('manager'));
  const earlyTenureGroup = tenure.byBracket.find(
    (b) => b.label === '< 1 yr' || b.label === '1 – 3 yrs'
  );
  rawRecs.push({
    id: 'rec-manager-onboarding',
    title: 'Strengthen Manager Coaching and Early-Tenure Stay Interviews',
    whatToDo: `Provide targeted people-leadership coaching for teams showing Manager Ratings of 1–2 and institute structured 90-day, 6-month, and 18-month stay interviews${highestAttritionDept ? ` in ${highestAttritionDept.label}` : ''} to surface role friction early.`,
    whyRecommended:
      'Lower manager effectiveness and satisfaction ratings appear alongside elevated exit rates in early-to-mid tenure cohorts, suggesting manager support may warrant investigation.',
    supportingFinding: `Employees with Manager Ratings of 1–2 recorded ${formatPct(lowMgrRate)} attrition (${lowMgrExits}/${lowMgrHeadcount})${mgrReason ? ` and "Manager relationship" accounted for ${mgrReason.count} exits (${formatPct(mgrReason.shareOfExits)})` : ''}; leavers averaged ${formatNum(avgTenureLeavers)} years tenure${earlyTenureGroup ? ` (${earlyTenureGroup.label} bracket shows ${formatPct(earlyTenureGroup.attritionRate)} attrition)` : ''}.`,
    measurableSuccessIndicator:
      'Raise cohort Job Satisfaction and Manager Rating averages by >= 0.30 points on a 5-point scale and reduce early-tenure attrition by >= 4 percentage points.',
    monitoringPeriod: '6 months (bi-monthly pulse checks & quarterly review)',
  });

  if (rawRecs.length < 3) {
    const highestTenureBracket = [...tenure.byBracket].sort(
      (a, b) => b.attritionRate - a.attritionRate
    )[0];
    rawRecs.push({
      id: 'rec-high-performer-stay',
      title: 'Establish Proactive High-Performer Retention Check-Ins',
      whatToDo:
        'Introduce biannual career-aspiration and recognition check-ins for employees rated 4 or 5, pairing them with stretch assignments and cross-functional sponsorship.',
      whyRecommended:
        'High-performer separations represent disproportionate capability loss and may warrant investigation into recognition and role growth.',
      supportingFinding: `${highPerformers.highPerformerExits} of ${highPerformers.totalHighPerformers} high performers exited (${formatPct(highPerformers.highPerformerAttritionRate)}), representing ${formatPct(highPerformers.shareOfAllExits)} of cohort exits${highestTenureBracket ? `; peak tenure attrition appears in ${highestTenureBracket.label} (${formatPct(highestTenureBracket.attritionRate)})` : ''}.`,
      measurableSuccessIndicator:
        'Lower high-performer attrition rate by >= 5 percentage points and lift Job Satisfaction among rated 4–5 staff by >= 0.25 points.',
      monitoringPeriod: '6 months (two quarterly talent reviews)',
    });
  }

  if (rawRecs.length < 3) {
    const highestPromoBracket = [...promotion.byBracket].sort(
      (a, b) => b.attritionRate - a.attritionRate
    )[0];
    rawRecs.push({
      id: 'rec-experience-satisfaction',
      title: 'Address Workplace Satisfaction and Career Progression Velocity',
      whatToDo: `Run confidential pulse diagnostics${highestAttritionDept ? ` within ${highestAttritionDept.label}` : ''} focusing on role clarity, recognition, and internal mobility timelines for employees waiting ${formatNum(promotion.leaversAvgYears)}+ years since promotion.`,
      whyRecommended:
        'Lower average Job Satisfaction and longer promotion intervals appear associated with elevated voluntary exits and may warrant investigation.',
      supportingFinding: `Leavers averaged ${formatNum(jobSatisfaction.leaversAvg)}/5 Job Satisfaction (vs ${formatNum(jobSatisfaction.stayersAvg)}/5 for stayers)${highestPromoBracket ? ` and ${highestPromoBracket.label} since last promotion showed ${formatPct(highestPromoBracket.attritionRate)} attrition` : ''}.`,
      measurableSuccessIndicator:
        'Increase cohort Job Satisfaction average by >= 0.25 points and raise annual internal promotion or role-mobility rate by >= 10%.',
      monitoringPeriod: '6 months (quarterly pulse & mobility audit)',
    });
  }

  const recommendations: HRRecommendation[] = rawRecs.slice(0, 3).map((rec, idx) => ({
    ...rec,
    priority: idx + 1,
    priorityLabel: `Priority ${idx + 1}`,
  }));

  return {
    isEmpty: false,
    hasExits: true,
    scopeLabel,
    headlineFinding,
    context: {
      summary: contextSummary,
      bullets: contextBullets,
    },
    insight: {
      summary: insightSummary,
      highlights,
      patterns,
    },
    recommendations,
  };
}
