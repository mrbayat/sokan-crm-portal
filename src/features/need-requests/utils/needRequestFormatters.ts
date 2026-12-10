import type { AuthUser, SokanRoleCode } from '@/features/auth';
import type {
  CostEstimateMode,
  DiscoveryChannel,
  DomesticSupplierType,
  ItemUnit,
  NeedDocumentType,
  NeedRequestDossier,
  NeedRequestItem,
  NeedUrgency,
  PurchaseType,
  WorkflowStageCode,
} from '../schemas/needRequestSchemas';

const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';

export function toFaDigits(value: string | number | null | undefined): string {
  return String(value ?? '').replace(/\d/g, (d) => FA_DIGITS[Number(d)] ?? d);
}

export function normalizeDigits(value: string | null | undefined): string {
  return String(value ?? '')
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
}

export function formatRial(value: number | null | undefined): string {
  return toFaDigits(Math.round(Number(value ?? 0)).toLocaleString('en-US'));
}

export function formatAsciiCommas(raw: string | number | null | undefined): string {
  const clean = normalizeDigits(String(raw ?? ''))
    .replace(/[^\d]/g, '')
    .replace(/^0+(?=\d)/, '');
  return clean ? clean.replace(/\B(?=(\d{3})+(?!\d))/g, ',') : '';
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${toFaDigits(bytes)} بایت`;
  if (bytes < 1048576) return `${toFaDigits((bytes / 1024).toFixed(1))} KB`;
  return `${toFaDigits((bytes / 1048576).toFixed(2))} MB`;
}

function bigIntToPersianWords(bigVal: bigint): string {
  let n = bigVal < 0n ? -bigVal : bigVal;
  if (n === 0n) return 'صفر ریال';
  const ones = ['', 'یک', 'دو', 'سه', 'چهار', 'پنج', 'شش', 'هفت', 'هشت', 'نه'];
  const teens = [
    'ده',
    'یازده',
    'دوازده',
    'سیزده',
    'چهارده',
    'پانزده',
    'شانزده',
    'هفده',
    'هجده',
    'نوزده',
  ];
  const tens = ['', '', 'بیست', 'سی', 'چهل', 'پنجاه', 'شصت', 'هفتاد', 'هشتاد', 'نود'];
  const hundreds = [
    '',
    'یکصد',
    'دویست',
    'سیصد',
    'چهارصد',
    'پانصد',
    'ششصد',
    'هفتصد',
    'هشتصد',
    'نهصد',
  ];
  const scales = ['', 'هزار', 'میلیون', 'میلیارد', 'تریلیون', 'کوآدریلیون'];

  const chunkToWords = (c: number): string => {
    const parts: string[] = [];
    const h = Math.floor(c / 100);
    const rem = c % 100;
    if (h) parts.push(hundreds[h] ?? '');
    if (rem >= 10 && rem < 20) {
      parts.push(teens[rem - 10] ?? '');
    } else {
      const t = Math.floor(rem / 10);
      const o = rem % 10;
      if (t) parts.push(tens[t] ?? '');
      if (o) parts.push(ones[o] ?? '');
    }
    return parts.filter(Boolean).join(' و ');
  };

  const groups: string[] = [];
  let idx = 0;
  while (n > 0n && idx < scales.length) {
    const chunk = Number(n % 1000n);
    if (chunk) {
      const scale = scales[idx];
      groups.unshift(scale ? `${chunkToWords(chunk)} ${scale}` : chunkToWords(chunk));
    }
    n = n / 1000n;
    idx += 1;
  }
  return `${groups.join(' و ')} ریال`;
}

export function rialToPersianWords(rialVal: string | number | null | undefined): string {
  const clean = normalizeDigits(String(rialVal ?? '')).replace(/[^\d]/g, '');
  if (!clean) return 'صفر ریال';
  try {
    const bi = BigInt(clean);
    return bi === 0n ? 'صفر ریال' : bigIntToPersianWords(bi);
  } catch {
    return 'مبلغ خارج از محدوده';
  }
}

export const TODAY_JALALI = { y: 1405, m: 9, d: 19 } as const;

function jalaliDaysInMonth(y: number, m: number): number {
  if (m <= 6) return 31;
  if (m <= 11) return 30;
  return [1403, 1408, 1412, 1416, 1420].includes(y) ? 30 : 29;
}

function jalaliToAbsDays(y: number, m: number, d: number): number {
  return y * 365 + (m <= 7 ? (m - 1) * 31 : 186 + (m - 7) * 30) + d;
}

export function parseJalaliDateString(str: string): { y: number; m: number; d: number } | null {
  const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(
    normalizeDigits(str || '')
      .trim()
      .replace(/\//g, '-'),
  );
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  if (mo < 1 || mo > 12 || d < 1 || d > jalaliDaysInMonth(y, mo)) return null;
  return { y, m: mo, d };
}

export interface JalaliIntervalInfo {
  valid: boolean;
  isPast: boolean;
  text: string;
}

export function getJalaliIntervalInfo(
  dateStr: string,
  today: { y: number; m: number; d: number } = TODAY_JALALI,
): JalaliIntervalInfo {
  const parsed = parseJalaliDateString(dateStr);
  if (!parsed) {
    return { valid: false, isPast: false, text: 'فرمت تاریخ نامعتبر است (مثال: 1406-03-01)' };
  }
  if (jalaliToAbsDays(parsed.y, parsed.m, parsed.d) < jalaliToAbsDays(today.y, today.m, today.d)) {
    return { valid: true, isPast: true, text: 'انتخاب تاریخ گذشته مجاز نیست' };
  }
  let months = (parsed.y - today.y) * 12 + (parsed.m - today.m);
  if (parsed.d < today.d) months -= 1;
  if (months < 1) return { valid: true, isPast: false, text: 'زیر یک ماه' };
  return { valid: true, isPast: false, text: `${toFaDigits(months)} ماه دیگر` };
}

const DOMAIN_CODE_MAP: Record<string, string> = {
  'حوزه ۱': 'D01',
  'حوزه ۲': 'D02',
  'حوزه ۳': 'D03',
  'حوزه ۴': 'D04',
  D01: 'D01',
  D02: 'D02',
  D03: 'D03',
  D04: 'D04',
};

export function buildTrackingCode(params: {
  purchaseType: PurchaseType;
  domesticSupplierType?: DomesticSupplierType | null | undefined;
  requestDomainId: string;
  seqNumber: number;
  jalaliYear?: number;
}): string {
  const pCode = params.purchaseType === 'FOREIGN' ? 'FOR' : 'DOM';
  const sCode =
    params.domesticSupplierType === 'PRIVATE_COMPANY'
      ? 'PRV'
      : params.domesticSupplierType === 'INDUSTRY'
        ? 'IND'
        : 'NA';
  const yy = String(params.jalaliYear ?? TODAY_JALALI.y).slice(-2);
  const dCode = DOMAIN_CODE_MAP[params.requestDomainId] ?? 'D01';
  return `${pCode}-${sCode}-${yy}-${dCode}-${String(params.seqNumber).padStart(6, '0')}`;
}

export interface WorkflowStageMeta {
  num: number;
  code: WorkflowStageCode;
  title: string;
  short: string;
  role: SokanRoleCode;
  roleLabel: string;
  isRequesterAction: boolean;
  conditional?: boolean;
}

export const WORKFLOW_STAGES: WorkflowStageMeta[] = [
  {
    num: 1,
    code: 'NEED_REGISTRATION',
    title: 'ثبت درخواست نیاز',
    short: 'ثبت نیاز',
    role: 'ROLE_APPLICANT_UNIT',
    roleLabel: 'یگان متقاضی',
    isRequesterAction: true,
  },
  {
    num: 2,
    code: 'PRIORITY_EVALUATION',
    title: 'ارزیابی و اولویت‌بندی',
    short: 'اولویت‌بندی',
    role: 'ROLE_OPERATIONS_DEP',
    roleLabel: 'معاونت عملیات',
    isRequesterAction: false,
  },
  {
    num: 3,
    code: 'OPERATIONAL_REVIEW',
    title: 'بررسی عملیاتی نیاز',
    short: 'بررسی عملیاتی',
    role: 'ROLE_OPERATIONS_DEP',
    roleLabel: 'معاونت عملیات',
    isRequesterAction: false,
  },
  {
    num: 4,
    code: 'STRUCTURE_DESIGN',
    title: 'بررسی و طراحی ساختار',
    short: 'طراحی ساختار',
    role: 'ROLE_PLAN_BUDGET_DEP',
    roleLabel: 'معاونت طرح و برنامه',
    isRequesterAction: false,
  },
  {
    num: 5,
    code: 'STRUCTURE_APPROVAL',
    title: 'تأیید نهایی ساختار',
    short: 'تأیید ساختار',
    role: 'ROLE_OPERATIONS_DEP',
    roleLabel: 'معاونت عملیات',
    isRequesterAction: false,
  },
  {
    num: 6,
    code: 'DOCUMENT_COMPLETION',
    title: 'تکمیل مدارک و پیوست فنی',
    short: 'تکمیل مدارک',
    role: 'ROLE_APPLICANT_UNIT',
    roleLabel: 'یگان متقاضی',
    isRequesterAction: true,
  },
  {
    num: 7,
    code: 'SUPPLY_DOSSIER_COMMITTEE',
    title: 'تشکیل پرونده و کمیته تخصصی',
    short: 'پرونده و کمیته',
    role: 'ROLE_LOGISTICS_CMD',
    roleLabel: 'فرماندهی آماد و پشتیبانی',
    isRequesterAction: false,
  },
  {
    num: 8,
    code: 'JAHAD_VERIFICATION',
    title: 'نظریه جهاد خودکفایی',
    short: 'جهاد خودکفایی',
    role: 'ROLE_RND_ORG',
    roleLabel: 'سازمان تحقیقات و جهاد',
    isRequesterAction: false,
    conditional: true,
  },
  {
    num: 9,
    code: 'SUPPORT_COMPLIANCE',
    title: 'بررسی انطباق و ارجاع تخصصی',
    short: 'انطباق معاونت آماد',
    role: 'ROLE_LOGISTICS_DEP',
    roleLabel: 'معاونت آماد و پشتیبانی',
    isRequesterAction: false,
  },
];

export const STAGE_MAP = Object.fromEntries(WORKFLOW_STAGES.map((s) => [s.code, s])) as Partial<
  Record<WorkflowStageCode, WorkflowStageMeta>
>;

const TERMINAL_STAGES: WorkflowStageCode[] = [
  'READY_FOR_CONTRACT',
  'ARCHIVED_IN_DATABASE',
  'FULFILLED_FROM_STOCK',
];

export function isTerminalStage(code: WorkflowStageCode): boolean {
  return TERMINAL_STAGES.includes(code);
}

export function getStageMeta(code: WorkflowStageCode): {
  num: number;
  title: string;
  short: string;
  roleLabel: string;
} {
  if (code === 'READY_FOR_CONTRACT') {
    return {
      num: 10,
      title: 'آماده تشکیل قرارداد (فاز ۲)',
      short: 'فاز ۲',
      roleLabel: 'مدنت / مدجام',
    };
  }
  if (code === 'ARCHIVED_IN_DATABASE') {
    return {
      num: 0,
      title: 'بایگانی‌شده در پایگاه اطلاعاتی',
      short: 'پایگاه اطلاعاتی',
      roleLabel: 'آرشیو',
    };
  }
  if (code === 'FULFILLED_FROM_STOCK') {
    return { num: 10, title: 'تأمین‌شده از موجودی انبار', short: 'انبار', roleLabel: 'مختومه' };
  }
  return STAGE_MAP[code] ?? { num: 1, title: code, short: code, roleLabel: 'نامشخص' };
}

export function canUserActOnDossier(
  dossier: Pick<NeedRequestDossier, 'currentStage' | 'createdByUserId'>,
  user: AuthUser | null | undefined,
): { allowed: boolean; reason: string } {
  if (!user || isTerminalStage(dossier.currentStage)) {
    return { allowed: false, reason: 'پرونده در وضعیت پایانی است.' };
  }
  const stage = STAGE_MAP[dossier.currentStage];
  if (!stage || stage.role !== user.roleCode) {
    return {
      allowed: false,
      reason: `نوبت اقدام این مرحله بر عهده «${stage?.roleLabel ?? '—'}» است.`,
    };
  }
  if (!stage.isRequesterAction && dossier.createdByUserId === user.userId) {
    return {
      allowed: false,
      reason:
        'طبق قانون تفکیک وظایف (SoD)، ثبت‌کننده درخواست نمی‌تواند تأییدکننده همان پرونده باشد.',
    };
  }
  return { allowed: true, reason: '' };
}

export function getStepVisualState(
  dossier: Pick<
    NeedRequestDossier,
    'currentStage' | 'status' | 'requiresJahadVerification' | 'submissions'
  >,
  step: WorkflowStageMeta,
): {
  status: 'done' | 'active' | 'returned' | 'skipped' | 'pending';
  rev: number;
  clickable: boolean;
} {
  const subs = dossier.submissions.filter((s) => s.stage === step.code);
  const rev = subs.length ? Math.max(...subs.map((s) => s.revision)) : 0;
  if (
    step.code === 'JAHAD_VERIFICATION' &&
    !dossier.requiresJahadVerification &&
    (dossier.currentStage === 'SUPPORT_COMPLIANCE' || isTerminalStage(dossier.currentStage))
  ) {
    return { status: 'skipped', rev: 0, clickable: false };
  }
  if (dossier.currentStage === step.code) {
    return {
      status: dossier.status === 'RETURNED' ? 'returned' : 'active',
      rev,
      clickable: subs.length > 0,
    };
  }
  if (subs.length > 0) {
    return { status: 'done', rev, clickable: true };
  }
  return { status: 'pending', rev: 0, clickable: false };
}

export function computeItemsHybridCost(
  items: Pick<NeedRequestItem, 'quantity' | 'unitPriceRial'>[],
  manualCostRial: number,
): { mode: CostEstimateMode; totalCostRial: number } {
  let sum = 0;
  let hasPrice = false;
  for (const item of items) {
    const qty = Number(item.quantity || 0);
    const price = Number(item.unitPriceRial || 0);
    if (price > 0) hasPrice = true;
    sum += qty * price;
  }
  if (hasPrice) {
    return { mode: 'AUTO_FROM_ITEMS', totalCostRial: sum };
  }
  if (manualCostRial > 0) {
    return { mode: 'MANUAL', totalCostRial: manualCostRial };
  }
  return { mode: 'UNSPECIFIED', totalCostRial: 0 };
}

export const URGENCY_LABELS: Record<NeedUrgency, string> = {
  URGENT: 'ضروری',
  IMPORTANT: 'مهم',
  NORMAL: 'عادی',
};

export const PURCHASE_TYPE_LABELS: Record<PurchaseType, string> = {
  DOMESTIC: 'خرید داخل',
  FOREIGN: 'خرید خارج',
};

export const DOMESTIC_SUPPLIER_LABELS: Record<DomesticSupplierType, string> = {
  INDUSTRY: 'صنعت',
  PRIVATE_COMPANY: 'شرکت خصوصی',
};

export const DISCOVERY_CHANNEL_OPTIONS: { value: DiscoveryChannel; label: string }[] = [
  { value: 'INDUSTRY', label: 'صنعت' },
  { value: 'KNOWLEDGE_BASED', label: 'شرکت دانش‌بنیان' },
  { value: 'EXHIBITION', label: 'نمایشگاه' },
  { value: 'EXPERT_REVIEW', label: 'بررسی تخصصی' },
  { value: 'OTHER', label: 'سایر موارد' },
];

export const ITEM_UNIT_OPTIONS: { value: ItemUnit; label: string }[] = [
  { value: 'PIECE', label: 'عدد' },
  { value: 'DEVICE', label: 'دستگاه' },
  { value: 'CASE', label: 'فقره' },
  { value: 'INSTANCE', label: 'مورد' },
  { value: 'ITEM', label: 'قلم' },
  { value: 'SET', label: 'مجموعه' },
  { value: 'SERIES', label: 'سری' },
  { value: 'PACK', label: 'بسته' },
  { value: 'PAIR', label: 'جفت' },
  { value: 'RING', label: 'حلقه' },
  { value: 'BRANCH', label: 'شاخه' },
  { value: 'METER', label: 'متر' },
];

export const DOCUMENT_TYPE_OPTIONS: { value: NeedDocumentType; label: string }[] = [
  { value: 'TECHNICAL_ANNEX', label: 'پیوست فنی' },
  { value: 'DISCOVERY_DOCS', label: 'مستندات شناسایی' },
  { value: 'COST_ESTIMATE_BASIS', label: 'مبانی برآورد قیمت' },
  { value: 'UNIT_OFFICIAL_LETTER', label: 'نامه رسمی یگان' },
  { value: 'OTHER', label: 'سایر' },
];
