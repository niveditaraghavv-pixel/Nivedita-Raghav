import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  FileSpreadsheet,
  Loader2,
  RotateCcw,
  Search,
  UploadCloud,
  UserCheck,
  UserMinus,
} from 'lucide-react';
import { DatasetMeta, EmployeeRecord, FilterState } from '../types/hr';
import { AnalyticsResult, formatPct } from '../utils/analytics';
import { ParseResult, REQUIRED_COLUMNS, parseUploadedDataset } from '../utils/fileParser';

interface DataExplorerSectionProps {
  analytics: AnalyticsResult;
  filteredRecords: EmployeeRecord[];
  filters: FilterState;
  datasetMeta: DatasetMeta;
  onResetFilters: () => void;
  onDatasetLoaded: (result: ParseResult) => void;
  onRestoreDefault: () => void;
  onDownloadCSV: () => void;
}

type SortKey = keyof EmployeeRecord;
type SortDir = 'asc' | 'desc';

const DISPLAY_COLUMNS: { key: SortKey; label: string; numeric?: boolean }[] = [
  { key: 'Employee_ID', label: 'Employee ID' },
  { key: 'Department', label: 'Department' },
  { key: 'Job_Level', label: 'Job Level' },
  { key: 'Location', label: 'Location' },
  { key: 'Work_Mode', label: 'Work Mode' },
  { key: 'Tenure_Years', label: 'Tenure (Yrs)', numeric: true },
  { key: 'Annual_CTC_Lakh', label: 'CTC (₹L)', numeric: true },
  { key: 'Overtime', label: 'Overtime' },
  { key: 'Job_Satisfaction', label: 'Job Sat.', numeric: true },
  { key: 'Work_Life_Balance', label: 'WLB', numeric: true },
  { key: 'Manager_Rating', label: 'Mgr Rating', numeric: true },
  { key: 'Performance_Rating', label: 'Perf.', numeric: true },
  { key: 'Years_Since_Promotion', label: 'Promo Wait', numeric: true },
  { key: 'Attrition', label: 'Status' },
  { key: 'Exit_Date', label: 'Exit Date' },
  { key: 'Exit_Type', label: 'Exit Type' },
  { key: 'Exit_Reason', label: 'Exit Reason' },
];

export const DataExplorerSection: React.FC<DataExplorerSectionProps> = ({
  analytics,
  filteredRecords,
  filters,
  datasetMeta,
  onResetFilters,
  onDatasetLoaded,
  onRestoreDefault,
  onDownloadCSV,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('Employee_ID');
  const [sortDir, setSortDir] = useState<SortDir>('asc');
  const [pageSize, setPageSize] = useState<number>(15);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [isDragging, setIsDragging] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const hasActiveFilters =
    filters.department !== 'All' ||
    filters.jobLevel !== 'All' ||
    filters.location !== 'All' ||
    filters.overtime !== 'All' ||
    filters.attrition !== 'All';

  useEffect(() => {
    setCurrentPage(1);
  }, [filteredRecords]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
    setCurrentPage(1);
  };

  const searchedRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return filteredRecords;
    return filteredRecords.filter(
      (r) =>
        r.Employee_ID.toLowerCase().includes(q) ||
        r.Department.toLowerCase().includes(q) ||
        r.Location.toLowerCase().includes(q) ||
        r.Exit_Reason.toLowerCase().includes(q)
    );
  }, [filteredRecords, searchQuery]);

  const sortedRecords = useMemo(() => {
    const copy = [...searchedRecords];
    copy.sort((a, b) => {
      const va = a[sortKey];
      const vb = b[sortKey];
      if (typeof va === 'number' && typeof vb === 'number') {
        return sortDir === 'asc' ? va - vb : vb - va;
      }
      const sa = String(va ?? '');
      const sb = String(vb ?? '');
      const cmp = sa.localeCompare(sb, undefined, { numeric: true, sensitivity: 'base' });
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return copy;
  }, [searchedRecords, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(sortedRecords.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const pageStart = (safePage - 1) * pageSize;
  const pagedRecords = sortedRecords.slice(pageStart, pageStart + pageSize);

  const processFile = async (file: File) => {
    setIsParsing(true);
    setUploadStatus(null);
    const result = await parseUploadedDataset(file);
    setIsParsing(false);

    if (result.success && result.records) {
      onDatasetLoaded(result);
      setCurrentPage(1);
      setSearchQuery('');
      setUploadStatus({
        type: 'success',
        message: `Loaded ${result.records.length.toLocaleString()} validated employee records from "${result.fileName}"${
          result.sheetName ? ` (sheet: ${result.sheetName})` : ''
        }. All KPIs, charts, signals, Story Desk, Ask the Data, and table rows have updated.`,
      });
    } else {
      setUploadStatus({
        type: 'error',
        message: result.error ?? 'Failed to validate the uploaded file.',
      });
    }
  };

  return (
    <div className="space-y-8">
      {/* Masthead */}
      <div className="px-1">
        <p className="text-xs font-semibold text-cyan-300 tracking-wide">
          RetenSight · Data Explorer
        </p>
        <h2 className="mt-1 font-editorial text-2xl sm:text-3xl font-semibold text-white">
          Workforce Records &amp; Dataset Ingestion
        </h2>
        <p className="mt-1 text-sm text-slate-300 max-w-2xl">
          Search, sort, and export filtered workforce records by Employee_ID or upload a compatible
          Excel or CSV dataset for instant RetenSight analysis.
        </p>
      </div>

      {/* Dataset Upload Panel */}
      <div className="lavender-card border rounded-3xl p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-4">
          <div>
            <h3 className="font-editorial text-xl font-semibold text-indigo-950">
              Upload Compatible HR Dataset (.xlsx, .xls, .csv)
            </h3>
            <p className="mt-1 text-xs sm:text-sm text-slate-600">
              Active source: <strong className="text-slate-900">{datasetMeta.fileName}</strong> ·{' '}
              <span className="tabular-nums">{datasetMeta.recordCount.toLocaleString()}</span>{' '}
              records · {datasetMeta.reportingPeriod}
            </p>
          </div>
          {!datasetMeta.isDefault && (
            <button
              type="button"
              onClick={() => {
                onRestoreDefault();
                setCurrentPage(1);
                setSearchQuery('');
                setUploadStatus({
                  type: 'success',
                  message:
                    'Restored built-in dataset (1,200 employee records, 1 Apr 2025 – 31 Mar 2026).',
                });
              }}
              className="h-10 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-sm font-medium text-slate-800 inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 shrink-0" />
              <span>Restore Built-In Dataset (1,200)</span>
            </button>
          )}
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            if (!isParsing) setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            if (isParsing) return;
            const file = e.dataTransfer.files?.[0];
            if (file) void processFile(file);
          }}
          className={`rounded-2xl border-2 border-dashed p-6 text-center transition-colors ${
            isParsing
              ? 'border-violet-400 bg-violet-50/40'
              : isDragging
              ? 'border-violet-600 bg-violet-50/70'
              : 'border-slate-300 bg-white hover:border-violet-400'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void processFile(file);
              e.target.value = '';
            }}
            className="hidden"
            aria-label="Upload Excel or CSV HR dataset"
          />
          {isParsing ? (
            <div className="py-2 flex flex-col items-center">
              <Loader2 className="w-8 h-8 text-violet-600 animate-spin" />
              <p className="mt-3 text-sm font-semibold text-slate-900">
                Validating 21 schema columns and parsing employee records...
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Running client-side SheetJS / PapaParse validation
              </p>
            </div>
          ) : (
            <>
              {datasetMeta.isDefault ? (
                <FileSpreadsheet className="w-8 h-8 mx-auto text-violet-600" />
              ) : (
                <UploadCloud className="w-8 h-8 mx-auto text-violet-600" />
              )}
              <p className="mt-2.5 text-sm font-semibold text-slate-900">
                {datasetMeta.isDefault
                  ? 'Ready for a custom Excel (.xlsx) or CSV (.csv) dataset'
                  : 'Drag and drop a replacement Excel (.xlsx) or CSV (.csv) file here'}
              </p>
              <p className="mt-1 text-xs text-slate-500 max-w-xl mx-auto">
                {datasetMeta.isDefault ? (
                  <>
                    Currently analysing the preloaded {datasetMeta.recordCount.toLocaleString()}
                    -record official dataset. Drop any file matching the {REQUIRED_COLUMNS.length}
                    -column <code className="font-mono text-slate-700">Employee_Data</code> schema
                    to swap instantly in your browser.
                  </>
                ) : (
                  <>
                    Currently analysing uploaded file{' '}
                    <strong className="text-slate-700">{datasetMeta.fileName}</strong> (
                    {datasetMeta.recordCount.toLocaleString()} records). Drop a new{' '}
                    {REQUIRED_COLUMNS.length}-column{' '}
                    <code className="font-mono text-slate-700">Employee_Data</code> file to replace
                    it, or restore the built-in dataset above.
                  </>
                )}
              </p>
              <button
                type="button"
                disabled={isParsing}
                onClick={() => fileInputRef.current?.click()}
                className="mt-4 h-10 px-5 rounded-xl bg-violet-600 hover:bg-violet-700 disabled:opacity-60 text-white text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <UploadCloud className="w-4 h-4 shrink-0" />
                <span>Select Excel or CSV File</span>
              </button>
            </>
          )}
        </div>

        {uploadStatus && (
          <div
            role="alert"
            className={`mt-4 rounded-xl border px-4 py-3 text-sm flex items-start gap-2.5 ${
              uploadStatus.type === 'success'
                ? 'bg-cyan-50 border-cyan-200 text-cyan-950'
                : 'bg-red-50 border-red-200 text-red-900'
            }`}
          >
            {uploadStatus.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 mt-0.5 text-cyan-700 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 mt-0.5 text-red-700 shrink-0" />
            )}
            <span>{uploadStatus.message}</span>
          </div>
        )}
      </div>

      {/* Data Explorer Table Card */}
      <div className="lavender-card border rounded-3xl shadow-sm overflow-hidden">
        {/* Filtered Summary Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-[#14173A] to-[#1D1B49] text-slate-100 border-b border-violet-300/20 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs">
            <div>
              <span className="text-slate-400">Filtered Headcount</span>
              <p className="text-base font-semibold text-white tabular-figures">
                {analytics.totalHeadcount.toLocaleString()}
              </p>
            </div>
            <div>
              <span className="text-slate-400">Filtered Exits</span>
              <p className="text-base font-semibold text-violet-300 tabular-figures">
                {analytics.totalExits.toLocaleString()}{' '}
                <span className="text-xs font-normal text-slate-400">
                  ({formatPct(analytics.overallAttritionRate)})
                </span>
              </p>
            </div>
            <div>
              <span className="text-slate-400">Active Employees</span>
              <p className="text-base font-semibold text-cyan-300 tabular-figures">
                {analytics.totalStayed.toLocaleString()}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-300">
            <span className="tabular-nums">
              Displaying <strong className="text-white">{sortedRecords.length.toLocaleString()}</strong>{' '}
              {searchQuery.trim()
                ? `of ${filteredRecords.length.toLocaleString()} filtered `
                : ''}
              record{sortedRecords.length === 1 ? '' : 's'}
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={onResetFilters}
                className="h-8 px-3 rounded-lg border border-slate-700 bg-slate-800/80 hover:bg-slate-700 text-xs font-medium text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Filters</span>
              </button>
            )}
          </div>
        </div>

        {/* Search & CSV Download Bar */}
        <div className="p-6 border-b border-violet-200/75 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h3 className="font-editorial text-xl font-semibold text-indigo-950">
              Employee Records Table
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Indexed by Employee_ID with organizational and attrition attributes (personal
              demographics omitted from default view)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search ID, dept, reason..."
                aria-label="Search employee records"
                className="h-10 pl-9 pr-3 w-56 sm:w-64 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:border-violet-600 focus:outline-none focus:ring-2 focus:ring-violet-500/20"
              />
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-slate-600">
              <span>Rows</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="h-10 px-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:border-violet-600 focus:outline-none"
              >
                <option value={15}>15</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
              </select>
            </label>

            <button
              type="button"
              onClick={onDownloadCSV}
              disabled={filteredRecords.length === 0}
              className="h-10 px-4 rounded-xl bg-[#0A1124] hover:bg-violet-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>Download Filtered CSV</span>
            </button>
          </div>
        </div>

        {pagedRecords.length === 0 ? (
          <div className="p-12 text-center bg-white space-y-3">
            <p className="text-sm font-semibold text-slate-900">No matching employee records found</p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              {searchQuery
                ? `No records match "${searchQuery}" within the currently filtered slice.`
                : 'Try resetting active filters to restore employee records.'}
            </p>
            {(searchQuery || hasActiveFilters) && (
              <div className="pt-1 flex items-center justify-center gap-2">
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="h-9 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
                  >
                    Clear Search
                  </button>
                )}
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={onResetFilters}
                    className="h-9 px-3.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-xs font-medium text-white cursor-pointer"
                  >
                    Reset Filters
                  </button>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto bg-white">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-[#F6F2FF] border-b border-violet-200/80 text-indigo-950/80">
                  {DISPLAY_COLUMNS.map((col) => {
                    const isSorted = sortKey === col.key;
                    return (
                      <th
                        key={col.key}
                        className={`py-3 px-3 font-semibold whitespace-nowrap select-none ${
                          col.numeric ? 'text-right' : 'text-left'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => handleSort(col.key)}
                          className={`inline-flex items-center gap-1 hover:text-slate-950 cursor-pointer ${
                            col.numeric ? 'flex-row-reverse' : ''
                          }`}
                        >
                          <span>{col.label}</span>
                          {isSorted ? (
                            sortDir === 'asc' ? (
                              <ArrowUp className="w-3.5 h-3.5 text-violet-600" />
                            ) : (
                              <ArrowDown className="w-3.5 h-3.5 text-violet-600" />
                            )
                          ) : (
                            <ArrowUpDown className="w-3 h-3 text-slate-400" />
                          )}
                        </button>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pagedRecords.map((row) => {
                  const isExited = row.Attrition === 'Yes';
                  return (
                    <tr
                      key={row.Employee_ID}
                      className={`transition-colors ${
                        isExited
                          ? 'bg-violet-50/35 hover:bg-violet-50/70'
                          : 'hover:bg-slate-50/90'
                      }`}
                    >
                      <td className="py-2.5 px-3 font-mono font-medium text-slate-950 whitespace-nowrap">
                        {row.Employee_ID}
                      </td>
                      <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">
                        {row.Department}
                      </td>
                      <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">
                        {row.Job_Level}
                      </td>
                      <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">
                        {row.Location}
                      </td>
                      <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">
                        {row.Work_Mode}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-figures text-slate-700 whitespace-nowrap">
                        {row.Tenure_Years.toFixed(1)}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-figures text-slate-700 whitespace-nowrap">
                        ₹{row.Annual_CTC_Lakh.toFixed(2)}L
                      </td>
                      <td
                        className={`py-2.5 px-3 whitespace-nowrap font-medium ${
                          row.Overtime === 'Yes' ? 'text-violet-700' : 'text-slate-600'
                        }`}
                      >
                        {row.Overtime}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-figures text-slate-700">
                        {row.Job_Satisfaction}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-figures text-slate-700">
                        {row.Work_Life_Balance}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-figures text-slate-700">
                        {row.Manager_Rating}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-figures text-slate-700">
                        {row.Performance_Rating}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-figures text-slate-700">
                        {row.Years_Since_Promotion.toFixed(1)}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap font-semibold">
                        {isExited ? (
                          <span className="inline-flex items-center gap-1.5 text-violet-700">
                            <UserMinus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>Exited</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-cyan-800">
                            <UserCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>Active</span>
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-slate-600 whitespace-nowrap">
                        {row.Exit_Date || '—'}
                      </td>
                      <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">
                        {row.Exit_Type || '—'}
                      </td>
                      <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">
                        {row.Exit_Reason || '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        <div className="px-6 py-3.5 border-t border-violet-200/75 bg-[#FAF7FF] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600">
          <span className="tabular-nums">
            Showing{' '}
            <strong>
              {sortedRecords.length === 0 ? 0 : pageStart + 1}–
              {Math.min(pageStart + pageSize, sortedRecords.length)}
            </strong>{' '}
            of <strong>{sortedRecords.length.toLocaleString()}</strong> records
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="h-9 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center gap-1 font-medium text-slate-700 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Prev</span>
            </button>
            <span className="px-2 tabular-nums font-medium text-slate-800">
              Page {safePage} of {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="h-9 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center gap-1 font-medium text-slate-700 cursor-pointer"
            >
              <span>Next</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
