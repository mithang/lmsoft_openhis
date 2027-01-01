import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 63 — S3 tiếp cận (a11y), nền f4edab96b, phạm vi duy
 * nhất SsoAdminGrids (nhật ký hệ thống + vai trò hệ thống) + test
 * này; không merge/push, không globals.css/docs/session/typed-
 * secret, không HO71, không secret dạng thật, tiếng Việt đủ dấu,
 * mẫu 3. Ma trận 47/47, review 63/100.
 *
 * Khiếm khuyết thật còn sót (component chưa sửa a11y từ vòng 47,
 * vòng 59 chỉ S2 fmt ô bảng): GridChrome vẫn là lưới duy nhất còn
 * dùng ErrorState dùng chung mount có điều kiện — role="alert"
 * chèn kèm nội dung lỗi nên trình đọc màn hình không thông báo
 * tin cậy (đúng khuyết ManageBrowse đã bỏ ErrorState ở vòng 33),
 * nút Thử lại của ErrorState chỉ tên trơ "Thử lại" (hai lưới cùng
 * trang trùng tên, không nói thử lại lưới nào), không aria-
 * disabled/aria-busy nên khi đang thử lại vẫn hiện như bấm được
 * và bấm đúp chỉ được khóa ngầm ở hook. Cùng cụm: dòng đếm
 * role="status" + hai dòng "đang tải lại" nằm trong nhánh điều
 * kiện lỗi/lưới nên tháo/mount lại mỗi lần đổi trạng thái (vòng
 * 47 mới làm chúng luôn mounted TRONG từng nhánh), ô từ khóa có
 * placeholder đang hiện "Ví dụ: …" nhưng tên truy cập không chứa
 * placeholder (Label-in-Name, ManageBrowse đã sửa vòng 48),
 * biểu mẫu tìm kiếm + khung lưới + nút phân trang thiếu
 * aria-busy khi đang tải (StaffByDuty/PatientSearch đã có ở biểu
 * mẫu, dòng đếm ở đây đã có từ vòng 30).
 *
 * Sửa tối thiểu cùng mẫu vòng 33/48/53/55: khối lỗi luôn mounted
 * (trống sr-only khi không lỗi) chứa span role="alert" + nút Thử
 * lại tự vẽ ngoài vùng sống, chỉ hiện khi có lỗi, khi bận chữ
 * hiện + tên truy cập sang "Đang xử lý…" kèm ngữ cảnh lưới
 * (Label-in-Name WCAG 2.5.3), aria-disabled/aria-busy, không
 * disabled gốc nên focus không rơi về body; dòng đếm + dòng đang
 * tải lại của lưới luôn mounted, trống sr-only khi chưa có lưới/
 * đang lỗi; placeholder vào aria-label ô từ khóa; aria-busy cho
 * biểu mẫu, khung lưới và nút Trước/Sau. Focus vòng 27 giữ
 * nguyên: lỗi khi đang ở lưới chuyển focus tới khối lỗi, thử lại
 * thành công chuyển tới dòng đếm (nay luôn mounted nên đích
 * focus không còn phụ thuộc nhánh vẽ).
 *
 * Assertion cũ parent cần cập nhật khi merge:
 * - mrqc-r47-s3-a11y: hai dòng "đang tải lại" đổi điều kiện hiện
 *   chữ (thêm error/grid vào điều kiện className + nội dung) vì
 *   nay luôn mounted ngoài nhánh điều kiện; chữ thông báo giữ
 *   nguyên.
 * - mrqc-r27-s3-a11y (đã đỏ sẵn ở nền, không đỏ thêm): assertion
 *   onRetry={() => void load()} của ErrorState và regex
 *   {loading ? (<p role="status" trong khối lỗi cần viết lại
 *   theo nút Thử lại tự vẽ + điều kiện error && loading; regex
 *   ref errorRef/countRef + tabIndex + outline vẫn khớp.
 *
 * Residual: trình đọc màn hình thật BLOCKED trong VM (không có
 * NVDA/JAWS/VoiceOver) — chỉ khóa cấu trúc vùng sống/tên truy
 * cập/focus bằng test source như các vòng trước, không giả lập
 * PASS nghe thật. LoadingState dùng chung vẫn mount có điều
 * kiện lúc tải lần đầu (role="status" kèm chữ) — thuộc ui-web
 * dùng chung nhiều portal, ngoài phạm vi vòng này.
 */
const sso = readFileSync(join(process.cwd(), 'src/components/SsoAdminGrids.tsx'), 'utf8');

describe('MRQC r63 S3 a11y — SsoAdminGrids khối lỗi luôn mounted, bỏ ErrorState mount kèm nội dung', () => {
  it('không còn ErrorState và nhánh lỗi mount có điều kiện', () => {
    expect(sso).not.toContain('<ErrorState');
    expect(sso).not.toContain('AppTable, ErrorState');
    expect(sso).not.toContain('{error ? (\n        <div data-testid={`${testId}-error`}');
  });

  it('khối lỗi luôn mounted, trống sr-only, alert + nút Thử lại ngoài vùng sống', () => {
    expect(sso).toContain("className={error ? 'mb-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]' : 'sr-only'}");
    expect(sso).toContain('<span role="alert" className="min-w-0 break-words [overflow-wrap:anywhere]">');
    expect(sso).toContain('Danh sách trống ở đây không có nghĩa là chưa có dữ liệu; thử lại sẽ tải đúng từ khóa và trang của lần yêu cầu trước.');
  });

  it('nút Thử lại có ngữ cảnh lưới, Label-in-Name khi bận, aria-disabled/aria-busy, không disabled gốc', () => {
    expect(sso).toContain("aria-label={loading ? `Đang xử lý… thử lại tải ${gridLabel}` : `Thử lại tải ${gridLabel}`}");
    expect(sso).toContain("{loading ? 'Đang xử lý…' : 'Thử lại'}");
    expect(sso).not.toMatch(/\sdisabled=\{/);
  });

  it('focus vòng 27 giữ nguyên: lỗi từ lưới tới khối lỗi, thử lại thành công tới dòng đếm', () => {
    expect(sso).toContain('const focusInError = errorRef.current?.contains(document.activeElement) ?? false;');
    expect(sso).toContain('if (focusInError) requestAnimationFrame(() => countRef.current?.focus());');
    expect(sso).toContain('if (focusInGrid) requestAnimationFrame(() => errorRef.current?.focus());');
  });
});

describe('MRQC r63 S3 a11y — SsoAdminGrids vùng sống đếm/tải lại luôn mounted', () => {
  it('dòng đếm luôn mounted, sr-only khi chưa có lưới hoặc đang lỗi, chữ đếm giữ nguyên', () => {
    expect(sso).toContain("className={grid && !error ? 'mb-2 min-w-0 break-words [overflow-wrap:anywhere] text-sm text-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]' : 'sr-only'}");
    expect(sso).toContain('aria-busy={loading || undefined} role="status" data-testid={`${testId}-count`}');
    expect(sso).toContain('Tổng số: {grid.records} dòng · trang {grid.page}/{Math.max(1, grid.total)}');
  });

  it('dòng đang tải lại của lưới luôn mounted ngoài nhánh điều kiện', () => {
    expect(sso).toContain("className={loading && grid && !error ? 'mb-2 text-sm text-slate-600' : 'sr-only'} role=\"status\" data-testid={`${testId}-reloading`}");
    expect(sso).toContain("{loading && grid && !error ? 'Đang tải lại… Bảng bên dưới là kết quả của lần tải trước, chưa phải điều kiện đang yêu cầu.' : ''}");
  });

  it('dòng đang tải lại trong khối lỗi chỉ hiện chữ khi thật sự có lỗi và đang thử lại', () => {
    expect(sso).toContain("<p role=\"status\" className={error && loading ? 'pb-4 text-center text-sm text-slate-600' : 'sr-only'}>");
    expect(sso).toContain("{error && loading ? <>Đang tải lại {gridLabel}…</> : ''}");
  });
});

describe('MRQC r63 S3 a11y — SsoAdminGrids Label-in-Name placeholder + aria-busy', () => {
  it('placeholder đang hiện nằm trong tên truy cập ô từ khóa', () => {
    expect(sso).toContain('aria-label={`${searchLabel} (${searchPlaceholder})`}');
    expect(sso).toContain('placeholder={searchPlaceholder}');
  });

  it('biểu mẫu tìm kiếm và khung lưới khai aria-busy khi đang tải', () => {
    expect(sso).toContain('aria-label={searchLabel}\n        aria-busy={loading || undefined}');
    expect(sso).toContain('<div ref={gridRef} aria-busy={loading || undefined}>');
  });

  it('nút Trước/Sau khai aria-busy khi đang tải, tên truy cập giữ nguyên', () => {
    expect(sso).toContain('aria-disabled={loading || page <= 1 || undefined} aria-busy={loading || undefined}');
    expect(sso).toContain('aria-disabled={loading || page >= Math.max(1, grid.total) || undefined} aria-busy={loading || undefined}');
  });
});
