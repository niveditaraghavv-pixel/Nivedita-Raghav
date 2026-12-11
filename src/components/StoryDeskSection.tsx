import React from 'react';
import { BookOpenText, CheckCircle2, Download, Target } from 'lucide-react';
import { EmployeeRecord, FilterState } from '../types/hr';
import { HRStory } from '../utils/storyEngine';
import { AnalyticsResult, formatNum, formatPct } from '../utils/analytics';
import { AskTheDataPanel } from './AskTheDataPanel';

interface StoryDeskSectionProps {
  story: HRStory;
  analytics: AnalyticsResult;
  filteredRecords: EmployeeRecord[];
  filters: FilterState;
  onDownloadStory: () => void;
}

export const StoryDeskSection: React.FC<StoryDeskSectionProps> = ({
  story,
  analytics,
  filteredRecords,
  filters,
  onDownloadStory,
}) => {
  return (
    <div className="space-y-8">
      {/* Prominent Editorial Story Desk Panel */}
      <section
        aria-labelledby="story-desk-heading"
        className="bg-[#0D1630] border border-violet-500/35 text-white rounded-2xl p-6 sm:p-8 shadow-lg"
      >
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-cyan-300 tracking-wide">
              <BookOpenText className="w-4 h-4 shrink-0" />
              <span>The Story Desk</span>
              <span aria-hidden="true" className="text-slate-500">·</span>
              <span className="text-slate-300 font-normal">{story.scopeLabel}</span>
            </div>
            <h2
              id="story-desk-heading"
              className="mt-3 font-editorial text-2xl sm:text-3xl lg:text-[2.15rem] font-semibold leading-snug text-balance text-white"
            >
              {story.headlineFinding}
            </h2>
            <p className="mt-2 text-xs text-slate-400">
              Executive narrative synthesized dynamically from the active filtered cohort.
              Observed patterns indicate associations rather than proof of causation.
            </p>
          </div>

          <button
            type="button"
            onClick={onDownloadStory}
            disabled={story.isEmpty}
            className={`h-10 px-5 rounded-xl text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
              story.isEmpty
                ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                : 'bg-violet-600 hover:bg-violet-500 text-white cursor-pointer'
            }`}
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>Download Story</span>
          </button>
        </div>

        {/* Live Metric Snapshot Inside Editorial Masthead */}
        <div className="mt-6 pt-5 border-t border-slate-800/90 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 text-xs">
          <div>
            <span className="text-slate-400">Headcount</span>
            <p className="mt-1 text-base font-semibold text-white tabular-figures">
              {analytics.totalHeadcount.toLocaleString()}
            </p>
          </div>
          <div>
            <span className="text-slate-400">Total Exits</span>
            <p className="mt-1 text-base font-semibold text-white tabular-figures">
              {analytics.totalExits.toLocaleString()}
            </p>
          </div>
          <div>
            <span className="text-slate-400">Attrition Rate</span>
            <p className="mt-1 text-base font-semibold text-violet-300 tabular-figures">
              {formatPct(analytics.overallAttritionRate)}
            </p>
          </div>
          <div>
            <span className="text-slate-400">Voluntary Share</span>
            <p className="mt-1 text-base font-semibold text-cyan-300 tabular-figures">
              {formatPct(analytics.voluntaryShare)}
            </p>
          </div>
          <div>
            <span className="text-slate-400">Leaver Avg Tenure</span>
            <p className="mt-1 text-base font-semibold text-white tabular-figures">
              {formatNum(analytics.avgTenureLeavers)} yrs
            </p>
          </div>
          <div>
            <span className="text-slate-400">High Perf. Exits</span>
            <p className="mt-1 text-base font-semibold text-violet-300 tabular-figures">
              {analytics.highPerformers.highPerformerExits} (
              {formatPct(analytics.highPerformers.highPerformerAttritionRate)})
            </p>
          </div>
        </div>
      </section>

      {/* 1. CONTEXT & 2. INSIGHT */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        {/* 1. CONTEXT */}
        <section className="xl:col-span-5 bg-[#FAFBFD] border border-slate-200/90 rounded-2xl p-6 sm:p-7 shadow-sm transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md flex flex-col justify-between">
          <div>
            <p className="text-xs font-semibold text-cyan-800 tracking-wide">1. CONTEXT</p>
            <h3 className="mt-1.5 font-editorial text-xl font-semibold text-slate-950">
              What Does the Workforce Data Show?
            </h3>
            <p className="mt-3 text-sm sm:text-[15px] text-slate-700 leading-relaxed max-w-prose">
              {story.context.summary}
            </p>
          </div>

          <ul className="mt-6 space-y-3 pt-4 border-t border-slate-200/80">
            {story.context.bullets.map((bullet, idx) => (
              <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-700">
                <span
                  className="mt-2 w-1.5 h-1.5 rounded-full bg-cyan-600 shrink-0"
                  aria-hidden="true"
                />
                <span>{bullet}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* 2. INSIGHT (with 3 Numbered Insight Highlights) */}
        <section className="xl:col-span-7 bg-[#FAFBFD] border border-slate-200/90 rounded-2xl p-6 sm:p-7 shadow-sm transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md">
          <p className="text-xs font-semibold text-violet-700 tracking-wide">2. INSIGHT</p>
          <h3 className="mt-1.5 font-editorial text-xl font-semibold text-slate-950">
            What Are the Most Important Patterns and Unusual Findings?
          </h3>
          <p className="mt-3 text-sm sm:text-[15px] text-slate-700 leading-relaxed max-w-prose">
            {story.insight.summary}
          </p>

          {/* Three Numbered Insight Highlights */}
          {story.insight.highlights.length > 0 && (
            <div className="mt-5 pt-5 border-t border-slate-200/80 space-y-4">
              <p className="text-xs font-semibold text-slate-500">
                Three Key Insight Highlights
              </p>
              <ol className="space-y-4">
                {story.insight.highlights.map((item) => (
                  <li key={item.number} className="flex items-start gap-4">
                    <span className="font-mono text-lg font-semibold text-violet-700 tabular-nums shrink-0 leading-snug">
                      {item.number}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-950">{item.title}</p>
                      <p className="mt-0.5 text-xs sm:text-[13px] text-slate-600 leading-relaxed">
                        {item.detail}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          )}

          {story.insight.patterns.length > 0 && (
            <div className="mt-5 pt-4 border-t border-slate-200/80 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {story.insight.patterns.map((pattern) => (
                <div key={pattern.label} className="text-xs">
                  <p className="font-semibold text-slate-900">{pattern.label}</p>
                  <p className="mt-0.5 text-slate-600 leading-relaxed">{pattern.detail}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* 3. ACTION — Three Prioritized HR Recommendations */}
      <section className="space-y-5 pt-2">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 px-1">
          <div>
            <p className="text-xs font-semibold text-cyan-300 tracking-wide">3. ACTION</p>
            <h3 className="mt-1 font-editorial text-xl sm:text-2xl font-semibold text-white">
              What Practical HR Actions Could Be Considered?
            </h3>
            <p className="mt-1 text-sm text-slate-300">
              Three prioritized HR recommendations grounded in observed workforce patterns, each
              paired with a measurable success indicator.
            </p>
          </div>
          <span className="text-xs text-slate-400 shrink-0">
            Observed association, not proof of causation.
          </span>
        </div>

        {story.recommendations.length === 0 ? (
          <div className="bg-[#FAFBFD] border border-slate-200/90 rounded-2xl p-6 shadow-sm">
            <p className="text-sm text-slate-500 py-4 text-center">
              Adjust active filters to generate data-grounded HR recommendations.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {story.recommendations.map((rec) => (
              <article
                key={rec.id}
                className="bg-[#FAFBFD] border border-slate-200/90 rounded-2xl p-6 shadow-sm transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs font-semibold text-violet-700">
                    <span className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>{rec.priorityLabel}</span>
                    </span>
                    <span className="text-slate-400 font-normal">HR Action</span>
                  </div>

                  <h4 className="mt-2 font-editorial text-lg font-semibold text-slate-950 leading-snug">
                    {rec.title}
                  </h4>

                  <dl className="mt-4 space-y-3 text-xs leading-relaxed">
                    <div>
                      <dt className="font-semibold text-slate-900">Practical action</dt>
                      <dd className="mt-0.5 text-slate-600">{rec.whatToDo}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-slate-900">Observed rationale</dt>
                      <dd className="mt-0.5 text-slate-600">{rec.whyRecommended}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-slate-900">Supporting dataset finding</dt>
                      <dd className="mt-0.5 text-slate-700">{rec.supportingFinding}</dd>
                    </div>
                  </dl>
                </div>

                <dl className="mt-5 pt-4 border-t border-slate-200/80 space-y-2.5 text-xs">
                  <div>
                    <dt className="font-semibold text-cyan-800 inline-flex items-center gap-1.5">
                      <Target className="w-3.5 h-3.5 shrink-0" />
                      <span>Measurable Success Indicator</span>
                    </dt>
                    <dd className="mt-1 text-slate-800 font-medium leading-relaxed">
                      {rec.measurableSuccessIndicator}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-slate-500">Monitoring horizon</dt>
                    <dd className="mt-0.5 text-slate-700">{rec.monitoringPeriod}</dd>
                  </div>
                </dl>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Ask the Data — Interactive Deterministic Q&A */}
      <AskTheDataPanel
        analytics={analytics}
        filteredRecords={filteredRecords}
        filters={filters}
      />
    </div>
  );
};
