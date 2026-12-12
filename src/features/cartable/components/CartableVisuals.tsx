import { CheckOutlined, MinusOutlined } from '@ant-design/icons';
import {
  getStepVisualState,
  isTerminalStage,
  toFaDigits,
  WORKFLOW_STAGES,
  type NeedRequestDossier,
} from '@/features/need-requests';
import type { SokanRoleCode } from '@/features/auth';

export interface ProgressRingProps {
  ratio: number;
  size?: number;
  strokeWidth?: number;
  strokeColor?: string;
  trackColor?: string;
}

export function ProgressRing({
  ratio,
  size = 150,
  strokeWidth = 12,
  strokeColor = 'var(--app-gold-2)',
  trackColor = 'color-mix(in srgb, var(--app-on-primary, #ffffff) 16%, transparent)',
}: ProgressRingProps) {
  const clamped = Math.max(0, Math.min(1, ratio));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - clamped);

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      style={{ transform: 'rotate(-90deg)' }}
      aria-hidden="true"
    >
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke={trackColor}
        strokeWidth={strokeWidth}
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke={strokeColor}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={dashOffset}
      />
    </svg>
  );
}

export interface SparklineProps {
  values: number[];
  className?: string;
}

export function Sparkline({ values, className }: SparklineProps) {
  const width = 92;
  const height = 28;
  const max = Math.max(...values, 1);
  const step = values.length > 1 ? width / (values.length - 1) : width;
  const points = values.map((v, i) => [i * step, height - 4 - (v / max) * (height - 8)] as const);
  const linePath = points
    .map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L${width},${height} L0,${height} Z`;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className={className}
      aria-hidden="true"
    >
      <path d={areaPath} fill="currentColor" opacity="0.12" />
      <path
        d={linePath}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export interface StageFlowChartProps {
  dossiers: NeedRequestDossier[];
  userRoleCode?: SokanRoleCode | undefined;
  isFa: boolean;
}

export function StageFlowChart({ dossiers, userRoleCode, isFa }: StageFlowChartProps) {
  const counts = WORKFLOW_STAGES.map(
    (st) => dossiers.filter((d) => d.currentStage === st.code).length,
  );
  const max = Math.max(...counts, 1);

  return (
    <div className="mt-1 flex h-[58px] items-end gap-1.5">
      {WORKFLOW_STAGES.map((st, idx) => {
        const count = counts[idx] ?? 0;
        const barHeight = count > 0 ? Math.max(10, Math.round((count / max) * 30)) : 5;
        const isMyStage = Boolean(userRoleCode && st.role === userRoleCode);

        return (
          <div
            key={st.code}
            title={`${st.title}: ${isFa ? toFaDigits(count) : count}`}
            className="flex min-w-0 flex-1 flex-col items-center gap-1"
          >
            <span className="h-[14px] text-[10.5px] leading-none font-medium text-text-primary">
              {count > 0 ? (isFa ? toFaDigits(count) : count) : ''}
            </span>
            <span
              className="block w-full rounded-t-[8px] rounded-b-[3px] transition-all"
              style={{
                height: barHeight,
                background:
                  count === 0
                    ? 'var(--app-chip)'
                    : isMyStage
                      ? 'linear-gradient(180deg, #d4af4f, #a57f1d)'
                      : 'linear-gradient(180deg, color-mix(in srgb, var(--app-accent) 55%, var(--app-bg-surface)), color-mix(in srgb, var(--app-accent) 25%, var(--app-bg-surface)))',
              }}
            />
            <span className="whitespace-nowrap text-[10.5px] text-text-muted">
              {isFa ? toFaDigits(st.num) : st.num}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export function StageProgressSegments({ dossier }: { dossier: NeedRequestDossier }) {
  const terminal = isTerminalStage(dossier.currentStage);

  return (
    <div className="sokan-prog" aria-hidden="true">
      {WORKFLOW_STAGES.map((st) => {
        const visual = getStepVisualState(dossier, st);
        let cls = '';
        if (terminal && st.code !== 'JAHAD_VERIFICATION') {
          cls = 'on';
        } else if (visual.status === 'done') {
          cls = 'on';
        } else if (visual.status === 'skipped') {
          cls = 'sk';
        } else if (visual.status === 'returned') {
          cls = 'w';
        } else if (visual.status === 'active') {
          cls = dossier.reviewDeadline.isOverdue ? 'b' : 'cur';
        }
        return <i key={st.code} className={cls} />;
      })}
    </div>
  );
}

export function DossierVerticalTimeline({
  dossier,
  isFa,
  onSelectStage,
}: {
  dossier: NeedRequestDossier;
  isFa: boolean;
  onSelectStage?: ((stageCode: string) => void) | undefined;
}) {
  return (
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
              {onSelectStage && visual.clickable ? (
                <button
                  type="button"
                  onClick={() => onSelectStage(st.code)}
                  className="cursor-pointer border-0 bg-transparent p-0 text-start text-[13px] font-medium text-text-primary hover:text-accent"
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
  );
}
