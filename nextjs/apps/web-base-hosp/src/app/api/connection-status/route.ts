import { NextRequest, NextResponse } from 'next/server';
import { friendlyErrorMessage } from '@his-next/i18n';
import { getDepartList, getMenuList, getOrgList, getRegAppList, getSysUserPage } from '@/lib/baseapi';
import { applySessionCookie, getOrAdoptSession } from '@/lib/session-adopt';

/**
 * GET /api/connection-status — probe LIVE từng endpoint cần JWT của BaseAPI.
 * Không bịa trạng thái: mỗi endpoint gọi thật và trả `reachable: true/false`
 * + thông điệp lỗi thật (vd 401 "Xác thực token thất bại"). Dashboard và các
 * trang shell dùng kết quả này để hiển thị trạng thái chặn đúng sự thật.
 */
// dot-2017: probe không còn nằm trong catalog chặn (lib/blocked đã prune)
// nhưng contract response giữ nguyên: unlock inline theo từng probe ở defs.
export async function GET(req: NextRequest) {
  // dot-2418: guard adopt/sliding như base dispatch (dot-2416/2390) —
  // BFF hết hạn + SSO còn sống thì mint session mới, SSO chết/thiếu 401 trần;
  // mọi response sau guard bọc applySessionCookie (refresh Max-Age).
  const resolution = await getOrAdoptSession(req);
  if (!resolution) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const operator = resolution.operator;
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
    { id: 'menu', name: 'Menu theo vai trò', endpoint: 'Dữ liệu thật qua API' , unlock: 'Đã nối mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực. Lưu ý: menu HOSP là menu động theo vai trò (khác menu cố định của Base Web); kể cả khi mở khóa, máy chủ vẫn cần trạng thái đăng nhập để có tổ chức + danh sách vai trò.' },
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
  return applySessionCookie(req, resolution, NextResponse.json({ ok: true, data: results }));
}
