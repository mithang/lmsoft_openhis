import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { callSsoAdmin, isSsoAdminReadAction } from '@/lib/sso-admin';
import { parseHeldRoles } from '@/lib/user-roles';

/**
 * POST /api/sso-admin {action:'GetRoleList', targetUserId} — BFF dot-2028
 * chỉ 1 action ĐỌC của BaseAPI api/ssoadmin (vai trò người dùng đích đang
 * giữ, mẫu dot-2026 EMR/MRMS/MRQC). Danh tính/topOrganizeId từ session
 * server-side (lib/sso-admin), browser chỉ khai người dùng đích.
 * 401 chưa login, 400 tham số sai/thiếu targetUserId, 403 action ngoài
 * allowlist, 502 upstream lỗi. BFF lọc checkstate>0 (parseHeldRoles)
 * trước khi trả client.
 */
const BodySchema = z.object({
  action: z.string(),
  targetUserId: z.string().trim().min(1).max(100).optional(),
});

export async function POST(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const parsed = BodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'Tham số không hợp lệ' }, { status: 400 });
  }
  if (!isSsoAdminReadAction(parsed.data.action)) {
    return NextResponse.json({ ok: false, error: 'Tác vụ không nằm trong danh sách cho phép' }, { status: 403 });
  }
  const { action, targetUserId } = parsed.data;
  if (action === 'GetRoleList' && !targetUserId) {
    return NextResponse.json({ ok: false, error: 'Thiếu mã người dùng đích' }, { status: 400 });
  }
  try {
    const raw = await callSsoAdmin(operator, action, { targetUserId });
    const roles = parseHeldRoles(raw);
    // dot-2160: upstream lệch shape List<RoleTreeNode> → 502 tường
    // minh, không ok:true + [] ("chưa được gán vai trò nào" giả).
    if (!roles) throw new Error('Dữ liệu vai trò trả về không đúng định dạng');
    return NextResponse.json({ ok: true, data: roles, count: roles.length });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Không gọi được hệ thống gốc') },
      { status: 502 },
    );
  }
}
