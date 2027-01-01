import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 43 S5 web-mrqc — viền hộp alert/status ở prefers-contrast
 * và forced-colors ép cả vùng sống dạng dòng chữ không nền
 * (mẫu 3 giữ nguyên, không màu mới), đếm trên src hiện tại:
 * - Quy tắc vòng 5/10 đặt viền cho mọi [role='alert'] /
 *   [role='status'] / [role='note'] như thể tất cả là hộp thông
 *   báo có nền ngữ nghĩa (AppAlert, hộp bg-red-50/bg-white).
 * - Nhưng src hiện có 15 span role=alert và 1 span role=status
 *   dạng inline không nền (span lỗi trong hộp bg-red-50 của
 *   ChamDiem/HangMuc/DonXin/ManageBrowse/PatientSearch/
 *   StaffByDuty/SysConfig/TinNhan, span lỗi trang chủ và
 *   UserDetail) cùng nhiều p role=status/p role=alert là dòng
 *   đếm/dòng chữ thường không nền, không đệm (dòng đếm
 *   SysConfig/BllxTree/SsoAdminGrids, dòng lỗi UserDetail/
 *   UserSelector). Ở prefers-contrast chúng bị viền 2px ép sát
 *   chữ, span inline nhiều dòng còn vỡ viền thành từng mảnh
 *   theo dòng và chồng viền với hộp bg-red-50 bọc ngoài; ở
 *   forced-colors cùng cảnh với viền 1px CanvasText.
 * - Chỉ gỡ viền cho span/p alert/status không mang class nền
 *   bg- (hộp thật luôn có bg-red-50/bg-white/bg-amber-50,
 *   kể cả nhánh hiện của className điều kiện; nhánh sr-only
 *   không nền thì vốn đã bị cắt ẩn). Hộp div của AppAlert/
 *   AppStates và span cảnh báo đăng xuất bg-white giữ nguyên
 *   viền, màu chữ hệ thống ở forced-colors giữ nguyên.
 */
const css = readFileSync(resolve(__dirname, '../../src/app/globals.css'), 'utf8');
/* Bỏ chú thích để các khẳng định chỉ xét mã thật. */
const code = css.replace(/\/\*[\s\S]*?\*\//g, '');
const sysConfig = readFileSync(
  resolve(__dirname, '../../src/components/SysConfigClient.tsx'),
  'utf8',
);
const chamDiem = readFileSync(
  resolve(__dirname, '../../src/components/ChamDiemClient.tsx'),
  'utf8',
);
const logout = readFileSync(
  resolve(__dirname, '../../src/components/LogoutButton.tsx'),
  'utf8',
);
const appAlert = readFileSync(
  resolve(__dirname, '../../../../packages/ui-web/src/AppAlert.tsx'),
  'utf8',
);

const MAU3_HEX = new Set([
  '#003087',
  '#ffffff',
  '#fff',
  '#f0f4f5',
  '#e8edee',
  '#d8dde0',
  '#212b32',
  '#4c6272',
  '#768692',
]);

function mediaBlock(query: string): string {
  const start = code.indexOf(query);
  if (start < 0) return '';
  /* Lấy tới dấu đóng khối ở cột 0 đầu tiên sau điểm bắt đầu. */
  const end = code.indexOf('\n}', start);
  return end < 0 ? code.slice(start) : code.slice(start, end);
}

/* Vùng mã thường trước khối media đầu tiên. */
const baseRegion = code.slice(0, code.indexOf('@media (max-width: 767px)'));

const PLAIN_LIVE_REGION =
  /span\[role='alert'\]:not\(\[class\*='bg-'\]\),\s*span\[role='status'\]:not\(\[class\*='bg-'\]\),\s*p\[role='alert'\]:not\(\[class\*='bg-'\]\),\s*p\[role='status'\]:not\(\[class\*='bg-'\]\)\s*\{\s*border: none;\s*\}/;

describe('mrqc vòng 43 S5 — viền hộp alert/status không ép vùng sống dạng dòng chữ không nền', () => {
  it('không màu mới ngoài bảng mẫu 3, không gradient, không chữ CJK, ngoặc và chú thích cân', () => {
    const hexes = [...code.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) expect(MAU3_HEX.has(hex), `màu ngoài mẫu 3: ${hex}`).toBe(true);
    expect(code).not.toMatch(/linear-gradient|radial-gradient|conic-gradient/);
    expect(code).not.toMatch(/\b(?:rgb|rgba|hsl|hsla)\s*\(/);
    expect(css).not.toMatch(/[㐀-鿿豈-﫿]/);
    expect(code.split('{').length).toBe(code.split('}').length);
    expect(css.split('/*').length).toBe(css.split('*/').length);
  });

  it('tiền đề thật trong src: dòng đếm p status và span alert không nền, hộp thật có nền bg-', () => {
    /* Dòng đếm thường không nền/không đệm, chỉ là vùng sống. */
    expect(sysConfig).toContain(
      'className="mb-2 break-words [overflow-wrap:anywhere] text-sm text-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]" role="status"',
    );
    /* Span alert inline nằm trong hộp lỗi bg-red-50 đã có viền riêng. */
    expect(chamDiem).toContain(
      'rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">\n          <span role="alert">',
    );
    /* Hộp thật: AppAlert là div có nền tone, span đăng xuất có bg-white. */
    expect(appAlert).toContain('role="alert" className={`flex items-start gap-3 rounded-md border px-4 py-3 text-sm ${toneClass[tone]}`}');
    expect(logout).toContain("rounded-md bg-white px-2 py-1 text-sm font-medium text-red-800");
    /* Quy tắc hộp vòng 5/10 vẫn là nửa còn lại của khiếm khuyết. */
    const contrast = mediaBlock('@media (prefers-contrast: more) {');
    expect(contrast).toMatch(
      /\[role='alert'\],\s*\[role='status'\],\s*\[role='note'\]\s*\{[^}]*border-width: 2px;[^}]*border-style: solid;[^}]*border-color: currentColor;/,
    );
  });

  it('prefers-contrast: gỡ viền cho span/p alert/status không nền, hộp có nền giữ viền 2px', () => {
    const contrast = mediaBlock('@media (prefers-contrast: more) {');
    /* Selector (0,2,1) thắng quy tắc hộp (0,1,0); chỉ gỡ viền,
       không đụng màu chữ hay trạng thái chọn/focus. */
    expect(contrast).toMatch(PLAIN_LIVE_REGION);
    /* Cạnh nhấn trái border-l-4 của hộp thật vòng 25 giữ nguyên,
       và quy tắc gỡ viền không lọt ra vùng mã thường. */
    expect(contrast).toMatch(/\[role='alert'\]\[class\*='border-l-4'\][^}]*border-left-width: 4px;/);
    expect(baseRegion).not.toMatch(PLAIN_LIVE_REGION);
  });

  it('forced-colors: gỡ viền cho span/p alert/status không nền, hộp giữ viền CanvasText và chữ hệ thống', () => {
    const forced = mediaBlock('@media (forced-colors: active) {');
    expect(forced).toMatch(
      /\[role='alert'\],\s*\[role='status'\],\s*\[role='note'\]\s*\{\s*border: 1px solid CanvasText;\s*color: CanvasText;\s*\}/,
    );
    expect(forced).toMatch(PLAIN_LIVE_REGION);
    /* Chỉ gỡ viền: màu chữ CanvasText của quy tắc hộp vẫn áp cho
       dòng chữ thường, hộp div AppAlert/AppStates không bị gỡ. */
    expect(forced).not.toMatch(/div\[role='(?:alert|status|note)'\][^}]*border: none;/);
    /* In ấn không có viền role nên không cần quy tắc gỡ ở khối in. */
    const print = mediaBlock('@media print {');
    expect(print).not.toMatch(PLAIN_LIVE_REGION);
  });

  it('guard các vòng S5 trước giữ nguyên: viền focus nút đang chọn, skip-link, hover nút khóa', () => {
    expect(code).toMatch(
      /\.overflow-x-auto \[aria-pressed='true'\]:focus-visible\s*\{\s*outline-color: var\(--his-mau3-surface\);\s*\}/,
    );
    expect(code).toMatch(
      /a\[href='#mrqc-main-content'\]:focus:focus\s*\{[^}]*outline-color: var\(--his-mau3-surface\);/,
    );
    expect(code).toMatch(
      /button\.bg-white\[aria-disabled='true'\]\.hover\\:bg-slate-100:not\(\[aria-pressed='true'\]\):hover\s*\{[^}]*background-color: var\(--his-mau3-surface\);/,
    );
  });
});
