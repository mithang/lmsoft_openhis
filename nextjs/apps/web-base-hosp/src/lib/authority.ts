import { ApiClient } from '@his-next/api-client';
import {
  formatDotNetTimestamp,
  OperatorModelSchema,
  type OperatorModel,
} from '@his-next/shared-types';
import { baseApiUrl } from './env';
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
 * Residual D2 (chưa đóng X-07): các action ghi nhạy cảm khác
 * (Role_/Module_/SysGlobalConfig_..., sửa/khóa User) gốc không
 * gate tường minh ở view/controller nên chưa tự bịa ma trận
 * quyền cho chúng — cần ma trận Sys_Module/Role + quyết định
 * nghiệp vụ. Không hardcode tài khoản admin để đoán quyền.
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

export type AuthorityFlags = Pick<
  OperatorModel,
  'userId' | 'isRoot' | 'isAdministrator' | 'isHospAdministrator'
>;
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
 * Quyết định root thuần (fetcher tiêm được để test): cờ session true ->
 * true ngay; thiếu userId -> false; còn lại enrich khớp danh tính.
 */
export async function resolveRootAuthorityWith(
  operator: OperatorModel,
  fetchAuthority: AuthorityFetcher,
): Promise<boolean> {
  if (operator.isRoot === true) return true;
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
  return {
    userId: full.userId,
    isRoot: full.isRoot,
    isAdministrator: full.isAdministrator,
    isHospAdministrator: full.isHospAdministrator,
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

/** Root thật của phiên, cache 60s; lỗi enrich ném lên (fail-closed). */
export async function resolveRootAuthority(operator: OperatorModel): Promise<boolean> {
  if (operator.isRoot === true) return true;
  return (await resolveAuthorityCached(operator)).isRoot;
}

/** Admin thật của phiên (dot-2553), cache 60s; lỗi enrich ném lên. */
export async function resolveAdminAuthority(operator: OperatorModel): Promise<boolean> {
  if (hasAdminFlag(operator)) return true;
  return (await resolveAuthorityCached(operator)).isAdmin;
}
