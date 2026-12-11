import React from 'react';
import { ArrowRight, BookOpenText, Download, FileText } from 'lucide-react';
import { DatasetMeta, EmployeeRecord, FilterState, NavSection } from '../types/hr';
import { AnalyticsResult, formatPct } from '../utils/analytics';
import { HRStory } from '../utils/storyEngine';
import { AttritionGauge } from './AttritionGauge';
import { KpiCards } from './KpiCards';
import { FilterBar } from './FilterBar';
import { AskTheDataPanel } from './AskTheDataPanel';
import {
  AttritionSignalsChart,
  DepartmentAttritionChart,
  ExitTypeDoughnutChart,
} from './AttritionCharts';

interface OverviewSectionProps {
  analytics: AnalyticsResult;
  story: HRStory;
  datasetMeta: DatasetMeta;
  filteredRecords: EmployeeRecord[];
  filters: FilterState;
  filterOptions: {
    departments: string[];
    jobLevels: string[];
    locations: string[];
    overtimeOptions: readonly string[];
    attritionOptions: readonly string[];
  };
  totalCount: number;
  filteredCount: number;
  onChangeFilter: (key: keyof FilterState, value: string) => void;
  onResetFilters: () => void;
  onNavigate: (section: NavSection) => void;
  onExploreData: () => void;
  onDownloadCSV: () => void;
  onDownloadStory: () => void;
}

function buildStorySoFarFinding(analytics: AnalyticsResult, story: HRStory): string {
  if (analytics.totalHeadcount === 0) {
    return 'No employee records match the active filter combination. Reset filters to restore live workforce findings.';
  }
  if (analytics.totalExits === 0) {
    return `All ${analytics.totalHeadcount.toLocaleString()} employees in the selected cohort remained active across the reporting period (0.00% attrition).`;
  }

  const parts: string[] = [];
  if (analytics.highestAttritionDept && analytics.departmentStats.length > 1) {
    parts.push(
      `${analytics.highestAttritionDept.label} leads departmental attrition at ${formatPct(analytics.highestAttritionDept.attritionRate)} (${analytics.highestAttritionDept.exits} of ${analytics.highestAttritionDept.headcount} employees)`
    );
  } else if (analytics.highestAttritionLevel && analytics.jobLevelStats.length > 1) {
    parts.push(
      `${analytics.highestAttritionLevel.label} shows the highest tier attrition at ${formatPct(analytics.highestAttritionLevel.attritionRate)}`
    );
  }

  const hasBothOt = analytics.overtimeYes.headcount > 0 && analytics.overtimeNo.headcount > 0;
  if (hasBothOt) {
    parts.push(
      `overtime-assigned employees exited at ${formatPct(analytics.overtimeYes.attritionRate)} versus ${formatPct(analytics.overtimeNo.attritionRate)} without overtime`
    );
  }

  const topReason = analytics.exitReasons[0];
  if (topReason) {
    parts.push(
      `with "${topReason.reason}" (${formatPct(topReason.shareOfExits)} of exits) and ${formatPct(analytics.voluntaryShare)} voluntary separations shaping retention risk`
    );
  }

  if (parts.length === 0) {
    return story.headlineFinding;
  }

  const combined = parts.join(', ');
  return combined.charAt(0).toUpperCase() + combined.slice(1) + '.';
}

export const OverviewSection: React.FC<OverviewSectionProps> = ({
  analytics,
  story,
  datasetMeta,
  filteredRecords,
  filters,
  filterOptions,
  totalCount,
  filteredCount,
  onChangeFilter,
  onResetFilters,
  onNavigate,
  onExploreData,
  onDownloadCSV,
  onDownloadStory,
}) => {
  const storySoFarText = buildStorySoFarFinding(analytics, story);

  return (
    <div className="space-y-8">
      {/* Executive Hero Dashboard with Whimsical Lavender Backdrop */}
      <section className="relative pt-2 sm:pt-4">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-10 right-12 w-72 h-72 rounded-full bg-violet-400/15 blur-3xl"
        />

        <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
          {/* Left Hero Column: RETENSIGHT Headline, Supporting Copy, CTA & "The Story So Far" */}
          <div className="animate-fade-slide-up lg:col-span-8 flex flex-col justify-between gap-6">
            <div>
              <p className="text-xs font-medium text-violet-200 tracking-wide">
                Workforce Intelligence &amp; Retention Analytics
                <span aria-hidden="true" className="mx-2 text-violet-400/60">·</span>
                <span className="text-cyan-200 tabular-nums">
                  {datasetMeta.reportingPeriod}
                </span>
              </p>

              <p className="mt-3 text-xs sm:text-sm font-semibold tracking-[0.24em] text-violet-300">
                RETENSIGHT
              </p>

              <h1 className="mt-2 font-editorial text-4xl sm:text-5xl lg:text-[3.25rem] font-semibold tracking-tight text-white leading-[1.08] text-balance max-w-3xl">
                See the Patterns. Understand the Exits. Strengthen Retention.
              </h1>

              <p className="mt-4 text-base sm:text-lg text-violet-100/80 max-w-2xl leading-relaxed">
                Turn workforce data into meaningful insights. Discover attrition patterns,
                understand employee exits, and make smarter retention decisions.
              </p>

              {/* Primary CTA + Quick Export Actions */}
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onExploreData}
                  className="h-11 px-5 rounded-2xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium inline-flex items-center gap-2 transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300"
                >
                  <span>Explore Workforce Insights</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={onDownloadCSV}
                  disabled={filteredCount === 0}
                  className="h-11 px-4 rounded-2xl border border-violet-300/25 bg-[#15183A] hover:bg-violet-900/40 disabled:opacity-50 disabled:cursor-not-allowed text-xs sm:text-sm font-medium text-violet-100 inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-4 h-4 text-cyan-300 shrink-0" />
                  <span>Filtered CSV</span>
                </button>

                <button
                  type="button"
                  onClick={onDownloadStory}
                  disabled={story.isEmpty}
                  className="h-11 px-4 rounded-2xl border border-violet-300/25 bg-[#15183A] hover:bg-violet-900/40 disabled:opacity-50 disabled:cursor-not-allowed text-xs sm:text-sm font-medium text-violet-100 inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <FileText className="w-4 h-4 text-violet-300 shrink-0" />
                  <span>Download Story</span>
                </button>
              </div>
            </div>

            {/* Dynamic Insight Preview: "The Story So Far" */}
            <div className="lavender-card lavender-card-hover border rounded-3xl p-5 sm:p-6 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-violet-700">
                    <BookOpenText className="w-4 h-4 shrink-0" />
                    <span>The Story So Far</span>
                    <span aria-hidden="true" className="text-violet-300">·</span>
                    <span className="text-slate-500 font-normal truncate">{story.scopeLabel}</span>
                  </div>
                  <p className="text-sm sm:text-[15px] text-indigo-950 leading-relaxed font-medium">
                    {storySoFarText}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigate('story')}
                  className="text-xs font-semibold text-violet-700 hover:text-violet-900 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-center"
                >
                  <span>Full Story Desk</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Right Hero Column: Visual Attrition-Rate Radial Gauge */}
          <div
            style={{ animationDelay: '80ms' }}
            className="animate-fade-slide-up lg:col-span-4"
          >
            <AttritionGauge analytics={analytics} />
          </div>
        </div>

        {/* Four Animated KPI Cards + Voluntary/Involuntary Breakdown */}
        <div className="mt-6">
          <KpiCards analytics={analytics} />
        </div>
      </section>

      {/* Interactive Cohort Filters */}
      <FilterBar
        filters={filters}
        options={filterOptions}
        totalCount={totalCount}
        filteredCount={filteredCount}
        filteredExits={analytics.totalExits}
        onChangeFilter={onChangeFilter}
        onResetFilters={onResetFilters}
      />

      {/* Interactive Visual Analytics Experiences */}
      <section aria-label="Overview Analytics Visuals" className="space-y-6">
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
          <div className="xl:col-span-7 lavender-card border rounded-3xl p-6 shadow-sm">
            <DepartmentAttritionChart analytics={analytics} />
          </div>
          <div className="xl:col-span-5 lavender-card border rounded-3xl p-6 shadow-sm">
            <ExitTypeDoughnutChart analytics={analytics} />
          </div>
        </div>

        <div className="lavender-card border rounded-3xl p-6 shadow-sm">
          <AttritionSignalsChart analytics={analytics} />
        </div>
      </section>

      {/* Interactive Cohort Q&A */}
      <AskTheDataPanel
        analytics={analytics}
        filteredRecords={filteredRecords}
        filters={filters}
      />
    </div>
  );
};
