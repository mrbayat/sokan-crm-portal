import { PrinterOutlined } from '@ant-design/icons';
import { Button, Modal } from 'antd';
import { Fragment, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { SignatureStamp } from '@/features/auth';
import type { NeedRequestDossier } from '../schemas/needRequestSchemas';
import {
  buildCostEstimateView,
  formatItemQuantity,
  formatRial,
  formatScaledAmount,
  getJalaliIntervalInfo,
  getStageMeta,
  IMPORTANCE_LEVEL_LABELS,
  ITEM_UNIT_OPTIONS,
  PRIORITY_RANK_LABELS,
  rialToPersianWords,
  STAGE_MAP,
  sumItemsCostUsd,
  TODAY_JALALI,
  toFaDigits,
} from '../utils/needRequestFormatters';
import { getSubmissionFinalOpinion } from '../utils/stageSubmissionDisplay';

interface PrintPreviewModalProps {
  open: boolean;
  dossier: NeedRequestDossier;
  onClose: () => void;
}

function PrintSheetContent({ dossier }: { dossier: NeedRequestDossier }) {
  const { t } = useTranslation('common');
  const interval = getJalaliIntervalInfo(dossier.requiredDate);
  const stageMeta = getStageMeta(dossier.currentStage);
  const todayStr = `${toFaDigits(TODAY_JALALI.y)}/${toFaDigits(String(TODAY_JALALI.m).padStart(2, '0'))}/${toFaDigits(String(TODAY_JALALI.d).padStart(2, '0'))}`;
  const unitLabel = (code: string) =>
    ITEM_UNIT_OPTIONS.find((u) => u.value === code)?.label ?? code;

  return (
    <div
      dir="rtl"
      className="sokan-print-sheet mx-auto max-w-[680px] bg-white px-9 py-8 text-[11px] leading-[1.8] text-[#111827] shadow-[0_20px_50px_-20px_rgba(0,0,0,0.4)] print:max-w-none print:p-0 print:shadow-none"
    >
      <div className="flex items-center justify-between gap-4 border-b-2 border-[#0f172a] pb-3">
        <div className="text-start leading-[1.6]">
          <b className="text-[12px]">{t('overlays.printBismillah')}</b>
          <br />
          نیروی دریایی ارتش ج.ا.ا
          <br />
          معاونت آماد و پشتیبانی
        </div>
        <img src="/logo/logo.webp" alt="" className="w-[62px] shrink-0 object-contain" />
        <div className="text-end leading-[1.6]">
          شماره:{' '}
          <b className="font-mono" dir="ltr">
            {dossier.trackingCode}
          </b>
          <br />
          تاریخ: {todayStr}
          <br />
          {t('overlays.printClassification')}
        </div>
      </div>

      <h3 className="mt-4 mb-2 text-center text-[15px] font-bold text-[#0f172a]">
        فرم رسمی ثبت و گردش نیاز
      </h3>

      {/* Specs Table */}
      <table className="mt-2.5 w-full border-collapse">
        <thead>
          <tr>
            <th
              colSpan={2}
              className="border border-[#0f172a] bg-[#0f172a] px-2.5 py-1.5 text-start font-medium text-white"
            >
              مشخصات نیاز
            </th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className="w-[28%] border border-[#d1d5db] bg-[#f3f4f6] px-2.5 py-1.5 font-medium">
              عنوان
            </td>
            <td className="border border-[#d1d5db] px-2.5 py-1.5 font-semibold">{dossier.title}</td>
          </tr>
          <tr>
            <td className="border border-[#d1d5db] bg-[#f3f4f6] px-2.5 py-1.5 font-medium">
              یگان متقاضی
            </td>
            <td className="border border-[#d1d5db] px-2.5 py-1.5">{dossier.applicantUnitId}</td>
          </tr>
          <tr>
            <td className="border border-[#d1d5db] bg-[#f3f4f6] px-2.5 py-1.5 font-medium">
              محل بهره‌برداری
            </td>
            <td className="border border-[#d1d5db] px-2.5 py-1.5">
              {dossier.targetUtilizationLocation}
            </td>
          </tr>
          <tr>
            <td className="border border-[#d1d5db] bg-[#f3f4f6] px-2.5 py-1.5 font-medium">
              زمان مورد نیاز
            </td>
            <td className="border border-[#d1d5db] px-2.5 py-1.5">
              <span dir="ltr">{dossier.requiredDate}</span> ({interval.text})
            </td>
          </tr>
          <tr>
            <td className="border border-[#d1d5db] bg-[#f3f4f6] px-2.5 py-1.5 font-medium">
              برآورد کل
            </td>
            <td className="border border-[#d1d5db] px-2.5 py-1.5 tabular-nums">
              {(() => {
                const estimate = buildCostEstimateView(
                  dossier.estimatedCostRial,
                  sumItemsCostUsd(dossier.items),
                );
                if (estimate.millionRial === null && estimate.thousandUsd === null) {
                  return 'تعیین نشده';
                }
                return (
                  <div>
                    {estimate.millionRial !== null ? (
                      <div>{formatScaledAmount(estimate.millionRial, true)} میلیون ریال</div>
                    ) : null}
                    {estimate.thousandUsd !== null ? (
                      <div>{formatScaledAmount(estimate.thousandUsd, true)} هزار دلار</div>
                    ) : null}
                    {estimate.fxRateRialPerUsd !== null ? (
                      <div>
                        {formatScaledAmount(estimate.fxRateRialPerUsd, true)} نرخ تسعیر (ریال/دلار)
                      </div>
                    ) : null}
                    {dossier.estimatedCostRial > 0 ? (
                      <div>{rialToPersianWords(dossier.estimatedCostRial)}</div>
                    ) : null}
                  </div>
                );
              })()}
            </td>
          </tr>
          <tr>
            <td className="border border-[#d1d5db] bg-[#f3f4f6] px-2.5 py-1.5 font-medium">
              شرح اولیه
            </td>
            <td className="border border-[#d1d5db] px-2.5 py-1.5">{dossier.initialDescription}</td>
          </tr>
          <tr>
            <td className="border border-[#d1d5db] bg-[#f3f4f6] px-2.5 py-1.5 font-medium">
              علت و ضرورت
            </td>
            <td className="border border-[#d1d5db] px-2.5 py-1.5">{dossier.necessity}</td>
          </tr>
          <tr>
            <td className="border border-[#d1d5db] bg-[#f3f4f6] px-2.5 py-1.5 font-medium">
              مرحله جاری
            </td>
            <td className="border border-[#d1d5db] px-2.5 py-1.5">
              {toFaDigits(Math.min(stageMeta.num, 9))}. {stageMeta.title}
            </td>
          </tr>
        </tbody>
      </table>

      {/* Items Table */}
      {dossier.items.length > 0 ? (
        <table className="mt-4 w-full border-collapse">
          <thead>
            <tr>
              <th className="w-[34px] border border-[#0f172a] bg-[#0f172a] px-2 py-1.5 text-center font-medium text-white">
                #
              </th>
              <th className="border border-[#0f172a] bg-[#0f172a] px-2.5 py-1.5 text-start font-medium text-white">
                شرح قلم
              </th>
              <th className="w-[82px] border border-[#0f172a] bg-[#0f172a] px-2 py-1.5 text-center font-medium text-white">
                مقدار
              </th>
              <th className="w-[104px] border border-[#0f172a] bg-[#0f172a] px-2 py-1.5 text-start font-medium text-white">
                بهای واحد (ریال)
              </th>
              <th className="w-[112px] border border-[#0f172a] bg-[#0f172a] px-2 py-1.5 text-start font-medium text-white">
                جمع (ریال)
              </th>
            </tr>
          </thead>
          <tbody>
            {dossier.items.map((item, idx) => {
              const unitPrice = item.unitPriceRial ?? 0;
              const unitPriceUsd = item.unitPriceUsd ?? 0;
              const rowTotal = unitPrice * item.quantity;
              const rowTotalUsd = unitPriceUsd * item.quantity;
              return (
                <tr key={item.id ?? idx}>
                  <td className="border border-[#d1d5db] px-2 py-1.5 text-center tabular-nums">
                    {toFaDigits(idx + 1)}
                  </td>
                  <td className="border border-[#d1d5db] px-2.5 py-1.5">{item.name}</td>
                  <td className="border border-[#d1d5db] px-2 py-1.5 text-center whitespace-nowrap tabular-nums">
                    {formatItemQuantity(item.quantity, true)} {unitLabel(item.unit)}
                  </td>
                  <td className="border border-[#d1d5db] px-2 py-1.5 whitespace-nowrap tabular-nums">
                    <div>{unitPrice > 0 ? formatRial(unitPrice) : '—'}</div>
                    {unitPriceUsd > 0 ? (
                      <div className="text-[10px] text-[#4b5563]">
                        {formatRial(unitPriceUsd)} دلار
                      </div>
                    ) : null}
                  </td>
                  <td className="border border-[#d1d5db] px-2 py-1.5 font-medium whitespace-nowrap tabular-nums">
                    <div>{rowTotal > 0 ? formatRial(rowTotal) : '—'}</div>
                    {rowTotalUsd > 0 ? (
                      <div className="text-[10px] font-normal text-[#4b5563]">
                        {formatRial(rowTotalUsd)} دلار
                      </div>
                    ) : null}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      ) : null}

      {/* Stage 2 Evaluation & Prioritization Snapshot */}
      {dossier.submissions
        .filter(
          (sub) =>
            sub.stage === 'EVALUATION_PRIORITIZATION' &&
            (sub.evaluationData || getSubmissionFinalOpinion(sub) || sub.questionAnswers?.length),
        )
        .map((sub) => {
          const stage2Opinion = getSubmissionFinalOpinion(sub);
          return (
            <table key={`print-eval-${sub.id}`} className="mt-4 w-full border-collapse">
              <thead>
                <tr>
                  <th
                    colSpan={2}
                    className="border border-[#0f172a] bg-[#0f172a] px-2.5 py-1.5 text-start font-medium text-white"
                  >
                    گام ۲: ارزیابی و اولویت‌بندی
                  </th>
                </tr>
              </thead>
              <tbody>
                {sub.evaluationData?.operationalNeedLevel ? (
                  <tr>
                    <td className="w-[34%] border border-[#d1d5db] bg-[#f3f4f6] px-2.5 py-1.5 font-medium">
                      میزان نیاز عملیاتی
                    </td>
                    <td className="border border-[#d1d5db] px-2.5 py-1.5">
                      {IMPORTANCE_LEVEL_LABELS[sub.evaluationData.operationalNeedLevel]}
                    </td>
                  </tr>
                ) : null}
                {sub.evaluationData?.missionImportanceLevel ? (
                  <tr>
                    <td className="border border-[#d1d5db] bg-[#f3f4f6] px-2.5 py-1.5 font-medium">
                      اهمیت مأموریتی
                    </td>
                    <td className="border border-[#d1d5db] px-2.5 py-1.5">
                      {IMPORTANCE_LEVEL_LABELS[sub.evaluationData.missionImportanceLevel]}
                    </td>
                  </tr>
                ) : null}
                {sub.evaluationData?.suggestedPriorityRank ? (
                  <tr>
                    <td className="border border-[#d1d5db] bg-[#f3f4f6] px-2.5 py-1.5 font-medium">
                      اولویت پیشنهادی
                    </td>
                    <td className="border border-[#d1d5db] px-2.5 py-1.5">
                      {PRIORITY_RANK_LABELS[sub.evaluationData.suggestedPriorityRank]}
                    </td>
                  </tr>
                ) : null}
                {sub.evaluationData?.evaluationJustification ? (
                  <tr>
                    <td className="border border-[#d1d5db] bg-[#f3f4f6] px-2.5 py-1.5 font-medium">
                      توجیه ارزیابی
                    </td>
                    <td className="border border-[#d1d5db] px-2.5 py-1.5">
                      {sub.evaluationData.evaluationJustification}
                    </td>
                  </tr>
                ) : null}
                {sub.questionAnswers?.map((qa) => (
                  <tr key={qa.questionCode}>
                    <td className="border border-[#d1d5db] bg-[#f9fafb] px-2.5 py-1.5 font-medium">
                      {qa.questionCode}: {qa.questionTextSnapshot}
                    </td>
                    <td className="border border-[#d1d5db] px-2.5 py-1.5">
                      {qa.answerText || '—'}
                    </td>
                  </tr>
                ))}
                {stage2Opinion ? (
                  <tr>
                    <td className="border border-[#d1d5db] bg-[#f3f4f6] px-2.5 py-1.5 font-medium">
                      نظریه نهایی
                    </td>
                    <td className="border border-[#d1d5db] px-2.5 py-1.5 font-medium">
                      {stage2Opinion}
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          );
        })}

      {/* Signatures + final opinion per stage */}
      <table className="mt-4 w-full border-collapse">
        <thead>
          <tr>
            <th className="border border-[#0f172a] bg-[#0f172a] px-2.5 py-1.5 text-start font-medium text-white">
              {t('overlays.printColStage')}
            </th>
            <th className="border border-[#0f172a] bg-[#0f172a] px-2.5 py-1.5 text-start font-medium text-white">
              اقدام‌کننده
            </th>
            <th className="border border-[#0f172a] bg-[#0f172a] px-2.5 py-1.5 text-start font-medium text-white">
              {t('overlays.printColDate')}
            </th>
            <th className="border border-[#0f172a] bg-[#0f172a] px-2.5 py-1.5 text-start font-medium text-white">
              {t('overlays.printColSig')}
            </th>
          </tr>
        </thead>
        <tbody>
          {dossier.submissions.map((sub) => {
            const finalOpinion = getSubmissionFinalOpinion(sub);
            return (
              <Fragment key={sub.id}>
                <tr>
                  <td className="border border-[#d1d5db] px-2.5 py-1.5">
                    {STAGE_MAP[sub.stage]?.title ?? sub.stage}
                  </td>
                  <td className="border border-[#d1d5db] px-2.5 py-1.5">{sub.actor.fullName}</td>
                  <td className="border border-[#d1d5db] px-2.5 py-1.5 whitespace-nowrap">
                    {sub.signedAt}
                  </td>
                  <td className="border border-[#d1d5db] px-2.5 py-1.5">
                    <SignatureStamp
                      fullName={sub.actor.fullName}
                      markClassName="h-8 w-auto max-w-[100px] object-contain"
                      nameClassName="mt-0.5 text-[9px] font-semibold text-slate-700"
                    />
                  </td>
                </tr>
                <tr>
                  <td
                    colSpan={4}
                    className="border border-[#d1d5db] bg-[#f9fafb] px-2.5 py-1.5 align-top"
                  >
                    <span className="font-semibold text-[#0f172a]">نظریه نهایی: </span>
                    <span className="text-[#111827]">{finalOpinion || '—'}</span>
                  </td>
                </tr>
              </Fragment>
            );
          })}
        </tbody>
      </table>

      <p className="mt-4 mb-0 text-[9.5px] text-[#6b7280]">
        این سند به‌صورت الکترونیکی از سامانه سُکان تولید شده است.
      </p>
    </div>
  );
}

export function PrintPreviewModal({ open, dossier, onClose }: PrintPreviewModalProps) {
  const { t } = useTranslation('common');

  useEffect(() => {
    const cleanup = () => document.body.classList.remove('sokan-printing-sheet');
    window.addEventListener('afterprint', cleanup);
    return () => {
      window.removeEventListener('afterprint', cleanup);
      cleanup();
    };
  }, []);

  const handlePrint = () => {
    document.body.classList.add('sokan-printing-sheet');
    window.print();
  };

  return (
    <>
      <Modal
        open={open}
        centered
        destroyOnHidden
        width={780}
        className="no-print"
        title={
          <span className="flex items-center gap-2 text-[16px]">
            <PrinterOutlined aria-hidden />
            <span>{t('needRequests.printA4')}</span>
          </span>
        }
        onCancel={onClose}
        footer={[
          <Button key="close" onClick={onClose} className="min-h-[40px] rounded-[12px]">
            {t('needRequests.close')}
          </Button>,
          <Button
            key="print"
            type="primary"
            icon={<PrinterOutlined />}
            onClick={handlePrint}
            className="min-h-[40px] rounded-[12px]"
          >
            چاپ / PDF
          </Button>,
        ]}
      >
        <div className="max-h-[70vh] overflow-y-auto rounded-[14px] bg-bg-layout p-4">
          <PrintSheetContent dossier={dossier} />
        </div>
      </Modal>

      {open && typeof document !== 'undefined'
        ? createPortal(
            <div className="sokan-print-portal hidden">
              <PrintSheetContent dossier={dossier} />
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
