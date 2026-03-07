import React, { useState, useRef, useEffect } from 'react';
import { FormData, EXAM_OPTIONS, CEF_LEVELS } from './types';
import FormPreview from './components/FormPreview';
import { GoogleGenAI } from '@google/genai';
import { PDFDocument } from 'pdf-lib';
import html2canvas from 'html2canvas';
import {
  FileText,
  Download,
  User,
  BookOpen,
  CreditCard,
  Mail,
  CheckCircle2,
  FileUp,
  AlertCircle,
  X,
  Calculator,
  Info,
  ArrowLeft,
  FileCheck,
  Save,
  RotateCcw,
  Sparkles,
  Loader2,
} from 'lucide-react';

const STORAGE_KEY = 'must_subsidy_form_draft';

// ===== PDF constants =====
const PDF_PAGE = { w: 595, h: 842 }; // A4 @ 72dpi
const CAPTURE_PAGE = { w: 794, h: 1122 }; // A4 @ 96dpi

// ===== utils =====
const withTimeout = async <T,>(p: Promise<T>, ms: number, label: string) => {
  let t: ReturnType<typeof setTimeout>;
  const timeout = new Promise<never>((_, reject) => {
    t = setTimeout(() => reject(new Error(`${label} timeout after ${ms}ms`)), ms);
  });
  try {
    return await Promise.race([p, timeout]);
  } finally {
    clearTimeout(t!);
  }
};

const canvasToPngBytes = async (canvas: HTMLCanvasElement) => {
  return await new Promise<Uint8Array>((resolve, reject) => {
    canvas.toBlob(async (blob) => {
      if (!blob) {
        reject(new Error('canvas.toBlob() failed'));
        return;
      }
      const ab = await blob.arrayBuffer();
      resolve(new Uint8Array(ab));
    }, 'image/png');
  });
};

const downloadBlob = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob);

  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);

  setTimeout(() => {
    try {
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (_) {
      // ignore
    }
  }, 300);

  setTimeout(() => URL.revokeObjectURL(url), 10000);
};

const App: React.FC = () => {
  const [formData, setFormData] = useState<FormData>({
    year: new Date().getFullYear().toString(),
    month: (new Date().getMonth() + 1).toString(),
    day: new Date().getDate().toString(),
    studentName: '',
    studentId: '',
    department: '',
    phone: '',
    idNumber: '',
    email: '',
    address: '',
    selectedExam: '',
    otherExamName: '',
    examDate: '',
    registrationFee: '',
    selectedCefLevel: 'none',
    advisorSignatureRequired: false,
    scoreReportFilename: '',
  });

  const [scoreReportFile, setScoreReportFile] = useState<File | null>(null);
  const [scoreReportUrl, setScoreReportUrl] = useState<string>('');
  const [isPreview, setIsPreview] = useState(false);
  const [showError, setShowError] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isFormattingAddress, setIsFormattingAddress] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const printContainerRef = useRef<HTMLDivElement>(null);

  const subsidyFromFee =
    formData.selectedExam === '培力英檢(BESTEP)'
      ? 0
      : formData.registrationFee
        ? Math.floor(parseInt(formData.registrationFee, 10) / 2)
        : 0;

  const subsidyFromLevel =
    CEF_LEVELS.find((l) => l.id === formData.selectedCefLevel)?.amount || 0;

  const totalSubsidy = subsidyFromFee + subsidyFromLevel;

  useEffect(() => {
    const savedDraft = localStorage.getItem(STORAGE_KEY);
    if (savedDraft) {
      try {
        const parsed = JSON.parse(savedDraft);
        setFormData((prev) => ({ ...prev, ...parsed, scoreReportFilename: '' }));
      } catch (e) {
        console.error('Failed to parse draft', e);
      }
    }
  }, []);

  useEffect(() => {
    return () => {
      if (scoreReportUrl) URL.revokeObjectURL(scoreReportUrl);
    };
  }, [scoreReportUrl]);

  const saveDraft = () => {
    setSaveStatus('saving');
    const { scoreReportFilename, ...rest } = formData;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(rest));
    setTimeout(() => {
      setSaveStatus('saved');
      setTimeout(() => setSaveStatus('idle'), 3000);
    }, 500);
  };

  const clearFile = () => {
    if (scoreReportUrl) URL.revokeObjectURL(scoreReportUrl);
    setScoreReportFile(null);
    setScoreReportUrl('');
    setFormData((prev) => ({ ...prev, scoreReportFilename: '' }));
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const clearForm = () => {
    if (window.confirm('確定要清除所有填寫內容與暫存草稿嗎？')) {
      localStorage.removeItem(STORAGE_KEY);
      setFormData({
        year: new Date().getFullYear().toString(),
        month: (new Date().getMonth() + 1).toString(),
        day: new Date().getDate().toString(),
        studentName: '',
        studentId: '',
        department: '',
        phone: '',
        idNumber: '',
        email: '',
        address: '',
        selectedExam: '',
        otherExamName: '',
        examDate: '',
        registrationFee: '',
        selectedCefLevel: 'none',
        advisorSignatureRequired: false,
        scoreReportFilename: '',
      });
      clearFile();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const generatePDF = async () => {
    if (!printContainerRef.current) {
      alert('找不到列印容器，請重新整理頁面。');
      return;
    }

    setIsGenerating(true);

    try {
      if ((document as any).fonts?.ready) {
        await (document as any).fonts.ready;
      }

      const pdfDoc = await PDFDocument.create();
      const container = printContainerRef.current;

      const addPageFromElement = async (selector: string) => {
        const element = container.querySelector(selector) as HTMLElement | null;
        if (!element) throw new Error(`Element not found: ${selector}`);

        const canvas = await withTimeout(
          html2canvas(element, {
            scale: 2,
            useCORS: true,
            logging: false,
            backgroundColor: '#ffffff',
            width: CAPTURE_PAGE.w,
            height: CAPTURE_PAGE.h,
            windowWidth: CAPTURE_PAGE.w,
            windowHeight: CAPTURE_PAGE.h,
            scrollX: 0,
            scrollY: 0,
            removeContainer: true,
            onclone: (clonedDoc) => {
              clonedDoc.querySelectorAll('.page-container').forEach((p) => {
                const page = p as HTMLElement;
                page.style.width = `${CAPTURE_PAGE.w}px`;
                page.style.height = `${CAPTURE_PAGE.h}px`;
                page.style.boxSizing = 'border-box';
                page.style.transform = 'none';
                page.style.overflow = 'visible';
                page.style.background = '#ffffff';
              });

              clonedDoc.querySelectorAll('.shadow-2xl').forEach((n) => {
                (n as HTMLElement).style.boxShadow = 'none';
              });

              const body = clonedDoc.body as HTMLBodyElement;
              const html = clonedDoc.documentElement as HTMLElement;
              body.style.background = '#ffffff';
              html.style.background = '#ffffff';
            },
          }),
          60000,
          `html2canvas(${selector})`
        );

        const pngBytes = await withTimeout(
          canvasToPngBytes(canvas),
          10000,
          `canvasToPngBytes(${selector})`
        );

        const img = await pdfDoc.embedPng(pngBytes);

        const page = pdfDoc.addPage([PDF_PAGE.w, PDF_PAGE.h]);
        page.drawImage(img, {
          x: 0,
          y: 0,
          width: PDF_PAGE.w,
          height: PDF_PAGE.h,
        });
      };

      await addPageFromElement('.form-page-1');

      if (scoreReportFile && scoreReportFile.type === 'application/pdf') {
        const attachmentBytes = await withTimeout(
          scoreReportFile.arrayBuffer(),
          20000,
          'scoreReportFile.arrayBuffer'
        );
        const attachmentDoc = await withTimeout(
          PDFDocument.load(attachmentBytes),
          20000,
          'PDFDocument.load(attachment)'
        );
        const copiedPages = await withTimeout(
          pdfDoc.copyPages(attachmentDoc, attachmentDoc.getPageIndices()),
          20000,
          'pdfDoc.copyPages(attachment)'
        );
        copiedPages.forEach((p) => pdfDoc.addPage(p));
      } else {
        await addPageFromElement('.form-page-2');
      }

      await addPageFromElement('.form-page-3');

      const pdfBytes = await withTimeout(pdfDoc.save(), 30000, 'pdfDoc.save');
      const blob = new Blob([pdfBytes], { type: 'application/pdf' });
      const filename = `${formData.studentId || ''}_${formData.studentName || '未命名'}_外語證照獎勵申請書.pdf`;

      downloadBlob(blob, filename);
    } catch (error) {
      console.error('PDF generation error:', error);
      alert(
        'PDF 產生失敗。\n錯誤訊息: ' +
          (error instanceof Error ? error.message : String(error))
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.type !== 'application/pdf') {
        alert('請上傳 PDF 格式的檔案');
        if (fileInputRef.current) fileInputRef.current.value = '';
        return;
      }
      if (scoreReportUrl) URL.revokeObjectURL(scoreReportUrl);
      const url = URL.createObjectURL(file);
      setScoreReportFile(file);
      setScoreReportUrl(url);
      setFormData((prev) => ({ ...prev, scoreReportFilename: file.name }));
    }
  };

  const handleFormatAddress = async () => {
    if (!formData.address.trim()) return;

    setIsFormattingAddress(true);
    try {
      const ai = new GoogleGenAI({ apiKey: (process as any).env?.API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `將以下台灣地址格式化為正式地址（包含縣市、鄉鎮市區、道路、段、巷、弄、號、樓），並補全可能的遺漏資訊。
輸入地址：${formData.address}
規則：只返回格式化後的地址字串，不要有其他文字說明。`,
      });

      const formatted = response.text?.trim();
      if (formatted) {
        setFormData((prev) => ({ ...prev, address: formatted }));
      }
    } catch (error) {
      console.error('Address formatting error:', error);
    } finally {
      setIsFormattingAddress(false);
    }
  };

  const isFormValid = () => {
    const requiredFields = [
      formData.studentName,
      formData.studentId,
      formData.idNumber,
      formData.department,
      formData.phone,
      formData.email,
      formData.address,
      formData.selectedExam,
      formData.examDate,
      formData.scoreReportFilename,
    ];

    const feeValid =
      formData.selectedExam === '培力英檢(BESTEP)' ||
      (formData.registrationFee !== '' && parseInt(formData.registrationFee, 10) > 0);

    const otherValid =
      formData.selectedExam !== '其他' || formData.otherExamName !== '';

    return requiredFields.every((field) => field.trim() !== '') && feeValid && otherValid;
  };

  const togglePreview = () => {
    if (!isPreview && !isFormValid()) {
      setShowError(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (!isPreview) saveDraft();
    setIsPreview(!isPreview);
    setShowError(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setShowError(false);
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-indigo-700 text-white p-5 shadow-lg no-print sticky top-0 z-50">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/10 rounded-lg">
              <FileText size={28} className="text-indigo-100" />
            </div>
            <div className="hidden sm:block">
              <h1 className="text-xl md:text-2xl font-bold tracking-tight">明新科技大學</h1>
              <p className="text-indigo-200 text-[10px] md:text-xs uppercase font-semibold tracking-widest">
                雙語教育中心
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 md:gap-4">
            {!isPreview && (
              <button
                onClick={saveDraft}
                className={`hidden md:flex items-center gap-2 px-4 py-2 rounded-full font-bold transition-all border-2 ${
                  saveStatus === 'saved'
                    ? 'bg-green-500 border-green-500 text-white'
                    : 'border-indigo-500 text-white hover:bg-white/10'
                }`}
              >
                {saveStatus === 'saving' ? (
                  <Loader2 className="animate-spin" size={18} />
                ) : saveStatus === 'saved' ? (
                  <>
                    <CheckCircle2 size={18} /> 已暫存
                  </>
                ) : (
                  <>
                    <Save size={18} /> 暫存草稿
                  </>
                )}
              </button>
            )}

            <button
              onClick={togglePreview}
              className={`${
                isPreview ? 'bg-indigo-500 hover:bg-indigo-400' : 'bg-white hover:bg-slate-50'
              } text-indigo-700 px-6 py-2.5 rounded-full font-bold transition-all flex items-center gap-2 shadow-md`}
            >
              {isPreview ? (
                <>
                  <ArrowLeft size={18} /> 返回修改
                </>
              ) : (
                <>
                  <FileCheck size={18} /> 預覽並檢查
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto mt-8 mb-32 px-4 print:max-w-none print:m-0 print:p-0">
        {!isPreview ? (
          <div className="no-print">
            {showError && (
              <div className="mb-8 p-5 bg-red-50 border-l-4 border-red-500 text-red-700 rounded-r-xl flex items-center gap-4 animate-in">
                <AlertCircle size={24} className="text-red-600 shrink-0" />
                <div>
                  <p className="font-bold">資料尚未完整</p>
                  <p className="text-sm opacity-90">
                    請填寫所有標記 * 的欄位（培力英檢免填報名費）並上傳成績單 PDF。
                  </p>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
              <div className="space-y-8 animate-in">
                <section className="bg-white p-8 rounded-3xl shadow-sm border border-slate-200">
                  <div className="flex justify-between items-center mb-6">
                    <h2 className="text-xl font-bold flex items-center gap-3 text-indigo-700">
                      <User size={22} className="p-1 bg-indigo-50 rounded" /> 基本資料
                    </h2>
                    <button
                      onClick={clearForm}
                      className="text-xs text-slate-400 hover:text-red-500 flex items-center gap-1"
                    >
                      <RotateCcw size={12} /> 清除
                    </button>
                  </div>

                  <div className="space-y-5">
                    <FormField
                      label="姓名"
                      name="studentName"
                      value={formData.studentName}
                      onChange={handleInputChange}
                      placeholder="請輸入姓名"
                    />

                    <div className="grid grid-cols-2 gap-5">
                      <FormField
                        label="學號"
                        name="studentId"
                        value={formData.studentId}
                        onChange={handleInputChange}
                        placeholder="A112XXX"
                      />
                      <FormField
                        label="身分證字號"
                        name="idNumber"
                        value={formData.idNumber}
                        onChange={handleInputChange}
                        placeholder="A123..."
                        tooltip="請輸入身分證字號，包含首位大寫英文字母。"
                      />
                    </div>

                    <FormField
                      label="系級"
                      name="department"
                      value={formData.department}
                      onChange={handleInputChange}
                      placeholder="例如：四幼四甲"
                    />
                  </div>
                </section>

                <section className="bg-white p-8 rounded-3xl shadow-sm border border-slate-200">
                  <h2 className="text-xl font-bold mb-6 flex items-center gap-3 text-indigo-700">
                    <Mail size={22} className="p-1 bg-indigo-50 rounded" /> 聯絡方式
                  </h2>

                  <div className="space-y-5">
                    <div className="grid grid-cols-2 gap-5">
                      <FormField
                        label="手機"
                        name="phone"
                        value={formData.phone}
                        onChange={handleInputChange}
                        placeholder="09xx..."
                      />
                      <FormField
                        label="Email"
                        name="email"
                        value={formData.email}
                        onChange={handleInputChange}
                        placeholder="must@edu.tw"
                        tooltip="建議填寫學校信箱 (@must.edu.tw)。"
                      />
                    </div>

                    <div className="relative group">
                      <div className="flex justify-between items-end mb-2">
                        <div className="flex items-center gap-1">
                          <label className="text-sm font-semibold text-slate-700 block">
                            戶籍地址 *
                          </label>
                          <Tooltip text="請填寫與身分證背面完全相同的戶籍地址。" />
                        </div>

                        <button
                          onClick={handleFormatAddress}
                          disabled={isFormattingAddress || !formData.address}
                          className="text-xs flex items-center gap-1 px-3 py-1 bg-indigo-50 text-indigo-700 rounded-lg hover:bg-indigo-100 disabled:opacity-50 transition-colors font-bold"
                        >
                          {isFormattingAddress ? (
                            <Loader2 size={12} className="animate-spin" />
                          ) : (
                            <Sparkles size={12} />
                          )}
                          {isFormattingAddress ? '格式化中...' : 'AI 智能格式化'}
                        </button>
                      </div>

                      <textarea
                        name="address"
                        value={formData.address}
                        onChange={handleInputChange}
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none h-24 resize-none transition-all"
                        placeholder="請輸入完整戶籍地址 (縣市、鄉鎮區、路街、號等)"
                      />

                      <div className="mt-1 flex items-center gap-1 text-[10px] text-slate-400">
                        <Info size={12} />
                        提示：點擊「智能格式化」可自動補齊地址格式
                      </div>
                    </div>
                  </div>
                </section>
              </div>

              <div className="space-y-8 animate-in" style={{ animationDelay: '0.1s' }}>
                <section className="bg-white p-8 rounded-3xl shadow-sm border border-slate-200">
                  <h2 className="text-xl font-bold mb-6 flex items-center gap-3 text-indigo-700">
                    <BookOpen size={22} className="p-1 bg-indigo-50 rounded" /> 證照與報名費
                  </h2>

                  <div className="space-y-5">
                    <div>
                      <label className="text-sm font-semibold text-slate-700 mb-2 block">
                        證照種類 *
                      </label>
                      <select
                        name="selectedExam"
                        value={formData.selectedExam}
                        onChange={handleInputChange}
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                      >
                        <option value="">請選擇...</option>
                        {EXAM_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-5">
                      <FormField
                        label="測驗日期"
                        name="examDate"
                        type="date"
                        value={formData.examDate}
                        onChange={handleInputChange}
                      />
                      <FormField
                        label="報名費"
                        name="registrationFee"
                        type="number"
                        value={formData.registrationFee}
                        onChange={handleInputChange}
                        placeholder={formData.selectedExam === '培力英檢(BESTEP)' ? '免填' : '金額'}
                        disabled={formData.selectedExam === '培力英檢(BESTEP)'}
                        tooltip={
                          formData.selectedExam === '培力英檢(BESTEP)'
                            ? '培力英檢無需填寫報名費。'
                            : '請輸入實收報名費金額。'
                        }
                      />
                    </div>

                    {formData.registrationFee && formData.selectedExam !== '培力英檢(BESTEP)' && (
                      <div className="p-3 bg-green-50 border border-green-100 rounded-xl text-green-800 text-xs flex items-center gap-2">
                        <Calculator size={14} />
                        <span>
                          自動計算報名費補助 (50%)：<b>${subsidyFromFee} 元</b>
                        </span>
                      </div>
                    )}

                    <div className="mt-6 p-6 border-2 border-dashed border-indigo-100 rounded-2xl bg-indigo-50/30">
                      <label className="block text-sm font-bold text-indigo-800 mb-3 flex items-center gap-2">
                        <FileUp size={20} /> 附件 PDF 上傳 *
                      </label>

                      {!formData.scoreReportFilename ? (
                        <label className="w-full flex flex-col items-center px-4 py-10 bg-white text-indigo-500 rounded-2xl border border-indigo-200 cursor-pointer hover:bg-indigo-50 transition-all">
                          <FileUp size={36} />
                          <span className="mt-4 font-bold">點擊上傳 PDF</span>
                          <input
                            type="file"
                            className="hidden"
                            accept=".pdf"
                            ref={fileInputRef}
                            onChange={handleFileChange}
                          />
                        </label>
                      ) : (
                        <div className="flex items-center justify-between bg-white p-4 rounded-xl border border-indigo-200">
                          <div className="flex items-center gap-3 truncate">
                            <CheckCircle2 className="text-green-600 shrink-0" size={24} />
                            <span className="text-sm font-bold truncate">
                              {formData.scoreReportFilename}
                            </span>
                          </div>
                          <button
                            onClick={clearFile}
                            className="p-2 text-red-400 hover:text-red-600"
                          >
                            <X size={20} />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </section>

                <section className="bg-white p-8 rounded-3xl shadow-sm border border-slate-200">
                  <div className="flex justify-between items-center mb-6">
                    <h2 className="text-xl font-bold flex items-center gap-3 text-indigo-700">
                      <CreditCard size={22} className="p-1 bg-indigo-50 rounded" /> 獎助金申請
                    </h2>
                    <div className="text-xs bg-indigo-100 text-indigo-700 px-3 py-1 rounded-full font-bold">
                      總計補助：${totalSubsidy} 元
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {CEF_LEVELS.map((level) => (
                      <label
                        key={level.id}
                        className={`flex items-center p-4 rounded-2xl border-2 cursor-pointer transition-all ${
                          formData.selectedCefLevel === level.id
                            ? 'bg-indigo-50 border-indigo-500'
                            : 'border-slate-100'
                        }`}
                      >
                        <input
                          type="radio"
                          name="selectedCefLevel"
                          value={level.id}
                          checked={formData.selectedCefLevel === level.id}
                          onChange={handleInputChange}
                          className="mr-3 w-5 h-5 text-indigo-600"
                        />
                        <div className="flex flex-col">
                          <span className="text-sm font-bold">{level.label}</span>
                          {level.amount > 0 && (
                            <span className="text-xs text-indigo-600">${level.amount}元</span>
                          )}
                        </div>
                      </label>
                    ))}
                  </div>
                </section>
              </div>
            </div>
          </div>
        ) : (
          <div className="animate-in">
            <div className="mb-8 no-print">
              <button
                onClick={generatePDF}
                disabled={isGenerating}
                className="bg-indigo-600 text-white px-8 py-4 rounded-full font-bold hover:bg-indigo-700 disabled:opacity-70 flex items-center gap-2 transition-all shadow-lg hover:shadow-indigo-200 active:scale-95"
              >
                {isGenerating ? (
                  <>
                    <Loader2 size={24} className="animate-spin" />
                    正在產生 PDF...
                  </>
                ) : (
                  <>
                    <Download size={24} />
                    下載 PDF 檔案
                  </>
                )}
              </button>

              {isGenerating && (
                <p className="mt-3 text-sm text-slate-500 animate-pulse">
                  正在捕捉頁面並合併附件，請稍候...
                </p>
              )}
            </div>

            <div ref={printContainerRef}>
              <FormPreview data={formData} scoreReportUrl={scoreReportUrl} />
            </div>
          </div>
        )}
      </main>

      <footer className="fixed bottom-0 left-0 right-0 bg-white/90 backdrop-blur-md border-t border-slate-200 p-5 no-print z-50">
        <div className="max-w-5xl mx-auto flex justify-between items-center text-slate-500 text-sm">
          <p className="font-semibold">© 2025 RITA ZHONG</p>
          <div className="flex gap-4">
            <button
              onClick={togglePreview}
              className="font-bold text-indigo-600 px-6 py-2 rounded-full border-2 border-indigo-600"
            >
              {isPreview ? '← 修改' : '前往預覽 →'}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};

const Tooltip = ({ text }: { text: string }) => (
  <div className="relative flex items-center group">
    <Info size={14} className="text-slate-400 cursor-help hover:text-indigo-500 transition-colors" />
    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 p-2 bg-slate-800 text-white text-[10px] rounded-lg shadow-xl invisible group-hover:visible opacity-0 group-hover:opacity-100 transition-all z-[100] text-center pointer-events-none">
      {text}
      <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-800"></div>
    </div>
  </div>
);

interface FormFieldProps {
  label: string;
  name: string;
  value: string;
  onChange: (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => void;
  placeholder?: string;
  type?: string;
  disabled?: boolean;
  tooltip?: string;
}

const FormField: React.FC<FormFieldProps> = ({
  label,
  name,
  value,
  onChange,
  placeholder = '',
  type = 'text',
  disabled = false,
  tooltip = '',
}) => (
  <div className="relative group">
    <div className="flex items-center gap-1 mb-2">
      <label className="text-sm font-semibold text-slate-700 block">{label} *</label>
      {tooltip && <Tooltip text={tooltip} />}
    </div>
    <input
      type={type}
      name={name}
      value={value}
      onChange={onChange}
      disabled={disabled}
      className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none transition-all disabled:opacity-50"
      placeholder={placeholder}
    />
  </div>
);

export default App;