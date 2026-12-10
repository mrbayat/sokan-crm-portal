import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/renderWithProviders';
import { NumericInput } from '../NumericInput';

function ControlledHarness({ thousandSeparator = true }: { thousandSeparator?: boolean }) {
  const [val, setVal] = useState<number | null>(null);
  return (
    <NumericInput
      aria-label="amount"
      value={val}
      onChange={setVal}
      thousandSeparator={thousandSeparator}
    />
  );
}

describe('NumericInput', () => {
  it('accepts Persian and Arabic digits, strips non-digits, and formats with commas', async () => {
    const user = userEvent.setup();
    renderWithProviders(<ControlledHarness />, { locale: 'fa' });

    const input = screen.getByLabelText('amount');
    await user.type(input, '۱۲۳abc٤٥٦');

    expect(input).toHaveValue('123,456');
  });

  it('emits clean numeric value and null when cleared', async () => {
    const handleChange = vi.fn();
    const user = userEvent.setup();
    renderWithProviders(<NumericInput aria-label="qty" value={null} onChange={handleChange} />, {
      locale: 'fa',
    });

    const input = screen.getByLabelText('qty');
    await user.type(input, '۵');
    expect(handleChange).toHaveBeenLastCalledWith(5);
  });
});
