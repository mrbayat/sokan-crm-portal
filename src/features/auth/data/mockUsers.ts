import type { AuthUser, SokanRoleCode } from '../schemas/authSchemas';

export interface MockSokanUser extends AuthUser {
  password: string;
}

/** Abstract Iranian-style mark + plain Persian name under it (demo signatures). */
export function makeSignatureDataUri(
  displayName: string,
  strokePath: string,
  flourishPath: string,
  accentPath?: string,
): string {
  const accent = accentPath
    ? `<path d="${accentPath}" stroke="#1d4ed8" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" opacity="0.72"/>`
    : '';
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 108" width="220" height="108" fill="none">` +
    `<path d="${strokePath}" stroke="#102a68" stroke-width="2.35" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path d="${flourishPath}" stroke="#102a68" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" opacity="0.92"/>` +
    accent +
    `<text x="110" y="98" text-anchor="middle" direction="rtl" xml:lang="fa"` +
    ` font-family="Tahoma, Arial, sans-serif" font-size="12.5" font-weight="600" fill="#475569">${displayName}</text>` +
    `</svg>`;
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
      'مهدی کریمی',
      'M28 58 C36 42, 48 64, 62 46 C70 36, 78 58, 92 40 C102 28, 108 52, 122 38 C132 28, 138 48, 152 36 C160 28, 166 44, 176 40',
      'M92 40 C104 16, 136 12, 148 34 C156 48, 140 62, 124 54 C116 50, 118 40, 128 36 M148 34 L178 14',
      'M34 70 C72 78, 118 62, 168 74',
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
      'امیر حسینی',
      'M48 58 C52 28, 78 22, 86 44 C92 60, 74 66, 66 52 C78 40, 108 34, 132 48 C148 58, 166 40, 178 46',
      'M86 44 L118 18',
      'M54 70 C96 62, 138 76, 176 68',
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
      'مرتضی اکبری',
      'M40 50 C58 34, 72 62, 90 46 C104 34, 116 60, 134 44 C146 34, 158 54, 172 48',
      'M90 46 C102 24, 128 26, 132 46 C134 58, 118 62, 110 50',
      'M46 68 C90 58, 134 72, 180 64',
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
      'کاظم جعفری',
      'M36 56 C54 48, 64 28, 82 42 C96 52, 108 30, 126 46 C140 56, 156 34, 174 50',
      'M126 46 C136 58, 152 62, 168 54',
      'M44 70 C88 78, 132 64, 176 72',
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
      'حسین نادری',
      'M32 48 C56 58, 78 36, 102 50 C120 60, 138 34, 158 48 C168 54, 178 44, 186 48',
      'M102 50 L148 20',
      'M40 66 C84 72, 128 58, 174 68',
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
      'علیرضا رضایی',
      'M38 54 C50 40, 62 62, 78 48 C90 38, 98 58, 116 42 C128 32, 136 54, 152 46 C162 40, 172 52, 182 48',
      'M116 42 C128 20, 152 22, 156 42 C158 54, 142 60, 132 48',
      'M48 68 C94 60, 140 74, 182 66',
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
      'رضا فرهادی',
      'M42 50 C58 36, 70 58, 86 42 C98 32, 108 56, 124 40 C136 30, 146 52, 162 44 C170 40, 178 50, 184 46',
      'M86 42 L110 22 M162 44 L178 28',
      'M50 66 C96 74, 142 60, 180 70',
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
      'سعید محمودی',
      'M30 60 C48 44, 64 66, 84 48 C98 36, 112 62, 132 44 C144 34, 156 56, 170 48',
      'M132 44 C142 26, 166 24, 172 42 C176 54, 160 60, 150 50',
      'M38 72 C86 64, 134 78, 182 70',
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
      'حمید شریفی',
      'M44 46 C60 58, 76 30, 96 48 C110 58, 124 28, 144 46 C156 56, 168 36, 180 48',
      'M96 48 C108 34, 122 36, 126 50 C128 58, 116 60, 110 52',
      'M52 68 C98 76, 144 62, 184 72',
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
