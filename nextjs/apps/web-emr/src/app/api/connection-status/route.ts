import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getDepartList, getMenuList, getOrgList, getSysUserPage, getRegAppList } from '@/lib/baseapi';
import { getSession, SESSION_COOKIE } from '@/lib/session';

/**
 * GET /api/connection-status — probe LIVE từng endpoint cần JWT của BaseAPI.
 * Không bịa trạng thái: mỗi endpoint gọi thật và trả `reachable: true/false`
 * + thông điệp lỗi thật (vd 401 "Xác thực token thất bại"). Dashboard và các
 * trang shell dùng kết quả này để hiển thị trạng thái chặn đúng sự thật.
 */
// dot-2013: menu/orgs/departments/users đã prune khỏi catalog chặn (lib/blocked)
// vì BFF probe BaseAPI thật bằng mã truy cập dịch vụ; contract response giữ
// nguyên — unlock vẫn là câu cũ cho 4 probe, '' cho reg-apps.
const PROBE_UNLOCK = 'Đã nối mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực.';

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
    { id: 'orgs', name: 'Tổ chức', endpoint: 'Dữ liệu thật qua API', unlock: PROBE_UNLOCK },
    { id: 'departments', name: 'Khoa / Phòng', endpoint: 'Dữ liệu thật qua API', unlock: PROBE_UNLOCK },
    { id: 'users', name: 'Người dùng', endpoint: 'Dữ liệu thật qua API', unlock: PROBE_UNLOCK },
    { id: 'menu', name: 'Menu theo vai trò', endpoint: 'Dữ liệu thật qua API', unlock: PROBE_UNLOCK },
    { id: 'reg-apps', name: 'Ứng dụng đã đăng ký', endpoint: 'Dữ liệu thật qua API', unlock: '' },
  ];
  const results = defs.map((d, i) => {
    const r = probes[i];
    if (r?.status === 'fulfilled') {
      const value = r.value as unknown[];
      const count = Array.isArray(value) ? value.length : undefined;
      return { id: d.id, name: d.name, endpoint: d.endpoint, reachable: true, blocked: false, detail: count !== undefined ? `${count} mục` : 'Kết nối được', unlock: d.unlock };
    }
    const reason = r?.status === 'rejected' ? friendlyErrorMessage(r.reason, 'Không rõ lỗi') : 'Không rõ lỗi';
    return { id: d.id, name: d.name, endpoint: d.endpoint, reachable: false, blocked: true, detail: reason, unlock: d.unlock };
  });
  return NextResponse.json({ ok: true, data: results });
}
