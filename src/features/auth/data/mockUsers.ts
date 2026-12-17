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

const REQUEST_REGISTRATION_TITLE = 'ثبت درخواست';

/** Workflow owners first (stages 1→8), then reserved roles, then other registering units. */
export const MOCK_SOKAN_USERS: MockSokanUser[] = [
  withSignature({
    id: 'usr-req-01',
    userId: 'usr-req-01',
    username: 'req.karimi',
    personnelCode: '101001',
    password: 'Sokan@1405',
    name: 'ناخدا سوم مهدی کریمی',
    fullName: 'ناخدا سوم مهدی کریمی',
    rankAndTitle: REQUEST_REGISTRATION_TITLE,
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
    rankAndTitle: 'مدیر ارزیاب',
    roleCode: 'ROLE_OPS_EVAL_MGR',
    roleLabel: 'مدیر ارزیاب عملیات',
    organizationUnit: 'اداره عملیات',
  }),
  withSignature({
    id: 'usr-ops-comp-01',
    userId: 'usr-ops-comp-01',
    username: 'ops.comp',
    personnelCode: '108001',
    password: 'Sokan@1405',
    name: 'ناخدا دوم مرتضی اکبری',
    fullName: 'ناخدا دوم مرتضی اکبری',
    rankAndTitle: 'مدیر انطباق',
    roleCode: 'ROLE_OPS_COMPLIANCE_MGR',
    roleLabel: 'مدیر انطباق عملیات',
    organizationUnit: 'اداره عملیات',
  }),
  withSignature({
    id: 'usr-pln-mgr-01',
    userId: 'usr-pln-mgr-01',
    username: 'plan.mgr',
    personnelCode: '109001',
    password: 'Sokan@1405',
    name: 'ناخدا دوم کاظم جعفری',
    fullName: 'ناخدا دوم کاظم جعفری',
    rankAndTitle: 'مدیر ساختار طرح و برنامه',
    roleCode: 'ROLE_PLAN_MGR',
    roleLabel: 'مدیر طرح و برنامه',
    organizationUnit: 'معاونت طرح و برنامه',
  }),
  withSignature({
    id: 'usr-pln-01',
    userId: 'usr-pln-01',
    username: 'plan.naderi',
    personnelCode: '103001',
    password: 'Sokan@1405',
    name: 'ناخدا دوم حسین نادری',
    fullName: 'ناخدا دوم حسین نادری',
    rankAndTitle: 'معاون طرح و برنامه',
    roleCode: 'ROLE_PLAN_BUDGET_DEP',
    roleLabel: 'معاونت طرح و برنامه و بودجه',
    organizationUnit: 'معاونت طرح و برنامه',
  }),
  withSignature({
    id: 'usr-ops-01',
    userId: 'usr-ops-01',
    username: 'ops.rezaei',
    personnelCode: '102001',
    password: 'Sokan@1405',
    name: 'ناخدا دوم علیرضا رضایی',
    fullName: 'ناخدا دوم علیرضا رضایی',
    rankAndTitle: 'معاون عملیات',
    roleCode: 'ROLE_OPERATIONS_DEP',
    roleLabel: 'معاونت عملیات نداجا',
    organizationUnit: 'اداره عملیات',
  }),
  withSignature({
    id: 'usr-sup-01',
    userId: 'usr-sup-01',
    username: 'sup.farhadi',
    personnelCode: '106001',
    password: 'Sokan@1405',
    name: 'ناخدا یکم رضا فرهادی',
    fullName: 'ناخدا یکم رضا فرهادی',
    rankAndTitle: 'رابط فنی و تخصصی',
    roleCode: 'ROLE_LOGISTICS_DEP',
    roleLabel: 'رابط فنی آماد',
    organizationUnit: 'فرماندهی فنی',
  }),
  withSignature({
    id: 'usr-cmd-01',
    userId: 'usr-cmd-01',
    username: 'cmd.mahmoudi',
    personnelCode: '104001',
    password: 'Sokan@1405',
    name: 'ناخدا یکم سعید محمودی',
    fullName: 'ناخدا یکم سعید محمودی',
    rankAndTitle: '',
    roleCode: 'ROLE_LOGISTICS_CMD',
    roleLabel: 'فرماندهی آماد و پشتیبانی',
    organizationUnit: 'فرماندهی آماد و پشتیبانی',
  }),
  withSignature({
    id: 'usr-rnd-01',
    userId: 'usr-rnd-01',
    username: 'rnd.sharifi',
    personnelCode: '105001',
    password: 'Sokan@1405',
    name: 'دکتر حمید شریفی',
    fullName: 'دکتر حمید شریفی',
    rankAndTitle: '',
    roleCode: 'ROLE_RND_ORG',
    roleLabel: 'سازمان تحقیقات و جهاد خودکفایی',
    organizationUnit: 'سازمان جهاد و خودکفایی',
  }),
  withSignature({
    id: 'usr-amad-req-01',
    userId: 'usr-amad-req-01',
    username: 'amad.req',
    personnelCode: '110001',
    password: 'Sokan@1405',
    name: 'ناخدا دوم جواد ملکی',
    fullName: 'ناخدا دوم جواد ملکی',
    rankAndTitle: REQUEST_REGISTRATION_TITLE,
    roleCode: 'ROLE_APPLICANT_UNIT',
    roleLabel: 'یگان متقاضی',
    organizationUnit: 'معاونت آماد و پشتیبانی',
  }),
  withSignature({
    id: 'usr-ict-req-01',
    userId: 'usr-ict-req-01',
    username: 'ict.req',
    personnelCode: '111001',
    password: 'Sokan@1405',
    name: 'ناخدا سوم پیام نوری',
    fullName: 'ناخدا سوم پیام نوری',
    rankAndTitle: REQUEST_REGISTRATION_TITLE,
    roleCode: 'ROLE_APPLICANT_UNIT',
    roleLabel: 'یگان متقاضی',
    organizationUnit: 'معاونت فاوا',
  }),
  withSignature({
    id: 'usr-rnd-req-01',
    userId: 'usr-rnd-req-01',
    username: 'rnd.req',
    personnelCode: '112001',
    password: 'Sokan@1405',
    name: 'ناخدا سوم رضا کیانی',
    fullName: 'ناخدا سوم رضا کیانی',
    rankAndTitle: REQUEST_REGISTRATION_TITLE,
    roleCode: 'ROLE_APPLICANT_UNIT',
    roleLabel: 'یگان متقاضی',
    organizationUnit: 'سازمان جهاد و خودکفایی',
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
