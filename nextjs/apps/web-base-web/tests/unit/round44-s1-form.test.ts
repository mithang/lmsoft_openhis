import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { clearCrudFieldError } from '@/lib/crud-form-state';

/**
 * Vòng 44 slice S1 web-base-web — biểu mẫu CRUD dùng chung
 * (BaseCrudClient). Hai lỗi thật tìm bằng đọc mã:
 *
 * (1) Banner lỗi cũ không tắt khi đã sửa trường: failField đặt
 * cùng một thông điệp vào cả lỗi theo trường lẫn banner chung
 * (role="alert" ở đầu mục), nhưng updateForm chỉ xóa lỗi theo
 * trường. Người dùng sửa đúng trường rồi mà banner đỏ vẫn báo
 * "Vui lòng nhập …" cho tới lần bấm Lưu kế tiếp — tưởng còn sai
 * trường đó hoặc lỗi máy chủ chưa xử lý. Sửa: xóa lỗi trường
 * thì tắt banner nếu banner đang là đúng thông điệp của trường
 * đó; banner lỗi tải danh sách/lỗi máy chủ khác thông điệp
 * không bị gõ phím xóa mất.
 *
 * (2) Trường biểu mẫu vẫn sửa được trong lúc đang lưu: nút Lưu
 * và Hủy đã khóa bằng savingRef/aria-disabled (chống bấm hai
 * lần), panel ô tích liên hệ cũng khóa ô tích khi đang lưu,
 * nhưng ô nhập/textarea/ô tích/ô chọn của biểu mẫu chính không
 * khóa. Gõ thêm trong lúc POST đang chạy thì khi lưu thành
 * công biểu mẫu đóng và phần vừa gõ mất lặng lẽ (chưa từng gửi
 * đi); lưu thất bại thì giá trị trên màn hình lệch giá trị đã
 * gửi. Sửa: updateForm (đường đổi giá trị duy nhất của mọi
 * trường, kể cả định dạng thập phân khi rời ô) chặn khi
 * savingRef đang khóa, và ô nhập/textarea/ô tích mang
 * aria-disabled trong lúc lưu để trình đọc màn hình nghe được
 * lý do gõ không ăn. Ô chọn giữ nguyên biểu thức aria-disabled
 * cũ đã bị khóa bởi test vòng 34 (ngoài phạm vi slice) nhưng
 * vẫn bị chặn đổi giá trị qua updateForm.
 */
describe('vòng 44 S1 — xóa lỗi trường tắt đúng banner của nó', () => {
  it('sửa trường đang lỗi: mất lỗi trường và tắt banner cùng thông điệp', () => {
    const next = clearCrudFieldError(
      { Name: 'Vui lòng nhập Tên khoa/phòng' },
      'Vui lòng nhập Tên khoa/phòng',
      'Name',
    );
    expect(next.fieldErrors).toEqual({});
    expect(next.bannerError).toBe('');
  });

  it('banner khác thông điệp (lỗi máy chủ/tải danh sách) không bị xóa theo', () => {
    const next = clearCrudFieldError(
      { Name: 'Vui lòng nhập Tên khoa/phòng' },
      'Không tải được dữ liệu',
      'Name',
    );
    expect(next.fieldErrors).toEqual({});
    expect(next.bannerError).toBe('Không tải được dữ liệu');
  });

  it('gõ ở trường không có lỗi: giữ nguyên lỗi trường khác và banner', () => {
    const fieldErrors = { Code: 'Vui lòng nhập Mã khoa' };
    const next = clearCrudFieldError(fieldErrors, 'Vui lòng nhập Mã khoa', 'Name');
    expect(next.fieldErrors).toBe(fieldErrors);
    expect(next.bannerError).toBe('Vui lòng nhập Mã khoa');
  });

  it('chỉ xóa đúng trường được sửa, lỗi trường khác còn nguyên', () => {
    const next = clearCrudFieldError(
      { Name: 'Vui lòng nhập Tên', Code: 'Vui lòng nhập Mã' },
      'Vui lòng nhập Tên',
      'Name',
    );
    expect(next.fieldErrors).toEqual({ Code: 'Vui lòng nhập Mã' });
    expect(next.bannerError).toBe('');
  });
});

describe('vòng 44 S1 — wiring trong BaseCrudClient', () => {
  const src = readFileSync('src/components/BaseCrudClient.tsx', 'utf8');
  const count = (needle: string) => src.split(needle).length - 1;

  it('updateForm dùng helper xóa lỗi + banner, không còn xóa lỗi trường trần', () => {
    expect(src).toContain('clearCrudFieldError(fieldErrors, error, fieldName)');
    expect(src).not.toContain('delete rest[fieldName]');
  });

  it('đang lưu thì không đổi được giá trị trường nào qua updateForm', () => {
    const updateFormBody = src.slice(
      src.indexOf('function updateForm('),
      src.indexOf('function closeForm()'),
    );
    expect(updateFormBody).toContain('if (savingRef.current) return;');
    // Định dạng thập phân khi rời ô đi qua updateForm như mọi
    // đường đổi giá trị, không setForm trần bỏ qua khóa lưu.
    expect(src).toContain(
      'updateForm({ ...form, [f.name]: blurDecimalValue(form[f.name] ?? \'\', f.blurDecimals as number) }, f.name)',
    );
    expect(src).not.toContain('setForm({ ...form, [f.name]: blurDecimalValue');
  });

  it('ô nhập, textarea và ô tích báo aria-disabled trong lúc lưu', () => {
    // Đúng ba loại trường trong biểu mẫu chính; nút Hủy giữ
    // nguyên aria-disabled={saving} cũ của vòng 34.
    expect(count('aria-disabled={saving || undefined}')).toBe(3);
    expect(count('aria-disabled={saving}')).toBe(1);
    // Khóa chống bấm Lưu hai lần giữ nguyên.
    expect(src).toContain(
      'if (!config.submitAction || !form || savingRef.current || editLoadingRef.current) return;',
    );
    expect(src).toContain('savingRef.current = true;');
  });

  it('lỗi trường vẫn gắn aria-invalid/describedby và focus trường lỗi đầu tiên', () => {
    expect(count('aria-invalid={fieldErrors[f.name] ? true : undefined}')).toBe(4);
    expect(
      count('aria-describedby={fieldErrors[f.name] ? crudFieldErrorId(formIdPrefix, f.name) : undefined}'),
    ).toBe(4);
    expect(src).toContain(
      'document.getElementById(crudFieldDomId(formIdPrefix, fieldName))?.focus()',
    );
    expect(src).toContain('role="alert"');
  });
});
