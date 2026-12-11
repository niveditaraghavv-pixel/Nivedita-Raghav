import React from 'react';
import { Filter, RotateCcw, X } from 'lucide-react';
import { FilterState } from '../types/hr';

interface FilterBarProps {
  filters: FilterState;
  options: {
    departments: string[];
    jobLevels: string[];
    locations: string[];
    overtimeOptions: readonly string[];
    attritionOptions: readonly string[];
  };
  totalCount: number;
  filteredCount: number;
  filteredExits: number;
  onChangeFilter: (key: keyof FilterState, value: string) => void;
  onResetFilters: () => void;
}

export const FilterBar: React.FC<FilterBarProps> = ({
  filters,
  options,
  totalCount,
  filteredCount,
  filteredExits,
  onChangeFilter,
  onResetFilters,
}) => {
  const activeFilterChips: { key: keyof FilterState; label: string; displayValue: string }[] = [];
  if (filters.department !== 'All') {
    activeFilterChips.push({
      key: 'department',
      label: 'Department',
      displayValue: filters.department,
    });
  }
  if (filters.jobLevel !== 'All') {
    activeFilterChips.push({
      key: 'jobLevel',
      label: 'Job Level',
      displayValue: filters.jobLevel,
    });
  }
  if (filters.location !== 'All') {
    activeFilterChips.push({
      key: 'location',
      label: 'Location',
      displayValue: filters.location,
    });
  }
  if (filters.overtime !== 'All') {
    activeFilterChips.push({
      key: 'overtime',
      label: 'Overtime',
      displayValue: filters.overtime,
    });
  }
  if (filters.attrition !== 'All') {
    activeFilterChips.push({
      key: 'attrition',
      label: 'Attrition',
      displayValue: filters.attrition === 'Yes' ? 'Exited (Yes)' : 'Active (No)',
    });
  }

  const hasActiveFilters = activeFilterChips.length > 0;

  return (
    <section
      aria-label="Workforce Filters"
      className="lavender-card border rounded-3xl p-5 sm:p-6 shadow-sm"
    >
      <div className="flex flex-col xl:flex-row xl:items-end gap-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 flex-1">
          {/* Department */}
          <label className="block">
            <span className="block text-xs font-semibold text-slate-600 mb-1.5">Department</span>
            <select
              value={filters.department}
              onChange={(e) => onChangeFilter('department', e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-violet-200/90 bg-white text-sm text-indigo-950 focus:border-violet-600 focus:outline-none focus:ring-2 focus:ring-violet-400/30 transition-all"
            >
              <option value="All">All Departments</option>
              {options.departments.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </label>

          {/* Job Level */}
          <label className="block">
            <span className="block text-xs font-semibold text-slate-600 mb-1.5">Job Level</span>
            <select
              value={filters.jobLevel}
              onChange={(e) => onChangeFilter('jobLevel', e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-violet-200/90 bg-white text-sm text-indigo-950 focus:border-violet-600 focus:outline-none focus:ring-2 focus:ring-violet-400/30 transition-all"
            >
              <option value="All">All Job Levels</option>
              {options.jobLevels.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
            </select>
          </label>

          {/* Location */}
          <label className="block">
            <span className="block text-xs font-semibold text-slate-600 mb-1.5">Location</span>
            <select
              value={filters.location}
              onChange={(e) => onChangeFilter('location', e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-violet-200/90 bg-white text-sm text-indigo-950 focus:border-violet-600 focus:outline-none focus:ring-2 focus:ring-violet-400/30 transition-all"
            >
              <option value="All">All Locations</option>
              {options.locations.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>
          </label>

          {/* Overtime */}
          <label className="block">
            <span className="block text-xs font-semibold text-slate-600 mb-1.5">Overtime</span>
            <select
              value={filters.overtime}
              onChange={(e) => onChangeFilter('overtime', e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-violet-200/90 bg-white text-sm text-indigo-950 focus:border-violet-600 focus:outline-none focus:ring-2 focus:ring-violet-400/30 transition-all"
            >
              <option value="All">All (Yes &amp; No)</option>
              {options.overtimeOptions.map((ot) => (
                <option key={ot} value={ot}>
                  {ot}
                </option>
              ))}
            </select>
          </label>

          {/* Attrition Status */}
          <label className="block">
            <span className="block text-xs font-semibold text-slate-600 mb-1.5">Attrition</span>
            <select
              value={filters.attrition}
              onChange={(e) => onChangeFilter('attrition', e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-violet-200/90 bg-white text-sm text-indigo-950 focus:border-violet-600 focus:outline-none focus:ring-2 focus:ring-violet-400/30 transition-all"
            >
              <option value="All">All Statuses</option>
              {options.attritionOptions.map((status) => (
                <option key={status} value={status}>
                  {status === 'Yes' ? 'Exited (Yes)' : 'Active (No)'}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* Reset Button */}
        <div className="flex items-center justify-between xl:justify-end gap-3 shrink-0">
          <button
            type="button"
            onClick={onResetFilters}
            disabled={!hasActiveFilters}
            className={`h-10 px-4 rounded-xl text-sm font-medium inline-flex items-center gap-2 transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 ${
              hasActiveFilters
                ? 'bg-[#171842] text-white hover:bg-violet-700 cursor-pointer shadow-xs'
                : 'bg-violet-100/70 text-violet-300 cursor-not-allowed'
            }`}
          >
            <RotateCcw className="w-4 h-4 shrink-0" />
            <span>Reset Filters</span>
          </button>
        </div>
      </div>

      {/* Interactive Active-Filter Chips + Cohort Telemetry */}
      <div className="mt-4 pt-3.5 border-t border-violet-200/75 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
          <div className="flex flex-wrap items-center gap-2">
            <Filter className="w-3.5 h-3.5 text-violet-600 shrink-0" />
            <span>
              Active Cohort:{' '}
              <strong className="font-semibold text-indigo-950 tabular-nums">
                {filteredCount.toLocaleString()}
              </strong>{' '}
              of{' '}
              <span className="tabular-nums">{totalCount.toLocaleString()}</span> employees
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <strong className="font-semibold text-indigo-950 tabular-nums">
                {filteredExits.toLocaleString()}
              </strong>{' '}
              recorded exits
            </span>
          </div>
          {hasActiveFilters && (
            <span className="text-violet-700 font-medium">
              All KPIs, charts, Story Desk, Ask the Data &amp; table updated
            </span>
          )}
        </div>

        {hasActiveFilters && (
          <div className="flex flex-wrap items-center gap-2" aria-label="Active filter chips">
            <span className="text-[11px] font-semibold text-slate-500 mr-1">Active Filters:</span>
            {activeFilterChips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={() => onChangeFilter(chip.key, 'All')}
                aria-label={`Remove ${chip.label} filter (${chip.displayValue})`}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-violet-100/80 hover:bg-violet-200/80 border border-violet-200 text-xs font-medium text-violet-950 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
              >
                <span className="text-violet-700">{chip.label}:</span>
                <span>{chip.displayValue}</span>
                <X className="w-3.5 h-3.5 text-violet-700 shrink-0" />
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
