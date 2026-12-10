import { PrinterOutlined } from '@ant-design/icons';
import { Button, Modal } from 'antd';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { getSignatureForActor } from '@/features/auth';
import type { NeedRequestDossier } from '../schemas/needRequestSchemas';
import { formatRial, getJalaliIntervalInfo, STAGE_MAP } from '../utils/needRequestFormatters';

interface PrintPreviewModalProps {
  open: boolean;
  dossier: NeedRequestDossier;
  onClose: () => void;
}

function PrintSheetContent({ dossier }: { dossier: NeedRequestDossier }) {
  const interval = getJalaliIntervalInfo(dossier.requiredDate);

  return (
    <div className="rounded-md border border-slate-300 bg-white p-6 text-xs leading-relaxed text-slate-900 print:border-0 print:p-0">
      <h2 className="mb-3 text-center text-base font-bold text-slate-900">
        فرم اعلام نیاز و گردش پرونده قرارداد — نداجا
      </h2>

      <table className="mb-4 w-full border-collapse">
        <tbody>
          <tr>
            <th className="w-1/6 border border-slate-400 bg-slate-200 px-2.5 py-1.5 text-start font-bold">
              شماره درخواست
            </th>
            <td
              className="w-1/3 border border-slate-400 px-2.5 py-1.5 font-mono font-bold"
              dir="ltr"
            >
              {dossier.trackingCode}
            </td>
            <th className="w-1/6 border border-slate-400 bg-slate-200 px-2.5 py-1.5 text-start font-bold">
              موضوع
            </th>
            <td className="w-1/3 border border-slate-400 px-2.5 py-1.5">{dossier.title}</td>
          </tr>
          <tr>
            <th className="border border-slate-400 bg-slate-200 px-2.5 py-1.5 text-start font-bold">
              یگان متقاضی
            </th>
            <td className="border border-slate-400 px-2.5 py-1.5">{dossier.applicantUnitId}</td>
            <th className="border border-slate-400 bg-slate-200 px-2.5 py-1.5 text-start font-bold">
              محل دقیق بهره‌برداری
            </th>
            <td className="border border-slate-400 px-2.5 py-1.5">
              {dossier.targetUtilizationLocation}
            </td>
          </tr>
          <tr>
            <th className="border border-slate-400 bg-slate-200 px-2.5 py-1.5 text-start font-bold">
              زمان مورد نیاز
            </th>
            <td className="border border-slate-400 px-2.5 py-1.5">
              <span dir="ltr">{dossier.requiredDate}</span> ({interval.text})
            </td>
            <th className="border border-slate-400 bg-slate-200 px-2.5 py-1.5 text-start font-bold">
              برآورد کل
            </th>
            <td className="border border-slate-400 px-2.5 py-1.5 tabular-nums">
              {dossier.estimatedCostRial > 0
                ? `${formatRial(dossier.estimatedCostRial)} ریال`
                : 'تعیین نشده'}
            </td>
          </tr>
        </tbody>
      </table>

      <div className="space-y-2">
        {dossier.submissions.map((sub) => (
          <div
            key={sub.id}
            className="flex items-center justify-between border border-slate-400 bg-slate-50 px-3 py-2 text-[11.5px] text-slate-800"
          >
            <div>
              <strong>{STAGE_MAP[sub.stage]?.title ?? sub.stage}:</strong> {sub.actor.fullName} ·{' '}
              {sub.signedAt}
            </div>
            <img
              src={getSignatureForActor(sub.actor)}
              alt={sub.actor.fullName}
              className="h-9 w-auto max-w-[120px] bg-white object-contain"
            />
          </div>
        ))}
      </div>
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
        width={920}
        title={t('needRequests.printA4')}
        onCancel={onClose}
        footer={[
          <Button key="close" onClick={onClose}>
            {t('needRequests.close')}
          </Button>,
          <Button
            key="print"
            type="primary"
            icon={<PrinterOutlined />}
            onClick={() => window.print()}
          >
            چاپ / PDF
          </Button>,
        ]}
      >
        <div className="rounded-lg bg-bg-layout p-3">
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
