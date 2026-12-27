import { ApiClient } from '@his-next/api-client';
import {
  formatDotNetTimestamp,
  OperatorModelSchema,
  type OperatorModel,
} from '@his-next/shared-types';
import { baseApiUrl } from './env';
import {
  FAKE_ROOT_AUTH_ACTIONS,
  FAKE_ROOT_FORM_ACTIONS,
  fakeRootWriteScopeDecision,
  isSeededFakeRootOperator,
} from './module-button-isroot-fake';
import { sessionOrganizeId } from './org-scope';
import { getServiceToken } from './user-token';

/**
 * Phân quyền action ở BFF — dot-2405 (D2/X-07, lát cắt đầu tiên).
 *
 * Đối chiếu gốc: FrameworkAuthorizationFilter (Lib.Framework) chỉ kiểm
 * đăng nhập, [HandlerAuthorize] bị comment ở Module/Organize/Role/User/
 * Staff — quyền theo vai trò ở gốc chủ yếu là ẩn menu/nút theo
 * IsRoot/IsAdministrator. Cụ thể Views/ModuleButton/Index.cshtml chỉ
 * hiện nút Tạo mới/Sửa/Xóa/Ủy quyền cơ sở khi OperatorProvider.
 * GetCurrent().IsRoot, và UI Next (ModuleButtonClient) đã gate tương tự
 * — nhưng POST /api/base trước đây chỉ kiểm session + allowlist nên user
 * thường đã login gọi thẳng ModuleButton_SubmitForm/DeleteForm/
 * AuthAllOrganize/... vẫn ghi được, bypass cả gốc lẫn UI. Nay BFF gate
 * đúng 5 action ghi ModuleButton theo IsRoot thật.
 *
 * Nguồn cờ quyền thật: session SSO-adopt có isRoot từ OperatorModel
 * Redis; session login trực tiếp (CheckPwd) chỉ có danh tính, thiếu cờ
 * — enrich qua BaseAPI BuildLoginStatusOpr bằng JWT dịch vụ His.NextJS
 * đúng mẫu getMenuList (baseapi.ts dot-160), cache 60 giây theo
 * userId@org. Enrich lỗi -> ném lỗi cho dispatch trả 502 fail-closed,
 * không cho ghi qua khi chưa xác minh được quyền. UserId enrich lệch
 * session -> false (không mượn quyền người khác).
 *
 * dot-2553 (review85 X-07/X-09): Views/User/Index.cshtml gỡ nút
 * Tạo mới (#btnAdd) khi không IsRoot/IsAdministrator nhưng nút
 * Sửa/khóa/mở khóa vẫn hiện — BFF nay gate đúng nhánh tạo mới
 * của User_SubmitForm theo admin (root/administrator/hosp
 * administrator, bộ ba bypass của HandlerAuthorize gốc; hosp
 * administrator là vai trò quản trị bệnh viện nên không khóa
 * oan quản trị thật), sửa giữ nguyên như gốc. Enrich quyền phải
 * khớp chính xác userId phiên: trước đây userId enrich rỗng vẫn
 * tin cờ isRoot (chỉ chặn khi lệch) — nay rỗng/lệch đều false.
 *
 * dot-2764 (review139): quyết định nhóm 4 đã chốt
 * (decisions-vn-group34 mục 3) — 20 action nhạy cảm nhất gate
 * admin bộ ba + audit; 72 action login-only còn lại giữ như gốc
 * chờ ma trận role thật giai đoạn 2. Không hardcode tài khoản
 * admin để đoán quyền.
 */

export const ROOT_ONLY_WRITE_ACTIONS = new Set([
  'ModuleButton_SubmitForm',
  'ModuleButton_DeleteForm',
  'ModuleButton_AuthAllOrganize',
  'ModuleButton_AuthCancelAllOrganize',
  'ModuleButton_UpdateAuthOrganizeList',
]);

export function isRootOnlyWriteAction(action: string): boolean {
  return ROOT_ONLY_WRITE_ACTIONS.has(action);
}

/**
 * dot-2764 (review139 X-07, decisions-vn-group34 mục 3, user ủy
 * quyền 2026-12-26 tự quyết theo luật VN): đúng 20 action
 * login-only-sensitive-identity của authz-matrix r114 nay gate
 * admin bộ ba tại BFF (tổ chức/vai trò/người dùng/menu/ứng
 * dụng/cấu hình/cấp quyền thuốc — least-privilege dữ liệu nhạy
 * cảm, mẫu OpenMRS Manage Roles/Global Properties). 12
 * org-structure + 60 master-data giữ login-only + org-scope
 * vòng này, map role×module là giai đoạn 2 khi bệnh viện có ma
 * trận role thật. Audit mọi lần gọi ở lib/authz-audit.
 */
export const ADMIN_ONLY_WRITE_ACTIONS = new Set([
  'Organize_DeleteForm',
  'Organize_SubmitForm',
  'Role_DeleteForm',
  'Role_SubmitForm',
  'Role_SubmitRoleUser',
  'User_DisabledAccount',
  'User_EnabledAccount',
  'User_UpdateUserRole',
  'User_SubmitUserStaff',
  'User_SubmitUserYfbm',
  'Module_DeleteForm',
  'Module_SubmitForm',
  'Application_AuthAllOrganize',
  'Application_AuthCancelAllOrganize',
  'Application_SubmitForm',
  'Application_UpdateAuthOrganizeList',
  'SysGlobalConfig_SubmitForm',
  'Registor_SubmitForm',
  'SysMedicineAuthority_SubmitForm',
  'SysMedicineAuthorityRelation_UpdateAuthority',
]);

export function isAdminOnlyWriteAction(action: string): boolean {
  return ADMIN_ONLY_WRITE_ACTIONS.has(action);
}

/**
 * dot-2771 (review140 X-07 chốt): tên chuẩn của action nhạy cảm
 * khi client gửi biến thể hoa-thường/đệm trắng — dispatch dùng
 * để 403 + audit denied_method_or_case_403 như mẫu A346
 * dot-2764, thay vì rơi vào 403 allowlist generic không vết
 * audit (decisions-vn-group34 mục 3: audit mọi lần gọi kể cả
 * bị 403). Không khớp 20 action -> null.
 */
const ADMIN_ONLY_BY_LOWER = new Map(
  [...ADMIN_ONLY_WRITE_ACTIONS].map((a) => [a.toLowerCase(), a]),
);

export function canonicalAdminOnlyWriteAction(
  action: string,
): string | null {
  return ADMIN_ONLY_BY_LOWER.get(action.trim().toLowerCase()) ?? null;
}

export type AuthorityFlags = Pick<
  OperatorModel,
  'userId' | 'isRoot' | 'isAdministrator' | 'isHospAdministrator'
> & {
  // dot-2887 (review158 X-26): cờ must-change authoritative từ
  // BuildLoginStatusOpr (passthrough OperatorModelSchema);
  // absent = backend chưa mang cờ, không suy ra false.
  mustChangePassword?: boolean;
};
export type AuthorityFetcher = (
  operator: OperatorModel,
) => Promise<AuthorityFlags>;

function sessionUserId(operator: OperatorModel): string {
  return typeof operator.userId === 'string' ? operator.userId.trim() : '';
}

/** Cờ admin bộ ba HandlerAuthorize gốc (root/administrator/hosp admin). */
export function hasAdminFlag(flags: AuthorityFlags): boolean {
  return (
    flags.isRoot === true ||
    flags.isAdministrator === true ||
    flags.isHospAdministrator === true
  );
}

/**
 * Enrich + đối chiếu danh tính (dot-2553 X-09): chỉ tin cờ quyền
 * khi userId enrich khớp chính xác userId phiên — rỗng/thiếu/lệch
 * đều trả null (fail-closed), không mượn quyền người khác và
 * không tin cờ vô danh. Lỗi fetcher ném lên cho caller 502.
 */
async function enrichAuthority(
  operator: OperatorModel,
  fetchAuthority: AuthorityFetcher,
): Promise<AuthorityFlags | null> {
  const userId = sessionUserId(operator);
  if (!userId) return null;
  const full = await fetchAuthority(operator);
  const fullUserId =
    typeof full.userId === 'string' ? full.userId.trim() : '';
  if (!fullUserId || fullUserId !== userId) return null;
  return full;
}

/**
 * Phạm vi root theo action (dot-2782 review142 IsRoot fake):
 * caller truyền action đang gate; chỉ đúng 3 action ủy quyền
 * Organizes mới xét tài khoản seed ZZFAKE_ROOT (IsRoot=1 logic,
 * marker seed + env demo HIS_DEMO_FAKE_ISROOT='1', xem
 * module-button-isroot-fake.ts). Không truyền action (page
 * ModuleButton, A346 callerIsRoot) = root thật duy nhất như cũ
 * — fake không thành root toàn cục, không tạo/xóa nút (dot-2858
 * chỉ sửa form test2 ghim danh tính), không
 * bỏ qua chặn reset tài khoản IsRoot, không admin.
 */
export interface RootAuthorityOptions {
  action?: string;
  env?: Record<string, string | undefined>;
  /** dot-2850: payload ghi để khóa fake đúng nút test2. */
  payload?: unknown;
}

function isFakeRootDemoForAction(
  operator: OperatorModel,
  options?: RootAuthorityOptions,
): boolean {
  if (!options?.action) return false;
  // dot-2858 (A403): thêm SubmitForm sửa đúng test2 ghim danh
  // tính; DeleteForm/tạo mới vẫn ngoài grant fake.
  if (
    !(FAKE_ROOT_AUTH_ACTIONS as readonly string[]).includes(options.action) &&
    !(FAKE_ROOT_FORM_ACTIONS as readonly string[]).includes(options.action)
  ) {
    return false;
  }
  const env = options.env ?? process.env;
  if (!isSeededFakeRootOperator(operator, env)) return false;
  // dot-2850 (review153 A111/A113): fake chỉ là root-demo khi
  // ghi đúng nút test2 — thiếu payload/nút khác không công
  // nhận, gương phạm vi đọc dot-2837 (trước đây mọi nút thật
  // đều qua gate ghi của fake).
  const scope = fakeRootWriteScopeDecision({
    action: options.action,
    operator,
    env,
    payload: options.payload,
  });
  return scope.scoped && scope.allowed;
}

/**
 * Quyết định root thuần (fetcher tiêm được để test): cờ session true ->
 * true ngay; fake seed ZZFAKE_ROOT đúng phạm vi 3 action Organizes
 * + env demo -> true không cần enrich (danh tính phiên đã xác
 * thực, marker seed cố định); thiếu userId -> false; còn lại
 * enrich khớp danh tính.
 */
export async function resolveRootAuthorityWith(
  operator: OperatorModel,
  fetchAuthority: AuthorityFetcher,
  options?: RootAuthorityOptions,
): Promise<boolean> {
  if (operator.isRoot === true) return true;
  if (isFakeRootDemoForAction(operator, options)) return true;
  const full = await enrichAuthority(operator, fetchAuthority);
  return full?.isRoot === true;
}

/**
 * Quyết định admin thuần (dot-2553): cờ admin nào trong session
 * true -> true ngay; còn lại enrich khớp danh tính rồi xét bộ ba.
 */
export async function resolveAdminAuthorityWith(
  operator: OperatorModel,
  fetchAuthority: AuthorityFetcher,
): Promise<boolean> {
  if (hasAdminFlag(operator)) return true;
  const full = await enrichAuthority(operator, fetchAuthority);
  return full !== null && hasAdminFlag(full);
}

/**
 * dot-2553: User_SubmitForm tạo mới = không có khóa sửa
 * keyValue/id (mọi hoa-thường alias như backend Key()/P() không
 * phân biệt hoa thường; khóa không phải chuỗi/rỗng coi như tạo
 * mới để gate fail-closed, validator sẽ 400 sau gate cho admin).
 * Sửa có khóa không thuộc gate tạo mới như nút Sửa gốc vẫn hiện.
 */
export function isUserCreateSubmit(
  action: string,
  payload: Record<string, unknown>,
): boolean {
  if (action !== 'User_SubmitForm') return false;
  for (const [k, v] of Object.entries(payload)) {
    const lower = k.toLowerCase();
    if (
      (lower === 'keyvalue' || lower === 'id') &&
      typeof v === 'string' &&
      v.trim() !== ''
    ) {
      return false;
    }
  }
  return true;
}

const AUTHORITY_CACHE_MS = 60_000;
const authorityCache = new Map<
  string,
  { isRoot: boolean; isAdmin: boolean; expiresAt: number }
>();

let _client: ApiClient | null = null;
function baseApiClient(): ApiClient {
  _client ??= new ApiClient({ baseUrl: baseApiUrl(), timeoutMs: 15000, maxRetries: 1 });
  return _client;
}

/** Enrich OperatorModel đầy đủ qua BuildLoginStatusOpr (mẫu getMenuList). */
async function fetchAuthorityFromBaseApi(
  operator: OperatorModel,
): Promise<AuthorityFlags> {
  const organizeId = sessionOrganizeId(operator);
  if (!organizeId) throw new Error('Phiên đăng nhập thiếu thông tin cơ sở');
  const token = await getServiceToken(organizeId);
  const full = await baseApiClient().post(
    '/api/login/BuildLoginStatusOpr',
    {
      AppId: 'His.NextJS',
      OrganizeId: organizeId,
      Timestamp: formatDotNetTimestamp(),
      Data: operator.userId,
    },
    OperatorModelSchema,
    { headers: { Authorization: `Bearer ${token}` } },
  );
  const rawFlag = (full as Record<string, unknown>)['mustChangePassword']
    ?? (full as Record<string, unknown>)['MustChangePassword'];
  return {
    userId: full.userId,
    isRoot: full.isRoot,
    isAdministrator: full.isAdministrator,
    isHospAdministrator: full.isHospAdministrator,
    mustChangePassword:
      rawFlag === true || rawFlag === 1
        ? true
        : rawFlag === false || rawFlag === 0
          ? false
          : undefined,
  };
}

/** Enrich một lần, cache cả root/admin 60s theo userId@org. */
async function resolveAuthorityCached(
  operator: OperatorModel,
): Promise<{ isRoot: boolean; isAdmin: boolean }> {
  const userId = sessionUserId(operator);
  if (!userId) return { isRoot: false, isAdmin: false };
  const key = `${userId}@${sessionOrganizeId(operator) ?? ''}`;
  const cached = authorityCache.get(key);
  if (cached && cached.expiresAt > Date.now()) return cached;
  const full = await enrichAuthority(operator, fetchAuthorityFromBaseApi);
  const resolved = {
    isRoot: full?.isRoot === true,
    isAdmin: full !== null && hasAdminFlag(full),
  };
  authorityCache.set(key, {
    ...resolved,
    expiresAt: Date.now() + AUTHORITY_CACHE_MS,
  });
  return resolved;
}

/**
 * Root của phiên, cache 60s; lỗi enrich ném lên (fail-closed).
 * dot-2782: options.action thuộc 3 action Organizes + tài khoản
 * seed ZZFAKE_ROOT + env demo -> true (root-demo least-privilege,
 * audit ở base-bff); mọi caller không truyền action giữ root
 * thật duy nhất.
 */
export async function resolveRootAuthority(
  operator: OperatorModel,
  options?: RootAuthorityOptions,
): Promise<boolean> {
  if (operator.isRoot === true) return true;
  if (isFakeRootDemoForAction(operator, options)) return true;
  return (await resolveAuthorityCached(operator)).isRoot;
}

/** Admin thật của phiên (dot-2553), cache 60s; lỗi enrich ném lên. */
export async function resolveAdminAuthority(operator: OperatorModel): Promise<boolean> {
  if (hasAdminFlag(operator)) return true;
  return (await resolveAuthorityCached(operator)).isAdmin;
}

/**
 * dot-2764 A346: cờ IsRoot của tài khoản ĐÍCH khi đặt lại mật
 * khẩu hộ — enrich BuildLoginStatusOpr theo userId đích trong
 * cơ sở phiên, khớp chính xác userId mới tin. Trả null khi
 * không xác minh được (đích không tồn tại/lệch danh tính) để
 * caller fail-closed 502; lỗi fetcher ném lên như gate khác.
 * Không cache: quyết định reset phải theo trạng thái hiện tại.
 */
export async function resolveUserRootFlag(
  operator: OperatorModel,
  targetUserId: string,
): Promise<boolean | null> {
  const target = targetUserId.trim();
  if (!target) return null;
  const full = await enrichAuthority(
    { ...operator, userId: target },
    fetchAuthorityFromBaseApi,
  );
  if (full === null) return null;
  return full.isRoot === true;
}

/**
 * dot-2887 (review158 X-26 propagation): cờ must-change
 * authoritative từ DB qua BuildLoginStatusOpr — snapshot operator
 * SSO trong Redis có thể thiếu cờ (mint trước deploy dot-2865)
 * nên adopt/login không được tin snapshot absent là không ép.
 * Chỉ tin khi userId enrich khớp phiên; backend thiếu cờ/lệch
 * danh tính/lỗi enrich -> undefined (caller giữ merge snapshot,
 * không khóa login vì hạ tầng enrich — residual deploy backend
 * ghi ở report dot-2887). Fetcher tiêm được để test.
 */
export async function resolveMustChangePasswordFlagWith(
  operator: OperatorModel,
  fetchAuthority: AuthorityFetcher,
): Promise<boolean | undefined> {
  try {
    const full = await enrichAuthority(operator, fetchAuthority);
    return typeof full?.mustChangePassword === 'boolean'
      ? full.mustChangePassword
      : undefined;
  } catch {
    return undefined;
  }
}

const mustChangeCache = new Map<
  string,
  { flag: boolean; expiresAt: number }
>();

/** Bản production: cache 60s chỉ kết quả boolean theo userId@org. */
export async function resolveMustChangePasswordFlag(
  operator: OperatorModel,
): Promise<boolean | undefined> {
  const userId = sessionUserId(operator);
  if (!userId) return undefined;
  const key = `${userId}@${sessionOrganizeId(operator) ?? ''}`;
  const cached = mustChangeCache.get(key);
  if (cached && cached.expiresAt > Date.now()) return cached.flag;
  const flag = await resolveMustChangePasswordFlagWith(
    operator,
    fetchAuthorityFromBaseApi,
  );
  if (typeof flag === 'boolean') {
    mustChangeCache.set(key, {
      flag,
      expiresAt: Date.now() + AUTHORITY_CACHE_MS,
    });
  }
  return flag;
}

/** Tự đổi mật khẩu xong: bỏ cache true để revalidate không hồi cờ. */
export function invalidateMustChangePasswordCache(
  operator: OperatorModel,
): void {
  const userId = sessionUserId(operator);
  if (!userId) return;
  for (const key of mustChangeCache.keys()) {
    if (key.startsWith(`${userId}@`)) mustChangeCache.delete(key);
  }
}

/**
 * dot-2640 (review114 X-07): registry phân loại phân quyền của
 * đúng 101 action ghi allowlist (BASE_WRITE_ACTIONS; dot-2794
 * thêm Staff_FileUpLoad login-only-org-structure như
 * Staff_SubmitForm gốc không gate tường minh), đối chiếu
 * gốc Web MVC trong docs/authz-matrix.md. Mẫu app tương tự
 * (OpenMRS/Bahmni): privilege khai tường minh từng endpoint và
 * backend kiểm server-side, ẩn nút UI không phải bảo mật — ở
 * đây registry là khai báo tường minh đó; lock test dot2640
 * bắt registry khớp đúng allowlist nên action ghi mới chưa
 * phân loại phân quyền sẽ đỏ test thay vì lặng lẽ login-only.
 * root-only + admin-create-branch gate theo gốc tường minh
 * (ModuleButton IsRoot; User gỡ #btnAdd khi không
 * root/administrator); admin-only-sensitive-identity (20) gate
 * admin bộ ba theo decisions-vn-group34 mục 3 dot-2764. Hai
 * lớp login-only còn lại (73) giữ hành vi gốc chờ ma trận role
 * thật giai đoạn 2.
 */
export type WriteActionAuthzClass =
  | 'root-only'
  | 'admin-create-branch'
  | 'self'
  | 'export-login'
  | 'admin-only-sensitive-identity'
  | 'login-only-org-structure'
  | 'login-only-master-data';

export const WRITE_ACTION_AUTHZ_CLASS: Record<string, WriteActionAuthzClass> = {
  'Organize_DeleteForm': 'admin-only-sensitive-identity',
  'Organize_SubmitForm': 'admin-only-sensitive-identity',
  'Department_SubmitForm': 'login-only-org-structure',
  'Department_UpdateDeptWard': 'login-only-org-structure',
  'Department_UpdateYbUpload': 'login-only-org-structure',
  'Staff_SubmitForm': 'login-only-org-structure',
  'Staff_FileUpLoad': 'login-only-org-structure',
  'Staff_UpdateStaffConsult': 'login-only-org-structure',
  'Staff_UpdateStaffDuty': 'login-only-org-structure',
  'Staff_UpdateStaffWard': 'login-only-org-structure',
  'Staff_OutpatientExport': 'export-login',
  'Duty_SubmitForm': 'login-only-org-structure',
  'Role_DeleteForm': 'admin-only-sensitive-identity',
  'Role_SubmitForm': 'admin-only-sensitive-identity',
  'Role_SubmitRoleUser': 'admin-only-sensitive-identity',
  'User_DisabledAccount': 'admin-only-sensitive-identity',
  'User_EnabledAccount': 'admin-only-sensitive-identity',
  'User_SubmitForm': 'admin-create-branch',
  'User_SubmitPersonalPassword': 'self',
  'User_UpdateUserRole': 'admin-only-sensitive-identity',
  'User_SubmitUserStaff': 'admin-only-sensitive-identity',
  'User_SubmitUserYfbm': 'admin-only-sensitive-identity',
  'Module_DeleteForm': 'admin-only-sensitive-identity',
  'Module_SubmitForm': 'admin-only-sensitive-identity',
  'ModuleButton_AuthAllOrganize': 'root-only',
  'ModuleButton_AuthCancelAllOrganize': 'root-only',
  'ModuleButton_DeleteForm': 'root-only',
  'ModuleButton_SubmitForm': 'root-only',
  'ModuleButton_UpdateAuthOrganizeList': 'root-only',
  'Application_AuthAllOrganize': 'admin-only-sensitive-identity',
  'Application_AuthCancelAllOrganize': 'admin-only-sensitive-identity',
  'Application_SubmitForm': 'admin-only-sensitive-identity',
  'Application_UpdateAuthOrganizeList': 'admin-only-sensitive-identity',
  'Project_InsertProjectMx': 'login-only-master-data',
  'Project_UpdateProjectMx': 'login-only-master-data',
  'Project_DeleteMl': 'login-only-master-data',
  'Project_InsertMl': 'login-only-master-data',
  'Project_UpdateMl': 'login-only-master-data',
  'ItemsData_SubmitForm': 'login-only-master-data',
  'ItemsType_SubmitForm': 'login-only-master-data',
  'SysGlobalConfig_SubmitForm': 'admin-only-sensitive-identity',
  'Registor_SubmitForm': 'admin-only-sensitive-identity',
  'ReportManagement_ReportDel': 'login-only-master-data',
  'ReportManagement_ReportDelMain': 'login-only-master-data',
  'ReportManagement_ReportStopOrON': 'login-only-master-data',
  'ReportManagement_SubmitForm': 'login-only-master-data',
  'ReportManagement_SubmitFormMain': 'login-only-master-data',
  'CommonLibrary_Sync': 'login-only-master-data',
  'Consult_CreateExpertConsult': 'login-only-master-data',
  'Consult_CreateNormalConsult': 'login-only-master-data',
  'SysNation_SubmitForm': 'login-only-master-data',
  'SysNationality_SubmitForm': 'login-only-master-data',
  'SysDiagnosis_SubmitForm': 'login-only-master-data',
  'SysDiagnosis_SurSubmitForm': 'login-only-master-data',
  'SysTCMSyndrome_SubmitForm': 'login-only-master-data',
  'SysMedicineUsage_DeleteForm': 'login-only-master-data',
  'SysMedicineUsage_SubmitForm': 'login-only-master-data',
  'SysMedicineFormulation_SubmitForm': 'login-only-master-data',
  'SysMedicineFormulation_SubmitUsage': 'login-only-master-data',
  'SysMedicineUnit_SubmitForm': 'login-only-master-data',
  'SysMedicineClassification_SubmitForm': 'login-only-master-data',
  'SysMedicineStorageIOMode_DeleteForm': 'login-only-master-data',
  'SysMedicineStorageIOMode_SubmitForm': 'login-only-master-data',
  'SysMedicine_SubmitEmpowermentPharmacyDepartment': 'login-only-master-data',
  'SysMedicine_SubmitKssForm': 'login-only-master-data',
  'SysMedicine_SubmitForm': 'login-only-master-data',
  'MedicineSupplier_SubmitForm': 'login-only-master-data',
  'PharmacyDepartment_OpenMedicineSubmitForm': 'login-only-master-data',
  'PharmacyDepartment_SubmitForm': 'login-only-master-data',
  'PharmacyWindow_SubmitForm': 'login-only-master-data',
  'AntibioticType_DeleteData': 'login-only-master-data',
  'AntibioticType_SubmitForm_AntibioticType': 'login-only-master-data',
  'ChargeCategory_SubmitForm': 'login-only-master-data',
  'ChargeCategory_UpdateZt': 'login-only-master-data',
  'SysChargeClassification_SubmitForm': 'login-only-master-data',
  'SysChargeItem_SubmitForm': 'login-only-master-data',
  'SysChargeItem_UpdateZt': 'login-only-master-data',
  'SysChargeItem_SaveYbblValue': 'login-only-master-data',
  'SysChargeCategoryTypeRelation_SubmitForm': 'login-only-master-data',
  'SysMedicalOrderFrequency_DeleteForm': 'login-only-master-data',
  'SysMedicalOrderFrequency_SubmitForm': 'login-only-master-data',
  'SysAgriInsuranceChargeCategory_SubmitForm': 'login-only-master-data',
  'SysMedicalRecordChargeCategory_SubmitForm': 'login-only-master-data',
  'SysMedicineAuthority_SubmitForm': 'admin-only-sensitive-identity',
  'SysMedicineAuthorityRelation_UpdateAuthority': 'admin-only-sensitive-identity',
  'Ward_SubmitForm': 'login-only-org-structure',
  'SysWardRoom_SubmitForm': 'login-only-org-structure',
  'SysWardBed_DeleteForm': 'login-only-org-structure',
  'SysWardBed_SubmitForm': 'login-only-org-structure',
  'RehabChargeClassification_DeleteForm': 'login-only-master-data',
  'RehabChargeClassification_SubmitForm': 'login-only-master-data',
  'RehabChargeItem_DeleteForm': 'login-only-master-data',
  'RehabChargeItem_SubmitForm': 'login-only-master-data',
  'RehabChargeItemComparison_DeleteForm': 'login-only-master-data',
  'RehabChargeItemComparison_SubmitForm': 'login-only-master-data',
  'ProductType_DeleteForm': 'login-only-master-data',
  'ProductType_SubmitForm': 'login-only-master-data',
  'ProductUnit_DeleteForm': 'login-only-master-data',
  'ProductUnit_SubmitForm': 'login-only-master-data',
  'ProductCrkfs_DeleteForm': 'login-only-master-data',
  'ProductCrkfs_SubmitForm': 'login-only-master-data',
};

/** Lớp phân quyền đã khai của action ghi; chưa khai -> undefined (fail-closed ở lock test). */
export function writeActionAuthzClass(
  action: string,
): WriteActionAuthzClass | undefined {
  return Object.hasOwn(WRITE_ACTION_AUTHZ_CLASS, action)
    ? WRITE_ACTION_AUTHZ_CLASS[action]
    : undefined;
}
