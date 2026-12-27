import { NextRequest, NextResponse } from 'next/server';
import {
  fetchSysUserPage,
  usersError,
  usersUnauthorized,
} from '@/lib/users';
import { mustChangeForbidden } from '@/lib/must-change-password';
import { applySessionCookie, getOrAdoptSession } from '@/lib/session-adopt';

/**
 * GET /api/nguoi-dung/[account] — chi tiết 1 người dùng (chỉ-đọc).
 *
 * Không có endpoint chi tiết user riêng của vendor → gọi GetSysUserPage
 * với keyword=account (probe: keyword account trả đúng 1 dòng), rồi khớp
 * chính xác `account` (không phân biệt hoa/thường). 0 dòng khớp → 404.
 * Chỉ trả profile thật (12 field đã lược mật khẩu); KHÔNG thêm field
 * role/session bịa — không có endpoint role/session thật.
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ account: string }> },
) {
  // dot-2519 (X-05): guard adopt/sliding như dot-2416/2418 — BFF hết
  // hạn/mất cookie + SSO còn sống thì mint session mới, SSO chết/thiếu
  // 401 trần; mọi response sau guard bọc applySessionCookie (refresh).
  const resolution = await getOrAdoptSession(req);
  if (!resolution) return usersUnauthorized();
  // dot-2878 (review156 X-26 residual): phiên hạn chế must-change
  // chặn 403 trước validate/upstream (lib/must-change-password).
  const mustChange = mustChangeForbidden(req, resolution);
  if (mustChange) return mustChange;
  const operator = resolution.operator;
  const account = decodeURIComponent((await params).account ?? '').trim();
  if (!account) {
    return applySessionCookie(req, resolution, NextResponse.json(
      { ok: false, error: 'Thiếu mã tài khoản', kind: 'VALIDATION' },
      { status: 400 },
    ));
  }
  try {
    const page = await fetchSysUserPage(operator, {
      offset: 0,
      limit: 10,
      sort: 'account',
      order: 'asc',
      keyword: account,
    });
    const row = page.rows.find(
      (r) => typeof r.account === 'string' && r.account.trim().toLowerCase() === account.toLowerCase(),
    );
    if (!row) {
      return applySessionCookie(req, resolution, NextResponse.json(
        { ok: false, error: 'Không tìm thấy người dùng', kind: 'NOT_FOUND' },
        { status: 404 },
      ));
    }
    return applySessionCookie(req, resolution, NextResponse.json({
      ok: true,
      data: row,
      source: { endpoint: 'api/sysuser/GetSysUserPage' },
      orgFiltered: true,
    }));
  } catch (e) {
    return applySessionCookie(req, resolution, usersError(e, 'thông tin người dùng'));
  }
}
