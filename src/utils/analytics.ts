import { EmployeeRecord, FilterState } from '../types/hr';

export interface GroupAttritionStat {
  label: string;
  headcount: number;
  exits: number;
  stayed: number;
  voluntaryExits: number;
  involuntaryExits: number;
  attritionRate: number;
  isHighest?: boolean;
}

export interface MonthlyExitStat {
  monthKey: string; // YYYY-MM
  label: string; // Apr 2025
  total: number;
  voluntary: number;
  involuntary: number;
}

export interface ExitReasonStat {
  reason: string;
  count: number;
  shareOfExits: number;
}

export interface RatingMetricStat {
  rating: number;
  label: string;
  headcount: number;
  exits: number;
  attritionRate: number;
}

export interface ExperienceComparison {
  metric: string;
  leaversAvg: number;
  stayersAvg: number;
  delta: number;
  ratings: RatingMetricStat[];
}

export interface HighPerformerSummary {
  totalHighPerformers: number;
  highPerformerExits: number;
  highPerformerAttritionRate: number;
  shareOfAllExits: number;
  voluntaryExits: number;
  involuntaryExits: number;
  topReasons: ExitReasonStat[];
}

export interface CompensationLevelStat {
  jobLevel: string;
  leaversAvgCtc: number;
  stayersAvgCtc: number;
  leaversMedianCtc: number;
  stayersMedianCtc: number;
  leaversCount: number;
  stayersCount: number;
}

export interface CompensationSummary {
  leaversAvgCtc: number;
  stayersAvgCtc: number;
  leaversMedianCtc: number;
  stayersMedianCtc: number;
  byJobLevel: CompensationLevelStat[];
  byBracket: GroupAttritionStat[];
}

export interface PromotionSummary {
  leaversAvgYears: number;
  stayersAvgYears: number;
  byBracket: GroupAttritionStat[];
}

export interface TenureSummary {
  leaversAvgYears: number;
  stayersAvgYears: number;
  byBracket: GroupAttritionStat[];
}

export interface AnalyticsResult {
  totalHeadcount: number;
  totalExits: number;
  totalStayed: number;
  overallAttritionRate: number;
  voluntaryExits: number;
  involuntaryExits: number;
  voluntaryShare: number;
  involuntaryShare: number;
  avgTenureLeavers: number;
  avgTenureStayers: number;
  departmentStats: GroupAttritionStat[];
  highestAttritionDept: GroupAttritionStat | null;
  jobLevelStats: GroupAttritionStat[];
  highestAttritionLevel: GroupAttritionStat | null;
  locationStats: GroupAttritionStat[];
  workModeStats: GroupAttritionStat[];
  overtimeYes: GroupAttritionStat;
  overtimeNo: GroupAttritionStat;
  monthlyExits: MonthlyExitStat[];
  exitReasons: ExitReasonStat[];
  highPerformers: HighPerformerSummary;
  compensation: CompensationSummary;
  promotion: PromotionSummary;
  tenure: TenureSummary;
  performanceStats: RatingMetricStat[];
  jobSatisfaction: ExperienceComparison;
  workLifeBalance: ExperienceComparison;
  managerRating: ExperienceComparison;
}

const JOB_LEVEL_ORDER: Record<string, number> = {
  'L1 Entry': 1,
  'L2 Executive': 2,
  'L3 Manager': 3,
  'L4 Senior Manager': 4,
};

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatPct(val: number): string {
  return `${val.toFixed(2)}%`;
}

export function formatNum(val: number, decimals = 2): string {
  return val.toFixed(decimals);
}

export function filterRecords(records: EmployeeRecord[], filters: FilterState): EmployeeRecord[] {
  return records.filter((r) => {
    if (filters.department !== 'All' && r.Department !== filters.department) return false;
    if (filters.jobLevel !== 'All' && r.Job_Level !== filters.jobLevel) return false;
    if (filters.location !== 'All' && r.Location !== filters.location) return false;
    if (filters.overtime !== 'All' && r.Overtime !== filters.overtime) return false;
    if (filters.attrition !== 'All' && r.Attrition !== filters.attrition) return false;
    return true;
  });
}

export function getFilterOptions(records: EmployeeRecord[]) {
  const departments = Array.from(new Set(records.map((r) => r.Department).filter(Boolean))).sort();
  const jobLevels = Array.from(new Set(records.map((r) => r.Job_Level).filter(Boolean))).sort(
    (a, b) => (JOB_LEVEL_ORDER[a] ?? 99) - (JOB_LEVEL_ORDER[b] ?? 99) || a.localeCompare(b)
  );
  const locations = Array.from(new Set(records.map((r) => r.Location).filter(Boolean))).sort();
  return {
    departments,
    jobLevels,
    locations,
    overtimeOptions: ['Yes', 'No'] as const,
    attritionOptions: ['Yes', 'No'] as const,
  };
}

function calcMedian(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function calcMean(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((acc, v) => acc + v, 0) / values.length;
}

function computeGroupStats(
  records: EmployeeRecord[],
  keyExtractor: (r: EmployeeRecord) => string,
  sortMode: 'rateDesc' | 'order' | 'preserve' = 'rateDesc',
  customOrder?: string[]
): GroupAttritionStat[] {
  const map = new Map<string, EmployeeRecord[]>();
  for (const r of records) {
    const key = keyExtractor(r) || 'Unknown';
    const arr = map.get(key);
    if (arr) arr.push(r);
    else map.set(key, [r]);
  }

  const list: GroupAttritionStat[] = [];
  for (const [label, items] of map.entries()) {
    const headcount = items.length;
    const exits = items.filter((r) => r.Attrition === 'Yes');
    const exitCount = exits.length;
    const voluntaryExits = exits.filter((r) => r.Exit_Type === 'Voluntary').length;
    const involuntaryExits = exits.filter((r) => r.Exit_Type === 'Involuntary').length;
    const attritionRate = headcount > 0 ? (exitCount / headcount) * 100 : 0;
    list.push({
      label,
      headcount,
      exits: exitCount,
      stayed: headcount - exitCount,
      voluntaryExits,
      involuntaryExits,
      attritionRate,
    });
  }

  if (sortMode === 'rateDesc') {
    list.sort((a, b) => b.attritionRate - a.attritionRate || b.exits - a.exits);
  } else if (sortMode === 'order' && customOrder) {
    list.sort((a, b) => {
      const ia = customOrder.indexOf(a.label);
      const ib = customOrder.indexOf(b.label);
      return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
    });
  }

  if (list.length > 0) {
    const maxRate = Math.max(...list.map((d) => d.attritionRate));
    if (maxRate > 0) {
      list.forEach((item) => {
        if (Math.abs(item.attritionRate - maxRate) < 1e-9) {
          item.isHighest = true;
        }
      });
    }
  }

  return list;
}

function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m || m < 1 || m > 12) return monthKey;
  return `${MONTH_NAMES[m - 1]} ${y}`;
}

function buildMonthlyExits(allRecords: EmployeeRecord[], filteredExits: EmployeeRecord[]): MonthlyExitStat[] {
  // Derive reporting month span from the full dataset's exit dates (fallback Apr 2025 - Mar 2026)
  const allDates = allRecords
    .map((r) => r.Exit_Date?.trim())
    .filter((d) => Boolean(d) && /^\d{4}-\d{2}/.test(d))
    .sort();

  let startKey = '2025-04';
  let endKey = '2026-03';
  if (allDates.length > 0) {
    const first = allDates[0].slice(0, 7);
    const last = allDates[allDates.length - 1].slice(0, 7);
    startKey = first;
    endKey = last;
  }

  const monthKeys: string[] = [];
  let [curY, curM] = startKey.split('-').map(Number);
  const [endY, endM] = endKey.split('-').map(Number);
  let safety = 0;
  while ((curY < endY || (curY === endY && curM <= endM)) && safety < 60) {
    monthKeys.push(`${curY}-${String(curM).padStart(2, '0')}`);
    curM++;
    if (curM > 12) {
      curM = 1;
      curY++;
    }
    safety++;
  }

  const counts = new Map<string, { total: number; voluntary: number; involuntary: number }>();
  for (const key of monthKeys) {
    counts.set(key, { total: 0, voluntary: 0, involuntary: 0 });
  }

  for (const r of filteredExits) {
    if (!r.Exit_Date || !/^\d{4}-\d{2}/.test(r.Exit_Date)) continue;
    const key = r.Exit_Date.slice(0, 7);
    const bucket = counts.get(key) ?? { total: 0, voluntary: 0, involuntary: 0 };
    bucket.total++;
    if (r.Exit_Type === 'Voluntary') bucket.voluntary++;
    else if (r.Exit_Type === 'Involuntary') bucket.involuntary++;
    counts.set(key, bucket);
  }

  const orderedKeys = Array.from(counts.keys()).sort();
  return orderedKeys.map((key) => {
    const item = counts.get(key)!;
    return {
      monthKey: key,
      label: formatMonthLabel(key),
      total: item.total,
      voluntary: item.voluntary,
      involuntary: item.involuntary,
    };
  });
}

function buildExitReasons(exits: EmployeeRecord[]): ExitReasonStat[] {
  const totalExits = exits.length;
  const map = new Map<string, number>();
  for (const r of exits) {
    const reason = r.Exit_Reason?.trim() || 'Unspecified';
    map.set(reason, (map.get(reason) ?? 0) + 1);
  }
  return Array.from(map.entries())
    .map(([reason, count]) => ({
      reason,
      count,
      shareOfExits: totalExits > 0 ? (count / totalExits) * 100 : 0,
    }))
    .sort((a, b) => b.count - a.count || a.reason.localeCompare(b.reason));
}

function buildRatingStats(
  records: EmployeeRecord[],
  extractor: (r: EmployeeRecord) => number,
  labels: Record<number, string>
): RatingMetricStat[] {
  return [1, 2, 3, 4, 5].map((rating) => {
    const group = records.filter((r) => Math.round(extractor(r)) === rating);
    const exits = group.filter((r) => r.Attrition === 'Yes').length;
    return {
      rating,
      label: labels[rating] ?? `Rating ${rating}`,
      headcount: group.length,
      exits,
      attritionRate: group.length > 0 ? (exits / group.length) * 100 : 0,
    };
  });
}

function buildExperienceComparison(
  metric: string,
  records: EmployeeRecord[],
  leavers: EmployeeRecord[],
  stayers: EmployeeRecord[],
  extractor: (r: EmployeeRecord) => number,
  labels: Record<number, string>
): ExperienceComparison {
  const leaversAvg = calcMean(leavers.map(extractor));
  const stayersAvg = calcMean(stayers.map(extractor));
  return {
    metric,
    leaversAvg,
    stayersAvg,
    delta: leaversAvg - stayersAvg,
    ratings: buildRatingStats(records, extractor, labels),
  };
}

export function computeAnalytics(
  filteredRecords: EmployeeRecord[],
  allRecordsForMonthSpan: EmployeeRecord[] = filteredRecords
): AnalyticsResult {
  const totalHeadcount = filteredRecords.length;
  const leavers = filteredRecords.filter((r) => r.Attrition === 'Yes');
  const stayers = filteredRecords.filter((r) => r.Attrition === 'No');
  const totalExits = leavers.length;
  const totalStayed = stayers.length;
  const overallAttritionRate = totalHeadcount > 0 ? (totalExits / totalHeadcount) * 100 : 0;

  const voluntaryExits = leavers.filter((r) => r.Exit_Type === 'Voluntary').length;
  const involuntaryExits = leavers.filter((r) => r.Exit_Type === 'Involuntary').length;
  const voluntaryShare = totalExits > 0 ? (voluntaryExits / totalExits) * 100 : 0;
  const involuntaryShare = totalExits > 0 ? (involuntaryExits / totalExits) * 100 : 0;

  const avgTenureLeavers = calcMean(leavers.map((r) => r.Tenure_Years));
  const avgTenureStayers = calcMean(stayers.map((r) => r.Tenure_Years));

  const departmentStats = computeGroupStats(filteredRecords, (r) => r.Department, 'rateDesc');
  const highestAttritionDept = departmentStats.find((d) => d.isHighest) ?? departmentStats[0] ?? null;

  const jobLevelsPresent = Array.from(new Set(filteredRecords.map((r) => r.Job_Level))).sort(
    (a, b) => (JOB_LEVEL_ORDER[a] ?? 99) - (JOB_LEVEL_ORDER[b] ?? 99)
  );
  const jobLevelStats = computeGroupStats(
    filteredRecords,
    (r) => r.Job_Level,
    'order',
    jobLevelsPresent
  );
  const highestAttritionLevel =
    [...jobLevelStats].sort((a, b) => b.attritionRate - a.attritionRate)[0] ?? null;

  const locationStats = computeGroupStats(filteredRecords, (r) => r.Location, 'rateDesc');
  const workModeStats = computeGroupStats(filteredRecords, (r) => r.Work_Mode, 'rateDesc');

  const otYesRecords = filteredRecords.filter((r) => r.Overtime === 'Yes');
  const otNoRecords = filteredRecords.filter((r) => r.Overtime === 'No');
  const makeOtStat = (label: string, items: EmployeeRecord[]): GroupAttritionStat => {
    const exits = items.filter((r) => r.Attrition === 'Yes');
    return {
      label,
      headcount: items.length,
      exits: exits.length,
      stayed: items.length - exits.length,
      voluntaryExits: exits.filter((r) => r.Exit_Type === 'Voluntary').length,
      involuntaryExits: exits.filter((r) => r.Exit_Type === 'Involuntary').length,
      attritionRate: items.length > 0 ? (exits.length / items.length) * 100 : 0,
    };
  };
  const overtimeYes = makeOtStat('Overtime: Yes', otYesRecords);
  const overtimeNo = makeOtStat('Overtime: No', otNoRecords);

  const monthlyExits = buildMonthlyExits(allRecordsForMonthSpan, leavers);
  const exitReasons = buildExitReasons(leavers);

  // A. High Performer Attrition (Performance_Rating 4 or 5)
  const hpAll = filteredRecords.filter((r) => r.Performance_Rating >= 4);
  const hpExitsList = hpAll.filter((r) => r.Attrition === 'Yes');
  const highPerformers: HighPerformerSummary = {
    totalHighPerformers: hpAll.length,
    highPerformerExits: hpExitsList.length,
    highPerformerAttritionRate: hpAll.length > 0 ? (hpExitsList.length / hpAll.length) * 100 : 0,
    shareOfAllExits: totalExits > 0 ? (hpExitsList.length / totalExits) * 100 : 0,
    voluntaryExits: hpExitsList.filter((r) => r.Exit_Type === 'Voluntary').length,
    involuntaryExits: hpExitsList.filter((r) => r.Exit_Type === 'Involuntary').length,
    topReasons: buildExitReasons(hpExitsList),
  };

  // B. Compensation Analysis
  const ctcBrackets = ['< ₹5L', '₹5L – ₹10L', '₹10L – ₹18L', '₹18L+'];
  const ctcBracketStats = computeGroupStats(
    filteredRecords,
    (r) => {
      if (r.Annual_CTC_Lakh < 5) return '< ₹5L';
      if (r.Annual_CTC_Lakh < 10) return '₹5L – ₹10L';
      if (r.Annual_CTC_Lakh < 18) return '₹10L – ₹18L';
      return '₹18L+';
    },
    'order',
    ctcBrackets
  );
  const byJobLevelComp: CompensationLevelStat[] = jobLevelsPresent.map((lvl) => {
    const lvlLeavers = leavers.filter((r) => r.Job_Level === lvl);
    const lvlStayers = stayers.filter((r) => r.Job_Level === lvl);
    return {
      jobLevel: lvl,
      leaversAvgCtc: calcMean(lvlLeavers.map((r) => r.Annual_CTC_Lakh)),
      stayersAvgCtc: calcMean(lvlStayers.map((r) => r.Annual_CTC_Lakh)),
      leaversMedianCtc: calcMedian(lvlLeavers.map((r) => r.Annual_CTC_Lakh)),
      stayersMedianCtc: calcMedian(lvlStayers.map((r) => r.Annual_CTC_Lakh)),
      leaversCount: lvlLeavers.length,
      stayersCount: lvlStayers.length,
    };
  });
  const compensation: CompensationSummary = {
    leaversAvgCtc: calcMean(leavers.map((r) => r.Annual_CTC_Lakh)),
    stayersAvgCtc: calcMean(stayers.map((r) => r.Annual_CTC_Lakh)),
    leaversMedianCtc: calcMedian(leavers.map((r) => r.Annual_CTC_Lakh)),
    stayersMedianCtc: calcMedian(stayers.map((r) => r.Annual_CTC_Lakh)),
    byJobLevel: byJobLevelComp,
    byBracket: ctcBracketStats,
  };

  // C. Promotion Analysis
  const promoBrackets = ['< 1 yr', '1 – 2 yrs', '2 – 4 yrs', '4+ yrs'];
  const promotion: PromotionSummary = {
    leaversAvgYears: calcMean(leavers.map((r) => r.Years_Since_Promotion)),
    stayersAvgYears: calcMean(stayers.map((r) => r.Years_Since_Promotion)),
    byBracket: computeGroupStats(
      filteredRecords,
      (r) => {
        if (r.Years_Since_Promotion < 1) return '< 1 yr';
        if (r.Years_Since_Promotion < 2) return '1 – 2 yrs';
        if (r.Years_Since_Promotion < 4) return '2 – 4 yrs';
        return '4+ yrs';
      },
      'order',
      promoBrackets
    ),
  };

  // Tenure brackets
  const tenureBrackets = ['< 1 yr', '1 – 3 yrs', '3 – 5 yrs', '5+ yrs'];
  const tenure: TenureSummary = {
    leaversAvgYears: avgTenureLeavers,
    stayersAvgYears: avgTenureStayers,
    byBracket: computeGroupStats(
      filteredRecords,
      (r) => {
        if (r.Tenure_Years < 1) return '< 1 yr';
        if (r.Tenure_Years < 3) return '1 – 3 yrs';
        if (r.Tenure_Years < 5) return '3 – 5 yrs';
        return '5+ yrs';
      },
      'order',
      tenureBrackets
    ),
  };

  // D. Employee Experience & Performance
  const scaleLabels: Record<number, string> = {
    1: '1 (Very Low)',
    2: '2 (Low)',
    3: '3 (Moderate)',
    4: '4 (High)',
    5: '5 (Very High)',
  };
  const perfLabels: Record<number, string> = {
    1: '1 (Needs Improvement)',
    2: '2 (Developing)',
    3: '3 (Meets Expectations)',
    4: '4 (Exceeds)',
    5: '5 (Outstanding)',
  };

  const jobSatisfaction = buildExperienceComparison(
    'Job Satisfaction',
    filteredRecords,
    leavers,
    stayers,
    (r) => r.Job_Satisfaction,
    scaleLabels
  );
  const workLifeBalance = buildExperienceComparison(
    'Work-Life Balance',
    filteredRecords,
    leavers,
    stayers,
    (r) => r.Work_Life_Balance,
    scaleLabels
  );
  const managerRating = buildExperienceComparison(
    'Manager Rating',
    filteredRecords,
    leavers,
    stayers,
    (r) => r.Manager_Rating,
    scaleLabels
  );
  const performanceStats = buildRatingStats(
    filteredRecords,
    (r) => r.Performance_Rating,
    perfLabels
  );

  return {
    totalHeadcount,
    totalExits,
    totalStayed,
    overallAttritionRate,
    voluntaryExits,
    involuntaryExits,
    voluntaryShare,
    involuntaryShare,
    avgTenureLeavers,
    avgTenureStayers,
    departmentStats,
    highestAttritionDept,
    jobLevelStats,
    highestAttritionLevel,
    locationStats,
    workModeStats,
    overtimeYes,
    overtimeNo,
    monthlyExits,
    exitReasons,
    highPerformers,
    compensation,
    promotion,
    tenure,
    performanceStats,
    jobSatisfaction,
    workLifeBalance,
    managerRating,
  };
}
