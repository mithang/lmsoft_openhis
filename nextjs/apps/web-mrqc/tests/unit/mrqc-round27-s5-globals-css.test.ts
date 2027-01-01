import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 27 S5 web-mrqc — sáu quy tắc chưa hiệu lực/defect thật còn
 * sót, đếm trên src hiện tại và component dùng chung ui-web mà
 * tailwind.config quét vào portal (mẫu 3 giữ nguyên, không màu mới):
 * - In ấn: liên kết trong main mang inline-flex min-h-[44px] kèm
 *   viền/đệm nút (mã tài khoản trong ô bảng UsersClient, liên kết
 *   SSO LoginForm) — quy tắc in vòng 1/10 mới trả màu/gạch chân/
 *   nền về chữ thường, chiều cao chạm 44px và khung nút vẫn còn
 *   trên giấy nên mỗi dòng bảng người dùng cao gấp đôi cỡ chữ in.
 * - In ấn: liên kết mở thẻ mới duy nhất trong src là cổng đăng
 *   nhập chung (LoginForm); bản in chỉ còn chữ "Mở trang đăng
 *   nhập chung", địa chỉ đích bị mất hẳn.
 * - In ấn: summary trong main (DonXinClient, cây chọn người dùng)
 *   và dòng không chọn được min-h-[36px] của cây vẫn giữ chiều
 *   cao chạm trên giấy; trạng thái dùng chung ui-web bỏ min-h
 *   160px vòng 24 nhưng đệm py-8 quanh nhãn ngắn vẫn còn.
 * - Prefers-contrast: mục đang chọn trong danh mục thả xuống của
 *   Shell chỉ khác mục thường ở nền xám nhạt + chữ xanh đậm,
 *   trong khi aria-pressed vòng 23 và aria-expanded vòng 24 đã
 *   có dấu hiệu riêng ở chế độ này; aria-current là trạng thái
 *   còn lại chưa có dấu hiệu tương phản (forced-colors đã có
 *   Highlight từ vòng 2/3).
 * - Chế độ thường và forced-colors: ô kiểm vai trò bị khóa bằng
 *   aria-disabled (UserDetailClient) không có class opacity như
 *   nút khóa, dấu tích vẫn xanh mẫu 3 ở thường và Highlight ở
 *   forced-colors nên trông hệt ô bấm được.
 * - Chế độ thường: nút dữ liệu gạch chân đang chọn (BllxTree, mã
 *   cấu hình SysConfigClient) và nút Xem trong ô bảng
 *   (ManageBrowse) class không đổi theo aria-pressed nên trông
 *   hệt nút chưa chọn; bản in vòng 25 đã đậm chữ các nút này,
 *   màn hình thường chưa theo (nút lọc viên và nút Chọn hồ sơ
 *   đã đổi nền/chữ theo trạng thái nên không đụng).
 */
const css = readFileSync(resolve(__dirname, '../../src/app/globals.css'), 'utf8');
/* Bỏ chú thích để các khẳng định chỉ xét mã thật. */
const code = css.replace(/\/\*[\s\S]*?\*\//g, '');
const shell = readFileSync(resolve(__dirname, '../../src/components/Shell.tsx'), 'utf8');
const loginForm = readFileSync(
  resolve(__dirname, '../../src/components/LoginForm.tsx'),
  'utf8',
);
const users = readFileSync(
  resolve(__dirname, '../../src/app/nguoi-dung/UsersClient.tsx'),
  'utf8',
);
const userDetail = readFileSync(
  resolve(__dirname, '../../src/app/nguoi-dung/[account]/UserDetailClient.tsx'),
  'utf8',
);
const selector = readFileSync(
  resolve(__dirname, '../../src/app/nguoi-dung/chon/UserSelectorClient.tsx'),
  'utf8',
);
const donXin = readFileSync(resolve(__dirname, '../../src/components/DonXinClient.tsx'), 'utf8');
const bllxTree = readFileSync(resolve(__dirname, '../../src/components/BllxTree.tsx'), 'utf8');
const manageBrowse = readFileSync(
  resolve(__dirname, '../../src/components/ManageBrowse.tsx'),
  'utf8',
);
const appStates = readFileSync(
  resolve(__dirname, '../../../../packages/ui-web/src/AppStates.tsx'),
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

describe('mrqc vòng 27 S5 — in liên kết/địa chỉ SSO/chiều cao chạm, aria-current contrast, ô kiểm khóa, nút chọn đậm chữ', () => {
  it('không màu mới ngoài bảng mẫu 3, không gradient, không chữ CJK, ngoặc và chú thích cân', () => {
    const hexes = [...code.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) expect(MAU3_HEX.has(hex), `màu ngoài mẫu 3: ${hex}`).toBe(true);
    expect(code).not.toMatch(/linear-gradient|radial-gradient|conic-gradient/);
    expect(code).not.toMatch(/\b(?:rgb|rgba|hsl|hsla)\s*\(/);
    expect(css).not.toMatch(/[㐀-鿿豈-﫿]/);
    expect(code.split('{').length).toBe(code.split('}').length);
    expect(css.split('/*').length).toBe(css.split('*/').length);
  });

  it('tiền đề thật trong src và ui-web: liên kết min-h-44 có viền, SSO target blank, summary/span 44px (vòng 29 S2), py-8 trạng thái, aria-current/pressed/disabled', () => {
    expect(users).toContain(
      'className="inline-flex min-h-[44px] max-w-full items-center font-mono text-sm font-medium text-[#003087] underline [overflow-wrap:anywhere] hover:text-[#00215C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]"',
    );
    expect(loginForm).toContain('href={`${SSO_URL}/Login/Index`}');
    expect(loginForm).toContain('target="_blank"');
    expect(loginForm).toContain(
      'className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]"',
    );
    expect(donXin).toContain(
      '<summary ref={itemDetailsSummaryRef} className="min-h-[44px] cursor-pointer font-semibold text-[#003087]',
    );
    expect(selector).toContain(
      '<summary className="flex min-h-[44px] cursor-pointer items-center gap-2 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]">',
    );
    expect(selector).toContain(
      '<span className="flex min-h-[44px] min-w-0 items-center gap-2 break-words [overflow-wrap:anywhere]">',
    );
    expect(appStates).toContain('min-h-[160px] flex-col items-center justify-center gap-2 py-8');
    expect(shell).toContain("? 'bg-slate-100 font-bold text-[#003087]'");
    expect(shell).toContain('aria-current={active ? \'page\' : undefined}');
    expect(userDetail).toContain('aria-disabled={saving || confirming || undefined}');
    expect(userDetail).toContain('className="h-5 w-5 shrink-0 accent-[#003087]"');
    expect(bllxTree).toContain('aria-pressed={selectedType === node.type}');
    expect(manageBrowse).toContain('aria-pressed={selected === row}');
  });

  it('in ấn: liên kết trong main bỏ chiều cao chạm, viền và đệm nút, in như chữ thường', () => {
    const print = mediaBlock('@media print {');
    expect(print).toMatch(
      /a,\s*\n\s*main a\[class\]\s*\{[^}]*color: inherit;[^}]*text-decoration: none;[^}]*background-color: transparent;[^}]*min-height: 0;[^}]*border: none;[^}]*padding: 0;/,
    );
  });

  it('in ấn: liên kết mở thẻ mới hiện địa chỉ đích sau chữ, liên kết nội bộ giữ nguyên', () => {
    const print = mediaBlock('@media print {');
    expect(print).toMatch(
      /main a\[target='_blank'\]::after\s*\{[^}]*content: ' \(' attr\(href\) '\)';[^}]*overflow-wrap: anywhere;/,
    );
  });

  it('in ấn: summary, dòng cây 36px và đệm trạng thái dùng chung bỏ chiều cao/đệm chạm trên giấy', () => {
    const print = mediaBlock('@media print {');
    /* Quy tắc summary vòng 23/26 giữ nguyên, bản [class] mới thắng min-h-[44px]. */
    expect(print).toMatch(/main summary\s*\{[^}]*list-style: none;[^}]*text-decoration: none;/);
    expect(print).toMatch(/main summary\[class\]\s*\{[^}]*min-height: 0;/);
    expect(print).toMatch(/span\.min-h-\\\[36px\\\]\s*\{[^}]*min-height: 0;/);
    expect(print).toMatch(
      /\.min-h-\\\[160px\\\]\s*\{[^}]*min-height: 0 !important;[^}]*padding-top: 0;[^}]*padding-bottom: 0;/,
    );
  });

  it('prefers-contrast: mục aria-current trong danh mục thả xuống gạch chân dày, forced-colors vẫn Highlight', () => {
    const contrast = mediaBlock('@media (prefers-contrast: more) {');
    expect(contrast).toMatch(
      /nav li > ul a\[aria-current='page'\]\s*\{[^}]*text-decoration: underline;[^}]*text-decoration-thickness: 2px;[^}]*text-underline-offset: 2px;/,
    );
    const forced = mediaBlock('@media (forced-colors: active) {');
    expect(forced).toMatch(/\[aria-current\]:not\(\[aria-current='false'\]\)/);
    expect(forced).toMatch(/background: Highlight;/);
    /* Dấu hiệu aria-pressed/aria-expanded vòng 23/24 giữ nguyên. */
    expect(contrast).toMatch(
      /\[aria-pressed='true'\]\s*\{[^}]*background-color: var\(--his-mau3-blue\);/,
    );
    expect(contrast).toMatch(
      /\[aria-expanded='true'\]\s*\{[^}]*border-bottom: 3px solid var\(--his-mau3-blue\);/,
    );
  });

  it('ô kiểm aria-disabled: dấu tích về chữ phụ ở thường, GrayText ở forced-colors, focus giữ nguyên', () => {
    expect(code).toMatch(
      /input\[type='checkbox'\]\[aria-disabled='true'\]\s*\{[^}]*accent-color: var\(--his-mau3-muted\);/,
    );
    const forced = mediaBlock('@media (forced-colors: active) {');
    expect(forced).toMatch(
      /input\[type='checkbox'\]\[aria-disabled='true'\]\s*\{[^}]*accent-color: GrayText;/,
    );
    /* Ô kiểm bấm được vẫn xanh mẫu 3 ở thường, Highlight ở forced-colors. */
    expect(code).toMatch(
      /input\[type='checkbox'\],\s*\ninput\[type='radio'\],\s*\nprogress\s*\{[^}]*accent-color: var\(--his-mau3-blue\);/,
    );
    expect(forced).toMatch(
      /input\[type='checkbox'\],\s*\n\s*input\[type='radio'\],\s*\n\s*progress\s*\{[^}]*accent-color: Highlight;/,
    );
  });

  it('chế độ thường: nút gạch chân và nút trong ô bảng đang chọn đậm chữ như bản in vòng 25', () => {
    expect(code).toMatch(
      /button\.underline\[aria-pressed='true'\],\s*\nmain td button\[aria-pressed='true'\]\s*\{[^}]*font-weight: 700;/,
    );
    /* Bản in và nền chọn contrast vòng 23/25 giữ nguyên. */
    const print = mediaBlock('@media print {');
    expect(print).toMatch(
      /main button\.underline\[aria-pressed='true'\]\s*\{[^}]*font-weight: 700;/,
    );
    expect(print).toMatch(/main td button\[aria-pressed='true'\]\s*\{[^}]*font-weight: 700;/);
  });

  it('guard các vòng S5 trước giữ nguyên: focus 3px, hover slate-50, thanh tỉ lệ contrast, autofill forced, kết quả readonly in', () => {
    expect(code).toMatch(
      /:focus-visible:focus-visible\s*\{[^}]*outline:\s*3px solid var\(--his-mau3-blue\);/,
    );
    expect(code).toMatch(
      /\.hover\\:bg-slate-50:hover\s*\{[^}]*background-color: var\(--his-mau3-bg\);/,
    );
    const contrast = mediaBlock('@media (prefers-contrast: more) {');
    expect(contrast).toMatch(
      /div\.h-2\s*\{[^}]*outline: 1px solid var\(--his-mau3-control-border\);/,
    );
    const forced = mediaBlock('@media (forced-colors: active) {');
    expect(forced).toMatch(
      /input:-webkit-autofill\s*\{[^}]*-webkit-text-fill-color: FieldText;/,
    );
    const print = mediaBlock('@media print {');
    expect(print).toMatch(/textarea\[readonly\]\s*\{[^}]*display: block !important;/);
    expect(print).toMatch(/main button\.underline\s*\{[^}]*display: inline !important;/);
  });
});
