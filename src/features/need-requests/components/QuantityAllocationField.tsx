import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import { Button, Input, InputNumber, theme } from 'antd';
import { useTranslation } from 'react-i18next';
import type { AllocationRow } from '../schemas/stageWorkflowSchemas';
import { normalizeDigits, toFaDigits } from '../utils/needRequestFormatters';

interface QuantityAllocationFieldProps {
  value?: AllocationRow[] | undefined;
  onChange?: (rows: AllocationRow[]) => void;
  targetQuantity?: number | undefined;
  testIdPrefix?: string | undefined;
}

export function QuantityAllocationField({
  value = [],
  onChange,
  targetQuantity,
  testIdPrefix,
}: QuantityAllocationFieldProps) {
  const { t, i18n } = useTranslation('common');
  const { token } = theme.useToken();
  const isFa = i18n.language.startsWith('fa');
  const fmtNum = (n: number) => (isFa ? toFaDigits(n) : String(n));

  const rows: AllocationRow[] = value.length > 0 ? value : [{ quantity: 0, location: '' }];

  const totalAssigned = rows.reduce((sum, r) => sum + (Number(r.quantity) || 0), 0);
  const hasTarget = typeof targetQuantity === 'number' && targetQuantity > 0;
  const isMatched = hasTarget && totalAssigned === targetQuantity;

  const updateRow = (index: number, patch: Partial<AllocationRow>) => {
    const next = rows.map((row, i) => (i === index ? { ...row, ...patch } : row));
    onChange?.(next);
  };

  const handleAddRow = () => {
    onChange?.([...rows, { quantity: 0, location: '' }]);
  };

  const handleRemoveRow = (index: number) => {
    if (rows.length <= 1) {
      onChange?.([{ quantity: 0, location: '' }]);
      return;
    }
    onChange?.(rows.filter((_, i) => i !== index));
  };

  return (
    <div
      style={{
        borderColor: token.colorBorderSecondary,
        backgroundColor: token.colorBgContainer,
        borderWidth: 1,
        borderStyle: 'solid',
        borderRadius: token.borderRadiusLG,
      }}
      className="space-y-2.5 p-3"
    >
      <div
        style={{ color: token.colorTextSecondary }}
        className="grid grid-cols-12 gap-2 text-[12px] font-medium"
      >
        <div className="col-span-4 sm:col-span-3">{t('phase1.step3.colQuantity')}</div>
        <div className="col-span-7 sm:col-span-8">{t('phase1.step3.colLocation')}</div>
        <div className="col-span-1" aria-hidden />
      </div>

      <div className="space-y-2">
        {rows.map((row, idx) => (
          <div key={idx} className="grid grid-cols-12 items-center gap-2">
            <div className="col-span-4 sm:col-span-3">
              <InputNumber
                min={1}
                precision={0}
                className="w-full"
                value={row.quantity > 0 ? row.quantity : null}
                parser={(displayValue) => {
                  const normalized = normalizeDigits(displayValue ?? '').replace(/[^\d]/g, '');
                  return normalized ? Number(normalized) : ('' as unknown as number);
                }}
                aria-label={`${t('phase1.step3.colQuantity')} ${idx + 1}`}
                data-testid={testIdPrefix ? `${testIdPrefix}-qty-${idx}` : undefined}
                placeholder={t('phase1.step3.quantityPlaceholder')}
                onChange={(val) => updateRow(idx, { quantity: Number(val) || 0 })}
              />
            </div>
            <div className="col-span-7 sm:col-span-8">
              <Input
                value={row.location}
                aria-label={`${t('phase1.step3.colLocation')} ${idx + 1}`}
                data-testid={testIdPrefix ? `${testIdPrefix}-loc-${idx}` : undefined}
                placeholder={t('phase1.step3.locationPlaceholder')}
                onChange={(e) => updateRow(idx, { location: e.target.value })}
              />
            </div>
            <div className="col-span-1 flex justify-end">
              <Button
                type="text"
                danger
                size="small"
                icon={<DeleteOutlined />}
                aria-label={t('phase1.step3.removeRow')}
                onClick={() => handleRemoveRow(idx)}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <Button type="dashed" size="small" icon={<PlusOutlined />} onClick={handleAddRow}>
          {t('phase1.step3.addRow')}
        </Button>

        <span
          style={{
            color: hasTarget
              ? isMatched
                ? token.colorSuccess
                : token.colorWarning
              : token.colorTextSecondary,
          }}
          className="text-[12px] font-medium tabular-nums"
        >
          {hasTarget
            ? t('phase1.step3.allocationSumStatus', {
                sum: fmtNum(totalAssigned),
                target: fmtNum(targetQuantity),
              })
            : t('phase1.step3.allocationSumOnly', {
                sum: fmtNum(totalAssigned),
              })}
        </span>
      </div>
    </div>
  );
}
