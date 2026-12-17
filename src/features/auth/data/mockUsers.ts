import type { AuthUser, SokanRoleCode } from '../schemas/authSchemas';

export interface MockSokanUser extends AuthUser {
  password: string;
}

/** Shared handwritten mark asset (name is rendered separately in UI). */
export const SHARED_SIGNATURE_MARK_URL = '/signatures/shared-mark.png';

/** Strip rank prefixes so the caption under the mark shows the personal name. */
export function toSignatureDisplayName(fullName: string): string {
  return fullName.replace(/^(ناخدا\s+(یکم|دوم|سوم)|دکتر)\s+/u, '').trim();
}

function withSignature(user: Omit<MockSokanUser, 'signatureImageUrl'>): MockSokanUser {
  return {
    ...user,
    signatureImageUrl: SHARED_SIGNATURE_MARK_URL,
  };
}

/** Demo login order follows Phase-1 workflow ownership (stages 1→8), then non-acting roles. */
export const MOCK_SOKAN_USERS: MockSokanUser[] = [
  withSignature({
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
    organizationUnit: 'فرماندهی فنی',
  }),
  withSignature({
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
  }),
  withSignature({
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
  }),
  withSignature({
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
  }),
  withSignature({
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
  }),
  withSignature({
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
  }),
  withSignature({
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
  }),
  withSignature({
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
  }),
  withSignature({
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
  }),
];

export function getMockUserByRole(roleCode: SokanRoleCode): MockSokanUser {
  return MOCK_SOKAN_USERS.find((u) => u.roleCode === roleCode) ?? MOCK_SOKAN_USERS[0]!;
}

export function getSignatureForActor(actor?: {
  userId?: string | undefined;
  roleCode?: SokanRoleCode | undefined;
  fullName?: string | undefined;
  name?: string | undefined;
  signatureImageUrl?: string | undefined;
}): string {
  void actor;
  return SHARED_SIGNATURE_MARK_URL;
}
