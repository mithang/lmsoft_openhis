import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * dot-3391 slice 4/6 vòng 8 web-base-web PREMIUM OCEAN bảng/form
 * (senior tự approve, workflow 6 bước). Trước đây bảng thường ngoài
 * .his-crud-table chưa có zebra/hover/focus-within, ô nhập legacy
 * ngoài CRUD còn viền slate nhạt, nút gửi biểu mẫu chưa đồng nhất
 * ocean, ô rỗng gộp cột và cảnh báo role alert/status chưa có nhấn
 * thị giác, khối CRUD trang cơ sở trôi trên nền trang và khối hướng
 * dẫn /co-so còn mã màu cứng. Khóa: token ocean cho đầu bảng/hover/
 * viền-focus ô nhập/nút chính, loại trừ aria-invalid và nút đỏ để
 * trạng thái lỗi/nguy hiểm giữ nguyên, trạng thái rỗng/lỗi tiếng
 * Việt có dấu, /co-so premium chỉ trình bày — dữ liệu thật, logic,
 * route, component dùng chung giữ nguyên.
 */
const read = (path: string) => readFileSync(path, 'utf8');
const css = read('src/app/globals.css');
// Chỉ khối dot-3391 (tới khối dot-3396 kế tiếp); các lớp mẫu 3
// vòng 35–37 phía sau có selector legacy slate/teal riêng, không
// thuộc guard này (vòng 38 S4).
const block = css.slice(css.indexOf('dot-3391'), css.indexOf('dot-3396'));
// Vòng 41 S2: vòng 40 S3b hợp nhất mọi khối :root về khối duy nhất
// đầu tệp, nên định nghĩa token đọc ở :root hợp nhất, khối dot-3391
// chỉ còn selector dùng token. Đầu bảng hiệu lực cuối là lớp mẫu 3
// cuối tệp (xám nhạt chữ tối), không còn xanh biển chữ trắng của
// lớp ocean lịch sử; nút chính/tiêu điểm vẫn xanh #003087 chữ trắng.
const rootStart = css.indexOf(':root {');
const root = css.slice(rootStart, css.indexOf('\n}\n', rootStart));
const finalTable = css.slice(css.indexOf('Bảng: nền trắng, đầu bảng xám nhạt'));
const coSo = read('src/app/co-so/page.tsx');
const coSoChiTiet = read('src/app/co-so/chi-tiet/page.tsx');
const coSoUngDung = read('src/app/co-so/ung-dung/page.tsx');
const coSoPages = [coSo, coSoChiTiet, coSoUngDung];

describe('dot-3391 token bảng mẫu 3', () => {
  it('token đầu bảng/hover/focus/zebra ở :root hợp nhất, đầu bảng xám mẫu 3 chữ tối', () => {
    expect(root).toContain('--his-mau3-header-grey: #e8edee;');
    expect(root).toContain('--his-mau3-bg: #f0f4f5;');
    expect(root).toContain('--his-mau3-surface: #ffffff;');
    expect(root).toContain('--his-table-header-bg: var(--his-mau3-header-grey);');
    expect(root).toContain('--his-table-row-hover: var(--his-mau3-bg);');
    expect(root).toContain('--his-table-row-focus: var(--his-mau3-header-grey);');
    expect(root).toContain('--his-table-row-zebra: var(--his-mau3-surface);');
    expect(block).toContain('main thead:not(.bg-amber-100) th');
    expect(block).toContain('background: var(--his-table-header-bg);');
    // Lớp mẫu 3 cuối tệp đứng sau khối lịch sử nên quyết định màu
    // hiệu lực: nền xám nhạt, chữ tối đạt tương phản, không trắng
    // trên xám nhạt.
    expect(css.indexOf('Bảng: nền trắng, đầu bảng xám nhạt')).toBeGreaterThan(
      css.indexOf('dot-3391'),
    );
    expect(finalTable).toContain('main thead:not(.bg-amber-100) th,');
    expect(finalTable).toContain('.his-crud-table thead th {');
    expect(finalTable).toContain('background-color: #e8edee;');
    expect(finalTable).toContain('color: #212b32;');
  });

  it('hàng zebra, hover xám nhạt, dòng chứa tiêu điểm bàn phím nổi rõ', () => {
    expect(block).toContain(':where(main tbody tr:nth-child(even))');
    expect(block).toContain('background-color: var(--his-table-row-zebra);');
    expect(block).toContain(':where(main tbody tr:hover)');
    expect(block).toContain('background-color: var(--his-table-row-hover);');
    expect(block).toContain(':where(main tbody tr:focus-within) td');
    expect(block).toContain('background-color: var(--his-table-row-focus);');
  });
});

describe('dot-3391 form và nút chính ocean', () => {
  it('ô nhập viền điều khiển mẫu 3, focus xanh biển chính, trừ ô lỗi', () => {
    expect(root).toContain('--his-mau3-control-border: #768692;');
    expect(root).toContain('--his-mau3-blue: #003087;');
    expect(root).toContain('--his-control-border: var(--his-mau3-control-border);');
    expect(root).toContain('--his-input-border: var(--his-mau3-control-border);');
    expect(root).toContain('--his-input-border-focus: var(--his-mau3-blue);');
    expect(block).toContain("[class*='border']:not([class*='border-red'])");
    expect(block).toContain(":not([class*='border-amber']):not([class*='border-white'])");
    expect(block).toContain('border-color: var(--his-input-border);');
    expect(block).toContain(":not([aria-invalid='true']):focus");
    expect(block).toContain('border-color: var(--his-input-border-focus);');
  });

  it('placeholder AA, accent ô tích/radio, ô tắt đọc được', () => {
    expect(block).toContain('main :where(input, textarea)::placeholder');
    expect(block).toContain('color: var(--his-ocean-text-muted);');
    expect(block).toContain("input[type='checkbox'], input[type='radio'], input[type='range']");
    expect(block).toContain('accent-color: var(--his-ocean-primary);');
    expect(block).toContain(':where(main input:disabled, main select:disabled, main textarea:disabled)');
    expect(block).toContain('cursor: not-allowed;');
  });

  it('nút gửi biểu mẫu là nút chính xanh biển chữ trắng, nút đỏ nguy hiểm bị loại trừ', () => {
    expect(root).toContain('--his-mau3-blue: #003087;');
    expect(root).toContain('--his-btn-primary-bg: var(--his-mau3-blue);');
    expect(root).toContain('--his-btn-primary-bg-hover: var(--his-mau3-blue);');
    expect(block).toContain(
      "main :where(button, input)[type='submit']:not([class*='bg-red']):not([class*='border-red']):not([class*='text-red'])",
    );
    expect(block).toContain('background: var(--his-btn-primary-bg);');
    expect(block).toContain('background: var(--his-btn-primary-bg-hover);');
    const submitRule = block.slice(
      block.indexOf("main :where(button, input)[type='submit']:not"),
      block.indexOf("main :where(button, input)[type='submit']:disabled"),
    );
    expect(submitRule).toContain('background: var(--his-btn-primary-bg);');
    expect(submitRule).toContain('color: #ffffff;');
  });
});

describe('dot-3391 trạng thái rỗng/lỗi', () => {
  it('ô rỗng gộp cột thoáng nền tint, cảnh báo có vạch nhấn theo màu chữ', () => {
    expect(block).toContain('main td[colspan]');
    expect(block).toContain('background: var(--his-empty-bg);');
    expect(block).toContain("main [role='alert'],");
    expect(block).toContain("main :where(p, div)[role='status']");
    expect(block).toContain('border-left: 4px solid currentColor;');
    expect(block).toContain('overflow-wrap: anywhere;');
  });

  it('reduced-motion, forced-colors và in ấn trả nền trắng chữ đen', () => {
    expect(block).toContain('@media (prefers-reduced-motion: reduce)');
    expect(block).toContain('@media (forced-colors: active)');
    expect(block).toContain('background: ButtonFace;');
    expect(block).toContain('@media print');
    expect(block).toContain('color: #000;');
  });
});

describe('dot-3391 /co-so mẫu 3 giữ nguyên dữ liệu thật/logic (cập nhật vòng 38 S4)', () => {
  it('ba trang cơ sở đầu trắng #003087 full màn hình, thẻ CRUD trong khung', () => {
    for (const page of coSoPages) {
      expect(page).toContain('className="min-w-0 w-full max-w-none space-y-5"');
      expect(page).toContain('border-t-4 border-t-[#003087] bg-white');
      expect(page).not.toContain('gradient');
      expect(page).not.toContain('#073B5C');
      expect(page).not.toContain('#0A4D73');
      expect(page).toContain('requireOperator()');
      expect(page).toContain('aria-labelledby="co-so');
    }
    expect(block).toContain('.his-coso-page .his-crud');
    expect(block).toContain('border-radius: var(--his-radius-lg);');
    expect(block).toContain('.his-coso-guidance summary::-webkit-details-marker');
  });

  it('hướng dẫn /co-so trắng viền xám mẫu 3, phân biệt rỗng/lọc/lỗi có dấu', () => {
    expect(coSo).toContain('group min-w-0 w-full max-w-none overflow-hidden rounded-sm border border-[#D0D7DE] bg-white shadow-none');
    expect(coSo).toContain('data-testid="co-so-load-guidance"');
    expect(coSo).toContain('bg-[#003087]');
    expect(coSo).toContain('“Chưa có dữ liệu”');
    expect(coSo).toContain('“Không tìm thấy bản ghi phù hợp”');
    expect(coSo).toContain('“Không tải được danh sách”');
    expect(coSo).toContain('bấm “Tải lại danh sách”');
    expect(coSo).toContain('IDENTITY_SIG_INVALID');
    expect(coSo).toContain('data-testid="co-so-load-guidance"');
  });

  it('action/API gốc giữ nguyên từng trang, không nút ghi giả ở lưới cấp cao nhất', () => {
    expect(coSo).toContain('<TopOrgsClient />');
    expect(coSo).toContain("listAction: 'Organize_GetTreeGridJson'");
    expect(coSo).toContain("submitAction: 'Organize_SubmitForm'");
    expect(coSo).toContain("deleteAction: 'Organize_DeleteForm'");
    expect(coSoChiTiet).toContain("listAction: 'Organize_GetTreeGridJson'");
    expect(coSoChiTiet).toContain("submitAction: 'Organize_SubmitForm'");
    expect(coSoUngDung).toContain("listAction: 'Application_GetGridJson'");
    expect(coSoUngDung).toContain("action: 'Application_AuthAllOrganize'");
    expect(coSoUngDung).toContain("action: 'Application_AuthCancelAllOrganize'");
  });
});

describe('dot-3391 toàn vẹn CSS', () => {
  it('cân bằng ngoặc, comment đóng đúng, không dấu vết xung đột', () => {
    expect(css.split('{').length).toBe(css.split('}').length);
    expect(css.split('/*').length).toBe(css.split('*/').length);
    expect(css).not.toContain('<<<<<<<');
    expect(css).not.toContain('=======');
    expect(css).not.toContain('>>>>>>>');
  });

  it('khối dot-3391 chỉ xanh biển/trắng, không teal/slate làm màu chủ đạo', () => {
    // dot-3417: quét rule thật, bỏ comment (comment lớp sau nhắc 'không teal').
    expect(block.replace(/\/\*[\s\S]*?\*\//g, '')).not.toMatch(/teal|slate/);
    expect(block).toContain('xanh biển');
    expect(block).toContain('Chưa có dữ liệu');
  });
});
