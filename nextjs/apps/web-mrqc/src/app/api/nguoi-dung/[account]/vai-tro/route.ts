import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import type { OperatorModel } from '@his-next/shared-types';
import { requireApiOperator } from '@/lib/require-operator';
import { fetchSysUserPage, usersError, usersUnauthorized } from '@/lib/users';
import { callSsoAdmin, callSsoAdminUpdateUserRole } from '@/lib/sso-admin';
import {
  checkBaseHeldSet, parseRoleOptions, validateRoleAssignment, type RoleOption,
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
 * Vòng 19 S3 rà an toàn ghi (chỉ ghi thử trên tài khoản ZZFAKE khi
 * kiểm chứng trực tiếp, dọn về tập rỗng = 0 vai trò được):
 *  - Tài khoản đích phải phân giải duy nhất một mã người dùng:
 *    trùng tài khoản khác mã, hoặc quá 1000 dòng khớp từ khóa nên
 *    chưa chứng minh được duy nhất -> 409, không ghi (trước đây lấy
 *    dòng khớp đầu tiên, có thể ghi nhầm người). Dòng trùng do join
 *    nhân bản cùng một mã người dùng vẫn hợp lệ.
 *  - baseHeldIds tùy chọn (UI luôn gửi): tập held lúc tải danh
 *    sách; đã đổi trong lúc chờ -> 409 không ghi, tránh lưu từ danh
 *    sách cũ gỡ thầm vai trò vừa gán. Vắng mặt giữ hợp đồng vòng 18.
 * Vòng 20 S2 rà đường ghi:
 *  - Hai POST đồng thời cùng baseHeldIds từng cùng qua chốt tập
 *    gốc trước khi bên nào ghi xong (TOCTOU hai tab/quản trị), bên
 *    sau ghi đè thầm bên trước. Nay tuần tự hóa trong cùng tiến
 *    trình theo người dùng đích từ lúc đọc options tới
 *    đọc lại sau ghi; POST thứ hai đọc tập gốc mới -> 409.
 *    Nhiều tiến trình BFF vẫn cần chốt ở backend (residual).
 *  - Ghi đã ack nhưng đọc lại đối chiếu lỗi: báo rõ đã gửi cập
 *    nhật nhưng chưa đọc lại được, không gộp thành "không cập
 *    nhật được" như thể chưa ghi khiến người dùng ghi trùng.
 * Giới hạn quyền như danh sách người dùng: session chưa có cờ admin
 * (isAdminOperator) nên chỉ yêu cầu đăng nhập + khóa tổ chức phiên +
 * JWT theo chính người thao tác, đúng mức gốc (controller gốc cũng
 * chỉ login + antiforgery, không kiểm tra admin).
 */
const BodySchema = z.object({
  roleIds: z.array(z.string().max(100)).max(200),
  confirm: z.literal(true),
  // Vòng 19 S3: tập held lúc client tải danh sách (chốt tập gốc).
  baseHeldIds: z.array(z.string().max(100)).max(200).optional(),
}).strict();

type Guard = NonNullable<ReturnType<typeof requireApiOperator>>;

function fail(guard: Guard, error: string, status: number) {
  return guard.withRefresh(NextResponse.json({ ok: false, error }, { status }));
}

/**
 * Tra hồ sơ thật theo account. Vòng 19 S3: quét hết các trang khớp
 * từ khóa (tối đa 1000 dòng) thay vì dừng ở dòng khớp đầu tiên —
 * ghi vai trò lên dòng đầu khi tài khoản trùng hai mã người dùng
 * khác nhau là ghi nhầm người. Khớp chính xác tài khoản (trim,
 * không phân biệt hoa/thường như findUserByAccount): mọi dòng khớp
 * cùng một mã người dùng không rỗng (join nhân bản) thì duy nhất;
 * khác mã/thiếu mã lẫn nhau, hoặc còn dòng chưa quét quá trần
 * 1000, đều 'ambiguous' để caller 409 không ghi/đọc nhầm.
 */
type TargetResolution =
  | { kind: 'found'; row: Awaited<ReturnType<typeof fetchSysUserPage>>['rows'][number] }
  | { kind: 'missing' }
  | { kind: 'ambiguous' };

async function resolveTarget(
  operator: OperatorModel,
  account: string,
): Promise<TargetResolution> {
  const want = account.trim().toLowerCase();
  let scanned = 0;
  let total = 0;
  let found: TargetResolution | undefined;
  const matchIds = new Set<string>();
  let matchCount = 0;
  while (scanned < 1000) {
    const page = await fetchSysUserPage(operator, {
      offset: scanned, limit: 100, sort: 'account', order: 'asc', keyword: account,
    });
    total = page.total;
    for (const row of page.rows) {
      if (typeof row.account !== 'string' || row.account.trim().toLowerCase() !== want) continue;
      matchCount += 1;
      matchIds.add((row.id ?? '').trim());
      if (!found) found = { kind: 'found', row };
    }
    scanned += page.rows.length;
    if (page.rows.length === 0 || scanned >= total) break;
  }
  if (matchCount === 0) {
    // Chưa quét hết mà đã chạm trần: không kết luận "không tồn tại".
    return scanned < total ? { kind: 'ambiguous' } : { kind: 'missing' };
  }
  if (
    matchIds.size !== 1 ||
    (matchIds.has('') && matchCount > 1) ||
    scanned < total
  ) {
    return { kind: 'ambiguous' };
  }
  return found as TargetResolution;
}

const AMBIGUOUS_ERROR =
  'Chưa xác định được duy nhất người dùng cho mã tài khoản này, vui lòng tải lại hoặc liên hệ quản trị hệ thống';

async function loadOptions(operator: OperatorModel, targetUserId: string): Promise<RoleOption[]> {
  const raw = await callSsoAdmin(operator, 'GetRoleList', { targetUserId });
  const options = parseRoleOptions(raw);
  if (!options) throw new Error('Dữ liệu vai trò trả về không đúng định dạng');
  return options;
}

/**
 * Vòng 20 S2: hàng đợi ghi theo khóa trong cùng tiến trình BFF.
 * Chuỗi promise không bao giờ reject (lỗi của lượt trước không
 * khóa lượt sau) và tự xóa khi là lượt cuối, không rò khóa theo
 * người dùng. Chỉ tuần tự hóa đúng một người dùng đích (kể cả khi
 * hai phiên ở hai tổ chức cùng ghi cho người đó); người dùng khác
 * vẫn ghi song song.
 */
const roleWriteQueues = new Map<string, Promise<void>>();

async function withRoleWriteQueue<T>(
  key: string,
  run: () => Promise<T>,
): Promise<T> {
  const previous = roleWriteQueues.get(key) ?? Promise.resolve();
  let release!: () => void;
  const current = new Promise<void>((resolve) => { release = resolve; });
  const queued = previous.then(() => current);
  roleWriteQueues.set(key, queued);
  await previous;
  try {
    return await run();
  } finally {
    release();
    if (roleWriteQueues.get(key) === queued) roleWriteQueues.delete(key);
  }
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
    const target = await resolveTarget(guard.operator, account);
    if (target.kind === 'missing') return fail(guard, 'Không tìm thấy người dùng', 404);
    if (target.kind === 'ambiguous') return fail(guard, AMBIGUOUS_ERROR, 409);
    const targetUserId = (target.row.id ?? '').trim();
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
    const target = await resolveTarget(guard.operator, account);
    if (target.kind === 'missing') return fail(guard, 'Không tìm thấy người dùng', 404);
    if (target.kind === 'ambiguous') return fail(guard, AMBIGUOUS_ERROR, 409);
    const targetUserId = (target.row.id ?? '').trim();
    if (!targetUserId) {
      return fail(guard, 'Hồ sơ không có mã người dùng nên chưa cập nhật được vai trò', 409);
    }
    // Vòng 20 S2: đọc options/chốt tập gốc/ghi/đọc lại là một
    // đoạn tới hạn theo người dùng đích — hai POST đồng thời
    // không cùng qua chốt tập gốc rồi ghi đè nhau.
    return await withRoleWriteQueue(targetUserId, async () => {
      const options = await loadOptions(guard.operator, targetUserId);
      const check = validateRoleAssignment(parsed.data.roleIds, options);
      if (!check.ok) return fail(guard, check.error, 400);
      // Vòng 19 S3: chốt tập gốc — tập held đã đổi kể từ khi client
      // tải danh sách thì không ghi đè từ dữ liệu cũ.
      if (parsed.data.baseHeldIds !== undefined) {
        const base = checkBaseHeldSet(parsed.data.baseHeldIds, options);
        if (base === 'invalid') {
          return fail(guard, 'Danh sách vai trò gốc không hợp lệ', 400);
        }
        if (base === 'mismatch') {
          return fail(
            guard,
            'Vai trò của người dùng đã thay đổi kể từ khi tải danh sách, vui lòng tải lại để kiểm tra trước khi cập nhật',
            409,
          );
        }
      }
      const message = await callSsoAdminUpdateUserRole(guard.operator, {
        targetUserId, roleIds: check.roleIds,
      });
      // Đọc lại đối chiếu: ghi báo thành công nhưng tập held lệch
      // tập đã gửi (vd vai trò bị tắt giữa chừng) phải báo lỗi
      // tường minh. Vòng 20 S2: đọc lại lỗi sau khi ghi đã ack
      // cũng tường minh là đã gửi nhưng chưa xác nhận được, không
      // rơi vào catch chung như thể chưa ghi.
      let after: RoleOption[];
      try {
        after = await loadOptions(guard.operator, targetUserId);
      } catch {
        return fail(
          guard,
          'Đã gửi cập nhật vai trò nhưng chưa đọc lại được để xác nhận kết quả, vui lòng tải lại để kiểm tra trước khi thử lại',
          502,
        );
      }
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
    });
  } catch (e) {
    const res = usersError(e, 'cập nhật vai trò người dùng', req);
    if (res.status !== 502) return res;
    return guard.withRefresh(NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Không cập nhật được vai trò') },
      { status: 502 },
    ));
  }
}
