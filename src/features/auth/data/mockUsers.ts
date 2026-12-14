import type { AuthUser, SokanRoleCode } from '../schemas/authSchemas';

export interface MockSokanUser extends AuthUser {
  password: string;
}

export function makeSignatureDataUri(strokePath: string, flourishPath: string): string {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 82" width="220" height="82" fill="none">` +
    `<path d="${strokePath}" stroke="#102a68" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path d="${flourishPath}" stroke="#1d4ed8" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" opacity="0.82"/></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/** Demo login order follows Phase-1 workflow ownership (stages 1→8), then non-acting roles. */
export const MOCK_SOKAN_USERS: MockSokanUser[] = [
  {
    id: 'usr-req-01',
    userId: 'usr-req-01',
    username: 'req.karimi',
    personnelCode: '101001',
    password: 'Sokan@1405',
    name: 'ناخدا سوم مهدی کریمی',
    fullName: 'ناخدا سوم مهدی کریمی',
    rankAndTitle: 'رئیس دفتر فنی و نیازمندی‌ها',
    roleCode: 'ROLE_APPLICANT_UNIT',
    roleLabel: 'یگان متقاضی',
    organizationUnit: 'یگان ۱',
    signatureImageUrl: makeSignatureDataUri(
      'M188 26 C172 14, 152 46, 134 38 C118 30, 126 16, 108 32 C92 46, 78 52, 62 34 C50 20, 38 48, 22 44',
      'M182 54 C140 48, 86 64, 30 58',
    ),
  },
  {
    id: 'usr-ops-eval-01',
    userId: 'usr-ops-eval-01',
    username: 'ops.eval',
    personnelCode: '107001',
    password: 'Sokan@1405',
    name: 'ناخدا دوم امیر حسینی',
    fullName: 'ناخدا دوم امیر حسینی',
    rankAndTitle: 'مدیر ارزیاب عملیات',
    roleCode: 'ROLE_OPS_EVAL_MGR',
    roleLabel: 'مدیر ارزیاب عملیات',
    organizationUnit: 'معاونت عملیات ستاد نداجا',
    signatureImageUrl: makeSignatureDataUri(
      'M190 28 C174 12, 158 50, 140 28 C124 12, 110 52, 92 34 C76 18, 60 50, 42 36 C30 26, 22 44, 16 48',
      'M186 58 C134 48, 84 66, 24 56',
    ),
  },
  {
    id: 'usr-ops-comp-01',
    userId: 'usr-ops-comp-01',
    username: 'ops.comp',
    personnelCode: '108001',
    password: 'Sokan@1405',
    name: 'ناخدا دوم مرتضی اکبری',
    fullName: 'ناخدا دوم مرتضی اکبری',
    rankAndTitle: 'مدیر انطباق عملیات',
    roleCode: 'ROLE_OPS_COMPLIANCE_MGR',
    roleLabel: 'مدیر انطباق عملیات',
    organizationUnit: 'معاونت عملیات ستاد نداجا',
    signatureImageUrl: makeSignatureDataUri(
      'M188 40 C172 18, 156 54, 138 30 C122 12, 108 50, 90 36 C74 22, 58 52, 40 38 C28 28, 20 46, 14 50',
      'M180 60 C132 50, 86 68, 26 58',
    ),
  },
  {
    id: 'usr-pln-mgr-01',
    userId: 'usr-pln-mgr-01',
    username: 'plan.mgr',
    personnelCode: '109001',
    password: 'Sokan@1405',
    name: 'ناخدا دوم کاظم جعفری',
    fullName: 'ناخدا دوم کاظم جعفری',
    rankAndTitle: 'مدیر طرح و برنامه',
    roleCode: 'ROLE_PLAN_MGR',
    roleLabel: 'مدیر طرح و برنامه',
    organizationUnit: 'معاونت طرح و برنامه نیرو',
    signatureImageUrl: makeSignatureDataUri(
      'M192 34 C176 14, 160 52, 142 28 C126 10, 112 48, 94 32 C78 18, 64 50, 46 36 C34 26, 24 44, 16 46',
      'M184 56 C136 62, 80 48, 24 60',
    ),
  },
  {
    id: 'usr-pln-01',
    userId: 'usr-pln-01',
    username: 'plan.naderi',
    personnelCode: '103001',
    password: 'Sokan@1405',
    name: 'ناخدا دوم حسین نادری',
    fullName: 'ناخدا دوم حسین نادری',
    rankAndTitle: 'رئیس اداره طراحی ساختار و سازمان',
    roleCode: 'ROLE_PLAN_BUDGET_DEP',
    roleLabel: 'معاونت طرح و برنامه و بودجه',
    organizationUnit: 'معاونت طرح و برنامه نیرو',
    signatureImageUrl: makeSignatureDataUri(
      'M194 42 C176 28, 168 14, 150 34 C132 54, 118 22, 100 38 C84 52, 74 20, 56 36 C42 48, 30 34, 18 42',
      'M176 56 C138 62, 78 50, 24 62',
    ),
  },
  {
    id: 'usr-ops-01',
    userId: 'usr-ops-01',
    username: 'ops.rezaei',
    personnelCode: '102001',
    password: 'Sokan@1405',
    name: 'ناخدا دوم علیرضا رضایی',
    fullName: 'ناخدا دوم علیرضا رضایی',
    rankAndTitle: 'معاون بررسی‌های عملیاتی',
    roleCode: 'ROLE_OPERATIONS_DEP',
    roleLabel: 'معاونت عملیات نداجا',
    organizationUnit: 'معاونت عملیات ستاد نداجا',
    signatureImageUrl: makeSignatureDataUri(
      'M192 38 C178 16, 160 56, 142 26 C128 12, 114 54, 96 36 C82 22, 66 56, 46 38 C36 28, 28 42, 18 48',
      'M186 58 C132 46, 90 70, 26 56',
    ),
  },
  {
    id: 'usr-sup-01',
    userId: 'usr-sup-01',
    username: 'sup.farhadi',
    personnelCode: '106001',
    password: 'Sokan@1405',
    name: 'ناخدا یکم رضا فرهادی',
    fullName: 'ناخدا یکم رضا فرهادی',
    rankAndTitle: 'رابط فنی آماد',
    roleCode: 'ROLE_LOGISTICS_DEP',
    roleLabel: 'رابط فنی آماد',
    organizationUnit: 'معاونت آماد و پشتیبانی ستاد',
    signatureImageUrl: makeSignatureDataUri(
      'M192 30 C174 16, 158 52, 140 30 C124 14, 110 48, 92 34 C76 22, 62 48, 44 34 C32 24, 24 44, 16 48',
      'M184 54 C138 64, 88 46, 22 60',
    ),
  },
  {
    id: 'usr-cmd-01',
    userId: 'usr-cmd-01',
    username: 'cmd.mahmoudi',
    personnelCode: '104001',
    password: 'Sokan@1405',
    name: 'ناخدا یکم سعید محمودی',
    fullName: 'ناخدا یکم سعید محمودی',
    rankAndTitle: 'دبیر کمیته‌های تخصصی تأمین',
    roleCode: 'ROLE_LOGISTICS_CMD',
    roleLabel: 'فرماندهی آماد و پشتیبانی',
    organizationUnit: 'فرماندهی آماد و پشتیبانی نداجا',
    signatureImageUrl: makeSignatureDataUri(
      'M190 22 C170 48, 154 18, 138 44 C122 60, 106 20, 90 42 C72 58, 58 24, 40 42 C30 50, 22 38, 16 34',
      'M192 56 C146 42, 92 68, 22 52',
    ),
  },
  {
    id: 'usr-rnd-01',
    userId: 'usr-rnd-01',
    username: 'rnd.sharifi',
    personnelCode: '105001',
    password: 'Sokan@1405',
    name: 'دکتر حمید شریفی',
    fullName: 'دکتر حمید شریفی',
    rankAndTitle: 'رئیس گروه ارزیابی نمونه اولیه',
    roleCode: 'ROLE_RND_ORG',
    roleLabel: 'سازمان تحقیقات و جهاد خودکفایی',
    organizationUnit: 'جهاد خودکایی نداجا',
    signatureImageUrl: makeSignatureDataUri(
      'M186 44 C172 18, 156 18, 144 40 C130 56, 116 28, 98 30 C82 32, 72 54, 52 32 C38 18, 28 48, 18 40',
      'M178 60 C136 52, 82 62, 28 58',
    ),
  },
];

export function getMockUserByRole(roleCode: SokanRoleCode): MockSokanUser {
  return MOCK_SOKAN_USERS.find((u) => u.roleCode === roleCode) ?? MOCK_SOKAN_USERS[0]!;
}

export function getSignatureForActor(actor?: {
  userId?: string | undefined;
  roleCode?: SokanRoleCode | undefined;
  signatureImageUrl?: string | undefined;
}): string {
  if (actor?.signatureImageUrl) {
    return actor.signatureImageUrl;
  }
  const found = MOCK_SOKAN_USERS.find(
    (u) => u.userId === actor?.userId || u.roleCode === actor?.roleCode,
  );
  return (found ?? MOCK_SOKAN_USERS[0]!).signatureImageUrl;
}
