import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2614 (review105 X-21 a11y residual, slice3): quét thật toàn
 * src/**.tsx trừ Shell.tsx tại base 1142062c8 — heading không nhảy
 * cấp/không trùng h1, label 110/110 có htmlFor hoặc bọc control,
 * bảng 26/26 có caption/aria-label/labelledby, tab/tree đã có
 * keyboard + aria-selected/level, text-*-300/400 = 0. Residual thật
 * còn lại nằm ở form dùng chung BaseCrudClient (57 file dùng, 94
 * khai báo required: true): dấu " *" chỉ nhìn thấy, control chưa
 * required/aria-required; lỗi validate (required/số/ngày/email)
 * chỉ hiện banner role="alert" đầu section, ô sai chưa
 * aria-invalid/aria-describedby và focus vẫn ở nút Lưu — screen
 * reader không biết ô nào sai (WCAG 2.2 AA 3.3.1 Error
 * Identification, 3.3.2 Labels or Instructions, 1.3.1). Chỉ 1/126
 * file có aria-invalid (AntibioticTypeClient, tiền lệ dot-2594).
 *
 * Nghiên cứu app tương tự: GOV.UK/NHS design system — lỗi hiện cả
 * ở summary lẫn cạnh ô, ô sai aria-invalid + aria-describedby trỏ
 * tới thông báo, focus chuyển tới ô sai đầu tiên (validate ở đây
 * dừng ở lỗi đầu tiên nên focus thẳng vào ô, không cần summary
 * link), xóa lỗi khi người dùng sửa ô đó.
 *
 * Senior UI/UX tự approve (Planning → Review): giữ nguyên banner
 * role="alert" + nhãn/flow/nghiệp vụ; thêm state fieldError
 * {name,msg}, helper failField (banner + inline + focus ô qua id
 * duy nhất theo instance), required/aria-required cho
 * input/select/textarea bắt buộc (trừ checkbox/zt: giá trị '0'
 * vẫn hợp lệ nên required gốc sẽ báo sai), aria-invalid +
 * aria-describedby + dòng lỗi inline cạnh ô, xóa lỗi khi sửa ô/
 * mở/hủy form/gửi lại. Không chạm Shell.tsx, base-bff, middleware.
 * Residual: form riêng ngoài BaseCrudClient (ModuleButton/Role/
 * ChangePassword…) chưa gắn lỗi từng ô, Shell (parent), live
 * desktop/mobile + screen reader thật thuộc web-checker — X-21
 * giữ PARTIAL, không tự promote.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const src = readFileSync(join(appRoot, 'src/components/BaseCrudClient.tsx'), 'utf8');

function count(needle: string): number {
  return src.split(needle).length - 1;
}

describe('dot-2614 X-21 BaseCrudClient form error a11y', () => {
  it('có state fieldError + helper failField focus vào ô sai', () => {
    expect(src).toContain('const [fieldError, setFieldError]');
    expect(src).toContain('function failField(name: string, message: string)');
    expect(src).toContain('setFieldError({ name, message })');
    expect(src).toContain('requestAnimationFrame');
    expect(src).toContain('`${datalistIdPrefix}-field-${name}`');
    expect(src).toContain('.focus()');
  });

  it('validate required/số/ngày/email đều qua failField, không banner trần', () => {
    expect(src).toContain('failField(f.name, `Vui lòng nhập ${f.label}`)');
    expect(src).toContain('failField(');
    expect(count('failField(f.name')).toBeGreaterThanOrEqual(4);
    expect(src).not.toContain('setError(`Vui lòng nhập ${f.label}`)');
    expect(src).not.toContain("setError(`Trường ${f.label} chưa đúng định dạng ngày (dd/MM/yyyy)`)");
    expect(src).not.toContain("setError(`Trường ${f.label} chưa đúng định dạng email`)");
  });

  it('mọi nhánh control form có id + aria-invalid + aria-describedby theo fieldError', () => {
    // textarea + checkbox/zt + select + input = 4 nhánh.
    expect(count('id={`${datalistIdPrefix}-field-${f.name}`}')).toBeGreaterThanOrEqual(4);
    expect(count("aria-invalid={fieldError?.name === f.name ? true : undefined}")).toBeGreaterThanOrEqual(4);
    // dot-2638 (A183): nhánh input lookup describedby thêm
    // fallback status combobox nên đếm tiền tố chung 4 nhánh.
    expect(
      count(
        'aria-describedby={fieldError?.name === f.name ? `${datalistIdPrefix}-field-${f.name}-error`',
      ),
    ).toBeGreaterThanOrEqual(4);
  });

  it('required nhìn thấy " *" có required/aria-required chương trình (trừ checkbox)', () => {
    expect(count('required={f.required ? true : undefined}')).toBeGreaterThanOrEqual(3);
    expect(count("aria-required={f.required ? true : undefined}")).toBeGreaterThanOrEqual(3);
  });

  it('dòng lỗi inline cạnh ô có id khớp aria-describedby', () => {
    expect(src).toContain('id={`${datalistIdPrefix}-field-${f.name}-error`}');
    expect(src).toContain('{fieldError.message}');
  });

  it('xóa lỗi ô khi sửa ô đó / mở form / hủy / gửi lại', () => {
    expect(src).toContain('function clearFieldError(name: string)');
    expect(count('clearFieldError(f.name)')).toBeGreaterThanOrEqual(4);
    expect(count('setFieldError(null)')).toBeGreaterThanOrEqual(3);
  });
});
