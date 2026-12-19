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
 */
export function hasJsonContentType(req: { headers: Headers }): boolean {
  const mediaType = (req.headers.get('content-type') ?? '')
    .split(';')[0]
    .trim()
    .toLowerCase();
  return mediaType === 'application/json';
}
