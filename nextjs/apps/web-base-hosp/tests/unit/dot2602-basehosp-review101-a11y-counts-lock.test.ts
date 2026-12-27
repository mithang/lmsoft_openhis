import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2602 (review101 X-21 a11y residual + X-36 counts, slice3):
 * audit lại toàn src/**.tsx trừ Shell.tsx (residual parent) tại base
 * 6037e2c72: th scope 0 thiếu, hộp lỗi/thành công/đang tải đã
 * alert/status, khung cuộn 43/43 region focusable, checkbox 23/23
 * 24px, text-*-300/400 = 0, htmlFor/aria-describedby/
 * aria-labelledby tĩnh 0 tham chiếu gãy, heading không nhảy cấp.
 * Phần a11y còn lại ngoài Shell chưa khóa:
 *  1. 24 dòng đếm/tổng/trang/đã chọn đổi sau tìm kiếm, phân trang,
 *     lọc hoặc chọn nhưng chưa phải live region — screen reader
 *     không được thông báo kết quả (WCAG 2.2 AA 4.1.3 Status
 *     Messages). Tiền lệ trong cùng portal: BaseCrudClient dòng
 *     "Tổng … bản ghi — trang …" đã aria-live="polite", hộp chọn
 *     người dùng/RoleUsersPanel dòng đã chọn đã role="status".
 *     Mẫu app tương tự: NHS/GOV.UK design system dùng live region
 *     polite cho số kết quả tìm kiếm, không đổi focus.
 *  2. Radio duy nhất của portal (CombinationClient lọc loại đối
 *     chiếu) chưa 24px như mọi checkbox (WCAG 2.5.8 Target Size
 *     Minimum; nhãn bọc min-h-40px đã đạt nhưng control nhỏ hơn
 *     hẳn họ checkbox 24px, senior chốt đồng nhất 24px).
 *  3. RoleClient nhãn "* Tên" + validateStep1 bắt buộc nhưng input
 *     chưa required/aria-required (WCAG 3.3.2 Labels or
 *     Instructions + 1.3.1; tiền lệ AntibioticTypeClient).
 *
 * Senior UI/UX tự approve (Planning → Review): chỉ thêm
 * aria-live="polite" vào đúng dòng đếm (dòng phân trang có nút thì
 * bọc riêng phần chữ trong span, không live-announce cả nút),
 * radio h-6 w-6 shrink-0, required/aria-required cho Tên vai trò.
 * Không đổi nhãn nhìn thấy, thứ tự, nghiệp vụ, flow hay dữ liệu;
 * không chạm Shell.tsx, page placeholder (slice1), base-bff
 * (slice2). Residual giữ nguyên: Shell aside region (parent),
 * tiêu đề từng trang (page.tsx, ngoài phạm vi slice này), live
 * desktop/mobile + screen reader thật thuộc web-checker — X-21
 * giữ PARTIAL, không tự promote.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

/** Thẻ mở JSX gần nhất phía trước vị trí `idx` (p/span). */
function openingTagBefore(src: string, idx: number): string {
  const start = Math.max(src.lastIndexOf('<p', idx), src.lastIndexOf('<span', idx));
  expect(start).toBeGreaterThanOrEqual(0);
  let depth = 0;
  for (let i = start; i < src.length; i += 1) {
    const ch = src[i];
    if (ch === '{') depth += 1;
    else if (ch === '}') depth -= 1;
    else if (ch === '>' && depth === 0) return src.slice(start, i + 1);
  }
  throw new Error('không đóng thẻ mở');
}

/** [file, needle duy nhất trong dòng đếm] — dòng phải là live region. */
const COUNT_LINES: Array<[string, string]> = [
  ['src/app/thanh-toan/co-so-bao-hiem-y-te/GzybCatalogueClient.tsx', 'pagedCountLabel(records'],
  ['src/app/to-chuc/nguoi-dung/UsersClient.tsx', 'data-testid="nguoi-dung-count"'],
  ['src/app/to-chuc/nguoi-dung/UsersClient.tsx', 'Trang {page} / {totalPages} — tổng {total} người dùng.'],
  ['src/app/to-chuc/nhan-vien/StaffClient.tsx', 'data-testid="nhan-vien-count"'],
  ['src/app/to-chuc/to-hop/CombinationClient.tsx', 'pagedCountLabel(sysTotal'],
  ['src/app/to-chuc/to-hop/CombinationClient.tsx', 'data-testid="combination-yb-count"'], // dot-2870 nhãn bền vững
  ['src/app/to-chuc/vai-tro/RoleClient.tsx', 'pagedCountLabel(total'],
  ['src/components/CatalogClient.tsx', 'data-testid={`${testId}-count`}'],
  ['src/components/CatalogClient.tsx', 'Trang {safePage} / {totalPages} — {filtered.length} dòng.'],
  ['src/components/ChargeItemSearch.tsx', 'data-testid="charge-item-search-count"'],
  ['src/components/DutyDoctors.tsx', 'data-testid="duty-doctors-count"'],
  ['src/components/MaterialSearch.tsx', 'data-testid="material-search-count"'],
  ['src/components/MedicineSearch.tsx', 'data-testid="medicine-search-count"'],
  ['src/components/OrgsClient.tsx', 'data-testid="orgs-count"'],
  ['src/components/SupplierSearch.tsx', 'data-testid="supplier-search-count"'],
  ['src/components/SystemAppsClient.tsx', 'data-testid="apps-count"'],
  ['src/components/DiagnoseLookup.tsx', 'data-testid="chan-doan-total"'],
  ['src/app/du-lieu-co-ban/thuoc/MedicineBhytClient.tsx', 'data-testid="medicine-bhyt-yb-count"'], // dot-2870
  ['src/app/du-lieu-co-ban/thuoc/MedicineBhytClient.tsx', 'data-testid="medicine-bhyt-xnh-count"'], // dot-2870
  ['src/app/du-lieu-co-ban/thuoc/MedicineBhytClient.tsx', 'data-testid="medicine-bhyt-name-count"'], // dot-2870
  // dot-2687 (review126 X-36): nhãn OrganizeLookup qua
  // organizeGridCountLabel 3 trạng thái (rỗng thật 1/1, không 1/0).
  ['src/app/to-chuc/OrganizeLookup.tsx', 'organizeGridCountLabel({'],
  ['src/app/to-chuc/nguoi-dung/UserSelectorTree.tsx', 'Đã chọn {summary.length} người dùng'],
  ['src/app/to-chuc/nguoi-dung/UserRelationsClient.tsx', 'Danh sách hiện {userList.length}/{records}'],
  ['src/app/to-chuc/nhan-vien/StaffRelationsClient.tsx', 'Danh sách hiện {staffList.length}/{records}'],
];

function tsxFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return tsxFiles(path);
    return name.endsWith('.tsx') && name !== 'Shell.tsx' ? [path] : [];
  });
}

describe('dot-2602 review101 a11y counts live region + radio 24px + required (X-21/X-36)', () => {
  it('guard đếm thật: 24 dòng đếm đích + tiền lệ BaseCrud/dialog đã live', () => {
    expect(COUNT_LINES).toHaveLength(24);
    expect(read('src/components/BaseCrudClient.tsx')).toContain(
      '<span aria-live="polite">\n          {pagedCountLabel(total',
    );
    expect(read('src/app/to-chuc/nguoi-dung/UserSelectorDialog.tsx')).toContain(
      'role="status">\n              Đã chọn {summary.length} người dùng',
    );
  });

  it('mọi dòng đếm/tổng/trang/đã chọn là live region polite/status', () => {
    const missing: string[] = [];
    for (const [rel, needle] of COUNT_LINES) {
      const src = read(rel);
      const idx = src.indexOf(needle);
      expect(idx, `${rel} thiếu needle ${needle}`).toBeGreaterThanOrEqual(0);
      const tag = openingTagBefore(src, idx);
      if (!tag.includes('aria-live="polite"') && !tag.includes('role="status"')) {
        missing.push(`${rel}: ${needle} -> ${tag.replace(/\s+/g, ' ')}`);
      }
    }
    expect(missing).toEqual([]);
  });

  it('radio duy nhất CombinationClient 44px h-11 w-11 (dot-2923 review163 X-21)', () => {
    const src = read('src/app/to-chuc/to-hop/CombinationClient.tsx');
    const radios = [...src.matchAll(/<input\s+type="radio"[^>]*>/gs)].map((m) => m[0]);
    expect(radios).toHaveLength(1);
    expect(radios[0]).toContain('className="h-11 w-11 shrink-0 accent-teal-700"');
  });

  it('RoleClient Tên bắt buộc có required + aria-required', () => {
    const src = read('src/app/to-chuc/vai-tro/RoleClient.tsx');
    const star = src.indexOf('<span className="text-red-700">*</span> Tên');
    expect(star).toBeGreaterThanOrEqual(0);
    const input = src.slice(star, src.indexOf('/>', star));
    expect(input).toContain('required');
    expect(input).toContain('aria-required="true"');
    expect(src).toContain("if (!values.Name.trim()) return 'Vui lòng nhập Tên';");
  });

  it('guard hồi quy ngoài Shell: th scope, checkbox 24px, contrast chữ nhạt', () => {
    let thNoScope = 0;
    let checkboxSmall = 0;
    let faintText = 0;
    for (const path of tsxFiles(join(appRoot, 'src'))) {
      const src = readFileSync(path, 'utf8');
      thNoScope += [...src.matchAll(/<th\b(?![^>]*\bscope=)[^>]*>/g)].length;
      for (const m of src.matchAll(/<input\b[^>]*?type="checkbox"[\s\S]*?\/>/g)) {
        if (!m[0].includes('h-6 w-6') && !m[0].includes('h-11 w-11')) checkboxSmall += 1;
      }
      faintText += [...src.matchAll(/text-(?:slate|gray|zinc|neutral|stone)-(?:300|400)\b/g)].length;
    }
    expect(thNoScope).toBe(0);
    expect(checkboxSmall).toBe(0);
    expect(faintText).toBe(0);
  });
});
