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
 * Residual D2 (chưa đóng X-07): các action ghi nhạy cảm khác
 * (User_/Role_/Module_/SysGlobalConfig_...) gốc không gate IsRoot tường
 * minh ở view/controller nên chưa tự bịa ma trận quyền cho chúng —
 * cần ma trận Sys_Module/Role + quyết định nghiệp vụ, ghi report
 * verify392. Không hardcode tài khoản admin để đoán quyền.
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

export type AuthorityFetcher = (
  operator: OperatorModel,
) => Promise<Pick<OperatorModel, 'userId' | 'isRoot'>>;

/**
 * Quyết định root thuần (fetcher tiêm được để test): cờ session true ->
 * true ngay; thiếu userId -> false; còn lại enrich và đối chiếu userId.
 */
export async function resolveRootAuthorityWith(
  operator: OperatorModel,
  fetchAuthority: AuthorityFetcher,
): Promise<boolean> {
  if (operator.isRoot === true) return true;
  const userId = typeof operator.userId === 'string' ? operator.userId.trim() : '';
  if (!userId) return false;
  const full = await fetchAuthority(operator);
  const fullUserId = typeof full.userId === 'string' ? full.userId.trim() : '';
  if (fullUserId && fullUserId !== userId) return false;
  return full.isRoot === true;
}

const AUTHORITY_CACHE_MS = 60_000;
const authorityCache = new Map<string, { isRoot: boolean; expiresAt: number }>();

let _client: ApiClient | null = null;
function baseApiClient(): ApiClient {
  _client ??= new ApiClient({ baseUrl: baseApiUrl(), timeoutMs: 15000, maxRetries: 1 });
  return _client;
}

/** Enrich OperatorModel đầy đủ qua BuildLoginStatusOpr (mẫu getMenuList). */
async function fetchAuthorityFromBaseApi(
  operator: OperatorModel,
): Promise<Pick<OperatorModel, 'userId' | 'isRoot'>> {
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
  return { userId: full.userId, isRoot: full.isRoot };
}

/** Root thật của phiên, cache 60s; lỗi enrich ném lên (fail-closed). */
export async function resolveRootAuthority(operator: OperatorModel): Promise<boolean> {
  if (operator.isRoot === true) return true;
  const userId = typeof operator.userId === 'string' ? operator.userId.trim() : '';
  if (!userId) return false;
  const key = `${userId}@${sessionOrganizeId(operator) ?? ''}`;
  const cached = authorityCache.get(key);
  if (cached && cached.expiresAt > Date.now()) return cached.isRoot;
  const isRoot = await resolveRootAuthorityWith(operator, fetchAuthorityFromBaseApi);
  authorityCache.set(key, { isRoot, expiresAt: Date.now() + AUTHORITY_CACHE_MS });
  return isRoot;
}
