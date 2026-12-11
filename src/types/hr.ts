export type YesNo = 'Yes' | 'No';
export type AttritionStatus = 'Yes' | 'No';
export type ExitType = 'Voluntary' | 'Involuntary' | '';

export interface EmployeeRecord {
  Employee_ID: string;
  Department: string;
  Job_Level: string;
  Location: string;
  Gender: string;
  Age: number;
  Tenure_Years: number;
  Annual_CTC_Lakh: number;
  Work_Mode: string;
  Commute_Minutes: number;
  Overtime: YesNo;
  Job_Satisfaction: number;
  Work_Life_Balance: number;
  Manager_Rating: number;
  Performance_Rating: number;
  Years_Since_Promotion: number;
  Training_Hours: number;
  Attrition: AttritionStatus;
  Exit_Date: string;
  Exit_Type: string;
  Exit_Reason: string;
}

export interface FilterState {
  department: string;
  jobLevel: string;
  location: string;
  overtime: string;
  attrition: string;
}

export type NavSection =
  | 'overview'
  | 'explorer'
  | 'signals'
  | 'story'
  | 'ask'
  | 'data';

export interface DatasetMeta {
  fileName: string;
  isDefault: boolean;
  recordCount: number;
  reportingPeriod: string;
  loadedAt: string;
}
