import { MOCK_SOKAN_USERS } from '@/features/auth';
import type { NeedRequestDossier, NeedRequestLookups } from '../schemas/needRequestSchemas';
import { computeReviewDeadline, withLiveReviewDeadline } from '../utils/reviewDeadline';

function daysAgoIso(days: number): string {
  return new Date(Date.now() - days * 86_400_000).toISOString();
}

export const MOCK_NEED_REQUEST_LOOKUPS: NeedRequestLookups = {
  applicantUnits: [
    { id: 'یگان ۱', label: 'یگان ۱' },
    { id: 'یگان ۲', label: 'یگان ۲' },
    { id: 'یگان ۳', label: 'یگان ۳' },
    { id: 'یگان ۴', label: 'یگان ۴' },
  ],
  requestDomains: [
    { id: 'حوزه ۱', code: 'D01', label: 'حوزه ۱' },
    { id: 'حوزه ۲', code: 'D02', label: 'حوزه ۲' },
    { id: 'حوزه ۳', code: 'D03', label: 'حوزه ۳' },
    { id: 'حوزه ۴', code: 'D04', label: 'حوزه ۴' },
  ],
  utilizationLocations: [
    'منطقه یکم بندر عباس',
    'منطقه دوم جاسک',
    'منطقه سوم کنارک',
    'منطقه چهارم انزلی',
    'مرکز آموزش رشت',
    'مرکز آموزش سیرجان',
    'دانشگاه امام خمینی (ره) نوشهر',
    'پایگاه امیر آباد',
    'پایگاه خرمشهر',
    'ستاد',
    'پایگاه حسن رود',
    'پایگاه آستارا',
    'پایگاه راس المیدان',
    'پایگاه پسابندر',
  ],
  provinces: [
    { id: 'تهران', label: 'تهران' },
    { id: 'کرمان', label: 'کرمان' },
    { id: 'شیراز', label: 'شیراز' },
    { id: 'بندرعباس', label: 'بندرعباس' },
    { id: 'جاسک', label: 'جاسک' },
  ],
};

function toActorSnapshot(userId: string) {
  const u = MOCK_SOKAN_USERS.find((user) => user.userId === userId) ?? MOCK_SOKAN_USERS[0]!;
  return {
    userId: u.userId,
    fullName: u.fullName,
    rankAndTitle: u.rankAndTitle,
    roleCode: u.roleCode,
    roleLabel: u.roleLabel,
    signatureImageUrl: u.signatureImageUrl,
  };
}

export const INITIAL_NEED_REQUEST_DOSSIERS: NeedRequestDossier[] = [
  {
    id: 'd-101',
    recordSeq: 1,
    trackingCode: 'DOM-PRV-05-D01-000001',
    lockVersion: 2,
    title: 'سامانه یکپارچه پایش و هدایت شناورهای سطحی کلاس موج',
    applicantUnitId: 'یگان ۱',
    requestDomainId: 'حوزه ۱',
    purchaseType: 'DOMESTIC',
    domesticSupplierType: 'PRIVATE_COMPANY',
    discoveryChannel: 'KNOWLEDGE_BASED',
    discoveryNotes: 'بازدید تخصصی کارشناسان دفتر فنی از خط تولید شرکت دانش‌بنیان.',
    targetUtilizationLocation: 'ناوشکن‌های کلاس موج — یگان ۱',
    initialDescription:
      'کنسول یکپارچه پل فرماندهی با استاندارد نظامی دریایی IP67، پردازنده افزونه و حسگر تلفیقی ژیروسکوپ.',
    necessity:
      'جایگزینی کنسول‌های قدیمی با نرخ خرابی بالا و ایجاد دید یکپارچه ناوبری در مأموریت‌های اقیانوسی.',
    createdByUserId: 'usr-req-01',
    registeredAt: '2026-11-03T06:12:00.000Z',
    stageEnteredAt: daysAgoIso(1),
    currentStage: 'EVALUATION_PRIORITIZATION',
    status: 'IN_PROGRESS',
    urgency: 'URGENT',
    requiresJahadVerification: false,
    estimatedCostRial: 84_000_000_000,
    costEstimateMode: 'AUTO_FROM_ITEMS',
    approvalAuthorityLevel: 'LOGISTICS_DEPUTY',
    requiredDate: '1406-02-15',
    reviewDeadline: computeReviewDeadline({
      urgency: 'URGENT',
      stageEnteredAt: daysAgoIso(1),
      status: 'IN_PROGRESS',
      currentStage: 'EVALUATION_PRIORITIZATION',
    }),
    items: [
      {
        id: 'itm-101-1',
        sortOrder: 1,
        name: 'کنسول مرکزی پایش و هدایت پل فرماندهی',
        model: 'NAV-M400',
        partNumber: 'PN-8821',
        quantity: 4,
        unit: 'DEVICE',
        unitPriceRial: 16_000_000_000,
        unitPriceUsd: 38_000,
        specifications: 'استاندارد نظامی دریایی IP67',
      },
      {
        id: 'itm-101-2',
        sortOrder: 2,
        name: 'حسگر تلفیقی ژیروسکوپ و شتاب‌سنج دریایی',
        model: 'INS-90',
        partNumber: 'PN-4410',
        quantity: 4,
        unit: 'SET',
        unitPriceRial: 5_000_000_000,
        unitPriceUsd: 12_500,
        specifications: 'دقت خطای زاویه‌ای کمتر از ۰.۰۵ درجه',
      },
    ],
    attachments: [
      {
        fileId: 'att-1',
        fileName: 'مشخصات_فنی_اولیه_پایش_شناور.pdf',
        documentType: 'TECHNICAL_ANNEX',
        fileSizeBytes: 2_450_000,
        mimeType: 'application/pdf',
        stageCode: 'NEED_REGISTRATION',
        version: 1,
      },
    ],
    submissions: [
      {
        id: 'sub-101-1',
        stage: 'NEED_REGISTRATION',
        revision: 1,
        decision: 'SUBMIT',
        payload: {
          عنوان: 'سامانه یکپارچه پایش و هدایت شناورهای سطحی کلاس موج',
          'یگان متقاضی': 'یگان ۱',
          'محل دقیق بهره‌برداری': 'ناوشکن‌های کلاس موج — یگان ۱',
        },
        actor: toActorSnapshot('usr-req-01'),
        signedAt: '۱۴۰۵/۰۸/۱۲ — ۰۹:۴۲',
      },
    ],
  },
  {
    id: 'd-102',
    recordSeq: 2,
    trackingCode: 'DOM-IND-05-D02-000002',
    lockVersion: 5,
    title: 'تجهیزات ارتباط رادیویی امن باند HF/VHF پایگاه‌های ساحلی',
    applicantUnitId: 'یگان ۲',
    requestDomainId: 'حوزه ۲',
    purchaseType: 'DOMESTIC',
    domesticSupplierType: 'INDUSTRY',
    discoveryChannel: 'INDUSTRY',
    discoveryNotes: 'بررسی نمونه عملیاتی ارائه‌شده در جلسه فنی با صنایع مخابرات.',
    targetUtilizationLocation: 'ایستگاه‌های مخابراتی شرق تنگه هرمز — یگان ۲',
    initialDescription: 'فرستنده و گیرنده ساحلی پرقدرت HF با توان ۱ کیلووات و پرش فرکانسی.',
    necessity: 'پوشش نقاط کور ارتباطی ساحل به دریا در شرایط جنگ الکترونیک.',
    createdByUserId: 'usr-req-01',
    registeredAt: '2026-10-12T06:45:00.000Z',
    stageEnteredAt: daysAgoIso(2),
    currentStage: 'STRUCTURE_REVIEW',
    status: 'IN_PROGRESS',
    urgency: 'IMPORTANT',
    requiresJahadVerification: false,
    estimatedCostRial: 38_500_000_000,
    costEstimateMode: 'AUTO_FROM_ITEMS',
    approvalAuthorityLevel: 'LOGISTICS_DEPUTY',
    requiredDate: '1405-12-20',
    reviewDeadline: computeReviewDeadline({
      urgency: 'IMPORTANT',
      stageEnteredAt: daysAgoIso(2),
      status: 'IN_PROGRESS',
      currentStage: 'STRUCTURE_REVIEW',
    }),
    items: [
      {
        id: 'itm-102-1',
        sortOrder: 1,
        name: 'دستگاه فرستنده/گیرنده ساحلی پرقدرت HF',
        model: 'COM-HF1K',
        partNumber: 'RF-1002',
        quantity: 10,
        unit: 'DEVICE',
        unitPriceRial: 3_850_000_000,
        specifications: 'توان ۱ کیلووات با رمزنگاری بومی',
      },
    ],
    attachments: [
      {
        fileId: 'att-102-1',
        fileName: 'طرح_پوشش_مخابراتی_ساحلی.pdf',
        documentType: 'TECHNICAL_ANNEX',
        fileSizeBytes: 1_850_000,
        mimeType: 'application/pdf',
        stageCode: 'NEED_REGISTRATION',
        version: 1,
      },
    ],
    submissions: [
      {
        id: 'sub-102-1',
        stage: 'NEED_REGISTRATION',
        revision: 1,
        decision: 'SUBMIT',
        payload: { عنوان: 'تجهیزات ارتباط رادیویی امن باند HF/VHF' },
        actor: toActorSnapshot('usr-req-01'),
        signedAt: '۱۴۰۵/۰۷/۲۰ — ۱۰:۱۵',
      },
    ],
  },
  {
    id: 'd-103',
    recordSeq: 3,
    trackingCode: 'FOR-IND-05-D03-000003',
    lockVersion: 6,
    title: 'بسته کامل قطعات یدکی و تجهیزات اورهال دیزل ژنراتورهای اصلی ناوگان',
    applicantUnitId: 'یگان ۱',
    requestDomainId: 'حوزه ۳',
    purchaseType: 'FOREIGN',
    domesticSupplierType: 'INDUSTRY',
    discoveryChannel: 'EXPERT_REVIEW',
    discoveryNotes: 'استخراج فهرست قطعات از کاتالوگ سازنده اصلی.',
    targetUtilizationLocation: 'کارخانجات تعمیرات نیروی دریایی — یگان ۱',
    initialDescription: 'کیت کامل اورهال دیزل ژنراتور ۶۵۰ کیلووات با گواهینامه اصالت.',
    necessity: 'تضمین آمادگی تحرک ناوگان در مأموریت‌های سال ۱۴۰۶.',
    createdByUserId: 'usr-req-01',
    registeredAt: '2026-09-27T05:00:00.000Z',
    stageEnteredAt: daysAgoIso(0),
    currentStage: 'DOCUMENT_COMPLETION',
    status: 'IN_PROGRESS',
    urgency: 'URGENT',
    requiresJahadVerification: false,
    estimatedCostRial: 112_000_000_000,
    costEstimateMode: 'AUTO_FROM_ITEMS',
    approvalAuthorityLevel: 'LEVEL1_COMMAND',
    requiredDate: '1406-01-25',
    reviewDeadline: computeReviewDeadline({
      urgency: 'URGENT',
      stageEnteredAt: daysAgoIso(0),
      status: 'IN_PROGRESS',
      currentStage: 'DOCUMENT_COMPLETION',
    }),
    items: [
      {
        id: 'itm-103-1',
        sortOrder: 1,
        name: 'کیت کامل اورهال دیزل ژنراتور ۶۵۰ کیلووات',
        model: 'DG-650-K',
        partNumber: 'ENG-9910',
        quantity: 8,
        unit: 'SET',
        unitPriceRial: 14_000_000_000,
        unitPriceUsd: 22_000,
        specifications: 'بوش، پیستون، توربوشارژر و انژکتور',
      },
    ],
    attachments: [
      {
        fileId: 'att-103-1',
        fileName: 'لیست_قطعات_مصرفی_ناوگان.xlsx',
        documentType: 'COST_ESTIMATE_BASIS',
        fileSizeBytes: 420_000,
        mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        stageCode: 'NEED_REGISTRATION',
        version: 1,
      },
    ],
    submissions: [
      {
        id: 'sub-103-1',
        stage: 'NEED_REGISTRATION',
        revision: 1,
        decision: 'SUBMIT',
        payload: { عنوان: 'بسته قطعات اورهال دیزل ژنراتور' },
        actor: toActorSnapshot('usr-req-01'),
        signedAt: '۱۴۰۵/۰۷/۰۵ — ۰۸:۳۰',
      },
      {
        id: 'sub-103-2',
        stage: 'EVALUATION_PRIORITIZATION',
        revision: 1,
        decision: 'APPROVE',
        payload: {
          finalOpinion: 'ضرورت عملیاتی تأیید شد؛ ارجاع به انطباق عملیاتی.',
        },
        evaluationData: {
          operationalNeedLevel: 'CRITICAL',
          missionImportanceLevel: 'VERY_IMPORTANT',
          suggestedPriorityRank: 'P1',
          evaluationJustification: 'اولویت بالای ناوگان عملیاتی',
          finalOpinion: 'ضرورت عملیاتی تأیید شد؛ ارجاع به انطباق عملیاتی.',
          decision: 'APPROVE_NEXT',
        },
        actor: toActorSnapshot('usr-ops-eval-01'),
        signedAt: '۱۴۰۵/۰۷/۱۲ — ۱۱:۲۰',
      },
      {
        id: 'sub-103-3',
        stage: 'FINAL_OPERATIONAL_APPROVAL',
        revision: 1,
        decision: 'APPROVE',
        payload: {
          finalOpinion: 'تأیید نهایی و ارجاع به یگان برای تکمیل مدارک.',
        },
        actor: toActorSnapshot('usr-ops-01'),
        signedAt: '۱۴۰۵/۰۸/۰۱ — ۱۴:۴۵',
      },
    ],
  },
  {
    id: 'd-104',
    recordSeq: 4,
    trackingCode: 'DOM-PRV-05-D01-000004',
    lockVersion: 7,
    title: 'رادار دریایی جست‌وجوی سطحی بومی باند X با قابلیت کشف اهداف کوچک',
    applicantUnitId: 'یگان ۳',
    requestDomainId: 'حوزه ۱',
    purchaseType: 'DOMESTIC',
    domesticSupplierType: 'PRIVATE_COMPANY',
    discoveryChannel: 'KNOWLEDGE_BASED',
    discoveryNotes: 'ارزیابی نتایج آزمون میدانی نمونه اولیه.',
    targetUtilizationLocation: 'ناوتیپ سطحی — یگان ۳',
    initialDescription: 'رادار حالت جامد باند X با برد ۱۲۰ کیلومتر.',
    necessity: 'ارتقای کشف شناورهای تندرو با سطح مقطع راداری پایین.',
    createdByUserId: 'usr-req-01',
    registeredAt: '2026-09-09T05:30:00.000Z',
    stageEnteredAt: daysAgoIso(4),
    currentStage: 'TECHNICAL_LIAISON_REVIEW',
    status: 'IN_PROGRESS',
    urgency: 'URGENT',
    requiresJahadVerification: true,
    estimatedCostRial: 184_500_000_000,
    costEstimateMode: 'AUTO_FROM_ITEMS',
    approvalAuthorityLevel: 'BOARD',
    requiredDate: '1406-05-01',
    reviewDeadline: computeReviewDeadline({
      urgency: 'URGENT',
      stageEnteredAt: daysAgoIso(4),
      status: 'IN_PROGRESS',
      currentStage: 'TECHNICAL_LIAISON_REVIEW',
    }),
    items: [
      {
        id: 'itm-104-1',
        sortOrder: 1,
        name: 'سامانه رادار جست‌وجوی سطحی بومی باند X',
        model: 'RAD-X200',
        partNumber: 'RD-001',
        quantity: 3,
        unit: 'DEVICE',
        unitPriceRial: 61_500_000_000,
        specifications: 'حالت جامد، برد ۱۲۰ کیلومتر',
      },
    ],
    attachments: [
      {
        fileId: 'att-104-1',
        fileName: 'پیوست_فنی_رادار_بومی_v2.pdf',
        documentType: 'TECHNICAL_ANNEX',
        fileSizeBytes: 5_120_000,
        mimeType: 'application/pdf',
        stageCode: 'DOCUMENT_COMPLETION',
        version: 2,
      },
    ],
    submissions: [
      {
        id: 'sub-104-1',
        stage: 'NEED_REGISTRATION',
        revision: 1,
        decision: 'SUBMIT',
        payload: { عنوان: 'رادار جست‌وجوی سطحی باند X' },
        actor: toActorSnapshot('usr-req-01'),
        signedAt: '۱۴۰۵/۰۶/۱۸ — ۰۹:۰۰',
      },
    ],
  },
  {
    id: 'd-105',
    recordSeq: 5,
    trackingCode: 'FOR-PRV-05-D04-000005',
    lockVersion: 9,
    title: 'تجهیزات ایمنی، اطفای حریق دریایی و قایق‌های نجات استاندارد SOLAS',
    applicantUnitId: 'یگان ۴',
    requestDomainId: 'حوزه ۴',
    purchaseType: 'FOREIGN',
    domesticSupplierType: 'PRIVATE_COMPANY',
    discoveryChannel: 'EXHIBITION',
    discoveryNotes: 'بررسی گواهینامه‌های SOLAS و EN469.',
    targetUtilizationLocation: 'یگان‌های شناور — یگان ۴',
    initialDescription: 'لایف‌رفت ۲۵ نفره و لباس ضدحریق استاندارد EN469.',
    necessity: 'تکمیل استاندارد بین‌المللی ایمنی دریانوردی.',
    createdByUserId: 'usr-req-01',
    registeredAt: '2026-10-31T11:30:00.000Z',
    stageEnteredAt: daysAgoIso(1),
    currentStage: 'TECHNICAL_LIAISON_REVIEW',
    status: 'IN_PROGRESS',
    urgency: 'IMPORTANT',
    requiresJahadVerification: false,
    estimatedCostRial: 46_000_000_000,
    costEstimateMode: 'AUTO_FROM_ITEMS',
    approvalAuthorityLevel: 'LEVEL1_COMMAND',
    requiredDate: '1405-10-05',
    reviewDeadline: computeReviewDeadline({
      urgency: 'IMPORTANT',
      stageEnteredAt: daysAgoIso(1),
      status: 'IN_PROGRESS',
      currentStage: 'TECHNICAL_LIAISON_REVIEW',
    }),
    items: [
      {
        id: 'itm-105-1',
        sortOrder: 1,
        name: 'لایف‌رفت ۲۵ نفره با رهاساز هیدرواستاتیک',
        model: 'SOLAS-25',
        partNumber: 'SF-250',
        quantity: 23,
        unit: 'DEVICE',
        unitPriceRial: 2_000_000_000,
        specifications: 'گواهینامه SOLAS',
      },
    ],
    attachments: [
      {
        fileId: 'att-105-1',
        fileName: 'صورتجلسه_کمیته_تخصصی_فرماندهی_آماد.pdf',
        documentType: 'TECHNICAL_ANNEX',
        fileSizeBytes: 1_120_000,
        mimeType: 'application/pdf',
        stageCode: 'DOCUMENT_COMPLETION',
        version: 1,
      },
    ],
    submissions: [
      {
        id: 'sub-105-7',
        stage: 'DOCUMENT_COMPLETION',
        revision: 1,
        decision: 'APPROVE',
        payload: { 'شماره پرونده تأمین': 'SUP-1405-412' },
        actor: toActorSnapshot('usr-cmd-01'),
        signedAt: '۱۴۰۵/۰۸/۰۹ — ۱۵:۰۰',
      },
    ],
  },
];

const MOCK_DOSSIERS_STORAGE_KEY = 'sokan.mock.dossiers.v3';
const LEGACY_MOCK_DOSSIERS_STORAGE_KEYS = [
  'sokan.mock.dossiers.v2',
  'sokan.mock.dossiers.v1',
] as const;

function hydrateMockDossier(
  dossier: NeedRequestDossier & { registeredAt?: string; stageEnteredAt?: string },
): NeedRequestDossier {
  const registeredAt = dossier.registeredAt ?? new Date().toISOString();
  const stageEnteredAt = dossier.stageEnteredAt ?? registeredAt;
  return withLiveReviewDeadline({
    ...dossier,
    registeredAt,
    stageEnteredAt,
  });
}

export function loadPersistedMockDossiers(): NeedRequestDossier[] {
  if (typeof window === 'undefined' || import.meta.env.MODE === 'test') {
    return structuredClone(INITIAL_NEED_REQUEST_DOSSIERS).map(hydrateMockDossier);
  }
  try {
    const raw =
      window.localStorage.getItem(MOCK_DOSSIERS_STORAGE_KEY) ??
      LEGACY_MOCK_DOSSIERS_STORAGE_KEYS.map((key) => window.localStorage.getItem(key)).find(
        (value) => value != null,
      ) ??
      null;
    if (!raw) {
      return structuredClone(INITIAL_NEED_REQUEST_DOSSIERS).map(hydrateMockDossier);
    }
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed) && parsed.length > 0) {
      return (parsed as NeedRequestDossier[]).map(hydrateMockDossier);
    }
  } catch {
    // Fall back to initial mock dossiers if storage is unavailable or corrupted.
  }
  return structuredClone(INITIAL_NEED_REQUEST_DOSSIERS).map(hydrateMockDossier);
}

export function savePersistedMockDossiers(dossiers: NeedRequestDossier[]): void {
  if (typeof window === 'undefined' || import.meta.env.MODE === 'test') {
    return;
  }
  try {
    window.localStorage.setItem(MOCK_DOSSIERS_STORAGE_KEY, JSON.stringify(dossiers));
  } catch {
    // Ignore storage quota errors in mock mode.
  }
}

export function clearPersistedMockDossiers(): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.removeItem(MOCK_DOSSIERS_STORAGE_KEY);
  } catch {
    // Ignore storage access errors.
  }
}
