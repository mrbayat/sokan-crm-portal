import { Radio, theme } from 'antd';
import type { RadioChangeEvent } from 'antd';

interface YesNoChoiceProps {
  value?: string | undefined;
  onChange?: (value: string) => void;
  disabled?: boolean | undefined;
  yesLabel: string;
  noLabel: string;
}

export function YesNoChoice({
  value,
  onChange,
  disabled = false,
  yesLabel,
  noLabel,
}: YesNoChoiceProps) {
  const { token } = theme.useToken();

  const handleChange = (event: RadioChangeEvent) => {
    onChange?.(String(event.target.value));
  };

  const options = [
    { value: 'YES', label: yesLabel },
    { value: 'NO', label: noLabel },
  ] as const;

  return (
    <Radio.Group
      value={value}
      onChange={handleChange}
      disabled={disabled}
      className="grid w-full grid-cols-2 gap-3"
    >
      {options.map((option) => {
        const selected = value === option.value;
        return (
          <Radio
            key={option.value}
            value={option.value}
            style={{
              display: 'flex',
              alignItems: 'center',
              margin: 0,
              padding: '14px 16px',
              borderRadius: token.borderRadiusLG,
              borderWidth: 1.5,
              borderStyle: 'solid',
              borderColor: selected ? token.colorPrimary : token.colorBorder,
              backgroundColor: selected
                ? `color-mix(in srgb, ${token.colorPrimary} 7%, ${token.colorBgContainer})`
                : token.colorBgContainer,
              boxShadow: selected
                ? `0 0 0 3px color-mix(in srgb, ${token.colorPrimary} 12%, transparent)`
                : 'none',
              transition:
                'border-color 0.2s ease, background-color 0.2s ease, box-shadow 0.2s ease',
              width: '100%',
            }}
            className="cursor-pointer focus-within:outline-none focus-within:ring-2"
          >
            <span
              style={{
                color: selected ? token.colorPrimary : token.colorText,
                fontWeight: selected ? 600 : 500,
                fontSize: 14,
                lineHeight: 1.4,
              }}
            >
              {option.label}
            </span>
          </Radio>
        );
      })}
    </Radio.Group>
  );
}
