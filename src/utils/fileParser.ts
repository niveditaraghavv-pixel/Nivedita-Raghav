import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { EmployeeRecord } from '../types/hr';

export const REQUIRED_COLUMNS: (keyof EmployeeRecord)[] = [
  'Employee_ID',
  'Department',
  'Job_Level',
  'Location',
  'Gender',
  'Age',
  'Tenure_Years',
  'Annual_CTC_Lakh',
  'Work_Mode',
  'Commute_Minutes',
  'Overtime',
  'Job_Satisfaction',
  'Work_Life_Balance',
  'Manager_Rating',
  'Performance_Rating',
  'Years_Since_Promotion',
  'Training_Hours',
  'Attrition',
  'Exit_Date',
  'Exit_Type',
  'Exit_Reason',
];

const NUMERIC_COLUMNS = new Set<keyof EmployeeRecord>([
  'Age',
  'Tenure_Years',
  'Annual_CTC_Lakh',
  'Commute_Minutes',
  'Job_Satisfaction',
  'Work_Life_Balance',
  'Manager_Rating',
  'Performance_Rating',
  'Years_Since_Promotion',
  'Training_Hours',
]);

export interface ParseResult {
  success: boolean;
  records?: EmployeeRecord[];
  fileName?: string;
  sheetName?: string;
  reportingPeriod?: string;
  error?: string;
}

function excelSerialToISO(serial: number): string {
  // Excel epoch starts 1899-12-30 (accounting for Lotus 1-2-3 leap year bug)
  const utcDays = Math.floor(serial - 25569);
  const utcValue = utcDays * 86400 * 1000;
  const dateInfo = new Date(utcValue);
  if (Number.isNaN(dateInfo.getTime())) return '';
  const y = dateInfo.getUTCFullYear();
  const m = String(dateInfo.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dateInfo.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function normalizeExitDate(val: unknown): string {
  if (val === null || val === undefined || val === '') return '';
  if (typeof val === 'number' && val > 20000 && val < 90000) {
    return excelSerialToISO(val);
  }
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    const y = val.getFullYear();
    const m = String(val.getMonth() + 1).padStart(2, '0');
    const d = String(val.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  const str = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) return str.slice(0, 10);
  // Handle DD/MM/YYYY or MM/DD/YYYY or DD-MM-YYYY fallback
  const parsed = new Date(str);
  if (!Number.isNaN(parsed.getTime())) {
    const y = parsed.getFullYear();
    const m = String(parsed.getMonth() + 1).padStart(2, '0');
    const d = String(parsed.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return str;
}

function validateAndNormalizeRows(
  rawRows: Record<string, unknown>[],
  fileName: string,
  sheetName?: string
): ParseResult {
  if (!rawRows || rawRows.length === 0) {
    return {
      success: false,
      error: `The uploaded file "${fileName}" contains 0 data rows. Please upload a valid HR dataset with employee records.`,
    };
  }

  // Build case-insensitive header lookup from first non-empty row
  const firstRowKeys = Object.keys(rawRows[0]).map((k) => k.replace(/^\uFEFF/, '').trim());
  const keyLookup = new Map<string, string>();
  firstRowKeys.forEach((k) => keyLookup.set(k.toLowerCase(), k));

  const missingColumns: string[] = [];
  const columnMap = new Map<keyof EmployeeRecord, string>();

  for (const reqCol of REQUIRED_COLUMNS) {
    const matched = keyLookup.get(reqCol.toLowerCase());
    if (!matched) {
      missingColumns.push(reqCol);
    } else {
      columnMap.set(reqCol, matched);
    }
  }

  if (missingColumns.length > 0) {
    return {
      success: false,
      error: `Dataset validation failed for "${fileName}". Missing required column(s): ${missingColumns.join(', ')}. Expected all 21 columns matching the official HR_Attrition_Dataset schema.`,
    };
  }

  const normalized: EmployeeRecord[] = [];
  const invalidRowIndices: number[] = [];

  rawRows.forEach((rawRow, idx) => {
    // Re-key trimming BOM/whitespace on raw keys
    const cleanRow: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(rawRow)) {
      cleanRow[k.replace(/^\uFEFF/, '').trim()] = v;
    }

    const empId = String(cleanRow[columnMap.get('Employee_ID')!] ?? '').trim();
    if (!empId) return; // skip completely blank trailing rows

    const attritionRaw = String(cleanRow[columnMap.get('Attrition')!] ?? '').trim();
    const overtimeRaw = String(cleanRow[columnMap.get('Overtime')!] ?? '').trim();

    const attritionNorm =
      attritionRaw.toLowerCase() === 'yes'
        ? 'Yes'
        : attritionRaw.toLowerCase() === 'no'
        ? 'No'
        : null;
    const overtimeNorm =
      overtimeRaw.toLowerCase() === 'yes'
        ? 'Yes'
        : overtimeRaw.toLowerCase() === 'no'
        ? 'No'
        : null;

    if (!attritionNorm || !overtimeNorm) {
      invalidRowIndices.push(idx + 2);
      return;
    }

    const numericValues: Record<string, number> = {};
    for (const numCol of NUMERIC_COLUMNS) {
      const rawVal = cleanRow[columnMap.get(numCol)!];
      const parsed = typeof rawVal === 'number' ? rawVal : Number(String(rawVal ?? '').trim());
      if (Number.isNaN(parsed)) {
        invalidRowIndices.push(idx + 2);
        return;
      }
      numericValues[numCol] = parsed;
    }

    normalized.push({
      Employee_ID: empId,
      Department: String(cleanRow[columnMap.get('Department')!] ?? '').trim(),
      Job_Level: String(cleanRow[columnMap.get('Job_Level')!] ?? '').trim(),
      Location: String(cleanRow[columnMap.get('Location')!] ?? '').trim(),
      Gender: String(cleanRow[columnMap.get('Gender')!] ?? '').trim(),
      Age: numericValues.Age,
      Tenure_Years: numericValues.Tenure_Years,
      Annual_CTC_Lakh: numericValues.Annual_CTC_Lakh,
      Work_Mode: String(cleanRow[columnMap.get('Work_Mode')!] ?? '').trim(),
      Commute_Minutes: numericValues.Commute_Minutes,
      Overtime: overtimeNorm,
      Job_Satisfaction: numericValues.Job_Satisfaction,
      Work_Life_Balance: numericValues.Work_Life_Balance,
      Manager_Rating: numericValues.Manager_Rating,
      Performance_Rating: numericValues.Performance_Rating,
      Years_Since_Promotion: numericValues.Years_Since_Promotion,
      Training_Hours: numericValues.Training_Hours,
      Attrition: attritionNorm,
      Exit_Date: normalizeExitDate(cleanRow[columnMap.get('Exit_Date')!]),
      Exit_Type: String(cleanRow[columnMap.get('Exit_Type')!] ?? '').trim(),
      Exit_Reason: String(cleanRow[columnMap.get('Exit_Reason')!] ?? '').trim(),
    });
  });

  if (normalized.length === 0) {
    return {
      success: false,
      error: `No valid employee records could be parsed from "${fileName}". Check that numeric columns, Attrition (Yes/No), and Overtime (Yes/No) match expected formats.`,
    };
  }

  if (invalidRowIndices.length > 0 && invalidRowIndices.length > normalized.length * 0.25) {
    return {
      success: false,
      error: `Too many invalid rows detected in "${fileName}" (e.g., rows ${invalidRowIndices.slice(0, 5).join(', ')}). Ensure numeric fields and Yes/No flags are cleanly formatted.`,
    };
  }

  const dates = normalized
    .map((r) => r.Exit_Date)
    .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
    .sort();
  const reportingPeriod =
    dates.length > 0 ? `${dates[0]} to ${dates[dates.length - 1]}` : 'Uploaded Dataset Period';

  return {
    success: true,
    records: normalized,
    fileName,
    sheetName,
    reportingPeriod,
  };
}

export async function parseUploadedDataset(file: File): Promise<ParseResult> {
  const lower = file.name.toLowerCase();

  try {
    if (lower.endsWith('.csv')) {
      const text = await file.text();
      const parsed = Papa.parse<Record<string, unknown>>(text.replace(/^\uFEFF/, ''), {
        header: true,
        skipEmptyLines: true,
        transformHeader: (h) => h.replace(/^\uFEFF/, '').trim(),
      });

      if (parsed.errors.length > 0 && parsed.data.length === 0) {
        return {
          success: false,
          error: `CSV parsing error in "${file.name}": ${parsed.errors[0].message}`,
        };
      }

      return validateAndNormalizeRows(parsed.data, file.name);
    }

    if (lower.endsWith('.xlsx') || lower.endsWith('.xls')) {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: 'array', cellDates: false });
      if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
        return {
          success: false,
          error: `Workbook "${file.name}" does not contain any readable sheets.`,
        };
      }

      // Prefer Employee_Data sheet if present (matches HR_Attrition_Dataset.xlsx structure)
      const preferredSheet =
        workbook.SheetNames.find((s) => s.trim().toLowerCase() === 'employee_data') ??
        workbook.SheetNames[0];
      const worksheet = workbook.Sheets[preferredSheet];
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet, {
        defval: '',
        raw: true,
      });

      return validateAndNormalizeRows(rows, file.name, preferredSheet);
    }

    return {
      success: false,
      error: `Unsupported file format for "${file.name}". Please upload an Excel (.xlsx, .xls) or CSV (.csv) file.`,
    };
  } catch (err) {
    return {
      success: false,
      error: `Unable to read "${file.name}": ${err instanceof Error ? err.message : 'Unknown parsing error'}`,
    };
  }
}
