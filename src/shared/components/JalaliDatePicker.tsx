import dayjsGenerateConfig from '@rc-component/picker/generate/dayjs';
import type { GenerateConfig } from '@rc-component/picker/generate/index';
import { DatePicker } from 'antd';
import type { ComponentProps } from 'react';
import { useTranslation } from 'react-i18next';
import { dayjs, type AppLocale } from '@/shared/utils/date';
import type { Dayjs } from 'dayjs';

const JALALI_MONTHS = [
  'فروردین',
  'اردیبهشت',
  'خرداد',
  'تیر',
  'مرداد',
  'شهریور',
  'مهر',
  'آبان',
  'آذر',
  'دی',
  'بهمن',
  'اسفند',
];

const JALALI_SHORT_WEEKDAYS = ['ی', 'د', 'س', 'چ', 'پ', 'ج', 'ش'];

const jalaliDayjsGenerateConfig: GenerateConfig<Dayjs> = {
  ...dayjsGenerateConfig,
  getNow: () => dayjs().calendar('jalali').locale('fa'),
  getFixedDate: (string) =>
    dayjs(string, ['YYYY-MM-DD', 'YYYY-M-D']).calendar('jalali').locale('fa'),
  getWeekDay: (date) => date.calendar('jalali').locale('fa').day(),
  getYear: (date) => date.calendar('jalali').year(),
  getMonth: (date) => date.calendar('jalali').month(),
  getDate: (date) => date.calendar('jalali').date(),
  setYear: (date, year) => date.calendar('jalali').year(year),
  setMonth: (date, month) => date.calendar('jalali').month(month),
  setDate: (date, num) => date.calendar('jalali').date(num),
  addYear: (date, diff) => date.calendar('jalali').add(diff, 'year'),
  addMonth: (date, diff) => date.calendar('jalali').add(diff, 'month'),
  addDate: (date, diff) => date.calendar('jalali').add(diff, 'day'),
  getEndDate: (date) => date.calendar('jalali').endOf('month'),
  locale: {
    ...dayjsGenerateConfig.locale,
    getWeekFirstDay: () => 6, // Saturday in fa-IR
    getWeekFirstDate: (_locale, date) => date.calendar('jalali').locale('fa').startOf('week'),
    getShortWeekDays: () => JALALI_SHORT_WEEKDAYS,
    getShortMonths: () => JALALI_MONTHS,
    format: (_locale, date, format) => date.calendar('jalali').locale('fa').format(format),
  },
};

const JalaliAntdDatePicker = DatePicker.generatePicker<Dayjs>(jalaliDayjsGenerateConfig);

export type JalaliDatePickerProps = Omit<
  ComponentProps<typeof DatePicker>,
  'value' | 'defaultValue' | 'onChange'
> & {
  value?: string | null | undefined;
  onChange?: ((utcIso: string | null) => void) | undefined;
};

export function JalaliDatePicker({ value, onChange, ...rest }: JalaliDatePickerProps) {
  const { i18n } = useTranslation('common');
  const locale: AppLocale = i18n.language.startsWith('en') ? 'en' : 'fa';

  const parsedValue = value
    ? locale === 'fa'
      ? dayjs(value).calendar('jalali').locale('fa')
      : dayjs(value).calendar('gregory').locale('en')
    : null;

  const handleChange = (nextDate: Dayjs | Dayjs[] | null) => {
    const single = Array.isArray(nextDate) ? (nextDate[0] ?? null) : nextDate;
    onChange?.(single ? single.toISOString() : null);
  };

  if (locale === 'fa') {
    return (
      <JalaliAntdDatePicker
        {...(rest as ComponentProps<typeof JalaliAntdDatePicker>)}
        value={parsedValue}
        onChange={(date) => handleChange(date as Dayjs | Dayjs[] | null)}
      />
    );
  }

  return (
    <DatePicker
      {...(rest as ComponentProps<typeof DatePicker>)}
      value={parsedValue}
      onChange={(date) => handleChange(date as Dayjs | Dayjs[] | null)}
    />
  );
}
