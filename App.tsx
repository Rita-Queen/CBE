
import React, { useState, useRef, useEffect } from 'react';
import { FormData, EXAM_OPTIONS, CEF_LEVELS } from './types';
import FormPreview from './components/FormPreview';
import { GoogleGenAI } from "@google/genai";
import { 
  FileText, Download, User, BookOpen, CreditCard, Mail, 
  CheckCircle2, FileUp, AlertCircle, X, Calculator, Info,
  ArrowLeft, FileCheck, Save, RotateCcw, Loader2, Eye, Sparkles
} from 'lucide-react';

// 宣告外部庫全域變數 (來自 index.html script 標籤)
declare const PDFLib: any;
declare const html2canvas: any;

const STORAGE_KEY = 'must_subsidy_form_draft';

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
    scoreReportFilename: ''
  });

  const [scoreReportFile, setScoreReportFile] = useState<File | null>(null);
  const [scoreReportUrl, setScoreReportUrl] = useState<string>('');
  const [generatedPdfUrl, setGeneratedPdfUrl] = useState<string>('');
  const [isPreview, setIsPreview] = useState(false);
  const [showError, setShowError] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isFormattingAddress, setIsFormattingAddress] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const printContainerRef = useRef<HTMLDivElement>(null);

  const subsidyFromFee = formData.registrationFee ? Math.floor(parseInt(formData.registrationFee) / 2) : 0;
  const subsidyFromLevel = CEF_LEVELS.find(l => l.id === formData.selectedCefLevel)?.amount || 0;
  const totalSubsidy = subsidyFromFee + subsidyFromLevel;

  useEffect(() => {
    const savedDraft = localStorage.getItem(STORAGE_KEY);
    if (savedDraft) {
      try {
        const parsed = JSON.parse(savedDraft);
        setFormData(prev => ({ ...prev, ...parsed, scoreReportFilename: '' }));
      } catch (e) { console.error('Failed to parse draft', e); }
    }
  }, []);

  useEffect(() => {
    return () => {
      if (scoreReportUrl) URL.revokeObjectURL(scoreReportUrl);
      if (generatedPdfUrl) URL.revokeObjectURL(generatedPdfUrl);
    };
  }, [scoreReportUrl, generatedPdfUrl]);

  const saveDraft = () => {
    setSaveStatus('saving');
    const { scoreReportFilename, ...rest } = formData;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(rest));
    setTimeout(() => {
      setSaveStatus('saved');
      setTimeout(() => setSaveStatus('idle'), 3000);
    }, 500);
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
        scoreReportFilename: ''
      });
      clearFile();
      window.scrollTo({ top: 0, behavior: 'smooth' });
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
      setFormData(prev => ({ ...prev, scoreReportFilename: file.name }));
    }
  };

  const clearFile = () => {
    if (scoreReportUrl) URL.revokeObjectURL(scoreReportUrl);
    setScoreReportFile(null);
    setScoreReportUrl('');
    setFormData(prev => ({ ...prev, scoreReportFilename: '' }));
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleFormatAddress = async () => {
    if (!formData.address.trim()) return;
    
    setIsFormattingAddress(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `將以下台灣地址格式化為正式地址（包含縣市、鄉鎮市區、道路、段、巷、弄、號、樓），並補全可能的遺漏資訊。
        輸入地址：${formData.address}
        規則：只返回格式化後的地址字串，不要有其他文字說明。`,
      });
      
      const formatted = response.text?.trim();
      if (formatted) {
        setFormData(prev => ({ ...prev, address: formatted }));
      }
    } catch (error) {
      console.error('Address formatting error:', error);
    } finally {
      setIsFormattingAddress(false);
    }
  };

  const A4 = { w: 595.28, h: 841.89 };
  const A4_RATIO = A4.w / A4.h;

  function cropCanvasToA4(canvas: HTMLCanvasElement) {
    const srcW = canvas.width;
    const srcH = canvas.height;
    const srcRatio = srcW / srcH;

    let cropW = srcW;
    let cropH = srcH;
    let sx = 0;
    let sy = 0;

    if (srcRatio > A4_RATIO) {
      cropW = Math.round(srcH * A4_RATIO);
      sx = Math.round((srcW - cropW) / 2);
    } else if (srcRatio < A4_RATIO) {
      cropH = Math.round(srcW / A4_RATIO);
      sy = Math.round((srcH - cropH) / 2);
    }

    const out = document.createElement('canvas');
    out.width = cropW;
    out.height = cropH;
    const ctx = out.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(canvas, sx, sy, cropW, cropH, 0, 0, cropW, cropH);
    return out;
  }

  const generatePDF = async (shouldDownload = false) => {
    if (!printContainerRef.current || !scoreReportFile) return;

    setIsGenerating(true);
    try {
      const { PDFDocument } = PDFLib;
      const finalPdf = await PDFDocument.create();

      // （可選）讓截圖用 container 走 px 版面，超穩
      printContainerRef.current.classList.add('capture-root');

      const h2cOptions = {
        scale: 3,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff',
        windowWidth: 1200,
        windowHeight: 1700,
        removeContainer: true,
        imageTimeout: 15000,
      };

      // 1) Page 1
      const page1El = printContainerRef.current.querySelector('.form-page-1') as HTMLElement;
      const canvas1Raw = await html2canvas(page1El, h2cOptions);
      const canvas1 = cropCanvasToA4(canvas1Raw);

      const imgData1 = canvas1.toDataURL('image/png'); // ✅ PNG
      const pdfPage1 = finalPdf.addPage([A4.w, A4.h]);
      const image1 = await finalPdf.embedPng(imgData1);
      pdfPage1.drawImage(image1, { x: 0, y: 0, width: A4.w, height: A4.h });

      // 2) Attach uploaded PDF (原樣複製，這段你本來就對)
      const attachmentBytes = await scoreReportFile.arrayBuffer();
      const attachmentPdf = await PDFDocument.load(attachmentBytes);
      const copiedPages = await finalPdf.copyPages(attachmentPdf, attachmentPdf.getPageIndices());
      copiedPages.forEach((page: any) => finalPdf.addPage(page));

      // 3) Page 3
      const page3El = printContainerRef.current.querySelector('.form-page-3') as HTMLElement;
      const canvas3Raw = await html2canvas(page3El, h2cOptions);
      const canvas3 = cropCanvasToA4(canvas3Raw);

      const imgData3 = canvas3.toDataURL('image/png'); // ✅ PNG
      const pdfPage3 = finalPdf.addPage([A4.w, A4.h]);
      const image3 = await finalPdf.embedPng(imgData3);
      pdfPage3.drawImage(image3, { x: 0, y: 0, width: A4.w, height: A4.h });

      // 收尾
      const pdfBytes = await finalPdf.save();
      const blob = new Blob([pdfBytes], { type: 'application/pdf' });
      const pdfUrl = URL.createObjectURL(blob);

      if (generatedPdfUrl) URL.revokeObjectURL(generatedPdfUrl);
      setGeneratedPdfUrl(pdfUrl);

      if (shouldDownload) {
        const link = document.createElement('a');
        link.href = pdfUrl;
        link.download = `${formData.studentId}_${formData.studentName}_外語證照獎勵申請書.pdf`;
        link.click();
      } else {
        window.open(pdfUrl, '_blank');
      }
    } catch (error) {
      console.error('PDF Generation Error:', error);
      alert('產生失敗，請檢查網路連接或檔案內容。');
    } finally {
      // （可選）移除截圖 class
      printContainerRef.current?.classList.remove('capture-root');
      setIsGenerating(false);
    }
  };

  const downloadVectorPDF = () => {
    window.print();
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

  const isFormValid = () => {
    const requiredFields = [
      formData.studentName, formData.studentId, formData.idNumber,
      formData.department, formData.phone, formData.email,
      formData.address, formData.selectedExam, formData.examDate,
      formData.scoreReportFilename
    ];
    // 培力英檢(BESTEP) 為免報名費，不強制填寫
    const feeValid = formData.selectedExam === '培力英檢(BESTEP)' || (formData.registrationFee !== '' && parseInt(formData.registrationFee) > 0);
    const otherValid = formData.selectedExam !== '其他' || formData.otherExamName !== '';
    return requiredFields.every(field => field.trim() !== '') && feeValid && otherValid;
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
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
              <p className="text-indigo-200 text-[10px] md:text-xs uppercase font-semibold tracking-widest">雙語教育中心</p>
            </div>
          </div>
          
          <div className="flex items-center gap-2 md:gap-4">
            {!isPreview && (
              <button 
                onClick={saveDraft}
                className={`hidden md:flex items-center gap-2 px-4 py-2 rounded-full font-bold transition-all border-2 ${saveStatus === 'saved' ? 'bg-green-500 border-green-500 text-white' : 'border-indigo-500 text-white hover:bg-white/10'}`}
              >
                {saveStatus === 'saving' ? <Loader2 className="animate-spin" size={18}/> : saveStatus === 'saved' ? <><CheckCircle2 size={18}/> 已暫存</> : <><Save size={18}/> 暫存草稿</>}
              </button>
            )}
            <button 
              onClick={togglePreview}
              className={`${isPreview ? 'bg-indigo-500 hover:bg-indigo-400' : 'bg-white hover:bg-slate-50'} text-indigo-700 px-6 py-2.5 rounded-full font-bold transition-all flex items-center gap-2 shadow-md`}
            >
              {isPreview ? <><ArrowLeft size={18} /> 返回修改</> : <><FileCheck size={18} /> 預覽並檢查</>}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto mt-8 mb-32 px-4 no-print">
        {showError && (
          <div className="mb-8 p-5 bg-red-50 border-l-4 border-red-500 text-red-700 rounded-r-xl flex items-center gap-4 animate-in">
            <AlertCircle size={24} className="text-red-600 shrink-0" />
            <div>
              <p className="font-bold">資料尚未完整</p>
              <p className="text-sm opacity-90">請填寫所有標記 * 的欄位（培力英檢免填報名費）並上傳成績單 PDF。</p>
            </div>
          </div>
        )}

        {!isPreview ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
            <div className="space-y-8 animate-in">
              <section className="bg-white p-8 rounded-3xl shadow-sm border border-slate-200">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-xl font-bold flex items-center gap-3 text-indigo-700">
                    <User size={22} className="p-1 bg-indigo-50 rounded" /> 基本資料
                  </h2>
                  <button onClick={clearForm} className="text-xs text-slate-400 hover:text-red-500 flex items-center gap-1">
                    <RotateCcw size={12} /> 清除
                  </button>
                </div>
                <div className="space-y-5">
                  <FormField label="姓名" name="studentName" value={formData.studentName} onChange={handleInputChange} placeholder="請輸入姓名" />
                  <div className="grid grid-cols-2 gap-5">
                    <FormField label="學號" name="studentId" value={formData.studentId} onChange={handleInputChange} placeholder="A112XXX" />
                    <FormField 
                      label="身分證字號" 
                      name="idNumber" 
                      value={formData.idNumber} 
                      onChange={handleInputChange} 
                      placeholder="A123..." 
                      tooltip="請輸入身分證字號，包含首位大寫英文字母。"
                    />
                  </div>
                  <FormField label="系級" name="department" value={formData.department} onChange={handleInputChange} placeholder="例如：四幼四甲" />
                </div>
              </section>

              <section className="bg-white p-8 rounded-3xl shadow-sm border border-slate-200">
                <h2 className="text-xl font-bold mb-6 flex items-center gap-3 text-indigo-700">
                  <Mail size={22} className="p-1 bg-indigo-50 rounded" /> 聯絡方式
                </h2>
                <div className="space-y-5">
                  <div className="grid grid-cols-2 gap-5">
                    <FormField label="手機" name="phone" value={formData.phone} onChange={handleInputChange} placeholder="09xx..." />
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
                        <label className="text-sm font-semibold text-slate-700 block">戶籍地址 *</label>
                        <Tooltip text="請填寫與身分證背面完全相同的戶籍地址。" />
                      </div>
                      <button 
                        onClick={handleFormatAddress}
                        disabled={isFormattingAddress || !formData.address}
                        className="text-xs flex items-center gap-1 px-3 py-1 bg-indigo-50 text-indigo-700 rounded-lg hover:bg-indigo-100 disabled:opacity-50 transition-colors font-bold"
                      >
                        {isFormattingAddress ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={12} />}
                        {isFormattingAddress ? '格式化中...' : 'AI 智能格式化'}
                      </button>
                    </div>
                    <textarea 
                      name="address" value={formData.address} onChange={handleInputChange}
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
                    <label className="text-sm font-semibold text-slate-700 mb-2 block">證照種類 *</label>
                    <select 
                      name="selectedExam" value={formData.selectedExam} onChange={handleInputChange}
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                    >
                      <option value="">請選擇...</option>
                      {EXAM_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-5">
                    <FormField label="測驗日期" name="examDate" type="date" value={formData.examDate} onChange={handleInputChange} />
                    <FormField 
                      label="報名費" 
                      name="registrationFee" 
                      type="number" 
                      value={formData.registrationFee} 
                      onChange={handleInputChange} 
                      placeholder={formData.selectedExam === '培力英檢(BESTEP)' ? "免填" : "金額"} 
                      disabled={formData.selectedExam === '培力英檢(BESTEP)'} 
                      tooltip={formData.selectedExam === '培力英檢(BESTEP)' ? "培力英檢無需填寫報名費。" : "請輸入實收報名費金額。"}
                    />
                  </div>
                  
                  {formData.registrationFee && (
                    <div className="p-3 bg-green-50 border border-green-100 rounded-xl text-green-800 text-xs flex items-center gap-2">
                      <Calculator size={14} />
                      <span>自動計算報名費補助 (50%)：<b>${subsidyFromFee} 元</b></span>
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
                        <input type='file' className="hidden" accept=".pdf" ref={fileInputRef} onChange={handleFileChange} />
                      </label>
                    ) : (
                      <div className="flex items-center justify-between bg-white p-4 rounded-xl border border-indigo-200">
                        <div className="flex items-center gap-3 truncate">
                          <CheckCircle2 className="text-green-600 shrink-0" size={24} />
                          <span className="text-sm font-bold truncate">{formData.scoreReportFilename}</span>
                        </div>
                        <button onClick={clearFile} className="p-2 text-red-400 hover:text-red-600">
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
                  {CEF_LEVELS.map(level => (
                    <label key={level.id} className={`flex items-center p-4 rounded-2xl border-2 cursor-pointer transition-all ${formData.selectedCefLevel === level.id ? 'bg-indigo-50 border-indigo-500' : 'border-slate-100'}`}>
                      <input type="radio" name="selectedCefLevel" value={level.id} checked={formData.selectedCefLevel === level.id} onChange={handleInputChange} className="mr-3 w-5 h-5 text-indigo-600" />
                      <div className="flex flex-col">
                        <span className="text-sm font-bold">{level.label}</span>
                        {level.amount > 0 && <span className="text-xs text-indigo-600">${level.amount}元</span>}
                      </div>
                    </label>
                  ))}
                </div>
              </section>
            </div>
          </div>
        ) : (
          <div className="animate-in">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-6">
              <div>
                <h2 className="text-2xl font-bold text-slate-800">最後確認：合併文件預覽</h2>
                <p className="text-slate-500 mt-2">請確認資料無誤後，點擊下方按鈕進行「實體下載」。</p>
              </div>
              <div className="flex flex-wrap items-end gap-3">
                <button 
                  onClick={() => generatePDF(true)}
                  disabled={isGenerating}
                  className="bg-indigo-600 text-white px-8 py-4 rounded-full font-bold hover:bg-indigo-700 shadow-xl flex items-center gap-2 transform hover:scale-105 active:scale-95 disabled:opacity-50"
                >
                  {isGenerating ? <Loader2 className="animate-spin" size={24}/> : <Download size={24} />}
                  下載實體 PDF 檔案
                </button>
                <button 
                  onClick={downloadVectorPDF}
                  className="bg-emerald-600 text-white px-8 py-4 rounded-full font-bold hover:bg-emerald-700 shadow-xl flex items-center gap-2 transform hover:scale-105 active:scale-95"
                >
                  <FileText size={24} />
                  瀏覽器列印 (向量版)
                </button>
              </div>
            </div>
            
            <FormPreview data={formData} scoreReportUrl={scoreReportUrl} />
          </div>
        )}
      </main>

      <div className="absolute opacity-0 pointer-events-none" style={{ top: '-10000px', left: '-10000px' }}>
        <div ref={printContainerRef}>
          <FormPreview data={formData} scoreReportUrl={scoreReportUrl} />
        </div>
      </div>

      <footer className="fixed bottom-0 left-0 right-0 bg-white/90 backdrop-blur-md border-t border-slate-200 p-5 no-print z-50">
        <div className="max-w-5xl mx-auto flex justify-between items-center text-slate-500 text-sm">
          <p className="font-semibold">© 2025 RITA ZHONG</p>
          <div className="flex gap-4">
            <button onClick={togglePreview} className="font-bold text-indigo-600 px-6 py-2 rounded-full border-2 border-indigo-600">
              {isPreview ? '← 修改' : '前往預覽 →'}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};

// Tooltip Component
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
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => void;
  placeholder?: string;
  type?: string;
  disabled?: boolean;
  tooltip?: string;
}

// Enhanced FormField Component with proper typing and tooltip support
const FormField: React.FC<FormFieldProps> = ({ label, name, value, onChange, placeholder = "", type = "text", disabled = false, tooltip = "" }) => (
  <div className="relative group">
    <div className="flex items-center gap-1 mb-2">
      <label className="text-sm font-semibold text-slate-700 block">{label} *</label>
      {tooltip && <Tooltip text={tooltip} />}
    </div>
    <input 
      type={type} name={name} value={value} onChange={onChange} disabled={disabled}
      className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none transition-all disabled:opacity-50" 
      placeholder={placeholder}
    />
  </div>
);

export default App;
