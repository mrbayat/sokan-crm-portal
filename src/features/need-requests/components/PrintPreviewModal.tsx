import { PrinterOutlined } from '@ant-design/icons';
import { Button, Modal } from 'antd';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { getSignatureForActor } from '@/features/auth';
import type { NeedRequestDossier } from '../schemas/needRequestSchemas';
import {
  formatRial,
  getJalaliIntervalInfo,
  getStageMeta,
  rialToPersianWords,
  STAGE_MAP,
  TODAY_JALALI,
  toFaDigits,
} from '../utils/needRequestFormatters';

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

  return (
    <div className="mx-auto max-w-[680px] bg-white px-9 py-8 text-[11px] leading-[1.8] text-[#111827] shadow-[0_20px_50px_-20px_rgba(0,0,0,0.4)] print:max-w-none print:p-0 print:shadow-none">
      <div className="flex items-center justify-between border-b-2 border-[#0f172a] pb-3">
        <div className="text-start leading-[1.6]">
          <b className="text-[12px]">{t('overlays.printBismillah')}</b>
          <br />
          نیروی دریایی ارتش ج.ا.ا
          <br />
          معاونت آماد و پشتیبانی
        </div>
        <img src="/logo/logo.webp" alt="" className="w-[62px] object-contain" />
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

      <table className="mt-2.5 w-full border-collapse">
        <thead>
          <tr>
            <th
              colSpan={2}
              className="bg-[#0f172a] px-2.5 py-1.5 text-start font-medium text-white"
            >
              مشخصات نیاز
            </th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className="w-[32%] border border-[#d1d5db] bg-[#f3f4f6] px-2.5 py-1.5 font-medium">
              عنوان
            </td>
            <td className="border border-[#d1d5db] px-2.5 py-1.5">{dossier.title}</td>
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
              {dossier.estimatedCostRial > 0
                ? `${formatRial(dossier.estimatedCostRial)} ریال (${rialToPersianWords(dossier.estimatedCostRial)})`
                : 'تعیین نشده'}
            </td>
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

      <table className="mt-4 w-full border-collapse">
        <thead>
          <tr>
            <th className="bg-[#0f172a] px-2.5 py-1.5 text-start font-medium text-white">
              {t('overlays.printColStage')}
            </th>
            <th className="bg-[#0f172a] px-2.5 py-1.5 text-start font-medium text-white">
              اقدام‌کننده
            </th>
            <th className="bg-[#0f172a] px-2.5 py-1.5 text-start font-medium text-white">
              {t('overlays.printColDate')}
            </th>
            <th className="bg-[#0f172a] px-2.5 py-1.5 text-start font-medium text-white">
              {t('overlays.printColSig')}
            </th>
          </tr>
        </thead>
        <tbody>
          {dossier.submissions.map((sub) => (
            <tr key={sub.id}>
              <td className="border border-[#d1d5db] px-2.5 py-1.5">
                {STAGE_MAP[sub.stage]?.title ?? sub.stage}
              </td>
              <td className="border border-[#d1d5db] px-2.5 py-1.5">{sub.actor.fullName}</td>
              <td className="border border-[#d1d5db] px-2.5 py-1.5 whitespace-nowrap">
                {sub.signedAt}
              </td>
              <td className="border border-[#d1d5db] px-2.5 py-1.5">
                <div className="flex items-center gap-2">
                  <img
                    src={getSignatureForActor(sub.actor)}
                    alt={sub.actor.fullName}
                    className="h-7 w-auto max-w-[90px] object-contain"
                  />
                  <span className="font-mono text-[9px] text-slate-600" dir="ltr">
                    {sub.signatureReceiptId}
                  </span>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <p className="mt-4 mb-0 text-[9.5px] text-[#6b7280]">
        این سند به‌صورت الکترونیکی تولید شده و امضاهای دیجیتال آن از طریق سامانه سُکان قابل استعلام
        است.
      </p>
    </div>
  );
}

export function PrintPreviewModal({ open, dossier, onClose }: PrintPreviewModalProps) {
  const { t } = useTranslation('common');

  return (
    <>
      <Modal
        open={open}
        centered
        destroyOnHidden
        width={780}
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
            onClick={() => window.print()}
            className="min-h-[40px] rounded-[12px]"
          >
            چاپ / PDF
          </Button>,
        ]}
      >
        <div className="rounded-[14px] bg-bg-layout p-4">
          <PrintSheetContent dossier={dossier} />
        </div>
      </Modal>

      {open && typeof document !== 'undefined'
        ? createPortal(
            <div className="hidden print:block">
              <PrintSheetContent dossier={dossier} />
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
