import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 73 S5 web-mrqc — nút/liên kết có khung viền dày 2px ở
 * prefers-contrast như ô nhập:
 * - Vòng 4/17 đã cho ô nhập/select/textarea viền 2px khi người
 *   dùng xin tương phản cao hơn, hộp role cũng viền 2px vòng 5,
 *   nhưng nút/liên kết mang class border thật trong src — nút
 *   phân trang UsersClient/SsoAdminGrids (ghostCls) và AppButton
 *   secondary của ManageBrowse, liên kết Trước/Sau phân trang
 *   trang chủ, nút lọc viên, nút thử lại/xóa, nút mở/thu cây
 *   BllxTree — vẫn chỉ viền 1px của utility border, dù viền đó
 *   là ranh giới duy nhất của điều khiển nền trắng/trong suốt
 *   trên nền trắng/xám mẫu 3 và token viền đã đậm mức chữ chính
 *   ở đầu khối. Nút chính nền xanh không mang class border nên
 *   không bị đụng, nút menu Shell chỉ mang border-b-2 nên cũng
 *   không khớp selector token border.
 * - Selector ghép type + class (0,1,1) thắng utility border
 *   (0,1,0) như bản [class] của ô nhập vòng 17, không thêm màu
 *   mới: màu viền vẫn theo token/class sẵn có. Forced-colors
 *   một mình giữ viền 1px màu hệ thống như ô nhập ở chế độ đó,
 *   bật kèm prefers-contrast thì bề dày 2px này vẫn áp. Bản in
 *   ẩn nút và trả liên kết về chữ thường không khung nên không
 *   cần bản in riêng, máy chỉ chạm không bị đụng.
 */
const css = readFileSync(resolve(__dirname, '../../src/app/globals.css'), 'utf8');
/* Bỏ chú thích để các khẳng định chỉ xét mã thật. */
const code = css.replace(/\/\*[\s\S]*?\*\//g, '');
const users = readFileSync(
  resolve(__dirname, '../../src/app/nguoi-dung/UsersClient.tsx'),
  'utf8',
);
const home = readFileSync(resolve(__dirname, '../../src/app/page.tsx'), 'utf8');
const ssoGrids = readFileSync(
  resolve(__dirname, '../../src/components/SsoAdminGrids.tsx'),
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

const print = mediaBlock('@media print {');
const forced = mediaBlock('@media (forced-colors: active) {');
const contrast = mediaBlock('@media (prefers-contrast: more) {');

const RULE = '  button.border,\n  a.border {\n    border-width: 2px;\n  }';

describe('mrqc vòng 73 S5 — nút/liên kết có khung viền 2px ở prefers-contrast', () => {
  it('không màu mới ngoài bảng mẫu 3, không gradient, không chữ CJK, ngoặc và chú thích cân', () => {
    const hexes = [...code.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) expect(MAU3_HEX.has(hex), `màu ngoài mẫu 3: ${hex}`).toBe(true);
    expect(code).not.toMatch(/linear-gradient|radial-gradient|conic-gradient/);
    expect(code).not.toMatch(/\b(?:rgb|rgba|hsl|hsla)\s*\(/);
    expect(css).not.toMatch(/[㐀-鿿豈-﫿]/);
    expect(code.split('{').length).toBe(code.split('}').length);
    expect(css.split('/*').length).toBe(css.split('*/').length);
    expect(code).toContain('--his-mau3-blue: #003087;');
    /* Không neo theo thuộc tính popup đã bị gỡ khỏi nút nhóm menu. */
    expect(code).not.toContain('aria-haspopup');
  });

  it('tiền đề thật: nút/liên kết phân trang mang class border, ô nhập đã viền 2px ở khối này', () => {
    /* Nút Trang trước/sau UsersClient và ghostCls SsoAdminGrids
       đều là điều khiển có khung border border-slate-300. */
    expect(users).toContain('aria-label="Phân trang danh sách người dùng"');
    /* Bốn nút cùng họ class trong UsersClient, gồm cặp Trang
       trước/sau của thanh phân trang. */
    expect(users.match(/rounded-md border border-slate-300 px-3 text-sm font-medium text-slate-800 hover:bg-slate-100/g)).toHaveLength(4);
    expect(ssoGrids).toContain("aria-label={`Phân trang ${gridLabel}`}");
    expect(ssoGrids).toContain('rounded-md border border-slate-300 bg-white px-3 py-2');
    /* Liên kết Trước/Sau phân trang trang chủ cũng có khung. */
    expect(home).toContain('aria-label="Phân trang cách dùng thuốc"');
    expect(home.match(/rounded-md border border-slate-300 px-3 hover:bg-slate-100/g)).toHaveLength(2);
    /* Ô nhập đã được viền 2px trong cùng khối từ vòng 17. */
    expect(contrast).toContain(
      "input[class]:not([aria-invalid='true']),\n  select[class]:not([aria-invalid='true']),\n  textarea[class]:not([aria-invalid='true']) {\n    border-width: 2px;\n  }",
    );
  });

  it('viền 2px chỉ trong khối prefers-contrast, một quy tắc duy nhất', () => {
    expect(contrast).toContain(RULE);
    expect(code.split(RULE).length - 1).toBe(1);
    /* Đứng ngay sau quy tắc viền ô nhập vòng 17 trong cùng khối,
       trước gạch chân liên kết/summary. */
    expect(contrast.indexOf(RULE)).toBeGreaterThan(
      contrast.indexOf("textarea[class]:not([aria-invalid='true'])"),
    );
    expect(contrast.indexOf(RULE)).toBeLessThan(contrast.indexOf('  main a,\n  summary {'));
    /* Selector token border không khớp nút menu border-b-2 và
       không khai màu nên không thêm màu ngoài mẫu 3. */
    expect(RULE).not.toContain('border-b-2');
    expect(RULE).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });

  it('forced-colors và bản in không cần bản riêng', () => {
    /* Forced-colors một mình giữ viền 1px màu hệ thống như ô
       nhập; bật kèm prefers-contrast thì quy tắc trên vẫn áp vì
       khối tương phản không bị khối forced-colors ghi đè bề dày. */
    expect(forced).not.toContain('button.border');
    expect(forced).toContain('border-color: ButtonText;');
    /* Bản in ẩn nút, liên kết trong main bỏ khung, nút/liên kết
       phân trang ẩn riêng trong nav phân trang vòng 29. */
    expect(print).not.toContain('button.border');
    expect(print).toContain("main nav[aria-label^='Phân trang'] button,");
    expect(print).toContain('    border: none;');
  });
});
