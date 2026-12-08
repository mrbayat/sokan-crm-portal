import dayjs, { type Dayjs } from 'dayjs';
import jalaliday from 'jalaliday';

dayjs.extend(jalaliday);

export type AppLocale = 'fa' | 'en';

export function toUtcIsoString(value: Dayjs | Date | string): string {
  return dayjs(value).toISOString();
}

export function formatCalendarDate(
  utcIso: string | Date,
  locale: AppLocale,
  format = 'YYYY/MM/DD',
): string {
  const parsed = dayjs(utcIso);
  if (!parsed.isValid()) {
    return '';
  }
  if (locale === 'fa') {
    return parsed.calendar('jalali').locale('fa').format(format);
  }
  return parsed.calendar('gregory').locale('en').format(format);
}

export function formatCalendarDateTime(utcIso: string | Date, locale: AppLocale): string {
  return formatCalendarDate(utcIso, locale, 'YYYY/MM/DD HH:mm');
}

export function toLocaleDayjs(utcIso: string | Date, locale: AppLocale): Dayjs {
  const parsed = dayjs(utcIso);
  return locale === 'fa'
    ? parsed.calendar('jalali').locale('fa')
    : parsed.calendar('gregory').locale('en');
}

export { dayjs };
