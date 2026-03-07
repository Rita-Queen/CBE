import React from 'react';
import { FormData, CEF_LEVELS } from '../types';
import { TABLE_DATA } from '../constants';
import { Calculator, ShieldCheck, FileText } from 'lucide-react';

interface FormPreviewProps {
  data: FormData;
  scoreReportUrl?: string;
}

const FormPreview: React.FC<FormPreviewProps> = ({ data, scoreReportUrl }) => {
  const parsedFee = data.registrationFee ? parseInt(data.registrationFee, 10) : 0;
  const subsidyAmount = !isNaN(parsedFee) ? Math.floor(parsedFee / 2) : 0;
  const currentLevelAmount =
    CEF_LEVELS.find((l) => l.id === data.selectedCefLevel)?.amount || 0;

  const CEF_TABLE_WIDTH = 700;
  const FIRST_COL_PX = 200;
  const DATA_COL_PX = 100;

  const feeHalf = data.selectedExam === '培力英檢(BESTEP)' ? 0 : subsidyAmount;
  const totalAmount = feeHalf + currentLevelAmount;

  return (
    <div className="flex flex-col gap-12 items-center bg-slate-200 p-4 md:p-8 print:p-0 print:bg-white print:gap-0">
      {/* =========================
          Page 1: Application Form
      ========================= */}
      <div
        className="form-page-1 page-container bg-white shadow-2xl relative flex flex-col overflow-visible"
        style={{
          width: '794px',
          height: '1122px',
          padding: '60px 45px',
          boxSizing: 'border-box',
          color: 'black',
        }}
      >
        <div style={{ flex: '1 1 auto', minHeight: 0 }}>
          {/* 日期 */}
          <div className="flex justify-end items-start mb-2">
            <div className="text-right font-medium text-[11px]">
              申請日期：{data.year || '    '} 年 {data.month || '  '} 月 {data.day || '  '} 日
            </div>
          </div>

          {/* 主標題：無底線 */}
          <h1 className="text-center text-xl font-bold mb-6">
            明新科技大學學生外語證照獎勵金暨報名費補助申請書
          </h1>

          {/* 申請資格：無底線 */}
          <div className="mb-4">
            <h2 className="inline-flex items-center gap-1 font-bold text-[12px] leading-[1.3] mb-2">
              <ShieldCheck size={14} />
              申請資格說明：
            </h2>

            <ol className="list-decimal ml-6 mt-0.5 text-[10.5px] leading-tight">
              <li>本校日間部四技學生(本國籍)凡考過 B1(含)以上門檻，依據當年獎勵辦法獎勵之。</li>
              <li>
                參與雙語教育中心英檢證照輔導者，報名費由中心
                <span className="font-bold underline text-indigo-700 print:text-black">半額補助</span>。
              </li>
            </ol>
          </div>

          {/* 基本資料表 */}
          <table
            className="border-collapse border-2 border-black mb-4 text-[11px]"
            style={{ width: '100%', tableLayout: 'fixed' }}
          >
            <tbody>
              <tr>
                <td
                  className="border border-black p-2 bg-gray-50 font-bold text-center"
                  style={{ width: '110px' }}
                >
                  姓名
                </td>
                <td className="border border-black p-2 text-center font-medium text-[13px]">
                  {data.studentName}
                </td>
                <td
                  className="border border-black p-2 bg-gray-50 font-bold text-center"
                  style={{ width: '110px' }}
                >
                  學號
                </td>
                <td className="border border-black p-2 text-center font-medium text-[13px]">
                  {data.studentId}
                </td>
              </tr>

              <tr>
                <td className="border border-black p-2 bg-gray-50 font-bold text-center">系級</td>
                <td className="border border-black p-2 text-center" colSpan={3}>
                  {data.department}
                </td>
              </tr>

              <tr>
                <td className="border border-black p-2 bg-gray-50 font-bold text-center">手機</td>
                <td className="border border-black p-2 text-center">{data.phone}</td>
                <td className="border border-black p-2 bg-gray-50 font-bold text-center">
                  身分證字號
                </td>
                <td className="border border-black p-2 text-center tracking-widest">
                  {data.idNumber}
                </td>
              </tr>

              <tr>
                <td className="border border-black p-2 bg-gray-50 font-bold text-center">Email</td>
                <td className="border border-black p-2 text-center" colSpan={3}>
                  {data.email}
                </td>
              </tr>

              <tr>
                <td className="border border-black p-2 bg-gray-50 font-bold text-center">
                  戶籍地址
                </td>
                <td className="border border-black p-2" colSpan={3}>
                  {data.address}
                </td>
              </tr>
            </tbody>
          </table>

          {/* CEF 對照表 */}
          <div className="mb-4">
            <table
              className="cef-table text-[9px]"
              style={{
                width: `${CEF_TABLE_WIDTH}px`,
                tableLayout: 'fixed',
                margin: '0 auto',
              }}
            >
              <colgroup>
                <col style={{ width: `${FIRST_COL_PX}px` }} />
                <col style={{ width: `${DATA_COL_PX}px` }} />
                <col style={{ width: `${DATA_COL_PX}px` }} />
                <col style={{ width: `${DATA_COL_PX}px` }} />
                <col style={{ width: `${DATA_COL_PX}px` }} />
                <col style={{ width: `${DATA_COL_PX}px` }} />
              </colgroup>

              <thead>
                <tr>
                  <th rowSpan={2} className="font-bold text-center">
                    <div style={{ whiteSpace: 'nowrap' }}>外語證照項目</div>
                  </th>
                  <th colSpan={5} className="text-center font-bold">
                    CEF 語言能力參考指標對照表
                  </th>
                </tr>

                <tr className="text-[8px]">
                  {['基礎 [A2]', '進階 [B1]', '高階 [B2]', '流利 [C1]', '精通 [C2]'].map(
                    (t) => (
                      <th key={t} className="text-center font-bold">
                        {t}
                      </th>
                    )
                  )}
                </tr>
              </thead>

              <tbody>
                <tr className="font-bold">
                  <td className="text-center font-bold" style={{ whiteSpace: 'nowrap' }}>
                    獎助金額度
                  </td>
                  <td className="text-center">畢業門檻</td>
                  <td className="text-center">1,500元</td>
                  <td className="text-center">2,000元</td>
                  <td className="text-center">2,500元</td>
                  <td className="text-center">2,500元</td>
                </tr>

                {TABLE_DATA.map((row, idx) => (
                  <tr key={idx}>
                    <td className="font-bold text-left" style={{ whiteSpace: 'nowrap' }}>
                      {row.name}
                    </td>
                    <td className="text-center">{row.a2}</td>
                    <td className="text-center">{row.b1}</td>
                    <td className="text-center">{row.b2}</td>
                    <td className="text-center">{row.c1}</td>
                    <td className="text-center">{row.c2}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* 證照區塊 */}
          <div
            className="border-2 border-black bg-white flex flex-col cert-block"
            style={{ marginBottom: '10px' }}
          >
            {/* 證照項目 */}
            <div className="flex gap-3 section-divider">
              <div
                className="font-bold text-center flex items-center justify-center border-r border-black/10 text-[11px] flex-shrink-0"
                style={{ width: '88px' }}
              >
                證照項目
              </div>

              <div className="flex-1 grid grid-cols-2 gap-x-3 gap-y-1">
                {[
                  { id: '全民英檢(GEPT)', label: '全民英檢(GEPT)' },
                  { id: '多益(TOEIC)', label: '多益(TOEIC)' },
                  { id: '通用國際英文能力分級檢定(G-TELP)', label: '通用國際(G-TELP)' },
                  { id: '托福(TOEFL)', label: '托福(TOEFL)' },
                  { id: '培力英檢(BESTEP)', label: '培力英檢(BESTEP)' },
                  {
                    id: '其他',
                    label:
                      '其他：' +
                      (data.selectedExam === '其他' ? data.otherExamName : '__________'),
                  },
                ].map((exam) => {
                  const isSelected = data.selectedExam === exam.id;
                  return (
                    <div key={exam.id} className="chk-row">
                      <span className={`chk-box ${isSelected ? 'chk-selected' : ''}`}></span>
                      <span className={`chk-label ${isSelected ? 'font-bold' : ''}`}>
                        {exam.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 測驗細節：無底線 */}
            <div className="flex gap-3" style={{ marginBottom: '6px' }}>
              <div
                className="font-bold text-center flex items-center justify-center border-r border-black/10 text-[10px] flex-shrink-0"
                style={{ width: '88px' }}
              >
                測驗細節
              </div>

              <div
                className="flex-1 flex items-center gap-4 detail-row"
                style={{ paddingTop: '2px', paddingBottom: '2px' }}
              >
                <div>
                  <span className="text-gray-500 mr-2">測驗日期:</span>
                  <span className="detail-value">{data.examDate || ''}</span>
                </div>

                <div>
                  <span className="text-gray-500 mr-2">報名費:</span>
                  <span className="detail-value">
                    {data.selectedExam === '培力英檢(BESTEP)' ? '0' : data.registrationFee || ''}
                  </span>
                  <span className="ml-1">元</span>
                </div>
              </div>
            </div>

            {/* 獎助金 */}
            <div className="flex gap-3 section-divider-top">
              <div
                className="font-bold text-center flex items-center justify-center border-r border-black/10 text-[11px] flex-shrink-0"
                style={{ width: '88px' }}
              >
                獎助金
              </div>

              <div
                className="flex-1 grid grid-cols-2 gap-y-1 award-grid"
                style={{ paddingTop: '2px', paddingBottom: '2px' }}
              >
                {CEF_LEVELS.map((level) => {
                  const selected = data.selectedCefLevel === level.id;
                  return (
                    <div key={level.id} className="chk-row">
                      <span className={`chk-box ${selected ? 'chk-selected' : ''}`}></span>
                      <span
                        className={`chk-label ${
                          selected ? 'font-bold underline decoration-1' : ''
                        }`}
                      >
                        {level.label}
                        {level.amount > 0 ? `：${level.amount.toLocaleString()}元` : ''}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 總補助額預估 */}
            <div
              className="border-t border-dashed border-gray-300 text-indigo-800 print:text-black"
              style={{ marginTop: '6px' }}
            >
              <div className="subsidy-line">
                <span className="inline-flex items-center gap-2">
                  <Calculator size={13} />
                  <span className="font-bold">總補助額預估：</span>
                </span>

                <span className="ml-2">
                  報名費半額 ${feeHalf}
                  {data.selectedCefLevel !== 'none'
                    ? ` + 獎助金 $${currentLevelAmount}`
                    : ' + 獎助金 $0'}
                  {' = '}
                  <span className="text-[12px] font-bold underline underline-offset-4 decoration-double">
                    ${totalAmount}
                  </span>{' '}
                  元
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* 簽名欄 */}
        <div style={{ flex: '0 0 auto', marginTop: '6px' }}>
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              border: '2px solid black',
              tableLayout: 'fixed',
            }}
          >
            <thead>
              <tr>
                {['指導老師（簽章）', '承辦人員（簽章）', '中心主任（簽章）'].map(
                  (t, i) => (
                    <td
                      key={t}
                      style={{
                        borderRight: i < 2 ? '2px solid black' : 'none',
                        borderBottom: '2px solid black',
                        textAlign: 'center',
                        fontWeight: 700,
                        padding: '8px',
                        background: '#f3f4f6',
                        fontSize: '13px',
                      }}
                    >
                      {t}
                    </td>
                  )
                )}
              </tr>
            </thead>

            <tbody>
              <tr>
                {Array.from({ length: 3 }).map((_, i) => (
                  <td
                    key={i}
                    style={{
                      height: '110px',
                      borderRight: i < 2 ? '2px solid black' : 'none',
                      position: 'relative',
                    }}
                  >
                    <div
                      style={{
                        position: 'absolute',
                        bottom: '6px',
                        left: 0,
                        right: 0,
                        textAlign: 'center',
                        fontSize: '10px',
                        color: '#9ca3af',
                      }}
                    >
                      年 月 日
                    </div>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>

        {/* footer */}
        <div
          className="text-[10px] text-gray-400 font-medium border-t border-gray-100 pt-2"
          style={{ flex: '0 0 auto' }}
        >
          <div className="flex justify-between items-end">
            <div>頁碼：1 / 3</div>
            <div className="flex flex-col items-end">
              <div className="text-[7px] opacity-30 font-mono">BUILD: 2026-03-03-01</div>
              <div>© {new Date().getFullYear()} RITA ZHONG</div>
            </div>
          </div>
        </div>
      </div>

      {/* =========================
          Page 2: Attachment Page
      ========================= */}
      <div
        className="form-page-2 page-container page-break bg-white shadow-2xl text-[12px] leading-relaxed relative flex flex-col"
        style={{
          width: '794px',
          height: '1122px',
          padding: '60px 45px',
          boxSizing: 'border-box',
          color: 'black',
        }}
      >
        <h1 className="text-center text-xl font-bold mb-8">外語證照成績證明附件頁</h1>

        <div className="flex flex-col flex-1">
          <div className="mb-4 flex items-center justify-between bg-indigo-50/30 print:bg-white p-3 rounded border border-indigo-100 print:border-black">
            <div>
              <p className="font-bold text-sm">證照成績單正本影本</p>
              <p className="text-[10px] text-gray-500">
                檔名：{data.scoreReportFilename || '尚未上傳'}
              </p>
            </div>
          </div>

          <div className="flex-1 border-4 border-double border-slate-300 bg-slate-50 relative overflow-visible flex flex-col rounded-lg">
            {scoreReportUrl ? (
              <object
                data={`${scoreReportUrl}#toolbar=0&view=FitH`}
                type="application/pdf"
                className="w-full h-full flex-1"
              >
                <iframe
                  src={`${scoreReportUrl}#toolbar=0&view=FitH`}
                  className="w-full h-full border-none"
                  title="PDF Attachment"
                />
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

      {/* =========================
          Page 3: Affidavit Page
      ========================= */}
      <div
        className="form-page-3 page-container page-break bg-white shadow-2xl text-[12px] leading-relaxed relative flex flex-col"
        style={{
          width: '794px',
          height: '1122px',
          padding: '60px 45px',
          boxSizing: 'border-box',
          color: 'black',
        }}
      >
        <h1 className="text-center text-xl font-bold mb-12">申請人切結聲明書</h1>

        <div className="flex-1 flex flex-col pt-10">
          <div className="border-2 border-black p-10 bg-white space-y-8">
            <p className="text-lg leading-loose">
              本人{' '}
              <span className="underline font-bold px-4 text-2xl">
                {data.studentName || ' (尚未填寫) '}
              </span>{' '}
              (學號：
              <span className="font-bold">{data.studentId || ' (尚未填寫) '}</span>)
              茲聲明本申請案所檢附之成績證明文件內容屬實，確為本人參加考試所得之成績。
            </p>
            <p className="text-lg leading-loose">
              如有冒名頂替、偽造、變造或其他任何不實情事，本人願負一切法律責任，並同意無條件繳回已領取之各項獎助金及補助款，絕無異議。
            </p>

            <div className="pt-20 space-y-12">
              <div className="flex justify-end items-end">
                <p className="text-lg">申請人親筆簽名：_________________________</p>
              </div>
              <div className="flex justify-end items-end">
                <p className="text-lg font-medium">
                  日期：{data.year || new Date().getFullYear()} 年 ____ 月 ____ 日
                </p>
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