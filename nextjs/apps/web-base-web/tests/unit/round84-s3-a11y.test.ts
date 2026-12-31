import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 84 slice S3 web-base-web — tiền kiểm đích trả tiêu điểm
 * sau thử tải lại cho hai panel nằm trong tab ẩn của
 * DrugFormulationTabs (CatalogClient tab "Bảng dạng bào chế",
 * FormulationUsageLink tab "Liên hệ cách dùng").
 *
 * Quy trình 6 bước: Planning (rà mọi .focus() trong src/app +
 * src/components theo lớp khuyết forced-colors Highlight/
 * GrayText, trả tiêu điểm tiền kiểm, aria khớp chữ nhìn thấy
 * 2.5.3, đích chạm 44px; vòng 80–81 đã tiền kiểm cụm
 * components, vòng 82–83 viền Highlight đích chương trình,
 * 44px/GrayText/aria-label đã phủ rộng — còn sót hai effect
 * thử tải lại trong src/app focus thẳng không tiền kiểm, và
 * cả hai component đều sống trong tabpanel bị ẩn display:none
 * khi tab kia đang chọn, cả hai panel giữ mounted) → Review
 * (đối chiếu mẫu isFocusableTarget vòng 81 nhưng bổ sung
 * getClientRects rỗng: computed display của phần tử con trong
 * tổ tiên display:none vẫn là block nên chỉ kiểm display của
 * chính phần tử là chưa đủ; khác vòng 81 ở chỗ đích ẩn thì
 * KHÔNG lùi main — người dùng đã chủ động sang tab kia, tiêu
 * điểm đang ở tab/nội dung họ đang dùng, lùi main là cướp
 * tiêu điểm; chỉ bỏ qua ý định cũ) → Development (test đỏ
 * trước) → Testing (targeted heap768 + hồi quy a11y liên
 * quan + tsc nếu RAM đủ) → Review (diff chỉ 2 tệp src/app +
 * test, không globals.css/Shell/src/components/src/lib, dòng
 * focus bị guard vòng 24/57/83 ghim giữ ở nhánh else) →
 * Publishing (1 commit branch slice, không merge/push).
 *
 * Lỗi thật: bấm Thử lại ở một tab rồi đổi sang tab kia trong
 * lúc tải — effect hoàn tất focus thẳng vào vùng lỗi/ô tìm/ô
 * chọn nằm trong panel display:none (hoặc cây inert/
 * aria-hidden khi hộp thoại mở): focus() lặng lẽ thất bại
 * hoặc đưa tiêu điểm vào cây aria-hidden, ý định tiêu điểm
 * bị tiêu thụ mất; nếu trình duyệt chấp nhận một phần, tiêu
 * điểm rời khỏi tab người dùng đang xem mà không nhìn thấy.
 * Tiền kiểm đích, không dùng được thì bỏ qua, giữ nguyên
 * tiêu điểm hiện tại.
 *
 * Guard quét tĩnh, không thay kiểm chứng trình đọc màn hình
 * thật (BLOCKED trong VM: không có NVDA/VoiceOver/Orca) hay
 * web-checker live.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

const catalog = read('src/app/du-lieu-co-ban/CatalogClient.tsx');
const link = read('src/app/du-lieu-co-ban/dang-bao-che/FormulationUsageLink.tsx');
const tabs = read('src/app/du-lieu-co-ban/dang-bao-che/DrugFormulationTabs.tsx');

describe('vòng 84 S3 — tiền kiểm đích trả tiêu điểm trong tab ẩn', () => {
  it('tiền đề: cả hai panel giữ mounted, panel không chọn ẩn display:none', () => {
    expect(tabs).toContain("className={tab === 'bang' ? 'mt-4 w-full max-w-none' : 'hidden'}");
    expect(tabs).toContain("className={tab === 'lien-he' ? 'mt-4 w-full max-w-none' : 'hidden'}");
  });

  it.each([
    ['CatalogClient', catalog],
    ['FormulationUsageLink', link],
  ])('%s: helper tiền kiểm đủ visibility/collapse/display/rect rỗng/inert/aria-hidden', (_name, src) => {
    expect(src).toContain('function isFocusableTarget(el: HTMLElement | null | undefined)');
    expect(src).toContain(
      "style.visibility === 'hidden' || style.visibility === 'collapse' || style.display === 'none'",
    );
    // Tổ tiên display:none (tabpanel ẩn): computed display của
    // phần tử con vẫn block, chỉ rect rỗng mới lộ.
    expect(src).toContain('el.getClientRects().length === 0');
    expect(src).toContain(`el.closest('[inert],[aria-hidden="true"]')`);
  });

  it('CatalogClient: effect thử lại tiền kiểm vùng lỗi + ô tìm, dòng focus ghim cũ ở nhánh else', () => {
    expect(catalog).toContain('if (!isFocusableTarget(errorRef.current)) {');
    expect(catalog).toContain('else errorRef.current?.focus();');
    expect(catalog).toContain('if (!isFocusableTarget(searchInputRef.current)) {');
    expect(catalog).toContain('else searchInputRef.current?.focus();');
  });

  it('FormulationUsageLink: effect thử lại tiền kiểm vùng lỗi + ô chọn/rỗng, dòng focus ghim cũ ở nhánh else', () => {
    expect(link).toContain('if (!isFocusableTarget(errorRef.current)) {');
    expect(link).toContain('else errorRef.current?.focus();');
    expect(link).toContain('if (!isFocusableTarget(selectRef.current ?? emptyRef.current)) {');
    expect(link).toContain('else (selectRef.current ?? emptyRef.current)?.focus();');
  });

  it('đích ẩn thì bỏ qua, không cướp tiêu điểm về main của tab đang xem', () => {
    for (const src of [catalog, link]) {
      expect(src).not.toContain(`main[tabindex="-1"]`);
    }
  });
});
