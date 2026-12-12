import { CheckOutlined, LockOutlined, MinusOutlined, NodeIndexOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import type { NeedRequestDossier, WorkflowStageCode } from '../schemas/needRequestSchemas';
import { getStepVisualState, toFaDigits, WORKFLOW_STAGES } from '../utils/needRequestFormatters';

export interface DeskWorkflowRailProps {
  dossier: NeedRequestDossier;
  isFa: boolean;
  onSelectStage: (stageCode: WorkflowStageCode) => void;
}

export function DeskWorkflowRail({ dossier, isFa, onSelectStage }: DeskWorkflowRailProps) {
  const { t } = useTranslation('common');

  return (
    <aside className="sokan-card xl:sticky xl:top-[88px]" aria-label={t('desk.workflowTitle')}>
      <div className="sokan-card-header">
        <h3 className="m-0 flex items-center gap-2 text-[15px] font-medium text-text-primary">
          <NodeIndexOutlined aria-hidden />
          <span>{t('desk.workflowTitle')}</span>
        </h3>
      </div>

      <div className="sokan-card-body">
        <ol className="sokan-vt">
          {WORKFLOW_STAGES.map((st) => {
            const visual = getStepVisualState(dossier, st);
            const itemClass =
              visual.status === 'done'
                ? 'd'
                : visual.status === 'active'
                  ? 'c'
                  : visual.status === 'returned'
                    ? 'r'
                    : visual.status === 'skipped'
                      ? 's'
                      : 'u';

            const nodeContent =
              visual.status === 'done' ? (
                <CheckOutlined className="text-[12px]" />
              ) : visual.status === 'skipped' ? (
                <MinusOutlined className="text-[12px]" />
              ) : isFa ? (
                toFaDigits(st.num)
              ) : (
                st.num
              );

            const subLabel =
              visual.status === 'done'
                ? isFa
                  ? 'تأیید و امضا شد'
                  : 'Approved & signed'
                : visual.status === 'active'
                  ? isFa
                    ? 'در انتظار اقدام'
                    : 'Awaiting action'
                  : visual.status === 'returned'
                    ? isFa
                      ? 'بازگشت برای اصلاح'
                      : 'Returned for revision'
                    : visual.status === 'skipped'
                      ? isFa
                        ? 'رد شده (مسیر مستقیم)'
                        : 'Skipped (direct route)'
                      : st.roleLabel;

            return (
              <li key={st.code} className={itemClass}>
                <span className="vt-n">{nodeContent}</span>
                <div className="min-w-0 pt-0.5">
                  {visual.clickable ? (
                    <button
                      type="button"
                      onClick={() => onSelectStage(st.code)}
                      className="vt-title cursor-pointer border-0 bg-transparent p-0 text-start text-[13px] font-medium text-text-primary transition-colors hover:text-accent"
                    >
                      {st.title}
                    </button>
                  ) : (
                    <div
                      className={`vt-title text-[13px] font-medium ${
                        visual.status === 'active'
                          ? 'text-gold'
                          : visual.status === 'pending' || visual.status === 'skipped'
                            ? 'text-text-muted'
                            : 'text-text-primary'
                      }`}
                    >
                      {st.title}
                    </div>
                  )}
                  <div className="text-[11.5px] text-text-muted">{subLabel}</div>
                </div>
                {visual.rev > 0 ? (
                  <span className="pt-1 text-[11px] font-medium text-text-faint">
                    v{isFa ? toFaDigits(visual.rev) : visual.rev}
                  </span>
                ) : null}
              </li>
            );
          })}
        </ol>
      </div>

      <div className="px-5 pb-[18px]">
        <div className="sokan-note sokan-note--info text-[12px]">
          <LockOutlined className="mt-0.5 shrink-0" aria-hidden />
          <span>{t('desk.appendOnlyNote')}</span>
        </div>
      </div>
    </aside>
  );
}
