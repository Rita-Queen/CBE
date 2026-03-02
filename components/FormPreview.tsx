
import React from 'react';
import { FormData, CEF_LEVELS } from '../types';
import { TABLE_DATA } from '../constants';
import { Calculator, ShieldCheck, FileText } from 'lucide-react';

interface FormPreviewProps {
  data: FormData;
  scoreReportUrl?: string;
}

const FormPreview: React.FC<FormPreviewProps> = ({ data, scoreReportUrl }) => {
  // 處理報名費數值與補助計算
  const parsedFee = data.registrationFee ? parseInt(data.registrationFee) : 0;
  const subsidyAmount = !isNaN(parsedFee) ? Math.floor(parsedFee / 2) : 0;
  const showSubsidy = !isNaN(parsedFee) && parsedFee > 0 && data.selectedExam !== '培力英檢(BESTEP)';
  
  // 尋找對應等級的獎助金額
  const currentLevelAmount = CEF_LEVELS.find(l => l.id === data.selectedCefLevel)?.amount || 0;

  /**
   * 關鍵修正：PDF 物理佈局參數
   * 首欄寬度設定為 180px 以保護「外語證照項目」文字
   */
  const FIRST_COL_WIDTH = '180px'; 
  const DATA_COL_WIDTH = '106px';

  return (
    <div className="flex flex-col gap-12 items-center bg-slate-200 p-4 md:p-8 no-print print:p-0 print:bg-white print:gap-0">
      {/* Page 1: Application Form */}
      <div 
        className="form-page-1 page-container bg-white shadow-2xl relative flex flex-col overflow-hidden" 
        style={{ 
          width: '210mm', 
          height: '297mm', 
          padding: '20mm 15mm',
          color: 'black',
          boxSizing: 'border-box' 
        }}
      >
        <div className="flex justify-end items-start mb-2">
          <div className="text-right font-medium text-[11px]">
            申請日期：{data.year || '    '} 年 {data.month || '  '} 月 {data.day || '  '} 日
          </div>
        </div>
        
        <h1 className="text-center text-xl font-bold mb-6 underline decoration-2 underline-offset-8">
          明新科技大學學生外語證照獎勵金暨報名費補助申請書
        </h1>

        <div className="mb-4">
          <h2 className="font-bold border-b-2 border-black inline-block mb-1 flex items-center gap-1 text-[12px]">
            <ShieldCheck size={14} /> 申請資格說明：
          </h2>
          <ol className="list-decimal ml-6 mt-0.5 text-[10.5px] leading-tight">
            <li>本校日間部四技學生(本國籍)凡考過 B1(含)以上門檻，依據當年獎勵辦法獎勵之。</li>
            <li>參與雙語教育中心英檢證照輔導者，報名費由中心<span className="font-bold underline text-indigo-700 print:text-black">半額補助</span>。</li>
          </ol>
        </div>

        {/* 基本資料表 */}
        <table className="border-collapse border-2 border-black mb-4 text-[11px]" style={{ width: '100%', tableLayout: 'fixed' }}>
          <tbody>
            <tr>
              <td className="border border-black p-2 bg-gray-50 font-bold text-center" style={{ width: '110px' }}>姓名</td>
              <td className="border border-black p-2 text-center font-medium text-[13px]">{data.studentName}</td>
              <td className="border border-black p-2 bg-gray-50 font-bold text-center" style={{ width: '110px' }}>學號</td>
              <td className="border border-black p-2 text-center font-medium text-[13px]">{data.studentId}</td>
            </tr>
            <tr>
              <td className="border border-black p-2 bg-gray-50 font-bold text-center">系級</td>
              <td className="border border-black p-2 text-center" colSpan={3}>{data.department}</td>
            </tr>
            <tr>
              <td className="border border-black p-2 bg-gray-50 font-bold text-center">手機</td>
              <td className="border border-black p-2 text-center">{data.phone}</td>
              <td className="border border-black p-2 bg-gray-50 font-bold text-center">身分證字號</td>
              <td className="border border-black p-2 text-center tracking-widest">{data.idNumber}</td>
            </tr>
            <tr>
              <td className="border border-black p-2 bg-gray-50 font-bold text-center">Email</td>
              <td className="border border-black p-2 text-center" colSpan={3}>{data.email}</td>
            </tr>
            <tr>
              <td className="border border-black p-2 bg-gray-50 font-bold text-center">戶籍地址</td>
              <td className="border border-black p-2" colSpan={3}>{data.address}</td>
            </tr>
          </tbody>
        </table>

        {/* 獎勵對照表 - 強制保護首欄 */}
        <div className="mb-4">
          <table className="border-collapse border border-black text-[9px]" style={{ width: '100%', tableLayout: 'fixed' }}>
            <thead>
              <tr className="bg-gray-100">
                <th 
                  className="border border-black p-2 font-bold text-center bg-gray-100" 
                  style={{ width: FIRST_COL_WIDTH, minWidth: FIRST_COL_WIDTH, maxWidth: FIRST_COL_WIDTH }} 
                  rowSpan={2}
                >
                  <div style={{ width: '100%', whiteSpace: 'nowrap' }}>外語證照項目</div>
                </th>
                <th className="border border-black p-1 text-center font-bold" colSpan={5}>CEF 語言能力參考指標對照表</th>
              </tr>
              <tr className="bg-gray-100 text-[8px]">
                <th className="border border-black p-1" style={{ width: DATA_COL_WIDTH }}>基礎 [A2]</th>
                <th className="border border-black p-1" style={{ width: DATA_COL_WIDTH }}>進階 [B1]</th>
                <th className="border border-black p-1" style={{ width: DATA_COL_WIDTH }}>高階 [B2]</th>
                <th className="border border-black p-1" style={{ width: DATA_COL_WIDTH }}>流利 [C1]</th>
                <th className="border border-black p-1" style={{ width: DATA_COL_WIDTH }}>精通 [C2]</th>
              </tr>
            </thead>
            <tbody>
              <tr className="font-bold">
                <td 
                  className="border border-black p-2 text-center font-bold bg-gray-50" 
                  style={{ width: FIRST_COL_WIDTH, minWidth: FIRST_COL_WIDTH, maxWidth: FIRST_COL_WIDTH, whiteSpace: 'nowrap' }}
                >
                  獎助金額度
                </td>
                <td className="border border-black p-1 text-center text-gray-500">畢業門檻</td>
                <td className="border border-black p-1 text-center">1,500元</td>
                <td className="border border-black p-1 text-center">2,000元</td>
                <td className="border border-black p-1 text-center" colSpan={2}>2,500元</td>
              </tr>
              {TABLE_DATA.map((row, idx) => (
                <tr key={idx}>
                  <td 
                    className="border border-black p-2 font-bold bg-gray-50 text-left pl-3" 
                    style={{ width: FIRST_COL_WIDTH, minWidth: FIRST_COL_WIDTH, maxWidth: FIRST_COL_WIDTH, whiteSpace: 'nowrap' }}
                  >
                    {row.name}
                  </td>
                  <td className="border border-black p-1 text-center">{row.a2}</td>
                  <td className="border border-black p-1 text-center">{row.b1}</td>
                  <td className="border border-black p-1 text-center">{row.b2}</td>
                  <td className="border border-black p-1 text-center">{row.c1}</td>
                  <td className="border border-black p-1 text-center">{row.c2}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* 證照申請細項 */}
        <div className="border-2 border-black p-3 mb-4 bg-white flex flex-col">
          <div className="flex gap-4 border-b border-black pb-3 mb-3">
            <div className="font-bold text-center flex items-center justify-center border-r border-black/10 text-[13px] flex-shrink-0" style={{ width: '100px' }}>證照項目</div>
            <div className="flex-1 grid grid-cols-2 gap-x-2 gap-y-1.5">
              {[
                { id: '全民英檢(GEPT)', label: '全民英檢(GEPT)' },
                { id: '多益(TOEIC)', label: '多益(TOEIC)' },
                { id: '通用國際英文能力分級檢定(G-TELP)', label: '通用國際(G-TELP)' },
                { id: '托福(TOEFL)', label: '托福(TOEFL)' },
                { id: '培力英檢(BESTEP)', label: '培力英檢(BESTEP)' },
                { id: '其他', label: '其他：' + (data.selectedExam === '其他' ? data.otherExamName : '__________') }
              ].map(exam => {
                const isSelected = data.selectedExam === exam.id;
                return (
                  <div key={exam.id} className="flex items-center text-[10.5px]">
                    <span className={`inline-block w-4 h-4 border border-black mr-2 text-center leading-none flex-shrink-0 ${isSelected ? 'bg-black text-white font-bold' : ''}`}>
                      {isSelected ? '✓' : ''}
                    </span>
                    <span className={`truncate ${isSelected ? 'font-bold' : ''}`}>{exam.label}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex gap-4 mb-3">
             <div className="font-bold text-center flex items-center justify-center border-r border-black/10 text-[11px] flex-shrink-0" style={{ width: '100px' }}>測驗細節</div>
             <div className="flex-1 flex items-center gap-6 text-[11px]">
                <div>
                   <span className="text-gray-500 mr-2">測驗日期:</span>
                   <span className="border-b border-black min-w-[100px] inline-block text-center font-bold px-2">{data.examDate || '          '}</span>
                </div>
                <div>
                   <span className="text-gray-500 mr-2">報名費:</span>
                   <span className="border-b border-black min-w-[60px] inline-block text-center font-bold px-2">
                     {data.selectedExam === '培力英檢(BESTEP)' ? '0' : (data.registrationFee || '      ')}
                   </span> 元
                </div>
             </div>
          </div>

          <div className="border-t border-black pt-3 flex gap-4">
            <div className="font-bold text-center flex items-center justify-center border-r border-black/10 text-[13px] flex-shrink-0" style={{ width: '100px' }}>獎助金</div>
            <div className="flex-1 grid grid-cols-2 gap-y-1.5 text-[10.5px]">
              {CEF_LEVELS.map(level => (
                 <div key={level.id} className="flex items-center">
                  <span className={`inline-block w-4 h-4 border border-black mr-2 text-center leading-none flex-shrink-0 ${data.selectedCefLevel === level.id ? 'bg-black text-white font-bold' : ''}`}>
                    {data.selectedCefLevel === level.id ? '✓' : ''}
                  </span>
                  <span className={data.selectedCefLevel === level.id ? 'font-bold underline decoration-1' : ''}>
                    {level.label}{level.amount > 0 ? `：${level.amount.toLocaleString()}元` : ''}
                  </span>
                </div>
              ))}
            </div>
          </div>
          
          {showSubsidy && (
            <div className="mt-3 pt-2 border-t border-dashed border-gray-300 flex items-center gap-2 text-indigo-800 print:text-black text-[11px]">
              <Calculator size={14} />
              <span className="font-bold">總補助額預估：</span>
              <span>
                報名費半額 ${subsidyAmount} 
                {data.selectedCefLevel !== 'none' && ` + 獎助金 $${currentLevelAmount}`}
                {` = `}
                <span className="text-[14px] font-bold underline underline-offset-4 decoration-double">
                  ${subsidyAmount + currentLevelAmount}
                </span> 元
              </span>
            </div>
          )}
        </div>

        {/* --- 實體簽核區塊：嚴格符合身高 ≥ 3.5cm, 寬度 ≥ 6cm --- */}
        <div 
          className="mt-auto border-2 border-black flex w-full" 
          style={{ 
            height: '45mm',      // 4.5公分，符合 ≥ 3.5cm 要求
            minHeight: '45mm', 
            tableLayout: 'fixed' 
          }}
        >
          {/* A4寬度180mm / 3 = 每個區塊 60mm (即 6公分)，完全符合要求 */}
          <div className="flex-1 flex flex-col border-r-2 border-black" style={{ width: '60mm' }}>
            <div className="bg-gray-100 border-b-2 border-black text-center py-2 font-bold text-[13px]">
              指導老師（簽章）
            </div>
            <div className="flex-1 relative bg-white flex items-center justify-center">
              {/* 中央空白區域供手寫簽名或蓋章 */}
              <div className="absolute bottom-2 left-0 right-0 text-center text-[10px] text-gray-400">
                年      月      日
              </div>
            </div>
          </div>
          <div className="flex-1 flex flex-col border-r-2 border-black" style={{ width: '60mm' }}>
            <div className="bg-gray-100 border-b-2 border-black text-center py-2 font-bold text-[13px]">
              承辦人員（簽章）
            </div>
            <div className="flex-1 relative bg-white flex items-center justify-center">
              <div className="absolute bottom-2 left-0 right-0 text-center text-[10px] text-gray-400">
                年      月      日
              </div>
            </div>
          </div>
          <div className="flex-1 flex flex-col" style={{ width: '60mm' }}>
            <div className="bg-gray-100 border-b-2 border-black text-center py-2 font-bold text-[13px]">
              中心主任（簽章）
            </div>
            <div className="flex-1 relative bg-white flex items-center justify-center">
              <div className="absolute bottom-2 left-0 right-0 text-center text-[10px] text-gray-400">
                年      月      日
              </div>
            </div>
          </div>
        </div>
        
        <div className="flex justify-between items-end mt-4 text-[10px] text-gray-400 font-medium border-t border-gray-100 pt-2">
           <div>頁碼：1 / 3</div>
           <div>© {new Date().getFullYear()} RITA ZHONG</div>
        </div>
      </div>

      {/* Page 2: Attachment Page */}
      <div className="form-page-2 page-container page-break bg-white p-8 md:p-12 shadow-2xl text-[12px] leading-relaxed relative flex flex-col" style={{ width: '210mm', height: '297mm', color: 'black' }}>
        <h1 className="text-center text-xl font-bold mb-8 underline decoration-2 underline-offset-8">
          外語證照成績證明附件頁
        </h1>
        <div className="flex flex-col flex-1">
          <div className="mb-4 flex items-center justify-between bg-indigo-50/30 print:bg-white p-3 rounded border border-indigo-100 print:border-black">
            <div>
              <p className="font-bold text-sm">證照成績單正本影本</p>
              <p className="text-[10px] text-gray-500">檔名：{data.scoreReportFilename || '尚未上傳'}</p>
            </div>
          </div>
          <div className="flex-1 border-4 border-double border-slate-300 bg-slate-50 relative overflow-hidden flex flex-col rounded-lg">
            {scoreReportUrl ? (
              <object data={`${scoreReportUrl}#toolbar=0&view=FitH`} type="application/pdf" className="w-full h-full flex-1">
                <iframe src={`${scoreReportUrl}#toolbar=0&view=FitH`} className="w-full h-full border-none" title="PDF Attachment" />
              </object>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-slate-400">
                <FileText size={64} className="opacity-20" />
                <p className="mt-4 font-medium">尚未上傳證照成績單 PDF</p>
              </div>
            )}
          </div>
        </div>
        <div className="flex justify-between items-end mt-auto text-[10px] text-gray-400 font-medium border-t border-gray-100 pt-2">
           <div>頁碼：2 / 3</div>
           <div>© {new Date().getFullYear()} RITA ZHONG</div>
        </div>
      </div>

      {/* Page 3: Affidavit Page */}
      <div className="form-page-3 page-container page-break bg-white p-8 md:p-12 shadow-2xl text-[12px] leading-relaxed relative flex flex-col" style={{ width: '210mm', height: '297mm', color: 'black' }}>
        <h1 className="text-center text-xl font-bold mb-12 underline decoration-2 underline-offset-8">
          申請人切結聲明書
        </h1>
        
        <div className="flex-1 flex flex-col pt-10">
          <div className="border-2 border-black p-10 bg-white space-y-8">
             <p className="text-lg leading-loose">
                本人 <span className="underline font-bold px-4 text-2xl">{data.studentName || ' (尚未填寫) '}</span> (學號：<span className="font-bold">{data.studentId || ' (尚未填寫) '}</span>) 
                茲聲明本申請案所檢附之成績證明文件內容屬實，確為本人參加考試所得之成績。
             </p>
             <p className="text-lg leading-loose">
                如有冒名頂替、偽造、變造或任何不實之處，願負一切法律責任，並自動繳回已領取之各項獎助金及補助款，絕無異議。
             </p>

             <div className="pt-20 space-y-12">
                <div className="flex justify-end items-end">
                   <p className="text-lg">申請人親筆簽名：_________________________</p>
                </div>
                <div className="flex justify-end items-end">
                   <p className="text-lg font-medium">日期：{data.year || new Date().getFullYear()} 年 ____ 月 ____ 日</p>
                </div>
             </div>
          </div>

          <div className="mt-auto p-4 bg-blue-50 border border-blue-100 rounded text-blue-800 text-sm">
             <p className="font-bold mb-1">提示：</p>
             <p>請於列印出紙本後，於上述簽名欄位親筆簽名，再送交雙語教育中心。</p>
          </div>
        </div>

        <div className="flex justify-between items-end mt-auto text-[10px] text-gray-400 font-medium border-t border-gray-100 pt-2">
           <div>頁碼：3 / 3</div>
           <div>© {new Date().getFullYear()} RITA ZHONG</div>
        </div>
      </div>
    </div>
  );
};

export default FormPreview;
