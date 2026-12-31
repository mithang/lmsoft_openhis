import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 13, slice 6 web-base-web: bảng và biểu mẫu dùng chung
 * premium xanh biển, trắng sạch, nghiêm túc cho HIS; tiếng Việt
 * hiển thị đủ dấu. Chỉ khóa trình bày và ngữ nghĩa truy cập,
 * không đổi API, dữ liệu hay khóa biểu mẫu.
 */
const read = (path: string) => readFileSync(path, 'utf8');
const crud = read('src/components/BaseCrudClient.tsx');
const browse = read('src/components/ServerPagedBrowse.tsx');
const detail = read('src/components/DetailGroups.tsx');
const dialog = read('src/components/OceanConfirmDialog.tsx');
const logout = read('src/components/LogoutButton.tsx');
const doc = read('docs/round13-s6-workflow.md');
const all = [crud, browse, detail, dialog, logout].join('\n');

describe('vòng 13 S6 — CRUD dùng chung premium xanh biển', () => {
  it('BaseCrudClient: phân trang có vùng điều hướng, số định dạng Việt Nam, thanh lưu dính cuối biểu mẫu dài', () => {
    expect(crud).toContain('aria-label={`Phân trang ${config.title}`}');
    expect(crud).toContain("total.toLocaleString('vi-VN')");
    expect(crud).toContain('role="status" aria-live="polite"');
    expect(crud).toContain('his-form-actions sticky bottom-0 -mx-4 -mb-4 mt-4 flex flex-wrap gap-2 border-t border-[#d0d7de] bg-white px-4 py-3 shadow-none');
    expect(crud).not.toContain('backdrop-blur');
    expect(crud).not.toContain('gradient');
    expect(crud).toContain('type="search"');
    expect(crud).toContain('enterKeyHint="search"');
    expect(crud).toContain("'— Vui lòng chọn —'");
    expect(crud).not.toContain("'==Vui lòng chọn=='");
  });

  it('ServerPagedBrowse: vùng tìm kiếm có nhãn, số định dạng Việt Nam, liên kết chi tiết có viền tiêu điểm rõ', () => {
    expect(browse).toContain('aria-label={`Điều kiện tìm kiếm: ${caption}`}');
    expect(browse).toContain("total.toLocaleString('vi-VN')");
    expect(browse).toContain('data-testid="server-paged-count"');
    expect(browse).toContain('focus-visible:outline-[#003087]');
    expect(browse).toContain('Trang trước');
    expect(browse).toContain('Trang sau');
  });

  it('DetailGroups: nhóm rỗng và giá trị trắng hiện tường minh, nhãn giữ dấu tiếng Việt dễ đọc', () => {
    expect(detail).toContain('Nhóm này chưa có thông tin chi tiết.');
    expect(detail).toContain("r.value.trim() === '' || r.value.trim() === '—'");
    expect(detail).toContain('mục thông tin');
    expect(detail).not.toContain('uppercase tracking-wide');
    expect(detail).toContain('key={`${g.title}-${gi}`}');
    expect(detail).toContain('key={`${r.label}-${ri}`}');
  });

  it('OceanConfirmDialog: nội dung dài cuộn được, nút xếp dọc trên điện thoại, có hướng dẫn phím Esc', () => {
    expect(dialog).toContain('role="alertdialog"');
    expect(dialog).toContain('max-h-[calc(100dvh-2rem)]');
    expect(dialog).toContain('whitespace-pre-line');
    expect(dialog).toContain('Nhấn phím Esc để hủy bỏ');
    // Vòng 78 S2 cập nhật stale: hàng nút hết ngang căn trái.
    expect(dialog).toContain('flex w-full min-w-0 max-w-none flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-start');
    expect(dialog).toContain("border-t-red-700");
    expect(dialog).toContain('Hủy bỏ');
  });

  it('LogoutButton: nhãn về trang chủ SSO rõ nghĩa, lỗi dài không tràn', () => {
    expect(logout).toContain(
      'aria-label="Về trang chủ SSO, giữ phiên đăng nhập chung"',
    );
    expect(logout).toContain("fetch('/api/auth/logout', { method: 'POST' })");
    expect(logout).toContain('Đăng xuất thất bại, vui lòng thử lại');
    expect(logout).toContain('[overflow-wrap:anywhere]');
  });

  it('năm thành phần giữ xanh biển và trắng, không màu lạc bảng, không ký tự CJK', () => {
    expect(all).not.toMatch(
      /\b(?:bg|text|border|ring)-(?:amber|teal|emerald|cyan|violet|purple|pink|fuchsia|indigo|lime|yellow|orange)-\d+/,
    );
    expect(all).not.toMatch(/[぀-ヿ㐀-䶿一-鿿]/);
    expect(all).toContain('#003087');
    expect(all).not.toContain('var(--his-ocean-');
    expect(all).toContain('min-h-[44px]');
  });

  it('tài liệu ghi đủ sáu bước và danh sách kiểm tra đỏ ngoài phạm vi', () => {
    for (const step of [
      'Planning',
      'Review',
      'Development',
      'Testing',
      'Publishing',
    ]) {
      expect(doc).toContain(step);
    }
    expect(doc).toContain('dot3403-baseweb-ocean-f3.test.ts');
    expect(doc).toContain('dot3398-baseweb-viet-dau-a11y.test.ts');
    expect(doc).toContain('dot3354-baseweb-docs-guard.test.ts');
    expect(doc).toContain('dot3389-baseweb-livecheck112-plan.test.ts');
  });
});
