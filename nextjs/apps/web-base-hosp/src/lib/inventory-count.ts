/**
 * dot-2534 review79 (X-29/X-30): định nghĩa đếm CHỐT của ma trận
 * review-100 verify386 cho web-base-hosp — nguồn số duy nhất trong
 * code, khóa bằng tests/unit/dot2534-*.test.ts (recount thật từ code
 * .NET + Next.js) và scripts/count-inventory.mjs (in JSON, exit 1 khi
 * lệch). ROUTE-INVENTORY.md/README.md/package.json phải khớp các số
 * này; đổi code làm lệch số thì sửa cả ba + hằng số tại đây cùng lúc.
 *
 * Định nghĩa:
 * - Ma trận 538 mục = 502 dòng action (A001–A502) + 36 mục
 *   cross-cutting (X-01–X-36). Không trộn với phân loại đợt 4
 *   (DONE/SHELL/BLOCKED-*) đã superseded trong ROUTE-INVENTORY §1–§7.
 * - 502 action = 358 signature public khai báo unique theo
 *   class+action trên 72 file *Controller.cs của HOSP.Web (387 chữ ký
 *   thô gồm trùng mirror Areas↔Controllers; mọi return type: 353
 *   IActionResult/JsonResult + 5 khác gồm hook Login/OprBeforeSave
 *   return void — không phải action UI routable nhưng vẫn một dòng
 *   ma trận) + 144 action kế thừa (Index/Form/Details từ base +
 *   nhóm LoginBaseController) cho class chưa tự khai báo, theo định
 *   nghĩa ma trận verify386.
 * - Số đợt 4 cũ 356 khai báo + 144 = 500 đã superseded (grep
 *   IActionResult/JsonResult chỉ tái tạo 353, không ra 356); không
 *   sửa ngược số lịch sử trong ROUTE-INVENTORY §0–§7.
 * - Allowlist BFF/page/BFF route là số đếm code Next.js hiện hành,
 *   không phải tổng action gốc và không phải số PASS.
 */
export const INVENTORY_COUNT = {
  matrixTotal: 538,
  actionRows: 502,
  crossCutting: 36,
  declaredSignatures: 358,
  inheritedActions: 144,
  rawSignatures: 387,
  iactionJsonSignatures: 353,
  controllerFiles: 72,
  nonIactionJsonSignatures: [
    'LoginController/GetWebClientIp',
    'LoginController/OprBeforeSave',
    'NoticeController/Get',
    'NoticeController/SendNoticeToUser',
    'StaffController/checkEamil',
  ],
  // dot-3037 pilot inventory: 69 page thật (65 tĩnh + 4 động);
  // page thứ 69 là /doi-mat-khau thêm ở dot-2865 (X-26) nhưng
  // hằng số chưa cập nhật nên count:inventory exit 1 từ đó.
  pages: 69,
  bffRoutes: 41,
  allowlistRead: 170,
  allowlistWrite: 101,
  allowlistTotal: 271,
} as const;

/**
 * Ảnh chụp trạng thái ma trận tại r78 (base V2.2 74aa2d228, recount
 * độc lập từ file ma trận ngoài repo: 538 ID unique, stated−file=0).
 * Chỉ để docs trong repo ghi đúng ảnh chụp; promote sau r78 do parent
 * ghi vào ma trận — hằng số này không tự nâng trạng thái mục nào.
 */
export const MATRIX_STATUS_SNAPSHOT_R78 = {
  pass: 393,
  partial: 124,
  stub: 1,
  missing: 4,
  blocked: 16,
} as const;
