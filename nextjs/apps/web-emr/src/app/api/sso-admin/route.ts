import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import {
  callSsoAdmin, isSsoAdminReadAction, normalizeGrid, normalizeRole, normalizeSysLog,
} from '@/lib/sso-admin';
import { parseHeldRoles } from '@/lib/user-roles';

/**
 * POST /api/sso-admin {action, keyword?, page?, rows?} — BFF dot-162 chỉ
 * 2 action ĐỌC của BaseAPI api/ssoadmin (GetSysLogGridJson nhật ký +
 * GetRoleGridJson vai trò chỉ-đọc). Danh tính/topOrganizeId từ session
 * server-side (lib/sso-admin), browser không khai được. 401 chưa login,
 * 400 tham số sai, 403 action ngoài allowlist, 502 upstream lỗi.
 */
const BodySchema = z.object({
  action: z.string(),
  keyword: z.string().trim().max(200).optional().default(''),
  page: z.number().int().min(1).max(10000).optional().default(1),
  rows: z.number().int().min(1).max(100).optional().default(20),
  // dot-2026: chỉ GetRoleList — mã người dùng đích.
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
    return NextResponse.json({ ok: false, error: 'Tác không nằm trong danh sách cho phép' }, { status: 403 });
  }
  const { action, keyword, page, rows, targetUserId } = parsed.data;
  if (action === 'GetRoleList' && !targetUserId) {
    return NextResponse.json({ ok: false, error: 'Thiếu mã người dùng đích' }, { status: 400 });
  }
  try {
    const raw = await callSsoAdmin(operator, action, { keyword, page, rows, targetUserId });
    if (action === 'GetRoleList') {
      const roles = parseHeldRoles(raw);
      // dot-2160: upstream lệch shape List<RoleTreeNode> → 502 tường
      // minh, không ok:true + [] ("chưa được gán vai trò nào" giả).
      if (!roles) throw new Error('Dữ liệu vai trò trả về không đúng định dạng');
      return NextResponse.json({ ok: true, data: roles, count: roles.length });
    }
    const data =
      action === 'GetSysLogGridJson'
        ? normalizeGrid(raw, normalizeSysLog)
        : normalizeGrid(raw, normalizeRole);
    return NextResponse.json({ ok: true, data, count: data.rows.length });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Không gọi được hệ thống gốc') },
      { status: 502 },
    );
  }
}
