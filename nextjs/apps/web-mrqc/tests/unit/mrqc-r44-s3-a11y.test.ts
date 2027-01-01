import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 44 — S3 tiếp cận (a11y), nền 3d9733f3e, phạm vi
 * UserDetailClient (src/app/nguoi-dung/[account]: mục Vai trò
 * đang giữ + Gán vai trò). Không Shell/globals.css/docs, không
 * HO71, không secret dạng thật. Nếu S2 (UI) cũng sửa file này,
 * parent merge ngữ nghĩa: vòng này chỉ sửa thuộc tính
 * a11y/focus tối thiểu, giữ nguyên className hiển thị khi có
 * nội dung, endpoint/payload và logic gán vai trò.
 *
 * Khuyết thật còn lại:
 * (1) Vùng sống mount kèm nội dung: thông báo/lỗi gán vai trò
 *     (role="status"/role="alert"), lỗi/đang tải danh sách vai
 *     trò và lỗi/đang tải vai trò đang giữ chỉ chèn vào DOM
 *     cùng lúc với chữ — trình đọc màn hình không thông báo
 *     tin cậy vùng sống mới xuất hiện. Phải luôn mounted,
 *     trống thì sr-only; nút Thử lại nằm ngoài vùng alert.
 *     Trạng thái trống (chưa gán vai trò nào / tổ chức chưa có
 *     vai trò) đi qua chính vùng status đó để được thông báo
 *     khi tải xong, không hiện trơ không vùng sống.
 * (2) Số vai trò đã chọn (x/y) chỉ hiện bằng mắt; đổi lựa chọn
 *     không được thông báo. Thêm vùng status sr-only luôn
 *     mounted trong biểu mẫu mang đúng số đếm đó.
 * (3) Bấm "Cập nhật vai trò" khi chưa thay đổi gì (nút
 *     aria-disabled nhưng vẫn focus/bấm được) không có phản
 *     hồi nào ngoài gợi ý aria-describedby — phải chuyển focus
 *     về ô sai đầu tiên, tức checkbox vai trò đầu tiên cần
 *     chọn/bỏ chọn.
 * (4) Checkbox vai trò thiếu name/autoComplete (WCAG 1.3.5).
 * (5) Mũi tên "←" trong hai liên kết quay lại bị trình đọc
 *     đọc thành chữ, làm tên truy cập lệch chữ người dùng
 *     nói để kích hoạt bằng giọng nói (Label in Name 2.5.3):
 *     ẩn khỏi cây tiếp cận, giữ nguyên hình hiển thị.
 *
 * Không đổi endpoint/payload/điều kiện lưu hai bước, không
 * disabled gốc, không login thật. Trình đọc màn hình thật
 * (NVDA/VoiceOver/Orca) BLOCKED trong VM — residual, không
 * nhận đã kiểm bằng screen reader, không giả PASS; test chỉ
 * khóa cấu trúc ARIA/tên truy cập/focus trong mã.
 */

const detail = readFileSync(
  join(process.cwd(), 'src/app/nguoi-dung/[account]/UserDetailClient.tsx'),
  'utf8',
);

describe('MRQC r44 S3 a11y — UserDetailClient vùng sống luôn mounted', () => {
  it('thông báo và lỗi gán vai trò luôn mounted, trống sr-only', () => {
    expect(detail).not.toMatch(/\{msg \? \(\s*<p role="status"/);
    expect(detail).not.toMatch(/\{error \? \(\s*<p role="alert"/);
    expect(detail).toContain(
      "<p role=\"status\" className={msg ? 'mb-3 min-w-0 break-words [overflow-wrap:anywhere] rounded-md border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-800' : 'sr-only'} data-testid=\"role-assign-msg\">{msg ?? ''}</p>",
    );
    expect(detail).toContain(
      "<p role=\"alert\" className={error ? 'mb-3 min-w-0 break-words [overflow-wrap:anywhere] rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-900' : 'sr-only'} data-testid=\"role-assign-error\">{error ?? ''}</p>",
    );
  });

  it('lỗi/đang tải/trống danh sách vai trò luôn mounted, nút Thử lại ngoài vùng alert', () => {
    expect(detail).toContain(
      "<p role=\"alert\" className={loadError ? 'min-w-0 break-words [overflow-wrap:anywhere] text-sm text-slate-700' : 'sr-only'}>{loadError ? `Chưa tải được danh sách vai trò: ${loadError}` : ''}</p>",
    );
    expect(detail).toContain(
      "options === null ? 'Đang tải danh sách vai trò…' : options.length === 0 ? 'Tổ chức hiện tại chưa có vai trò nào để gán.' : ''",
    );
    expect(detail).not.toContain(
      '<p className="text-sm text-slate-700">Tổ chức hiện tại chưa có vai trò nào để gán.</p>',
    );
    // Nút Thử lại vẫn còn, nằm ngoài vùng alert.
    expect(detail).toContain(
      'aria-label={`Thử lại tải danh sách vai trò cho tài khoản ${account}`}',
    );
  });

  it('lỗi/đang tải/trống vai trò đang giữ luôn mounted', () => {
    expect(detail).not.toContain('<span role="alert">Chưa tải được vai trò:');
    expect(detail).not.toContain('<span role="status">Đang tải vai trò…</span>');
    expect(detail).toContain(
      "<span role=\"alert\" className={rolesError ? undefined : 'sr-only'}>{rolesError ? `Chưa tải được vai trò: ${rolesError}` : ''}</span>",
    );
    expect(detail).toContain(
      "roles === null ? 'Đang tải vai trò…' : roles.length === 0 ? 'Người dùng này chưa được gán vai trò nào trong tổ chức hiện tại.' : ''",
    );
  });

  it('số vai trò đã chọn có vùng status sr-only luôn mounted trong biểu mẫu', () => {
    expect(detail).toContain(
      '<span role="status" className="sr-only">{`Đã chọn ${checked.size}/${options.length} vai trò`}</span>',
    );
  });
});

describe('MRQC r44 S3 a11y — UserDetailClient focus về ô sai đầu tiên', () => {
  it('bấm Cập nhật khi chưa thay đổi chuyển focus tới checkbox vai trò đầu tiên', () => {
    expect(detail).toContain('const listRef = useRef<HTMLUListElement>(null);');
    expect(detail).toContain('<ul ref={listRef} className="mt-2 grid grid-cols-1 gap-1 sm:grid-cols-2">');
    expect(detail).toContain(
      "listRef.current?.querySelector<HTMLInputElement>('input[type=\"checkbox\"]')?.focus();",
    );
    expect(detail).toMatch(/function openConfirm\(\) \{\s*\n\s*if \(saving\) return;\s*\n\s*if \(!dirty\) \{/);
  });
});

describe('MRQC r44 S3 a11y — UserDetailClient name/autoComplete và Label in Name', () => {
  it('checkbox vai trò có name, value theo mã vai trò và autoComplete="off"', () => {
    expect(detail).toMatch(
      /name="role-assign-role"\s*\n\s*autoComplete="off"\s*\n\s*value=\{o\.id\}/,
    );
  });

  it('mũi tên quay lại ẩn khỏi cây tiếp cận, tên nút bắt đầu bằng chữ đang hiện', () => {
    expect(detail.match(/<span aria-hidden="true">←<\/span> Quay lại danh sách người dùng/g)?.length).toBe(2);
    expect(detail).not.toContain('← Quay lại danh sách người dùng');
    // Khóa hồi quy Label in Name sẵn đúng từ vòng 23.
    expect(detail).toContain('aria-label={`Cập nhật vai trò cho tài khoản ${account}`}');
    expect(detail).toContain('Cập nhật vai trò\n              </button>');
    expect(detail).toContain(
      "`Đang cập nhật… vai trò cho tài khoản ${account}`",
    );
    expect(detail).toContain("{saving ? 'Đang cập nhật…' : 'Xác nhận cập nhật'}");
  });
});
