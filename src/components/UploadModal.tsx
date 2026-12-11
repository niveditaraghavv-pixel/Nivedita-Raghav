import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileSpreadsheet,
  Loader2,
  RotateCcw,
  UploadCloud,
  X,
} from 'lucide-react';
import { DatasetMeta } from '../types/hr';
import { ParseResult, REQUIRED_COLUMNS, parseUploadedDataset } from '../utils/fileParser';

interface UploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  datasetMeta: DatasetMeta;
  onDatasetLoaded: (result: ParseResult) => void;
  onRestoreDefault: () => void;
}

export const UploadModal: React.FC<UploadModalProps> = ({
  isOpen,
  onClose,
  datasetMeta,
  onDatasetLoaded,
  onRestoreDefault,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  const processFile = async (file: File) => {
    setIsParsing(true);
    setStatus(null);
    const result = await parseUploadedDataset(file);
    setIsParsing(false);

    if (result.success && result.records) {
      onDatasetLoaded(result);
      setStatus({
        type: 'success',
        message: `Loaded ${result.records.length.toLocaleString()} validated employee records from "${result.fileName}"${
          result.sheetName ? ` (sheet: ${result.sheetName})` : ''
        }.`,
      });
    } else {
      setStatus({
        type: 'error',
        message: result.error ?? 'Failed to validate the uploaded dataset.',
      });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#050814]/75 backdrop-blur-xs animate-fade-slide-up"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-modal-title"
    >
      <div className="w-full max-w-xl bg-[#FAFBFD] border border-slate-200 rounded-2xl p-6 sm:p-7 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-violet-700">Dataset Ingestion</p>
            <h2
              id="upload-modal-title"
              className="mt-1 font-editorial text-2xl font-semibold text-slate-950"
            >
              Upload Excel or CSV Workforce Data
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Active: <strong className="text-slate-800">{datasetMeta.fileName}</strong> ·{' '}
              <span className="tabular-nums">{datasetMeta.recordCount.toLocaleString()}</span>{' '}
              records
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close upload dialog"
            className="p-2 rounded-xl text-slate-400 hover:text-slate-800 hover:bg-slate-200/60 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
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
          className={`mt-5 rounded-2xl border-2 border-dashed p-7 text-center transition-colors ${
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
          />

          {isParsing ? (
            <div className="py-2 flex flex-col items-center">
              <Loader2 className="w-9 h-9 text-violet-600 animate-spin" />
              <p className="mt-3 text-sm font-semibold text-slate-900">
                Validating 21 schema columns and parsing records...
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Processing locally in your browser via SheetJS &amp; PapaParse
              </p>
            </div>
          ) : (
            <>
              {datasetMeta.isDefault ? (
                <FileSpreadsheet className="w-9 h-9 mx-auto text-violet-600" />
              ) : (
                <UploadCloud className="w-9 h-9 mx-auto text-violet-600" />
              )}
              <p className="mt-3 text-sm font-semibold text-slate-900">
                {datasetMeta.isDefault
                  ? 'No custom dataset uploaded yet — drop a file or browse'
                  : 'Drop a replacement .xlsx, .xls, or .csv file here, or choose from device'}
              </p>
              <p className="mt-1.5 text-xs text-slate-500 max-w-md mx-auto">
                Validates all {REQUIRED_COLUMNS.length} HR columns and automatically selects the{' '}
                <code className="font-mono text-slate-700">Employee_Data</code> sheet for
                multi-sheet Excel files.
              </p>
              <button
                type="button"
                disabled={isParsing}
                onClick={() => fileInputRef.current?.click()}
                className="mt-4 h-10 px-5 rounded-xl bg-violet-600 hover:bg-violet-700 disabled:opacity-60 text-white text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <UploadCloud className="w-4 h-4 shrink-0" />
                <span>Select File</span>
              </button>
            </>
          )}
        </div>

        {status && (
          <div
            role="alert"
            className={`mt-4 rounded-xl border px-4 py-3 text-xs sm:text-sm flex items-start gap-2.5 ${
              status.type === 'success'
                ? 'bg-cyan-50 border-cyan-200 text-cyan-950'
                : 'bg-red-50 border-red-200 text-red-900'
            }`}
          >
            {status.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 mt-0.5 text-cyan-700 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 mt-0.5 text-red-700 shrink-0" />
            )}
            <span>{status.message}</span>
          </div>
        )}

        <div className="mt-5 pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
          {!datasetMeta.isDefault ? (
            <button
              type="button"
              onClick={() => {
                onRestoreDefault();
                setStatus({
                  type: 'success',
                  message: 'Restored built-in official dataset (1,200 employee records).',
                });
              }}
              className="h-9 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-xs font-medium text-slate-800 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restore Built-In Dataset (1,200)</span>
            </button>
          ) : (
            <span className="text-xs text-slate-400">Using built-in official dataset</span>
          )}
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 rounded-xl bg-[#0A1124] hover:bg-slate-800 text-white text-xs font-medium transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
