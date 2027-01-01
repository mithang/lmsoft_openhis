import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import type { OperatorModel } from '@his-next/shared-types';
import { requireApiOperator } from '@/lib/require-operator';
import { fetchSysUserPage, findUserByAccount, usersError, usersUnauthorized } from '@/lib/users';
import { callSsoAdmin, callSsoAdminUpdateUserRole } from '@/lib/sso-admin';
import {
  parseRoleOptions, validateRoleAssignment, type RoleOption,
} from '@/lib/user-roles';
import { decodeAccountParam } from '@/lib/account-param';
import { hasInvalidQueryParams } from '@/lib/query-param';
import { hasJsonContentType } from '@/lib/content-type';
import { hasUnexpectedBody } from '@/lib/request-body';
import { parseJsonBody } from '@/lib/json-body';

/**
 * Vòng 18 S2 — mục 35 SysUser/UpdateUserRole + phần ghi mục 31 Roles.
 * Gốc: SysUserController.UpdateUserRole(keyValue, organizeId, roleList)
 * [HttpPost + antiforgery] -> IUserRoleAuthDmnService.UpdateUserRole
 * thay TOÀN BỘ tập vai trò của người dùng trong tổ chức (tập rỗng =
 * gỡ hết), hiệu lực khi người dùng đăng nhập lại. Backend API đã có
 * SsoAdminController.UpdateUserRole + GetRoleList nên BFF chỉ nối:
 *  - GET: mọi vai trò của tổ chức phiên + cờ held của người dùng đích
 *    (nguồn cho checkbox gán vai trò ở chi tiết người dùng).
 *  - POST {roleIds, confirm:true}: ghi tập mới. confirm literal là
 *    chốt xác nhận phía server (UI xác nhận hai bước trước khi gửi);
 *    thiếu/sai -> 400 không ghi. roleIds phải là tập con của danh
 *    sách vai trò tổ chức (service gốc lọc thầm id lạ rồi báo thành
 *    công giả nên BFF chặn trước), không trùng/đệm. Ghi xong đọc lại
 *    GetRoleList và đối chiếu tập held == tập đã gửi, lệch -> 502
 *    tường minh. organizeId/userCode từ session, không nhận từ
 *    browser (body strict, query lạ chặn như các route khác).
 * Giới hạn quyền như danh sách người dùng: session chưa có cờ admin
 * (isAdminOperator) nên chỉ yêu cầu đăng nhập + khóa tổ chức phiên +
 * JWT theo chính người thao tác, đúng mức gốc (controller gốc cũng
 * chỉ login + antiforgery, không kiểm tra admin).
 */
const BodySchema = z.object({
  roleIds: z.array(z.string().max(100)).max(200),
  confirm: z.literal(true),
}).strict();

type Guard = NonNullable<ReturnType<typeof requireApiOperator>>;

function fail(guard: Guard, error: string, status: number) {
  return guard.withRefresh(NextResponse.json({ ok: false, error }, { status }));
}

/** Tra hồ sơ thật theo account (cùng cách chi tiết người dùng). */
async function resolveTarget(operator: OperatorModel, account: string) {
  let scanned = 0;
  while (scanned < 1000) {
    const page = await fetchSysUserPage(operator, {
      offset: scanned, limit: 100, sort: 'account', order: 'asc', keyword: account,
    });
    const row = findUserByAccount(page.rows, account);
    if (row) return row;
    scanned += page.rows.length;
    if (page.rows.length === 0 || scanned >= page.total) break;
  }
  return undefined;
}

async function loadOptions(operator: OperatorModel, targetUserId: string): Promise<RoleOption[]> {
  const raw = await callSsoAdmin(operator, 'GetRoleList', { targetUserId });
  const options = parseRoleOptions(raw);
  if (!options) throw new Error('Dữ liệu vai trò trả về không đúng định dạng');
  return options;
}

async function prepare(req: NextRequest, params: Promise<{ account: string }>) {
  const guard = requireApiOperator(req);
  if (!guard) return { response: usersUnauthorized() };
  if (hasInvalidQueryParams(req.nextUrl.searchParams, [])) {
    return { response: fail(guard, 'Tham số truy vấn không hợp lệ', 400) };
  }
  const account = decodeAccountParam((await params).account ?? '').trim();
  if (!account) return { response: fail(guard, 'Thiếu mã tài khoản', 400) };
  return { guard, account };
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ account: string }> },
) {
  const prep = await prepare(req, params);
  if (!prep.guard || !prep.account) return prep.response;
  const { guard, account } = prep;
  if (await hasUnexpectedBody(req)) {
    return fail(guard, 'Tham số truy vấn không hợp lệ', 400);
  }
  try {
    const row = await resolveTarget(guard.operator, account);
    if (!row) return fail(guard, 'Không tìm thấy người dùng', 404);
    const targetUserId = (row.id ?? '').trim();
    if (!targetUserId) {
      return fail(guard, 'Hồ sơ không có mã người dùng nên chưa tra được vai trò', 409);
    }
    const options = await loadOptions(guard.operator, targetUserId);
    return guard.withRefresh(NextResponse.json({ ok: true, data: options, count: options.length }));
  } catch (e) {
    return usersError(e, 'vai trò người dùng', req);
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ account: string }> },
) {
  const prep = await prepare(req, params);
  if (!prep.guard || !prep.account) return prep.response;
  const { guard, account } = prep;
  if (!hasJsonContentType(req)) {
    return fail(guard, 'Định dạng nội dung yêu cầu không được hỗ trợ', 415);
  }
  const parsed = BodySchema.safeParse(await parseJsonBody(req));
  if (!parsed.success) {
    return fail(guard, 'Tham số không hợp lệ hoặc chưa xác nhận cập nhật vai trò', 400);
  }
  try {
    const row = await resolveTarget(guard.operator, account);
    if (!row) return fail(guard, 'Không tìm thấy người dùng', 404);
    const targetUserId = (row.id ?? '').trim();
    if (!targetUserId) {
      return fail(guard, 'Hồ sơ không có mã người dùng nên chưa cập nhật được vai trò', 409);
    }
    const options = await loadOptions(guard.operator, targetUserId);
    const check = validateRoleAssignment(parsed.data.roleIds, options);
    if (!check.ok) return fail(guard, check.error, 400);
    const message = await callSsoAdminUpdateUserRole(guard.operator, {
      targetUserId, roleIds: check.roleIds,
    });
    // Đọc lại đối chiếu: ghi báo thành công nhưng tập held lệch tập
    // đã gửi (vd vai trò bị tắt giữa chừng) phải báo lỗi tường minh.
    const after = await loadOptions(guard.operator, targetUserId);
    const held = after.filter((o) => o.held);
    const heldIds = new Set(held.map((o) => o.id));
    if (heldIds.size !== check.roleIds.length || check.roleIds.some((id) => !heldIds.has(id))) {
      return fail(
        guard,
        'Đã gửi cập nhật nhưng vai trò đọc lại không khớp tập đã chọn, vui lòng tải lại để kiểm tra',
        502,
      );
    }
    return guard.withRefresh(NextResponse.json({
      ok: true,
      data: held.map(({ id, name, code }) => ({ id, name, code })),
      count: held.length,
      message,
    }));
  } catch (e) {
    const res = usersError(e, 'cập nhật vai trò người dùng', req);
    if (res.status !== 502) return res;
    return guard.withRefresh(NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Không cập nhật được vai trò') },
      { status: 502 },
    ));
  }
}
