import { CopyOutlined, DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import { Button, InputNumber, Progress, Select, theme } from 'antd';
import { useTranslation } from 'react-i18next';
import type { AllocationRow } from '../schemas/stageWorkflowSchemas';
import { normalizeDigits, toFaDigits } from '../utils/needRequestFormatters';

export interface LocationOption {
  value: string;
  label: string;
}

interface QuantityAllocationFieldProps {
  value?: AllocationRow[] | undefined;
  onChange?: (rows: AllocationRow[]) => void;
  targetQuantity?: number | undefined;
  testIdPrefix?: string | undefined;
  locationOptions?: LocationOption[] | undefined;
  locationPlaceholder?: string | undefined;
  onCopyFromSource?: (() => void) | undefined;
  copyFromSourceDisabled?: boolean | undefined;
  copyFromSourceLabel?: string | undefined;
}

export function QuantityAllocationField({
  value = [],
  onChange,
  targetQuantity,
  testIdPrefix,
  locationOptions = [],
  locationPlaceholder,
  onCopyFromSource,
  copyFromSourceDisabled = false,
  copyFromSourceLabel,
}: QuantityAllocationFieldProps) {
  const { t, i18n } = useTranslation('common');
  const { token } = theme.useToken();
  const isFa = i18n.language.startsWith('fa');
  const fmtNum = (n: number) => (isFa ? toFaDigits(n) : String(n));

  const hasTarget = typeof targetQuantity === 'number' && targetQuantity > 0;
  const rows: AllocationRow[] = value.length > 0 ? value : [{ quantity: 0, location: '' }];

  const totalAssigned = rows.reduce((sum, r) => sum + (Number(r.quantity) || 0), 0);
  const remaining = hasTarget ? targetQuantity - totalAssigned : 0;
  const isMatched = hasTarget && totalAssigned === targetQuantity;
  const isOver = hasTarget && totalAssigned > targetQuantity;
  const progressPercent = hasTarget
    ? Math.min(100, Math.round((totalAssigned / targetQuantity) * 100))
    : 0;

  const updateRow = (index: number, patch: Partial<AllocationRow>) => {
    const next = rows.map((row, i) => (i === index ? { ...row, ...patch } : row));
    onChange?.(next);
  };

  const handleAddRow = () => {
    const prefillQty = hasTarget && remaining > 0 ? remaining : 0;
    onChange?.([...rows, { quantity: prefillQty, location: '' }]);
  };

  const handleRemoveRow = (index: number) => {
    if (rows.length <= 1) {
      onChange?.([{ quantity: 0, location: '' }]);
      return;
    }
    onChange?.(rows.filter((_, i) => i !== index));
  };

  const statusColor = !hasTarget
    ? token.colorTextSecondary
    : isOver
      ? token.colorError
      : isMatched
        ? token.colorSuccess
        : token.colorWarning;

  const progressStroke = isOver
    ? token.colorError
    : isMatched
      ? token.colorSuccess
      : token.colorWarning;

  return (
    <div
      style={{
        borderColor: isOver
          ? token.colorErrorBorder
          : isMatched
            ? token.colorSuccessBorder
            : token.colorBorderSecondary,
        backgroundColor: token.colorBgContainer,
        borderWidth: 1,
        borderStyle: 'solid',
        borderRadius: token.borderRadiusLG,
        opacity: hasTarget ? 1 : 0.78,
      }}
      className="space-y-2.5 p-3"
    >
      {/* Progress & live status header */}
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span style={{ color: statusColor }} className="text-[12px] font-semibold tabular-nums">
            {!hasTarget
              ? t('phase1.step3.enterRequiredQtyFirst')
              : isOver
                ? t('phase1.step3.allocationOverStatus', {
                    sum: fmtNum(totalAssigned),
                    target: fmtNum(targetQuantity),
                  })
                : isMatched
                  ? t('phase1.step3.allocationDoneStatus', {
                      sum: fmtNum(totalAssigned),
                      target: fmtNum(targetQuantity),
                    })
                  : t('phase1.step3.allocationRemainingStatus', {
                      remaining: fmtNum(remaining),
                      sum: fmtNum(totalAssigned),
                      target: fmtNum(targetQuantity),
                    })}
          </span>

          {onCopyFromSource && copyFromSourceLabel ? (
            <Button
              type="link"
              size="small"
              icon={<CopyOutlined />}
              disabled={!hasTarget || copyFromSourceDisabled}
              onClick={onCopyFromSource}
              className="p-0 text-[11.5px]"
            >
              {copyFromSourceLabel}
            </Button>
          ) : null}
        </div>

        <Progress
          percent={progressPercent}
          showInfo={false}
          size="small"
          strokeColor={progressStroke}
        />
      </div>

      {/* Column headers */}
      <div
        style={{ color: token.colorTextSecondary }}
        className="grid grid-cols-12 gap-2 text-[12px] font-medium"
      >
        <div className="col-span-4">{t('phase1.step3.colQuantity')}</div>
        <div className="col-span-7">{t('phase1.step3.colLocation')}</div>
        <div className="col-span-1" aria-hidden />
      </div>

      {/* Rows */}
      <div className="space-y-2">
        {rows.map((row, idx) => {
          const otherSum = rows.reduce(
            (sum, r, i) => (i === idx ? sum : sum + (Number(r.quantity) || 0)),
            0,
          );
          const maxForRow = hasTarget ? Math.max(0, targetQuantity - otherSum) : undefined;

          return (
            <div key={idx} className="grid grid-cols-12 items-center gap-2">
              <div className="col-span-4">
                <InputNumber
                  disabled={!hasTarget}
                  min={1}
                  {...(maxForRow !== undefined && maxForRow > 0 ? { max: maxForRow } : {})}
                  precision={0}
                  className="w-full"
                  value={row.quantity > 0 ? row.quantity : null}
                  parser={(displayValue) => {
                    const normalized = normalizeDigits(displayValue ?? '').replace(/[^\d]/g, '');
                    return normalized ? Number(normalized) : ('' as unknown as number);
                  }}
                  aria-label={`${t('phase1.step3.colQuantity')} ${idx + 1}`}
                  data-testid={testIdPrefix ? `${testIdPrefix}-qty-${idx}` : undefined}
                  placeholder={
                    maxForRow !== undefined && maxForRow > 0
                      ? fmtNum(maxForRow)
                      : t('phase1.step3.quantityPlaceholder')
                  }
                  onChange={(val) => {
                    const num = Number(val) || 0;
                    const clamped =
                      hasTarget && maxForRow !== undefined ? Math.min(num, maxForRow) : num;
                    updateRow(idx, { quantity: clamped });
                  }}
                />
              </div>
              <div className="col-span-7">
                <Select
                  disabled={!hasTarget}
                  showSearch
                  optionFilterProp="label"
                  className="w-full"
                  value={row.location || undefined}
                  aria-label={`${t('phase1.step3.colLocation')} ${idx + 1}`}
                  data-testid={testIdPrefix ? `${testIdPrefix}-loc-${idx}` : undefined}
                  placeholder={locationPlaceholder ?? t('phase1.step3.locationPlaceholder')}
                  options={locationOptions}
                  onChange={(loc) => updateRow(idx, { location: loc ?? '' })}
                  allowClear
                />
              </div>
              <div className="col-span-1 flex justify-end">
                <Button
                  type="text"
                  danger
                  size="small"
                  disabled={!hasTarget}
                  icon={<DeleteOutlined />}
                  aria-label={t('phase1.step3.removeRow')}
                  onClick={() => handleRemoveRow(idx)}
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="pt-1">
        <Button
          type="dashed"
          size="small"
          icon={<PlusOutlined />}
          disabled={!hasTarget || remaining <= 0}
          onClick={handleAddRow}
        >
          {t('phase1.step3.addRow')}
        </Button>
      </div>
    </div>
  );
}
