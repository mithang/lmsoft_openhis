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
  // dot-2004: các nguồn này đã nối thật nên không còn trong catalog
  // blocked; chỉ khi probe live thất bại mới hiện cách khắc phục.
  const unlock = 'Đã nối mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực.';
  const results = defs.map((d, i) => {
    const r = probes[i];
    if (r?.status === 'fulfilled') {
      const value = r.value as unknown[];
      const count = Array.isArray(value) ? value.length : undefined;
      return { ...d, reachable: true, blocked: false, detail: count !== undefined ? `${count} mục` : 'Kết nối được', unlock: '' };
    }
    const reason = r?.status === 'rejected' ? friendlyErrorMessage(r.reason, 'Không rõ lỗi') : 'Không rõ lỗi';
    return { ...d, reachable: false, blocked: true, detail: reason, unlock };
  });
  return NextResponse.json({ ok: true, data: results });
}
