
export interface FormData {
  year: string;
  month: string;
  day: string;
  studentName: string;
  studentId: string;
  department: string;
  phone: string;
  idNumber: string;
  email: string;
  address: string;
  selectedExam: string;
  otherExamName: string;
  examDate: string;
  registrationFee: string;
  selectedCefLevel: string; // 'none', 'B1', 'B2', 'C1', 'C2'
  advisorSignatureRequired: boolean;
  scoreReportFilename: string; // 新增：成績單檔名
}

export const EXAM_OPTIONS = [
  "全民英檢(GEPT)",
  "多益(TOEIC)",
  "通用國際英文能力分級檢定(G-TELP)",
  "托福(TOEFL)",
  "培力英檢(BESTEP)",
  "其他"
];

export const CEF_LEVELS = [
  { id: 'none', label: '不申請獎勵金', amount: 0 },
  { id: 'B1', label: 'B1 進階級', amount: 1500 },
  { id: 'B2', label: 'B2 高階級', amount: 2000 },
  { id: 'C1', label: 'C1 流利級', amount: 2500 },
  { id: 'C2', label: 'C2 精通級', amount: 2500 }
];
