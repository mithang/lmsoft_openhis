/**
 * dot-1715: 7 route POST body JSON của MRQC trước đây chỉ gọi
 * req.json() — Content-Type không bao giờ được kiểm, nên body JSON
 * gửi kèm text/plain (simple request, không preflight CORS) vẫn được
 * parse và ghi thật (phê duyệt/cài đặt/chấm điểm/hạng mục/gửi tin,
 * login) ở mọi ngữ cảnh cookie phiên được gửi kèm (same-site khác
 * origin/port — SameSite=Lax chỉ chặn cross-site POST). Client thật
 * cả 7 route đều fetch với 'Content-Type': 'application/json'
 * (LoginForm/DonXin/SysConfig/ChamDiem/HangMuc/TinNhan/SsoAdminGrids;
 * e2e ctx.post data cũng JSON). Nay media type phải đúng
 * application/json (tham số charset và hoa/thường giữ nguyên),
 * còn lại 415 trước mọi parse/ghi; payload hợp lệ giữ nguyên.
 *
 * dot-1760: mặt còn lại của dot-1715 — mọi tham số sau dấu ';' bị
 * bỏ qua im lặng, trong khi body luôn được giải mã UTF-8. Khai
 * charset=windows-1258/utf-16 (hay charset trùng hai giá trị, tham
 * số lạ profile=..., ';' rỗng) vẫn qua rồi chuỗi bị giải mã sai
 * thành ký tự thay thế và ghi thật (cai-dat/tin-nhan/hang-muc) hoặc
 * tính một lần đăng nhập sai, thay vì 415 rõ ràng. application/json
 * không định nghĩa tham số nào ngoài charset tùy chọn, và JSON trao
 * đổi giữa các hệ phải là UTF-8, nên nay chỉ nhận đúng
 * application/json, tùy chọn một charset=utf-8 duy nhất (kể cả alias
 * utf8, hoa/thường, giá trị đóng ngoặc kép như cú pháp MIME); mọi
 * tham số khác/trùng/hỏng đều 415 trước parse/ghi/hủy phiên logout.
 * Client thật gửi đúng 'application/json' trần nên không bị chặn.
 */
export function hasJsonContentType(req: { headers: Headers }): boolean {
  const parts = (req.headers.get('content-type') ?? '').split(';');
  if (parts[0].trim().toLowerCase() !== 'application/json') return false;
  if (parts.length === 1) return true;
  if (parts.length !== 2) return false;
  return /^charset\s*=\s*(?:utf-?8|"utf-?8")$/i.test(parts[1].trim());
}
