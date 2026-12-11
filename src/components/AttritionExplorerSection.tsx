import React, { useRef } from 'react';
import { DatasetMeta, EmployeeRecord, FilterState } from '../types/hr';
import { AnalyticsResult, formatPct } from '../utils/analytics';
import { ParseResult } from '../utils/fileParser';
import {
  DepartmentAttritionChart,
  ExitReasonsHorizontalChart,
  ExitTypeDoughnutChart,
  JobLevelAttritionChart,
  MonthlyExitsLineChart,
} from './AttritionCharts';
import { DataExplorerSection } from './DataExplorerSection';

interface AttritionExplorerSectionProps {
  analytics: AnalyticsResult;
  filteredRecords: EmployeeRecord[];
  filters: FilterState;
  datasetMeta: DatasetMeta;
  onResetFilters: () => void;
  onDatasetLoaded: (result: ParseResult) => void;
  onRestoreDefault: () => void;
  onDownloadCSV: () => void;
}

export const AttritionExplorerSection: React.FC<AttritionExplorerSectionProps> = ({
  analytics,
  filteredRecords,
  filters,
  datasetMeta,
  onResetFilters,
  onDatasetLoaded,
  onRestoreDefault,
  onDownloadCSV,
}) => {
  const chartsRef = useRef<HTMLDivElement | null>(null);
  const dataWorkspaceRef = useRef<HTMLDivElement | null>(null);

  return (
    <div className="space-y-8">
      {/* Sub-navigation Anchor Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 px-1">
        <div>
          <p className="text-xs font-semibold text-cyan-300 tracking-wide">
            RetenSight · Attrition Explorer
          </p>
          <h2 className="mt-1 font-editorial text-2xl sm:text-3xl font-semibold text-white">
            Visual Diagnostics, Breakdown Tables &amp; Employee Records
          </h2>
          <p className="mt-1 text-sm text-slate-300">
            Interactive attrition charts, regional &amp; work-mode breakdowns, dataset upload, and
            live employee records table.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => chartsRef.current?.scrollIntoView({ behavior: 'smooth' })}
            className="h-9 px-3.5 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700 text-xs font-medium text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
          >
            Charts &amp; Tables
          </button>
          <button
            type="button"
            onClick={() => dataWorkspaceRef.current?.scrollIntoView({ behavior: 'smooth' })}
            className="h-9 px-3.5 rounded-xl bg-violet-600/20 hover:bg-violet-600/35 border border-violet-500/40 text-xs font-medium text-violet-100 transition-colors cursor-pointer whitespace-nowrap"
          >
            Employee Records ({filteredRecords.length.toLocaleString()})
          </button>
        </div>
      </div>

      {/* 5 Core Interactive Charts + Breakdown Tables */}
      <div ref={chartsRef} className="space-y-6">
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <div className="xl:col-span-2 bg-[#FAFBFD] border border-slate-200/90 rounded-2xl p-6 shadow-sm transition-all duration-150 hover:shadow-md">
            <DepartmentAttritionChart analytics={analytics} />
          </div>
          <div className="bg-[#FAFBFD] border border-slate-200/90 rounded-2xl p-6 shadow-sm transition-all duration-150 hover:shadow-md">
            <ExitTypeDoughnutChart analytics={analytics} />
          </div>
        </div>

        <div className="bg-[#FAFBFD] border border-slate-200/90 rounded-2xl p-6 shadow-sm transition-all duration-150 hover:shadow-md">
          <MonthlyExitsLineChart analytics={analytics} />
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <div className="bg-[#FAFBFD] border border-slate-200/90 rounded-2xl p-6 shadow-sm transition-all duration-150 hover:shadow-md">
            <JobLevelAttritionChart analytics={analytics} />
          </div>
          <div className="bg-[#FAFBFD] border border-slate-200/90 rounded-2xl p-6 shadow-sm transition-all duration-150 hover:shadow-md">
            <ExitReasonsHorizontalChart analytics={analytics} />
          </div>
        </div>

        {/* Breakdown Tables */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <div className="bg-[#FAFBFD] border border-slate-200/90 rounded-2xl p-6 shadow-sm">
            <h3 className="font-editorial text-lg font-semibold text-slate-950">
              Department Attrition Breakdown
            </h3>
            <p className="text-xs text-slate-500 mt-0.5 mb-4">
              Headcount, exit volume, and voluntary split by department
            </p>
            {analytics.departmentStats.length === 0 ? (
              <p className="text-sm text-slate-500 py-6 text-center">No records in view.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                      <th className="py-2.5 text-left">Department</th>
                      <th className="py-2.5 text-right">Headcount</th>
                      <th className="py-2.5 text-right">Exits</th>
                      <th className="py-2.5 text-right">Voluntary</th>
                      <th className="py-2.5 text-right">Attrition Rate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/60">
                    {analytics.departmentStats.map((row) => (
                      <tr key={row.label} className="hover:bg-white transition-colors">
                        <td className="py-2.5 font-medium text-slate-900">
                          {row.label}
                          {row.isHighest && row.attritionRate > 0 && (
                            <span className="ml-2 text-xs font-semibold text-violet-700">
                              (Highest)
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 text-right tabular-figures text-slate-700">
                          {row.headcount}
                        </td>
                        <td className="py-2.5 text-right tabular-figures text-slate-700">
                          {row.exits}
                        </td>
                        <td className="py-2.5 text-right tabular-figures text-slate-700">
                          {row.voluntaryExits}
                        </td>
                        <td
                          className={`py-2.5 text-right tabular-figures font-semibold ${
                            row.isHighest && row.attritionRate > 0
                              ? 'text-violet-700'
                              : 'text-cyan-800'
                          }`}
                        >
                          {formatPct(row.attritionRate)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="bg-[#FAFBFD] border border-slate-200/90 rounded-2xl p-6 shadow-sm">
            <h3 className="font-editorial text-lg font-semibold text-slate-950">
              Location &amp; Work-Mode Breakdown
            </h3>
            <p className="text-xs text-slate-500 mt-0.5 mb-4">
              Regional office and work-mode attrition distribution
            </p>
            {analytics.locationStats.length === 0 ? (
              <p className="text-sm text-slate-500 py-6 text-center">No records in view.</p>
            ) : (
              <div className="space-y-5">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                        <th className="py-2 text-left">Location</th>
                        <th className="py-2 text-right">Headcount</th>
                        <th className="py-2 text-right">Exits</th>
                        <th className="py-2 text-right">Attrition Rate</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200/60">
                      {analytics.locationStats.map((row) => (
                        <tr key={row.label} className="hover:bg-white transition-colors">
                          <td className="py-2 font-medium text-slate-900">{row.label}</td>
                          <td className="py-2 text-right tabular-figures text-slate-700">
                            {row.headcount}
                          </td>
                          <td className="py-2 text-right tabular-figures text-slate-700">
                            {row.exits}
                          </td>
                          <td className="py-2 text-right tabular-figures font-semibold text-slate-900">
                            {formatPct(row.attritionRate)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="pt-3 border-t border-slate-200/80">
                  <p className="text-xs font-semibold text-slate-500 mb-2.5">By Work Mode</p>
                  <div className="grid grid-cols-3 gap-3">
                    {analytics.workModeStats.map((wm) => (
                      <div
                        key={wm.label}
                        className="p-3.5 rounded-xl bg-white border border-slate-200/80"
                      >
                        <p className="text-xs text-slate-500">{wm.label}</p>
                        <p className="mt-1 text-base font-semibold text-slate-950 tabular-figures">
                          {formatPct(wm.attritionRate)}
                        </p>
                        <p className="text-[11px] text-slate-500 tabular-nums">
                          {wm.exits} / {wm.headcount}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Dataset Upload & Employee Records Table */}
      <div ref={dataWorkspaceRef}>
        <DataExplorerSection
          analytics={analytics}
          filteredRecords={filteredRecords}
          filters={filters}
          datasetMeta={datasetMeta}
          onResetFilters={onResetFilters}
          onDatasetLoaded={onDatasetLoaded}
          onRestoreDefault={onRestoreDefault}
          onDownloadCSV={onDownloadCSV}
        />
      </div>
    </div>
  );
};
