import { Select } from 'antd';
import {
  REQUEST_REGISTRATION_POSITION_ID,
  resolvePositionSelection,
} from '../data/userRegistrationLookups';

export interface PositionOption {
  value: string;
  label: string;
}

export interface PositionMultiSelectProps {
  value?: string[] | undefined;
  onChange?: ((next: string[]) => void) | undefined;
  options: PositionOption[];
  disabled?: boolean | undefined;
  placeholder: string;
  onResolved?: ((next: string[]) => void) | undefined;
}

export function PositionMultiSelect({
  value,
  onChange,
  options,
  disabled,
  placeholder,
  onResolved,
}: PositionMultiSelectProps) {
  const selected = value ?? [];
  const registerSelected = selected.includes(REQUEST_REGISTRATION_POSITION_ID);
  const otherSelected = selected.some((id) => id !== REQUEST_REGISTRATION_POSITION_ID);
  const lockedOptions = options.map((option) => {
    const locked =
      option.value === REQUEST_REGISTRATION_POSITION_ID ? otherSelected : registerSelected;
    return locked ? { ...option, disabled: true } : option;
  });

  return (
    <Select
      mode="multiple"
      size="large"
      showSearch
      allowClear
      className="w-full"
      optionFilterProp="label"
      placeholder={placeholder}
      options={lockedOptions}
      value={selected}
      disabled={Boolean(disabled) || options.length === 0}
      onChange={(next: string[]) => {
        const resolved = resolvePositionSelection(selected, next);
        onChange?.(resolved);
        onResolved?.(resolved);
      }}
    />
  );
}
