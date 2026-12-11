import { EmployeeRecord, FilterState } from '../types/hr';
import { AnalyticsResult, formatNum, formatPct } from './analytics';
import { describeFilterScope } from './storyEngine';

export type AskQuestionId =
  | 'highest_department'
  | 'voluntary_percentage'
  | 'overtime_relation'
  | 'highest_job_level'
  | 'high_performers_exited'
  | 'top_exit_reason';

export interface AskQuestionChip {
  id: AskQuestionId;
  question: string;
}

export interface AskCalculationStep {
  label: string;
  value: string;
}

export interface AskDataAnswer {
  questionId: AskQuestionId;
  question: string;
  scopeLabel: string;
  headlineAnswer: string;
  detailAnswer: string;
  isMissingData: boolean;
  calculation: {
    formula: string;
    numerator: string;
    denominator: string;
    result: string;
    breakdown: AskCalculationStep[];
  };
}

export const ASK_QUESTION_CHIPS: AskQuestionChip[] = [
  {
    id: 'highest_department',
    question: 'Which department has the highest attrition?',
  },
  {
    id: 'voluntary_percentage',
    question: 'What percentage of exits were voluntary?',
  },
  {
    id: 'overtime_relation',
    question: 'How does overtime relate to attrition?',
  },
  {
    id: 'highest_job_level',
    question: 'Which job level has the highest attrition?',
  },
  {
    id: 'high_performers_exited',
    question: 'How many high-performing employees exited?',
  },
  {
    id: 'top_exit_reason',
    question: 'What is the most frequently recorded exit reason?',
  },
];

export function answerDataQuestion(
  questionId: AskQuestionId,
  analytics: AnalyticsResult,
  filteredRecords: EmployeeRecord[],
  filters: FilterState
): AskDataAnswer {
  const chip = ASK_QUESTION_CHIPS.find((c) => c.id === questionId) ?? ASK_QUESTION_CHIPS[0];
  const scopeLabel = describeFilterScope(filters);

  if (filteredRecords.length === 0 || analytics.totalHeadcount === 0) {
    return {
      questionId,
      question: chip.question,
      scopeLabel,
      headlineAnswer: 'No matching records in the current filtered slice.',
      detailAnswer:
        'There are 0 employee records matching your active filters, so this question cannot be calculated until at least one filter is broadened or reset.',
      isMissingData: true,
      calculation: {
        formula: 'Filtered Employee_Data records matching active filters',
        numerator: '0 matching records',
        denominator: '0 employees in active slice',
        result: 'Unavailable (0 records)',
        breakdown: [],
      },
    };
  }

  switch (questionId) {
    case 'highest_department': {
      const validDepts = analytics.departmentStats.filter(
        (d) => d.label && d.label !== 'Unknown'
      );
      if (validDepts.length === 0) {
        return {
          questionId,
          question: chip.question,
          scopeLabel,
          headlineAnswer: 'Department data is missing for the active records.',
          detailAnswer:
            'No valid Department values are present in the currently filtered dataset, so departmental attrition cannot be determined.',
          isMissingData: true,
          calculation: {
            formula: '(Department Exits ÷ Department Headcount) × 100',
            numerator: 'Missing Department column values',
            denominator: `${analytics.totalHeadcount.toLocaleString()} records`,
            result: 'Unavailable',
            breakdown: [],
          },
        };
      }

      if (analytics.totalExits === 0) {
        return {
          questionId,
          question: chip.question,
          scopeLabel,
          headlineAnswer: 'No department recorded attrition (0.00% across all departments).',
          detailAnswer: `All ${analytics.totalHeadcount.toLocaleString()} employees across ${validDepts.length} department(s) in this filtered slice remained active with 0 exits.`,
          isMissingData: false,
          calculation: {
            formula: '(Department Exits ÷ Department Headcount) × 100',
            numerator: '0 exits across all departments in view',
            denominator: `${analytics.totalHeadcount.toLocaleString()} employees`,
            result: '0.00%',
            breakdown: validDepts.map((d) => ({
              label: d.label,
              value: `${d.exits} / ${d.headcount} (${formatPct(d.attritionRate)})`,
            })),
          },
        };
      }

      const maxRate = validDepts[0].attritionRate;
      const tiedTop = validDepts.filter((d) => Math.abs(d.attritionRate - maxRate) < 1e-9);
      const top = tiedTop[0];
      const lowest = validDepts[validDepts.length - 1];
      const topNames = tiedTop.map((d) => d.label).join(' & ');

      return {
        questionId,
        question: chip.question,
        scopeLabel,
        headlineAnswer:
          tiedTop.length > 1
            ? `${topNames} tie for the highest attrition at ${formatPct(top.attritionRate)}.`
            : `${top.label} has the highest attrition at ${formatPct(top.attritionRate)}.`,
        detailAnswer:
          validDepts.length > 1
            ? `In the current slice, ${top.label} recorded ${top.exits.toLocaleString()} exits out of ${top.headcount.toLocaleString()} employees (${formatPct(top.attritionRate)}), which appears ${formatNum(top.attritionRate - lowest.attritionRate)} percentage points higher than ${lowest.label} (${formatPct(lowest.attritionRate)}, ${lowest.exits}/${lowest.headcount}).`
            : `Only ${top.label} is selected in the current filter, showing ${top.exits.toLocaleString()} exits out of ${top.headcount.toLocaleString()} employees (${formatPct(top.attritionRate)}).`,
        isMissingData: false,
        calculation: {
          formula: '(Department Exits ÷ Department Headcount) × 100, ranked highest to lowest',
          numerator: `${top.exits.toLocaleString()} exits in ${top.label}`,
          denominator: `${top.headcount.toLocaleString()} total employees in ${top.label}`,
          result: `(${top.exits} ÷ ${top.headcount}) × 100 = ${formatPct(top.attritionRate)}`,
          breakdown: validDepts.map((d) => ({
            label: d.label,
            value: `${d.exits} exits / ${d.headcount} staff = ${formatPct(d.attritionRate)}`,
          })),
        },
      };
    }

    case 'voluntary_percentage': {
      if (analytics.totalExits === 0) {
        return {
          questionId,
          question: chip.question,
          scopeLabel,
          headlineAnswer: 'Cannot calculate voluntary exit share because 0 exits occurred.',
          detailAnswer: `All ${analytics.totalHeadcount.toLocaleString()} employees in the current filtered cohort remained active (0 exits), so there is no exit denominator to divide voluntary departures by.`,
          isMissingData: true,
          calculation: {
            formula: '(Voluntary Exits ÷ Total Exits) × 100',
            numerator: '0 voluntary exits',
            denominator: '0 total exits (division undefined)',
            result: 'N/A (0 exits in view)',
            breakdown: [],
          },
        };
      }

      const classifiedExits = analytics.voluntaryExits + analytics.involuntaryExits;
      if (classifiedExits === 0) {
        return {
          questionId,
          question: chip.question,
          scopeLabel,
          headlineAnswer: 'Exit type classification is missing for the exits in view.',
          detailAnswer: `Although ${analytics.totalExits.toLocaleString()} exits appear in the filtered records, none contain a recorded "Voluntary" or "Involuntary" value in Exit_Type.`,
          isMissingData: true,
          calculation: {
            formula: '(Voluntary Exits ÷ Total Exits) × 100',
            numerator: '0 records classified as Voluntary',
            denominator: `${analytics.totalExits.toLocaleString()} exits`,
            result: 'Unavailable (missing Exit_Type values)',
            breakdown: [],
          },
        };
      }

      const unclassified = analytics.totalExits - classifiedExits;
      return {
        questionId,
        question: chip.question,
        scopeLabel,
        headlineAnswer: `${formatPct(analytics.voluntaryShare)} of exits were voluntary (${analytics.voluntaryExits.toLocaleString()} of ${analytics.totalExits.toLocaleString()}).`,
        detailAnswer: `Out of ${analytics.totalExits.toLocaleString()} total exits in this view, ${analytics.voluntaryExits.toLocaleString()} were recorded as Voluntary (${formatPct(analytics.voluntaryShare)}) and ${analytics.involuntaryExits.toLocaleString()} as Involuntary (${formatPct(analytics.involuntaryShare)})${unclassified > 0 ? `, with ${unclassified} unclassified` : ''}.`,
        isMissingData: false,
        calculation: {
          formula: '(Voluntary Exits ÷ Total Exits) × 100',
          numerator: `${analytics.voluntaryExits.toLocaleString()} exits where Exit_Type = "Voluntary"`,
          denominator: `${analytics.totalExits.toLocaleString()} total exits where Attrition = "Yes"`,
          result: `(${analytics.voluntaryExits} ÷ ${analytics.totalExits}) × 100 = ${formatPct(analytics.voluntaryShare)}`,
          breakdown: [
            {
              label: 'Voluntary Exits',
              value: `${analytics.voluntaryExits.toLocaleString()} (${formatPct(analytics.voluntaryShare)})`,
            },
            {
              label: 'Involuntary Exits',
              value: `${analytics.involuntaryExits.toLocaleString()} (${formatPct(analytics.involuntaryShare)})`,
            },
          ],
        },
      };
    }

    case 'overtime_relation': {
      const { overtimeYes, overtimeNo } = analytics;
      if (overtimeYes.headcount === 0 && overtimeNo.headcount === 0) {
        return {
          questionId,
          question: chip.question,
          scopeLabel,
          headlineAnswer: 'Overtime records are unavailable in the current slice.',
          detailAnswer: 'No valid Overtime ("Yes" or "No") records were found in the filtered dataset.',
          isMissingData: true,
          calculation: {
            formula: 'Compare Overtime = Yes rate vs Overtime = No rate',
            numerator: 'Missing Overtime values',
            denominator: `${analytics.totalHeadcount.toLocaleString()} records`,
            result: 'Unavailable',
            breakdown: [],
          },
        };
      }

      if (overtimeYes.headcount === 0 || overtimeNo.headcount === 0) {
        const present = overtimeYes.headcount > 0 ? overtimeYes : overtimeNo;
        return {
          questionId,
          question: chip.question,
          scopeLabel,
          headlineAnswer: `Only "${present.label}" is present in the active filter (${formatPct(present.attritionRate)} attrition).`,
          detailAnswer: `Because the active filter limits the cohort to ${present.label} (${present.exits.toLocaleString()} exits out of ${present.headcount.toLocaleString()} employees), there is no comparison group in view. Reset the Overtime filter to "All" to compare Yes vs No.`,
          isMissingData: false,
          calculation: {
            formula: '(Group Exits ÷ Group Headcount) × 100',
            numerator: `${present.exits.toLocaleString()} exits in ${present.label}`,
            denominator: `${present.headcount.toLocaleString()} employees in ${present.label}`,
            result: `(${present.exits} ÷ ${present.headcount}) × 100 = ${formatPct(present.attritionRate)}`,
            breakdown: [
              {
                label: present.label,
                value: `${present.exits} / ${present.headcount} = ${formatPct(present.attritionRate)}`,
              },
            ],
          },
        };
      }

      const spread = overtimeYes.attritionRate - overtimeNo.attritionRate;
      return {
        questionId,
        question: chip.question,
        scopeLabel,
        headlineAnswer:
          analytics.totalExits === 0
            ? 'Both overtime and non-overtime groups show 0.00% attrition.'
            : `Overtime is associated with a ${formatNum(Math.abs(spread))} percentage-point ${spread >= 0 ? 'higher' : 'lower'} attrition rate (${formatPct(overtimeYes.attritionRate)} vs ${formatPct(overtimeNo.attritionRate)}).`,
        detailAnswer:
          analytics.totalExits === 0
            ? `Across ${overtimeYes.headcount.toLocaleString()} overtime-assigned employees and ${overtimeNo.headcount.toLocaleString()} non-overtime employees, 0 exits occurred.`
            : `Employees assigned overtime recorded ${formatPct(overtimeYes.attritionRate)} attrition (${overtimeYes.exits}/${overtimeYes.headcount}), which appears ${formatNum(Math.abs(spread))} percentage points ${spread >= 0 ? 'higher' : 'lower'} than employees without overtime at ${formatPct(overtimeNo.attritionRate)} (${overtimeNo.exits}/${overtimeNo.headcount}). This reflects an observed association rather than proof of causation.`,
        isMissingData: false,
        calculation: {
          formula: 'Overtime Rate (%) − Non-Overtime Rate (%)',
          numerator: `OT Yes: ${overtimeYes.exits} exits | OT No: ${overtimeNo.exits} exits`,
          denominator: `OT Yes: ${overtimeYes.headcount} staff | OT No: ${overtimeNo.headcount} staff`,
          result: `${formatPct(overtimeYes.attritionRate)} − ${formatPct(overtimeNo.attritionRate)} = ${spread >= 0 ? '+' : ''}${formatNum(spread)} pp`,
          breakdown: [
            {
              label: 'Overtime: Yes',
              value: `${overtimeYes.exits} / ${overtimeYes.headcount} = ${formatPct(overtimeYes.attritionRate)}`,
            },
            {
              label: 'Overtime: No',
              value: `${overtimeNo.exits} / ${overtimeNo.headcount} = ${formatPct(overtimeNo.attritionRate)}`,
            },
          ],
        },
      };
    }

    case 'highest_job_level': {
      const validLevels = analytics.jobLevelStats.filter(
        (l) => l.label && l.label !== 'Unknown'
      );
      if (validLevels.length === 0) {
        return {
          questionId,
          question: chip.question,
          scopeLabel,
          headlineAnswer: 'Job level data is missing in the current slice.',
          detailAnswer: 'No valid Job_Level values are present in the active records.',
          isMissingData: true,
          calculation: {
            formula: '(Job Level Exits ÷ Job Level Headcount) × 100',
            numerator: 'Missing Job_Level values',
            denominator: `${analytics.totalHeadcount.toLocaleString()} records`,
            result: 'Unavailable',
            breakdown: [],
          },
        };
      }

      if (analytics.totalExits === 0) {
        return {
          questionId,
          question: chip.question,
          scopeLabel,
          headlineAnswer: 'All job levels in view recorded 0.00% attrition.',
          detailAnswer: `Zero exits occurred across all ${validLevels.length} job level(s) covering ${analytics.totalHeadcount.toLocaleString()} employees.`,
          isMissingData: false,
          calculation: {
            formula: '(Job Level Exits ÷ Job Level Headcount) × 100',
            numerator: '0 exits across job levels',
            denominator: `${analytics.totalHeadcount.toLocaleString()} employees`,
            result: '0.00%',
            breakdown: validLevels.map((l) => ({
              label: l.label,
              value: `${l.exits} / ${l.headcount} = ${formatPct(l.attritionRate)}`,
            })),
          },
        };
      }

      const sorted = [...validLevels].sort(
        (a, b) => b.attritionRate - a.attritionRate || b.exits - a.exits
      );
      const maxRate = sorted[0].attritionRate;
      const tiedTop = sorted.filter((l) => Math.abs(l.attritionRate - maxRate) < 1e-9);
      const top = tiedTop[0];
      const lowest = sorted[sorted.length - 1];

      return {
        questionId,
        question: chip.question,
        scopeLabel,
        headlineAnswer:
          tiedTop.length > 1
            ? `${tiedTop.map((l) => l.label).join(' & ')} tie for highest job-level attrition at ${formatPct(top.attritionRate)}.`
            : `${top.label} has the highest attrition among job levels at ${formatPct(top.attritionRate)}.`,
        detailAnswer:
          sorted.length > 1
            ? `${top.label} recorded ${top.exits.toLocaleString()} exits out of ${top.headcount.toLocaleString()} employees (${formatPct(top.attritionRate)}), appearing ${formatNum(top.attritionRate - lowest.attritionRate)} percentage points higher than ${lowest.label} (${formatPct(lowest.attritionRate)}, ${lowest.exits}/${lowest.headcount}).`
            : `Only ${top.label} appears under the current filter, showing ${top.exits.toLocaleString()} exits out of ${top.headcount.toLocaleString()} employees (${formatPct(top.attritionRate)}).`,
        isMissingData: false,
        calculation: {
          formula: '(Job Level Exits ÷ Job Level Headcount) × 100',
          numerator: `${top.exits.toLocaleString()} exits in ${top.label}`,
          denominator: `${top.headcount.toLocaleString()} employees in ${top.label}`,
          result: `(${top.exits} ÷ ${top.headcount}) × 100 = ${formatPct(top.attritionRate)}`,
          breakdown: sorted.map((l) => ({
            label: l.label,
            value: `${l.exits} / ${l.headcount} = ${formatPct(l.attritionRate)}`,
          })),
        },
      };
    }

    case 'high_performers_exited': {
      const hp = analytics.highPerformers;
      if (hp.totalHighPerformers === 0) {
        return {
          questionId,
          question: chip.question,
          scopeLabel,
          headlineAnswer: '0 high-performing employees (ratings 4–5) appear in this slice.',
          detailAnswer:
            'None of the records matching the current filters have a Performance_Rating of 4 or 5.',
          isMissingData: true,
          calculation: {
            formula: 'Count of records where Performance_Rating >= 4 and Attrition = "Yes"',
            numerator: '0 high-performer exits',
            denominator: '0 employees rated 4 or 5',
            result: 'Unavailable (0 rated 4–5 employees)',
            breakdown: [],
          },
        };
      }

      const topHpReason = hp.topReasons[0];
      return {
        questionId,
        question: chip.question,
        scopeLabel,
        headlineAnswer: `${hp.highPerformerExits.toLocaleString()} high-performing employees (rated 4–5) exited (${formatPct(hp.highPerformerAttritionRate)} attrition).`,
        detailAnswer:
          hp.highPerformerExits === 0
            ? `All ${hp.totalHighPerformers.toLocaleString()} employees with performance ratings of 4 or 5 remained active in the current cohort (0.00% attrition).`
            : `Out of ${hp.totalHighPerformers.toLocaleString()} employees with Performance Ratings of 4 or 5, ${hp.highPerformerExits.toLocaleString()} exited (${hp.voluntaryExits} voluntary, ${hp.involuntaryExits} involuntary), accounting for ${formatPct(hp.shareOfAllExits)} of all ${analytics.totalExits.toLocaleString()} exits in view${topHpReason ? `. The most frequent recorded exit reason among them was "${topHpReason.reason}" (${topHpReason.count} exits, ${formatPct(topHpReason.shareOfExits)})` : ''}.`,
        isMissingData: false,
        calculation: {
          formula: '(Exits with Performance_Rating 4 or 5 ÷ Total Employees Rated 4 or 5) × 100',
          numerator: `${hp.highPerformerExits.toLocaleString()} exits with Performance_Rating >= 4`,
          denominator: `${hp.totalHighPerformers.toLocaleString()} total employees with Performance_Rating >= 4`,
          result: `(${hp.highPerformerExits} ÷ ${hp.totalHighPerformers}) × 100 = ${formatPct(hp.highPerformerAttritionRate)}`,
          breakdown: [
            {
              label: 'High-Performer Headcount (Rated 4–5)',
              value: hp.totalHighPerformers.toLocaleString(),
            },
            {
              label: 'High-Performer Exits',
              value: `${hp.highPerformerExits.toLocaleString()} (${hp.voluntaryExits} vol · ${hp.involuntaryExits} invol)`,
            },
            {
              label: 'Share of All Cohort Exits',
              value:
                analytics.totalExits > 0
                  ? `${hp.highPerformerExits} / ${analytics.totalExits} = ${formatPct(hp.shareOfAllExits)}`
                  : '0.00%',
            },
          ],
        },
      };
    }

    case 'top_exit_reason': {
      if (analytics.totalExits === 0) {
        return {
          questionId,
          question: chip.question,
          scopeLabel,
          headlineAnswer: 'No exit reason recorded because 0 exits occurred in this slice.',
          detailAnswer: `There are 0 employee separations across the ${analytics.totalHeadcount.toLocaleString()} records in view.`,
          isMissingData: true,
          calculation: {
            formula: 'Most frequent Exit_Reason among Attrition = "Yes" records',
            numerator: '0 exits',
            denominator: '0 exits',
            result: 'N/A (0 exits in view)',
            breakdown: [],
          },
        };
      }

      const validReasons = analytics.exitReasons.filter(
        (r) => r.reason && r.reason !== 'Unspecified'
      );
      if (validReasons.length === 0) {
        return {
          questionId,
          question: chip.question,
          scopeLabel,
          headlineAnswer: 'Exit reason data is missing for the exits in view.',
          detailAnswer: `Although ${analytics.totalExits.toLocaleString()} exits exist in the filtered cohort, Exit_Reason values are blank or unspecified.`,
          isMissingData: true,
          calculation: {
            formula: '(Exits with Exit_Reason ÷ Total Exits) × 100',
            numerator: '0 specified Exit_Reason entries',
            denominator: `${analytics.totalExits.toLocaleString()} exits`,
            result: 'Unavailable (missing Exit_Reason values)',
            breakdown: [],
          },
        };
      }

      const topCount = validReasons[0].count;
      const tiedReasons = validReasons.filter((r) => r.count === topCount);
      const top = tiedReasons[0];
      const nextReason = validReasons.find((r) => r.count < topCount);

      return {
        questionId,
        question: chip.question,
        scopeLabel,
        headlineAnswer:
          tiedReasons.length > 1
            ? `${tiedReasons.map((r) => `"${r.reason}"`).join(' & ')} tie as the most frequent exit reason (${top.count} exits each, ${formatPct(top.shareOfExits)}).`
            : `"${top.reason}" is the most frequently recorded exit reason (${top.count.toLocaleString()} exits, ${formatPct(top.shareOfExits)}).`,
        detailAnswer: `"${top.reason}" appears in ${top.count.toLocaleString()} out of ${analytics.totalExits.toLocaleString()} total exits in the current view (${formatPct(top.shareOfExits)})${nextReason ? `, followed by "${nextReason.reason}" with ${nextReason.count.toLocaleString()} exits (${formatPct(nextReason.shareOfExits)})` : ''}.`,
        isMissingData: false,
        calculation: {
          formula: '(Count of Specific Exit_Reason ÷ Total Exits) × 100',
          numerator: `${top.count.toLocaleString()} exits citing "${top.reason}"`,
          denominator: `${analytics.totalExits.toLocaleString()} total exits in active view`,
          result: `(${top.count} ÷ ${analytics.totalExits}) × 100 = ${formatPct(top.shareOfExits)}`,
          breakdown: validReasons.slice(0, 5).map((r) => ({
            label: r.reason,
            value: `${r.count} / ${analytics.totalExits} = ${formatPct(r.shareOfExits)}`,
          })),
        },
      };
    }
  }
}
