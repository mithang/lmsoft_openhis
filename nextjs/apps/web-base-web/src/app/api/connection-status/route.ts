import { NextRequest, NextResponse } from 'next/server';
import { friendlyErrorMessage } from '@his-next/i18n';
import { getDepartList, getMenuList, getOrgList, getRegAppList, getSysUserPage } from '@/lib/baseapi';
import { getSession, SESSION_COOKIE, withSessionRefresh } from '@/lib/session';
import { mustChangeForbidden } from '@/lib/must-change-password';

/**
 * GET /api/connection-status — probe LIVE từng endpoint cần JWT của BaseAPI.
 * Không bịa trạng thái: mỗi endpoint gọi thật và trả `reachable: true/false`
 * + thông điệp lỗi thật (vd 401 "Xác thực token thất bại"). Dashboard và các
 * trang shell dùng kết quả này để hiển thị trạng thái chặn đúng sự thật.
 */
// dot-2018: probe không còn nằm trong catalog chặn (lib/blocked đã prune)
// nhưng contract response giữ nguyên: unlock inline theo từng probe ở defs.
export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    // Vòng 33 S4: 401 guard no-store tường minh (không qua
    // withSessionRefresh) như response auth khác.
    return NextResponse.json(
      { ok: false, error: 'Phiên đăng nhập không hợp lệ' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } },
    );
  }
  const mustChange = mustChangeForbidden(req, operator);
  if (mustChange) return mustChange;
  const probes = await Promise.allSettled([
    getOrgList(operator),
    getDepartList(operator),
    getSysUserPage(1, 1, undefined, operator),
    getMenuList(operator),
    getRegAppList(operator),
  ]);
  const defs = [
    { id: 'orgs', name: 'Tổ chức', endpoint: 'Dữ liệu thật qua API' , unlock: 'Đã nối mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực.' },
    { id: 'departments', name: 'Khoa / Phòng', endpoint: 'Dữ liệu thật qua API' , unlock: 'Đã nối mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực.' },
    { id: 'users', name: 'Người dùng', endpoint: 'Dữ liệu thật qua API' , unlock: 'Đã nối mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực.' },
    { id: 'menu', name: 'Danh mục theo vai trò', endpoint: 'Dữ liệu thật qua API' , unlock: 'Đã nối mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực. Lưu ý: danh mục hiển thị của Base Web là danh mục cố định (không lọc theo vai trò) nên kể cả khi mở khóa, thanh bên vẫn giữ 3 nhóm cố định như hệ thống gốc.' },
    { id: 'reg-apps', name: 'Ứng dụng đã đăng ký', endpoint: 'Dữ liệu thật qua API' , unlock: 'Đã nối mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực.' },
  ];
  const results = defs.map((d, i) => {
    const r = probes[i];
    if (r?.status === 'fulfilled') {
      const value = r.value as unknown[];
      const count = Array.isArray(value) ? value.length : undefined;
      return { ...d, reachable: true, blocked: false, detail: count !== undefined ? `${count} mục` : 'Kết nối được', unlock: d.unlock };
    }
    const reason = r?.status === 'rejected' ? friendlyErrorMessage(r.reason, 'Không rõ lỗi') : 'Không rõ lỗi';
    return { ...d, reachable: false, blocked: true, detail: reason, unlock: d.unlock };
  });
  // Vòng 33 S4: kết quả probe đã xác thực qua withSessionRefresh
  // — no-store + cookie trượt theo hoạt động.
  return withSessionRefresh(req, NextResponse.json({ ok: true, data: results }));
}
