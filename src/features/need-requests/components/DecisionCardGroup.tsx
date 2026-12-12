import { CheckCircleOutlined, CloseCircleOutlined, RollbackOutlined } from '@ant-design/icons';
import { Radio, theme } from 'antd';
import type { RadioChangeEvent } from 'antd';

export type DecisionCardTone = 'positive' | 'warning' | 'danger';

export interface DecisionCardOption {
  value: string;
  label: string;
  subtitle?: string | undefined;
  tone: DecisionCardTone;
}

interface DecisionCardGroupProps {
  value?: string | undefined;
  onChange?: (value: string) => void;
  options: DecisionCardOption[];
  layout?: 'cols-3' | 'cols-2' | undefined;
  disabled?: boolean | undefined;
}

export function DecisionCardGroup({
  value,
  onChange,
  options,
  layout = 'cols-3',
  disabled = false,
}: DecisionCardGroupProps) {
  const { token } = theme.useToken();

  const handleChange = (e: RadioChangeEvent) => {
    onChange?.(String(e.target.value));
  };

  const getToneColors = (tone: DecisionCardTone) => {
    if (tone === 'positive') {
      return {
        accent: token.colorSuccess,
        bg: token.colorSuccessBg,
        border: token.colorSuccessBorder,
        Icon: CheckCircleOutlined,
      };
    }
    if (tone === 'warning') {
      return {
        accent: token.colorWarning,
        bg: token.colorWarningBg,
        border: token.colorWarningBorder,
        Icon: RollbackOutlined,
      };
    }
    return {
      accent: token.colorError,
      bg: token.colorErrorBg,
      border: token.colorErrorBorder,
      Icon: CloseCircleOutlined,
    };
  };

  const gridClass =
    layout === 'cols-2'
      ? 'grid w-full grid-cols-1 gap-3 md:grid-cols-2'
      : 'grid w-full grid-cols-1 gap-3 md:grid-cols-3';

  return (
    <Radio.Group value={value} onChange={handleChange} disabled={disabled} className={gridClass}>
      {options.map((opt) => {
        const selected = value === opt.value;
        const { accent, bg, border, Icon } = getToneColors(opt.tone);

        return (
          <Radio
            key={opt.value}
            value={opt.value}
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              margin: 0,
              padding: '12px 14px',
              borderRadius: token.borderRadiusLG,
              borderWidth: 1,
              borderStyle: 'solid',
              borderColor: selected ? accent : token.colorBorder,
              backgroundColor: selected ? bg : token.colorBgContainer,
              boxShadow: selected ? `0 0 0 1px ${border}` : 'none',
              transition:
                'border-color 0.2s ease, background-color 0.2s ease, box-shadow 0.2s ease',
              width: '100%',
              height: '100%',
            }}
            className="cursor-pointer text-start focus-within:outline-none focus-within:ring-2"
          >
            <div className="ms-1 flex min-w-0 flex-1 items-start gap-2 text-start">
              <Icon
                aria-hidden
                style={{
                  color: selected ? accent : token.colorTextTertiary,
                  fontSize: 16,
                  marginTop: 2,
                  flexShrink: 0,
                }}
              />
              <div className="min-w-0 flex-1">
                <div
                  style={{
                    color: selected ? accent : token.colorText,
                    fontWeight: selected ? 600 : 500,
                    fontSize: 13.5,
                    lineHeight: 1.5,
                  }}
                >
                  {opt.label}
                </div>
                {opt.subtitle ? (
                  <div
                    style={{
                      color: token.colorTextSecondary,
                      fontSize: 11.5,
                      lineHeight: 1.5,
                      marginTop: 2,
                    }}
                  >
                    {opt.subtitle}
                  </div>
                ) : null}
              </div>
            </div>
          </Radio>
        );
      })}
    </Radio.Group>
  );
}
