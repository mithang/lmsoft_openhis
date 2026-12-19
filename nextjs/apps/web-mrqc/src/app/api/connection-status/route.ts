import { NextRequest, NextResponse } from 'next/server';
import { getDepartList, getMenuList, getOrgList, getSysUserPage, getRegAppList } from '@/lib/baseapi';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { BLOCKED_INTEGRATIONS } from '@/lib/blocked';

/**
 * GET /api/connection-status — probe LIVE từng endpoint cần JWT của BaseAPI.
 * Không bịa trạng thái: mỗi endpoint gọi thật và trả `reachable: true/false`.
 * Khi probe lỗi, `detail` chỉ là thông điệp tiếng Việt generic — không trả
 * lỗi upstream thô (IP/cổng/token/message nội bộ) ra client (dot-532,
 * carry dot-513/dot-529). Dashboard và các trang shell dùng kết quả này để
 * hiển thị trạng thái chặn đúng sự thật.
 */
const UPSTREAM_ERROR_DETAIL = 'Chưa kết nối được, vui lòng thử lại sau';

export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const probes = await Promise.allSettled([
    getOrgList(operator),
    getDepartList(operator),
    getSysUserPage(1, 1, undefined, operator),
    getMenuList(operator),
    getRegAppList(operator),
  ]);
  const defs = [
    { id: 'orgs', name: 'Tổ chức', endpoint: 'Dữ liệu thật qua API' },
    { id: 'departments', name: 'Khoa / Phòng', endpoint: 'Dữ liệu thật qua API' },
    { id: 'users', name: 'Người dùng', endpoint: 'Dữ liệu thật qua API' },
    { id: 'menu', name: 'Menu theo vai trò', endpoint: 'Dữ liệu thật qua API' },
    { id: 'reg-apps', name: 'Ứng dụng đã đăng ký', endpoint: 'Dữ liệu thật qua API' },
  ];
  const results = defs.map((d, i) => {
    const r = probes[i];
    const blocked = BLOCKED_INTEGRATIONS.find((b) => b.id === d.id);
    if (r?.status === 'fulfilled') {
      const value = r.value as unknown[];
      const count = Array.isArray(value) ? value.length : undefined;
      return { ...d, reachable: true, blocked: false, detail: count !== undefined ? `${count} mục` : 'Kết nối được', unlock: blocked?.unlock ?? '' };
    }
    return { ...d, reachable: false, blocked: true, detail: UPSTREAM_ERROR_DETAIL, unlock: blocked?.unlock ?? '' };
  });
  return NextResponse.json({ ok: true, data: results });
}
