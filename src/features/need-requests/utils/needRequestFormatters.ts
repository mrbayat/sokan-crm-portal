import type { AuthUser, SokanRoleCode } from '@/features/auth';
import { requestDomainTrackingCode } from '../data/requestDomains';
import { supplierTypesForPurchase } from '../schemas/needRequestSchemas';
import type {
  ApprovalAuthorityLevel,
  CostEstimateMode,
  DiscoveryChannel,
  DomesticSupplierType,
  DossierStatus,
  EvaluationDecision,
  ImportanceLevel,
  ItemUnit,
  NeedDocumentType,
  NeedRequestDossier,
  NeedRequestItem,
  NeedUrgency,
  PriorityRank,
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

const SUPPLIER_TRACKING_CODE: Record<DomesticSupplierType, string> = {
  INDUSTRY: 'IND',
  PRIVATE_COMPANY: 'PRV',
  OTHER: 'OTH',
  FOREIGN_SUPPLIER: 'FGN',
};

export function buildTrackingCode(params: {
  purchaseType: PurchaseType;
  domesticSupplierType: DomesticSupplierType;
  requestDomainId: string;
  seqNumber: number;
  jalaliYear?: number;
}): string {
  const pCode = params.purchaseType === 'FOREIGN' ? 'FOR' : 'DOM';
  const sCode = SUPPLIER_TRACKING_CODE[params.domesticSupplierType];
  const year = String(params.jalaliYear ?? TODAY_JALALI.y);
  const dCode = requestDomainTrackingCode(params.requestDomainId);
  return `${pCode}-${sCode}-${year}-${dCode}-${String(params.seqNumber).padStart(6, '0')}`;
}

export function previewTrackingCode(params: {
  persistedCode?: string | null | undefined;
  purchaseType: PurchaseType;
  domesticSupplierType: DomesticSupplierType;
  requestDomainId: string;
  seqNumber: number;
  jalaliYear?: number | undefined;
}): string {
  const persisted = params.persistedCode?.trim();
  if (persisted) return persisted;
  return buildTrackingCode({
    purchaseType: params.purchaseType,
    domesticSupplierType: params.domesticSupplierType,
    requestDomainId: params.requestDomainId,
    seqNumber: params.seqNumber,
    ...(params.jalaliYear !== undefined ? { jalaliYear: params.jalaliYear } : {}),
  });
}

export function quantityFieldConstraints(unit: ItemUnit | null | undefined): {
  min: number;
  step: number;
  precision: number;
} {
  if (unit === 'METER') {
    return { min: 0.001, step: 0.001, precision: 3 };
  }
  return { min: 1, step: 1, precision: 0 };
}

export function coerceQuantityForUnit(
  quantity: number | null | undefined,
  unit: ItemUnit,
): number | null {
  if (quantity == null || !Number.isFinite(quantity)) return null;
  if (unit === 'METER') {
    const scaled = Math.round(quantity * 1000) / 1000;
    return scaled > 0 ? scaled : null;
  }
  const whole = Math.round(quantity);
  return whole > 0 ? whole : 1;
}

export function formatItemQuantity(value: number, isFa: boolean): string {
  const scaled = Math.round(value * 1000) / 1000;
  return new Intl.NumberFormat(isFa ? 'fa-IR' : 'en-US', {
    maximumFractionDigits: 3,
  }).format(scaled);
}

export interface CostEstimateView {
  totalRial: number;
  totalUsd: number;
  millionRial: number | null;
  thousandUsd: number | null;
  fxRateRialPerUsd: number | null;
}

export function buildCostEstimateView(totalRial: number, totalUsd: number): CostEstimateView {
  const rial = Number.isFinite(totalRial) ? totalRial : 0;
  const usd = Number.isFinite(totalUsd) ? totalUsd : 0;
  const rialPositive = rial > 0;
  const usdPositive = usd > 0;
  return {
    totalRial: rial,
    totalUsd: usd,
    millionRial: rialPositive ? rial / 1_000_000 : null,
    thousandUsd: usdPositive ? usd / 1_000 : null,
    fxRateRialPerUsd: rialPositive && usdPositive ? rial / usd : null,
  };
}

export function formatScaledAmount(value: number, isFa: boolean): string {
  return new Intl.NumberFormat(isFa ? 'fa-IR' : 'en-US', {
    maximumFractionDigits: 3,
  }).format(value);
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
    title: 'ثبت درخواست',
    short: 'ثبت درخواست',
    role: 'ROLE_APPLICANT_UNIT',
    roleLabel: 'یگان متقاضی',
    isRequesterAction: true,
  },
  {
    num: 2,
    code: 'EVALUATION_PRIORITIZATION',
    title: 'ارزیابی و اولویت‌بندی',
    short: 'ارزیابی و اولویت‌بندی',
    role: 'ROLE_OPS_EVAL_MGR',
    roleLabel: 'مدیر ارزیاب عملیات',
    isRequesterAction: false,
  },
  {
    num: 3,
    code: 'OPERATIONAL_COMPLIANCE',
    title: 'انطباق عملیاتی',
    short: 'انطباق عملیاتی',
    role: 'ROLE_OPS_COMPLIANCE_MGR',
    roleLabel: 'مدیر انطباق عملیات',
    isRequesterAction: false,
  },
  {
    num: 4,
    code: 'STRUCTURE_REVIEW',
    title: 'بررسی ساختار',
    short: 'بررسی ساختار',
    role: 'ROLE_PLAN_MGR',
    roleLabel: 'مدیر طرح و برنامه',
    isRequesterAction: false,
  },
  {
    num: 5,
    code: 'STRUCTURE_APPROVAL_PLANNING',
    title: 'تأیید ساختار معاون طرح و برنامه',
    short: 'تأیید ساختار',
    role: 'ROLE_PLAN_BUDGET_DEP',
    roleLabel: 'معاونت طرح و برنامه و بودجه نیرو',
    isRequesterAction: false,
  },
  {
    num: 6,
    code: 'FINAL_OPERATIONAL_APPROVAL',
    title: 'تأیید انطباق / تأیید ساختار معاون عملیات',
    short: 'تأیید نهایی عملیات',
    role: 'ROLE_OPERATIONS_DEP',
    roleLabel: 'معاونت عملیات',
    isRequesterAction: false,
  },
  {
    num: 7,
    code: 'DOCUMENT_COMPLETION',
    title: 'تکمیل مدارک توسط یگان متقاضی',
    short: 'تکمیل مدارک',
    role: 'ROLE_APPLICANT_UNIT',
    roleLabel: 'یگان متقاضی',
    isRequesterAction: true,
  },
  {
    num: 8,
    code: 'TECHNICAL_LIAISON_REVIEW',
    title: 'رابط فنی تخصصی',
    short: 'رابط فنی تخصصی',
    role: 'ROLE_LOGISTICS_DEP',
    roleLabel: 'رابط فنی آماد',
    isRequesterAction: false,
  },
  {
    num: 9,
    code: 'PHASE1_COMPLETED',
    title: 'تکمیل فاز اول',
    short: 'تکمیل فاز اول',
    role: 'ROLE_LOGISTICS_DEP',
    roleLabel: 'تکمیل فرآیند فاز اول',
    isRequesterAction: false,
  },
];

export const STAGE_MAP = Object.fromEntries(WORKFLOW_STAGES.map((s) => [s.code, s])) as Partial<
  Record<WorkflowStageCode, WorkflowStageMeta>
>;

/** Role-based menu & stage permissions matching `navByRole` in docs/project-document.md */
export const NAV_STAGES_BY_ROLE: Partial<Record<SokanRoleCode, readonly WorkflowStageCode[]>> = {
  ROLE_APPLICANT_UNIT: ['NEED_REGISTRATION', 'DOCUMENT_COMPLETION'],
  ROLE_OPS_EVAL_MGR: ['EVALUATION_PRIORITIZATION'],
  ROLE_OPS_COMPLIANCE_MGR: ['OPERATIONAL_COMPLIANCE'],
  ROLE_OPERATIONS_DEP: ['FINAL_OPERATIONAL_APPROVAL'],
  ROLE_PLAN_MGR: ['STRUCTURE_REVIEW'],
  ROLE_PLAN_BUDGET_DEP: ['STRUCTURE_APPROVAL_PLANNING'],
  ROLE_LOGISTICS_DEP: ['TECHNICAL_LIAISON_REVIEW'],
};

const TERMINAL_STAGES: WorkflowStageCode[] = ['PHASE1_COMPLETED'];

export function isTerminalStage(code: WorkflowStageCode): boolean {
  return TERMINAL_STAGES.includes(code);
}

export function getStageMeta(code: WorkflowStageCode): {
  num: number;
  title: string;
  short: string;
  roleLabel: string;
} {
  if (code === 'PHASE1_COMPLETED') {
    return {
      num: 9,
      title: 'تکمیل فاز اول',
      short: 'تکمیل فاز اول',
      roleLabel: 'تکمیل فرآیند فاز اول',
    };
  }
  return STAGE_MAP[code] ?? { num: 1, title: code, short: code, roleLabel: 'نامشخص' };
}

export function getStageReadOnlyMessage(
  dossier: Pick<NeedRequestDossier, 'currentStage' | 'status'>,
): string {
  const meta = getStageMeta(dossier.currentStage);
  const owner =
    dossier.status === 'REJECTED'
      ? 'مختومه'
      : dossier.status === 'COMPLETED' || dossier.currentStage === 'PHASE1_COMPLETED'
        ? 'تکمیل فرآیند فاز اول'
        : meta.roleLabel;
  return `این پرونده در مرحله «${meta.title}» قرار دارد و برای واحد «${owner}» ارسال شده است. فرم این مرحله در حالت فقط‌خواندنی است.`;
}

export function hasReachedUserCartable(
  dossier: Pick<NeedRequestDossier, 'currentStage' | 'createdByUserId' | 'submissions'>,
  user: AuthUser | null | undefined,
): boolean {
  if (!user) return false;

  if (user.roleCode === 'ROLE_APPLICANT_UNIT') {
    return dossier.createdByUserId === user.userId;
  }

  const ownedStages = NAV_STAGES_BY_ROLE[user.roleCode];
  if (!ownedStages?.length) return false;
  if (ownedStages.includes(dossier.currentStage)) return true;
  return dossier.submissions.some((submission) => ownedStages.includes(submission.stage));
}

export function isDossierRelatedToUser(
  dossier: Pick<NeedRequestDossier, 'currentStage' | 'createdByUserId' | 'submissions'>,
  user: AuthUser | null | undefined,
): boolean {
  if (!user) return false;

  if (user.roleCode === 'ROLE_APPLICANT_UNIT') {
    return dossier.createdByUserId === user.userId;
  }

  const ownedStages = NAV_STAGES_BY_ROLE[user.roleCode];
  if (ownedStages?.includes(dossier.currentStage)) return true;
  return STAGE_MAP[dossier.currentStage]?.role === user.roleCode;
}

type CartableHistoryDecision = 'APPROVE' | 'RETURN' | 'REJECT' | 'SUBMIT';
type CartableTabDecision = Exclude<CartableHistoryDecision, 'SUBMIT'>;

export function userHasCartableDecision(
  dossier: Pick<NeedRequestDossier, 'submissions'>,
  user: AuthUser | null | undefined,
  decisions: ReadonlyArray<CartableHistoryDecision>,
): boolean {
  if (!user) return false;
  return dossier.submissions.some(
    (s) => s.actor.userId === user.userId && decisions.includes(s.decision),
  );
}

function isCartableTabDecision(decision: CartableHistoryDecision): decision is CartableTabDecision {
  return decision === 'APPROVE' || decision === 'RETURN' || decision === 'REJECT';
}

function latestUserTabDecision(
  submissions: NeedRequestDossier['submissions'],
  userId: string,
): CartableTabDecision | null {
  let chosen: {
    decision: CartableTabDecision;
    stage: WorkflowStageCode;
    revision: number;
    index: number;
  } | null = null;

  for (let index = 0; index < submissions.length; index += 1) {
    const submission = submissions[index];
    if (!submission || submission.actor.userId !== userId) continue;
    if (!isCartableTabDecision(submission.decision)) continue;
    if (!chosen) {
      chosen = {
        decision: submission.decision,
        stage: submission.stage,
        revision: submission.revision,
        index,
      };
      continue;
    }
    const sameStage = submission.stage === chosen.stage;
    const replacesChosen =
      (sameStage && submission.revision > chosen.revision) ||
      (sameStage && submission.revision === chosen.revision && index > chosen.index) ||
      (!sameStage && index > chosen.index);
    if (!replacesChosen) continue;
    chosen = {
      decision: submission.decision,
      stage: submission.stage,
      revision: submission.revision,
      index,
    };
  }

  return chosen?.decision ?? null;
}

/** زبانه «تأییدشده»: یگان = وضعیت APPROVED؛ سایر نقش‌ها = آخرین تصمیم کاربر APPROVE */
export function isDossierInUserApprovedTab(
  dossier: Pick<NeedRequestDossier, 'status' | 'currentStage' | 'createdByUserId' | 'submissions'>,
  user: AuthUser | null | undefined,
): boolean {
  if (!user || dossier.status === 'ARCHIVED') return false;
  if (user.roleCode === 'ROLE_APPLICANT_UNIT') {
    return isDossierRelatedToUser(dossier, user) && dossier.status === 'APPROVED';
  }
  return latestUserTabDecision(dossier.submissions, user.userId) === 'APPROVE';
}

/** زبانه «برگشتی / عدم تأیید»: یگان = RETURNED یا REJECTED؛ سایر نقش‌ها = آخرین تصمیم RETURN یا REJECT */
export function isDossierInUserReturnedTab(
  dossier: Pick<NeedRequestDossier, 'status' | 'currentStage' | 'createdByUserId' | 'submissions'>,
  user: AuthUser | null | undefined,
): boolean {
  if (!user || dossier.status === 'ARCHIVED') return false;
  if (user.roleCode === 'ROLE_APPLICANT_UNIT') {
    return (
      isDossierRelatedToUser(dossier, user) &&
      (dossier.status === 'RETURNED' || dossier.status === 'REJECTED')
    );
  }
  const decision = latestUserTabDecision(dossier.submissions, user.userId);
  return decision === 'RETURN' || decision === 'REJECT';
}

export function getCartableActionLabelKey(
  dossier: Pick<NeedRequestDossier, 'status' | 'currentStage'>,
): 'continueDraft' | 'reviseRequest' | 'reviseDocuments' | 'completeDocuments' | 'actOnDossier' {
  if (dossier.status === 'DRAFT') {
    return 'continueDraft';
  }
  if (dossier.status === 'RETURNED' && dossier.currentStage === 'NEED_REGISTRATION') {
    return 'reviseRequest';
  }
  if (dossier.status === 'RETURNED' && dossier.currentStage === 'DOCUMENT_COMPLETION') {
    return 'reviseDocuments';
  }
  if (dossier.currentStage === 'DOCUMENT_COMPLETION') {
    return 'completeDocuments';
  }
  return 'actOnDossier';
}

export function canUserActOnDossier(
  dossier: Pick<NeedRequestDossier, 'currentStage' | 'createdByUserId'> &
    Partial<Pick<NeedRequestDossier, 'status'>>,
  user: AuthUser | null | undefined,
): { allowed: boolean; reason: string } {
  const readOnlyMsg = getStageReadOnlyMessage({
    currentStage: dossier.currentStage,
    status: dossier.status ?? 'IN_PROGRESS',
  });
  if (!user || isTerminalStage(dossier.currentStage)) {
    return { allowed: false, reason: readOnlyMsg };
  }
  if (
    dossier.status === 'REJECTED' ||
    dossier.status === 'COMPLETED' ||
    dossier.status === 'CLOSED_BY_STOCK' ||
    dossier.status === 'ARCHIVED' ||
    dossier.status === 'READY_FOR_CONTRACT'
  ) {
    return { allowed: false, reason: readOnlyMsg };
  }
  const stage = STAGE_MAP[dossier.currentStage];
  if (!stage || stage.role !== user.roleCode) {
    return { allowed: false, reason: readOnlyMsg };
  }
  if (stage.isRequesterAction && dossier.createdByUserId !== user.userId) {
    return { allowed: false, reason: readOnlyMsg };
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
  if (dossier.currentStage === step.code) {
    return {
      status:
        dossier.status === 'RETURNED' || dossier.status === 'REJECTED' ? 'returned' : 'active',
      rev,
      clickable: subs.length > 0,
    };
  }
  if (subs.length > 0) {
    const latest = subs.reduce((best, sub) => (sub.revision > best.revision ? sub : best));
    if (latest.decision === 'RETURN') {
      return { status: 'returned', rev, clickable: true };
    }
    return { status: 'done', rev, clickable: true };
  }
  return { status: 'pending', rev: 0, clickable: false };
}

export function computeItemsHybridCost(
  items: ReadonlyArray<{
    quantity?: number | null | undefined;
    unitPriceRial?: number | null | undefined;
  }>,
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
    return { mode: 'AUTO_FROM_ITEMS', totalCostRial: Math.round(sum) };
  }
  if (manualCostRial > 0) {
    return { mode: 'MANUAL', totalCostRial: manualCostRial };
  }
  return { mode: 'UNSPECIFIED', totalCostRial: 0 };
}

export function sumItemsCostUsd(
  items: Pick<NeedRequestItem, 'quantity' | 'unitPriceUsd'>[],
): number {
  return items.reduce((sum, item) => {
    const qty = Number(item.quantity || 0);
    const price = Number(item.unitPriceUsd || 0);
    return sum + qty * price;
  }, 0);
}

export function formatUsdAmount(amount: number, isFa: boolean): string {
  return new Intl.NumberFormat(isFa ? 'fa-IR' : 'en-US', {
    maximumFractionDigits: 2,
  }).format(amount);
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
  INDUSTRY: 'صنعت تابعه',
  PRIVATE_COMPANY: 'شرکت خصوصی داخلی',
  OTHER: 'سایر',
  FOREIGN_SUPPLIER: 'تأمین‌کننده خارجی',
};

export function supplierTypeOptionsForPurchase(
  purchaseType: PurchaseType,
): { value: DomesticSupplierType; label: string }[] {
  return supplierTypesForPurchase(purchaseType).map((value) => ({
    value,
    label: DOMESTIC_SUPPLIER_LABELS[value],
  }));
}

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

export const APPROVAL_AUTHORITY_LEVEL_OPTIONS: {
  value: ApprovalAuthorityLevel;
  label: string;
}[] = [
  { value: 'LOGISTICS_DEPUTY', label: 'معاونت آماد' },
  { value: 'LEVEL1_COMMAND', label: 'فرماندهی سطح ۱' },
  { value: 'BOARD', label: 'هیئت رئیسه' },
];

export const APPROVAL_AUTHORITY_LEVEL_LABELS: Record<ApprovalAuthorityLevel, string> = {
  LOGISTICS_DEPUTY: 'معاونت آماد',
  LEVEL1_COMMAND: 'فرماندهی سطح ۱',
  BOARD: 'هیئت رئیسه',
};

export const DOCUMENT_TYPE_OPTIONS: { value: NeedDocumentType; label: string }[] = [
  { value: 'TECHNICAL_ANNEX', label: 'پیوست فنی' },
  { value: 'DISCOVERY_DOCS', label: 'مستندات شناسایی' },
  { value: 'COST_ESTIMATE_BASIS', label: 'مبانی برآورد قیمت' },
  { value: 'UNIT_OFFICIAL_LETTER', label: 'نامه رسمی یگان' },
  { value: 'OTHER', label: 'سایر' },
];

export const IMPORTANCE_LEVEL_OPTIONS: { value: ImportanceLevel; label: string }[] = [
  { value: 'DETERRENT', label: 'بازدارنده' },
  { value: 'CRITICAL', label: 'حیاتی' },
  { value: 'VERY_IMPORTANT', label: 'بسیار مهم' },
  { value: 'MODERATELY_IMPORTANT', label: 'نسبتاً مهم' },
  { value: 'LOW_IMPORTANCE', label: 'کم اهمیت' },
];

export const IMPORTANCE_LEVEL_LABELS: Record<ImportanceLevel, string> = {
  DETERRENT: 'بازدارنده',
  CRITICAL: 'حیاتی',
  VERY_IMPORTANT: 'بسیار مهم',
  MODERATELY_IMPORTANT: 'نسبتاً مهم',
  LOW_IMPORTANCE: 'کم اهمیت',
};

export const PRIORITY_RANK_OPTIONS: { value: PriorityRank; label: string }[] = [
  { value: 'P1', label: 'اولویت ۱' },
  { value: 'P2', label: 'اولویت ۲' },
  { value: 'P3', label: 'اولویت ۳' },
  { value: 'P4', label: 'اولویت ۴' },
];

export const PRIORITY_RANK_LABELS: Record<PriorityRank, string> = {
  P1: 'اولویت ۱',
  P2: 'اولویت ۲',
  P3: 'اولویت ۳',
  P4: 'اولویت ۴',
};

export const EVALUATION_DECISION_OPTIONS: { value: EvaluationDecision; label: string }[] = [
  { value: 'APPROVE_NEXT', label: 'تأیید و ارجاع به مرحله بعد' },
  { value: 'RETURN_FOR_REVISION', label: 'عودت جهت اصلاح' },
  { value: 'REJECT', label: 'عدم تأیید' },
];

export const DOSSIER_STATUS_LABELS: Record<DossierStatus, string> = {
  DRAFT: 'پیش‌نویس',
  IN_PROGRESS: 'در جریان',
  RETURNED: 'برگشتی',
  APPROVED: 'تأییدشده',
  REJECTED: 'عدم تأیید',
  COMPLETED: 'تکمیل‌شده',
  READY_FOR_CONTRACT: 'تکمیل‌شده',
  CLOSED_BY_STOCK: 'مختومه',
  ARCHIVED: 'بایگانی',
};
