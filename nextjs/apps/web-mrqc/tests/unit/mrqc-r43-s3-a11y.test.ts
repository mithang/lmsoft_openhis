import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 43 — S3 tiếp cận (a11y), nền a67fb1c21, phạm vi
 * UserSelectorClient (src/app/nguoi-dung/chon). Không
 * Shell/globals.css/docs, không HO71, không secret dạng thật.
 * Nếu S2 (UI) cũng sửa file này, parent merge ngữ nghĩa: vòng
 * này chỉ sửa thuộc tính a11y/focus tối thiểu, giữ nguyên
 * className hiển thị, endpoint/payload và logic chọn.
 *
 * Khuyết thật còn lại:
 * (1) Vùng sống mount kèm nội dung: khối lỗi tải cây
 *     (role="alert"), lỗi xác nhận và lỗi sao chép chỉ chèn
 *     vào DOM cùng lúc với chữ — trình đọc màn hình không
 *     thông báo tin cậy vùng sống mới xuất hiện. Phải luôn
 *     mounted, trống thì sr-only; nút Tải lại chỉ hiện khi có
 *     lỗi (nằm ngoài vùng alert, không focus được khi ẩn) và
 *     còn mounted suốt lúc tải lại (không xóa lỗi lúc bắt
 *     đầu tải, mẫu vòng 26) nên focus không rơi về body;
 *     tải lại thành công thì focus chuyển tới dòng đếm.
 * (2) Label in Name khi bận (WCAG 2.5.3): nút Tải lại chỉ ghi
 *     "Tải lại" trơ, nút Xác nhận khi đang tải không nói đang
 *     chờ gì. Tên truy cập bắt đầu bằng đúng chữ đang hiện.
 * (3) Xác nhận sai (single mà chọn 0 hoặc hơn 1 người) chỉ
 *     hiện lỗi, focus vẫn ở nút Xác nhận — phải chuyển về ô
 *     sai đầu tiên: checkbox đã chọn đầu tiên khi chọn thừa,
 *     checkbox người dùng đầu tiên khi chưa chọn, không có
 *     checkbox nào thì về vùng cây.
 * (4) Ô tìm kiếm, 3 checkbox tùy chọn, checkbox người dùng
 *     và ô kết quả thiếu name/autoComplete (WCAG 1.3.5).
 *
 * Không đổi endpoint/payload/điều kiện xác nhận, không
 * disabled gốc, không login thật. Trình đọc màn hình thật
 * (NVDA/VoiceOver/Orca) BLOCKED trong VM — residual, không
 * nhận đã kiểm bằng screen reader, không giả PASS; test chỉ
 * khóa cấu trúc ARIA/tên truy cập/focus trong mã.
 */

const selector = readFileSync(
  join(process.cwd(), 'src/app/nguoi-dung/chon/UserSelectorClient.tsx'),
  'utf8',
);

describe('MRQC r43 S3 a11y — UserSelectorClient vùng sống luôn mounted', () => {
  it('khối lỗi tải cây luôn mounted, nút Tải lại ngoài vùng alert và còn suốt lúc tải lại', () => {
    expect(selector).not.toMatch(/\{error \? \(\s*<div/);
    expect(selector).toContain(
      "className={error ? 'mt-3 min-w-0 max-w-full break-words [overflow-wrap:anywhere] rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-900' : 'sr-only'}",
    );
    expect(selector).toContain('<span role="alert">{error ?? \'\'}</span>');
    // Không xóa lỗi lúc bắt đầu tải (nút Tải lại đang focus
    // phải còn mounted), chỉ xóa khi tải thành công.
    expect(selector).not.toContain('setLoading(true);\n    setError(null);');
    expect(selector).toContain('setFlat(nodes);');
    expect(selector).toContain('setError(null);\n      setChecked(new Set(initialCheckedUserIds(nodes)));');
    expect(selector).toContain(
      'if (document.activeElement === loadRetryRef.current)\n        requestAnimationFrame(() => countRef.current?.focus());',
    );
    expect(selector).toContain(
      '<p ref={countRef} tabIndex={-1} id="user-selector-count"',
    );
  });

  it('lỗi xác nhận và lỗi sao chép luôn mounted, trống sr-only', () => {
    expect(selector).not.toMatch(/\{acceptError \? \(\s*<p/);
    expect(selector).toContain(
      "<p className={acceptError ? 'min-w-0 break-words [overflow-wrap:anywhere] text-sm font-medium text-red-800' : 'sr-only'} role=\"alert\">",
    );
    expect(selector).toContain("{acceptError ?? ''}");
    expect(selector).not.toMatch(/\{copyError \? \(\s*<p/);
    expect(selector).toContain(
      "<p className={copyError ? 'min-w-0 break-words [overflow-wrap:anywhere] text-sm font-medium text-red-800' : 'sr-only'} role=\"alert\">",
    );
    expect(selector).toContain(
      "{copyError ? 'Không sao chép được tự động — hãy chọn nội dung kết quả ở trên và sao chép thủ công.' : ''}",
    );
  });
});

describe('MRQC r43 S3 a11y — UserSelectorClient Label in Name khi bận', () => {
  it('tên nút Tải lại và Xác nhận bắt đầu bằng chữ đang hiện', () => {
    expect(selector).toContain('aria-label="Tải lại cây người dùng"');
    expect(selector).toContain('aria-disabled={loading || undefined}');
    expect(selector).toContain('aria-busy={loading || undefined}');
    expect(selector).toContain(
      "aria-label={loading ? 'Xác nhận lựa chọn (đang tải cây người dùng)' : undefined}",
    );
    expect(selector).toContain('Xác nhận lựa chọn\n        </button>');
  });
});

describe('MRQC r43 S3 a11y — UserSelectorClient focus về ô sai đầu tiên', () => {
  it('xác nhận sai chuyển focus tới checkbox sai đầu tiên, không có thì vùng cây', () => {
    expect(selector).toContain(
      "treeRegionRef.current?.querySelector<HTMLInputElement>('input[type=\"checkbox\"]:checked')",
    );
    expect(selector).toContain(
      "treeRegionRef.current?.querySelector<HTMLInputElement>('input[type=\"checkbox\"]')",
    );
    expect(selector).toContain('const target = firstChecked ?? firstUser;');
    expect(selector).toContain(
      'if (target) target.focus();\n        else treeRegionRef.current?.focus();',
    );
    expect(selector).toContain('ref={treeRegionRef}');
  });
});

describe('MRQC r43 S3 a11y — UserSelectorClient name/autoComplete', () => {
  it('ô tìm, tùy chọn, checkbox người dùng và ô kết quả có name + autoComplete="off"', () => {
    expect(selector).toMatch(
      /name="user-selector-keyword"\s*\n\s*autoComplete="off"\s*\n\s*enterKeyHint="search"/,
    );
    expect(selector).toContain('name="user-selector-show-empty"');
    expect(selector).toContain('name="user-selector-contains-child-org"');
    expect(selector).toContain('name="user-selector-expand"');
    expect(selector).toMatch(
      /name="user-selector-user"\s*\n\s*autoComplete="off"/,
    );
    expect(selector).toMatch(
      /name="user-selector-result"\s*\n\s*autoComplete="off"/,
    );
    // Ba checkbox tùy chọn đều tắt tự điền.
    expect(selector.match(/autoComplete="off"/g)?.length).toBeGreaterThanOrEqual(6);
  });
});
