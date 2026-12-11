import Papa from 'papaparse';
import { EmployeeRecord, FilterState } from '../types/hr';
import { HRStory } from './storyEngine';
import { AnalyticsResult, formatNum, formatPct } from './analytics';

function triggerDownload(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', fileName);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function buildFilterSlug(filters: FilterState): string {
  const parts: string[] = [];
  if (filters.department !== 'All') parts.push(filters.department.replace(/\s+/g, '_'));
  if (filters.jobLevel !== 'All') parts.push(filters.jobLevel.replace(/\s+/g, '_'));
  if (filters.location !== 'All') parts.push(filters.location.replace(/\s+/g, '_'));
  if (filters.overtime !== 'All') parts.push(`OT_${filters.overtime}`);
  if (filters.attrition !== 'All') parts.push(filters.attrition === 'Yes' ? 'Exited' : 'Active');
  return parts.length > 0 ? parts.join('-') : 'All_Records';
}

export function downloadFilteredCSV(records: EmployeeRecord[], filters: FilterState) {
  const csv = Papa.unparse(records);
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const slug = buildFilterSlug(filters);
  triggerDownload(blob, `RetenSight_Filtered_Data_${slug}.csv`);
}

export function downloadHRStoryText(
  story: HRStory,
  analytics: AnalyticsResult,
  filters: FilterState,
  datasetFileName: string
) {
  const lines: string[] = [
    '========================================================================',
    'RETENSIGHT — WORKFORCE INTELLIGENCE & RETENTION ANALYTICS',
    'See the Patterns. Understand the Exits. Strengthen Retention.',
    '========================================================================',
    `Source Dataset   : ${datasetFileName}`,
    `Active Scope     : ${story.scopeLabel}`,
    `Generated On     : ${new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}`,
    '',
    'KEY WORKFORCE SNAPSHOT',
    '------------------------------------------------------------------------',
    `Total Headcount          : ${analytics.totalHeadcount.toLocaleString()}`,
    `Total Exits              : ${analytics.totalExits.toLocaleString()}`,
    `Overall Attrition Rate   : ${formatPct(analytics.overallAttritionRate)}`,
    `Voluntary Exits          : ${analytics.voluntaryExits.toLocaleString()} (${formatPct(analytics.voluntaryShare)} of exits)`,
    `Involuntary Exits        : ${analytics.involuntaryExits.toLocaleString()} (${formatPct(analytics.involuntaryShare)} of exits)`,
    `Avg Tenure of Leavers    : ${formatNum(analytics.avgTenureLeavers)} years`,
    '',
    'HEADLINE FINDING',
    '------------------------------------------------------------------------',
    story.headlineFinding,
    '',
    '1. CONTEXT — What Does the Workforce Data Show?',
    '------------------------------------------------------------------------',
    story.context.summary,
    '',
    ...story.context.bullets.map((b) => `  • ${b}`),
    '',
    '2. INSIGHT — Most Important Patterns & Numbered Highlights',
    '------------------------------------------------------------------------',
    story.insight.summary,
    '',
    'Numbered Insight Highlights:',
    ...story.insight.highlights.map((h) => `  [${h.number}] ${h.title}: ${h.detail}`),
    '',
    'Supporting Pattern Breakdown:',
    ...story.insight.patterns.map((p) => `  • ${p.label}: ${p.detail}`),
    '',
    '3. ACTION — Prioritized HR Actions & Measurable Success Indicators',
    '------------------------------------------------------------------------',
  ];

  if (story.recommendations.length === 0) {
    lines.push('No recommendations generated for an empty filter selection.');
  } else {
    story.recommendations.forEach((rec) => {
      lines.push(`${rec.priorityLabel}: ${rec.title}`);
      lines.push(`   - Practical HR Action          : ${rec.whatToDo}`);
      lines.push(`   - Observed Rationale           : ${rec.whyRecommended}`);
      lines.push(`   - Supporting Dataset Finding   : ${rec.supportingFinding}`);
      lines.push(`   - Measurable Success Indicator : ${rec.measurableSuccessIndicator}`);
      lines.push(`   - Suggested Monitoring Period  : ${rec.monitoringPeriod}`);
      lines.push('');
    });
  }

  lines.push('Note: Observed patterns indicate statistical associations, not proof of causation.');
  lines.push('========================================================================');
  lines.push('RetenSight — Workforce Intelligence & Retention Analytics');

  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8;' });
  const slug = buildFilterSlug(filters);
  triggerDownload(blob, `RetenSight_HR_Story_${slug}.txt`);
}
