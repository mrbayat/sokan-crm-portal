export interface LookupOption {
  id: string;
  label: string;
}

export interface UnitPositionOption extends LookupOption {
  unitId: string;
}

export const USER_REGISTRATION_UNITS: readonly LookupOption[] = [
  { id: 'یگان ۱', label: 'یگان ۱' },
  { id: 'یگان ۲', label: 'یگان ۲' },
  { id: 'یگان ۳', label: 'یگان ۳' },
  { id: 'یگان ۴', label: 'یگان ۴' },
  { id: 'معاونت عملیات ستاد نداجا', label: 'معاونت عملیات ستاد نداجا' },
  { id: 'معاونت طرح و برنامه نیرو', label: 'معاونت طرح و برنامه نیرو' },
  { id: 'معاونت آماد و پشتیبانی', label: 'معاونت آماد و پشتیبانی' },
];

export const USER_REGISTRATION_POSITIONS: readonly UnitPositionOption[] = [
  { id: 'pos-u1-tech', unitId: 'یگان ۱', label: 'رئیس دفتر فنی و نیازمندی‌ها' },
  { id: 'pos-u1-ops', unitId: 'یگان ۱', label: 'کارشناس عملیات یگان' },
  { id: 'pos-u1-log', unitId: 'یگان ۱', label: 'کارشناس آماد یگان' },
  { id: 'pos-u2-tech', unitId: 'یگان ۲', label: 'رئیس دفتر فنی' },
  { id: 'pos-u2-plan', unitId: 'یگان ۲', label: 'کارشناس طرح و برنامه' },
  { id: 'pos-u3-cmd', unitId: 'یگان ۳', label: 'فرمانده یگان' },
  { id: 'pos-u3-tech', unitId: 'یگان ۳', label: 'کارشناس فنی' },
  { id: 'pos-u4-ops', unitId: 'یگان ۴', label: 'کارشناس عملیات' },
  { id: 'pos-u4-supply', unitId: 'یگان ۴', label: 'کارشناس تدارکات' },
  { id: 'pos-ops-eval', unitId: 'معاونت عملیات ستاد نداجا', label: 'مدیر ارزیاب عملیات' },
  { id: 'pos-ops-comp', unitId: 'معاونت عملیات ستاد نداجا', label: 'مدیر انطباق عملیات' },
  { id: 'pos-ops-dep', unitId: 'معاونت عملیات ستاد نداجا', label: 'معاون بررسی‌های عملیاتی' },
  { id: 'pos-plan-mgr', unitId: 'معاونت طرح و برنامه نیرو', label: 'مدیر طرح و برنامه' },
  {
    id: 'pos-plan-struct',
    unitId: 'معاونت طرح و برنامه نیرو',
    label: 'رئیس اداره طراحی ساختار و سازمان',
  },
  { id: 'pos-log-cmd', unitId: 'معاونت آماد و پشتیبانی', label: 'فرمانده آماد و پشتیبانی' },
  { id: 'pos-log-liaison', unitId: 'معاونت آماد و پشتیبانی', label: 'رابط فنی آماد' },
];

export function getPositionsForUnit(unitId: string | undefined): LookupOption[] {
  if (!unitId) {
    return [];
  }
  return USER_REGISTRATION_POSITIONS.filter((position) => position.unitId === unitId).map(
    ({ id, label }) => ({ id, label }),
  );
}
