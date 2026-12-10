import { Input, type InputProps, type InputRef } from 'antd';
import { useCallback, useRef, type ChangeEvent, type KeyboardEvent } from 'react';

function normalizeToAsciiDigits(raw: string): string {
  return raw
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[^\d]/g, '')
    .replace(/^0+(?=\d)/, '');
}

function formatWithCommas(digits: string): string {
  return digits ? digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',') : '';
}

function countDigitsBeforeCaret(text: string, caret: number): number {
  return normalizeToAsciiDigits(text.slice(0, caret)).length;
}

function caretPositionForDigitIndex(formatted: string, digitIndex: number): number {
  let pos = 0;
  let seen = 0;
  for (let i = 0; i < formatted.length; i += 1) {
    if (seen >= digitIndex) break;
    pos = i + 1;
    if (/\d/.test(formatted[i] ?? '')) {
      seen += 1;
    }
  }
  return pos;
}

export interface NumericInputProps extends Omit<
  InputProps,
  'value' | 'defaultValue' | 'onChange' | 'type'
> {
  value?: number | null | undefined;
  onChange?: ((value: number | null) => void) | undefined;
  thousandSeparator?: boolean | undefined;
  min?: number | undefined;
}

export function NumericInput({
  value,
  onChange,
  thousandSeparator = false,
  min,
  className,
  onKeyDown,
  ...rest
}: NumericInputProps) {
  const inputRef = useRef<InputRef>(null);

  const rawDigits =
    value !== null && value !== undefined && !Number.isNaN(value) ? String(Math.trunc(value)) : '';
  const displayValue = thousandSeparator ? formatWithCommas(rawDigits) : rawDigits;

  const emitDigits = useCallback(
    (nextDigits: string, nextCaretDigitIndex: number) => {
      const cleaned = nextDigits.replace(/^0+(?=\d)/, '');
      const nextFormatted = thousandSeparator ? formatWithCommas(cleaned) : cleaned;

      if (!cleaned) {
        onChange?.(null);
      } else {
        let parsed = Number(cleaned);
        if (min !== undefined && parsed < min) {
          parsed = min;
        }
        onChange?.(Number.isSafeInteger(parsed) ? parsed : Number(cleaned));
      }

      if (typeof requestAnimationFrame !== 'undefined') {
        requestAnimationFrame(() => {
          const el = inputRef.current?.input;
          if (!el || document.activeElement !== el) return;
          const nextPos = caretPositionForDigitIndex(nextFormatted, nextCaretDigitIndex);
          try {
            el.setSelectionRange(nextPos, nextPos);
          } catch {
            // Ignore selection errors on detached inputs
          }
        });
      }
    },
    [min, onChange, thousandSeparator],
  );

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    const caret = e.target.selectionStart ?? raw.length;
    const digitsBefore = countDigitsBeforeCaret(raw, caret);
    const cleaned = normalizeToAsciiDigits(raw);
    emitDigits(cleaned, digitsBefore);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (thousandSeparator && e.key === 'Backspace') {
      const el = e.currentTarget;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      if (start !== null && start === end && start > 0 && el.value[start - 1] === ',') {
        e.preventDefault();
        const before = normalizeToAsciiDigits(el.value.slice(0, start - 1)).slice(0, -1);
        const after = normalizeToAsciiDigits(el.value.slice(start));
        emitDigits(before + after, before.length);
        return;
      }
    }
    onKeyDown?.(e);
  };

  return (
    <Input
      ref={inputRef}
      type="text"
      inputMode="numeric"
      dir="ltr"
      value={displayValue}
      onChange={handleChange}
      onKeyDown={handleKeyDown}
      className={['tabular-nums text-start', className].filter(Boolean).join(' ')}
      {...rest}
    />
  );
}
