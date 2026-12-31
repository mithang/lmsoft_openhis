import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 80 slice S3 web-base-web — trả tiêu điểm tiền kiểm
 * visibility/inert/aria-hidden lùi về main cho các đường còn
 * sót sau vòng 76/77, và nhấn trạng thái tích ở nhãn cơ sở
 * AppOrgAuthClient.
 *
 * Quy trình 6 bước: Planning (rà mọi .focus() trong 13 file
 * phạm vi; placeholder/GrayText/Highlight/đích chạm đã phủ ở
 * vòng 58–79, còn sót: 4 effect tiêu điểm chờ của
 * BaseCrudClient — cây loại/cha/mã/panel liên hệ — focus
 * thẳng không tiền kiểm, 2 nhánh cuối về vùng bảng của
 * Hủy panel/Xóa lọc, nút Xóa từ khóa tự gỡ ở
 * ClientsDataPanel/DiagnoseLookup/ChargeFeeBrowse/
 * AppOrgAuthClient focus thẳng về ô tìm, nhãn ô tích cơ sở
 * AppOrgAuthClient thiếu min-w 44px và không nhấn dòng đã
 * tích như BaseCrudClient/BaseDot160Tools) → Review (đối
 * chiếu mẫu tiền kiểm vòng 76/77 và guard ghim dòng focus cũ
 * round26/64/68 — giữ nguyên dòng bị ghim, tiền kiểm đứng
 * trước dạng guard/else-if) → Development (test đỏ trước) →
 * Testing (targeted + hồi quy a11y + tsc nếu RAM đủ) →
 * Review (diff chỉ file phạm vi + test, không Shell/globals)
 * → Publishing (1 commit branch slice, không merge/push).
 *
 * Lỗi thật: biểu mẫu/panel có thể đóng trong lúc tải cây/
 * danh sách cha/mã/panel, ô tìm có thể nằm trong cây ẩn/
 * inert/aria-hidden khi nút Xóa từ khóa tự gỡ — focus()
 * lặng lẽ thất bại (ẩn/inert) hoặc đưa tiêu điểm vào cây
 * aria-hidden, tiêu điểm rơi về đầu trang. Tiền kiểm đích,
 * không dùng được thì lùi vùng bảng rồi main tabIndex -1.
 * Nhãn cơ sở đã tích chỉ khác ô tích nhỏ, quét danh sách dài
 * không thấy dòng đã chọn; thêm nền/chữ đậm và viền
 * Highlight ở forced-colors như hai nơi anh em.
 *
 * Guard quét tĩnh, không thay kiểm chứng trình đọc màn hình
 * thật (BLOCKED trong VM: không có NVDA/VoiceOver/Orca) hay
 * web-checker live.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const count = (src: string, needle: string) => src.split(needle).length - 1;

const crud = read('src/components/BaseCrudClient.tsx');
const clients = read('src/components/ClientsDataPanel.tsx');
const diagnose = read('src/components/DiagnoseLookup.tsx');
const charge = read('src/components/ChargeFeeBrowse.tsx');
const auth = read('src/components/AppOrgAuthClient.tsx');

describe('vòng 80 S3 — tiêu điểm chờ BaseCrudClient tiền kiểm rồi lùi main', () => {
  it('cây loại: đích lỗi/chọn loại/rỗng ẩn-inert-aria-hidden thì về vùng bảng/main', () => {
    expect(crud).toContain('const treeTarget =');
    expect(crud).toContain('if (!isFocusableTarget(treeTarget)) {');
    // Dòng focus bị guard vòng 26 ghim giữ nguyên.
    expect(crud).toContain("if (treeState === 'error') treeRetryRef.current?.focus();");
    expect(crud).toContain('else if (treeOptions.length > 0) typeSelectRef.current?.focus();');
    expect(crud).toContain('else treeEmptyRef.current?.focus();');
  });

  it('cha/mã: nút thử lại ẩn thì main, trường đích ẩn thì nút Thêm/vùng bảng', () => {
    expect(crud).toContain(
      "if (parentState === 'error' && !isFocusableTarget(parentRetryRef.current)) {",
    );
    expect(crud).toContain(
      "if (states.includes('error') && !isFocusableTarget(codeRetryRef.current)) {",
    );
    expect(count(crud, 'if (fieldEl && !isFocusableTarget(fieldEl)) focusAddOrTable();')).toBe(2);
    expect(count(crud, 'else if (fieldEl) fieldEl.focus();')).toBe(2);
    expect(crud).toContain("if (parentState === 'error') { parentRetryRef.current?.focus(); return; }");
    expect(crud).toContain("if (states.includes('error')) { codeRetryRef.current?.focus(); return; }");
  });

  it('panel liên hệ: đích thử lại/tiêu đề ẩn thì về vùng bảng/main', () => {
    expect(crud).toContain(
      "const checkTarget = checkState === 'error' ? checkRetryRef.current : checkHeadingRef.current;",
    );
    expect(crud).toContain('if (!isFocusableTarget(checkTarget)) {');
    expect(crud).toContain("if (checkState === 'error') checkRetryRef.current?.focus();");
    expect(crud).toContain('else checkHeadingRef.current?.focus();');
  });

  it('nhánh cuối về vùng bảng (Hủy panel/Xóa lọc) vùng bảng ẩn thì main', () => {
    // Hủy panel: nút mở đã rời DOM và vùng bảng không nhận được.
    expect(crud).toContain(
      'else if (!isFocusableTarget(tableRegionRef.current)) focusFirst([mainTarget()]);',
    );
    // Xóa lọc: không có ô từ khóa và vùng bảng không nhận được.
    expect(crud).toContain(
      'if (!keywordInputRef.current && !isFocusableTarget(tableRegionRef.current)) {',
    );
    expect(crud).toContain('else tableRegionRef.current?.focus();');
  });
});

describe('vòng 80 S3 — Xóa từ khóa trả tiêu điểm tiền kiểm lùi main', () => {
  const guardNeedles = [
    'searchInput.getClientRects().length === 0',
    "getComputedStyle(searchInput).visibility === 'hidden'",
    "getComputedStyle(searchInput).visibility === 'collapse'",
    `searchInput.closest('[inert],[aria-hidden="true"]')`,
    `document.querySelector<HTMLElement>('main[tabindex="-1"]')?.focus();`,
  ];

  it('ClientsDataPanel/DiagnoseLookup/ChargeFeeBrowse cùng mẫu tiền kiểm', () => {
    for (const src of [clients, diagnose, charge]) {
      expect(src).toContain('const searchInput = searchInputRef.current;');
      for (const needle of guardNeedles) expect(src).toContain(needle);
      // Dòng focus bị guard cũ ghim giữ nguyên ở nhánh else.
      expect(src).toContain('else searchInputRef.current?.focus();');
    }
  });

  it('AppOrgAuthClient ô tìm cơ sở cùng mẫu, dòng ghim cũ giữ nguyên', () => {
    expect(auth).toContain('const searchInput = document.getElementById(searchId);');
    for (const needle of guardNeedles) expect(auth).toContain(needle);
    expect(auth).toContain('else document.getElementById(searchId)?.focus();');
  });
});

describe('vòng 80 S3 — nhãn cơ sở AppOrgAuthClient nhấn trạng thái tích', () => {
  it('min-w 44px + nền/chữ đậm khi tích + Highlight forced-colors', () => {
    expect(auth).toContain(
      'min-w-[44px] has-[:checked]:bg-[#f0f4f5] has-[:checked]:font-semibold has-[:checked]:forced-colors:outline-2 has-[:checked]:forced-colors:outline has-[:checked]:forced-colors:-outline-offset-2 has-[:checked]:forced-colors:outline-[Highlight]',
    );
    // Tiền tố lớp bị guard vòng 22/49 ghim giữ nguyên.
    expect(auth).toContain(
      "flex min-h-[44px] ${busy || staleAuth ? 'cursor-not-allowed' : 'cursor-pointer hover:bg-[#f0f4f5]'} items-center gap-3",
    );
    // Khóa busy/stale vẫn GrayText ở forced-colors.
    expect(auth).toContain("busy || staleAuth ? 'forced-colors:text-[GrayText]' : ''");
  });
});
