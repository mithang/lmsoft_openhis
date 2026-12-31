import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 7 — S3 tiếp cận (a11y) trong src/components (nền ac05fc8e5).
 * Khuyết thật còn lại sau vòng 1–6 S3 (44px, focus-visible một xanh
 * #003087, aria-expanded/pressed, tên theo dòng, forced-colors Highlight
 * ở globals.css đã có nên không lặp lại tại chỗ): các biểu mẫu tự kiểm
 * tra (noValidate / nút lưu ngoài form) chỉ hiện lỗi chung role=alert,
 * ô sai cụ thể không khai aria-invalid và không gắn aria-describedby
 * tới thông báo lỗi — trình đọc màn hình quay lại ô không biết ô nào
 * đang sai, khác đăng nhập/cấu hình đã sửa vòng 5–6. Vòng này gắn
 * theo đúng trường/dòng cho: hạng mục QC (kể cả chưa chọn loại mẫu),
 * gửi tin QC (kể cả người nhận), ô Số lỗi chấm điểm theo dòng, và ô
 * Số hồ sơ DRG khi để trống (lỗi máy chủ không đánh dấu ô sai).
 * Sửa giá trị ô đang sai thì gỡ dấu; lỗi máy chủ không giữ dấu trường.
 * Giữ nguyên nghiệp vụ/payload/thông báo/testid, tiếng Việt có dấu.
 * Residual: trình đọc màn hình thật (NVDA/VoiceOver/Orca) BLOCKED —
 * không có trong VM; test này chỉ khóa cấu trúc ARIA/focus/44px.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const comp = (name: string) => read(`src/components/${name}`);

const hangMuc = comp('HangMucClient.tsx');
const tinNhan = comp('TinNhanClient.tsx');
const chamDiem = comp('ChamDiemClient.tsx');
const drg = comp('DrgGroupForm.tsx');

describe('MRQC r7 S3 a11y — aria-invalid theo trường/dòng', () => {
  it('hạng mục: lỗi kiểm tra gắn id và đánh dấu đúng trường (gồm loại mẫu), sửa ô thì gỡ', () => {
    expect(hangMuc).toContain('id="mrqc-hang-muc-error"');
    expect(hangMuc).toContain('const [fieldError, setFieldError] = useState<string | null>(null);');
    // 6 ô form + select loại mẫu + ô nhập mã trực tiếp cùng giá trị.
    expect(hangMuc.split("aria-describedby={fieldError === '").length - 1).toBe(8);
    expect(hangMuc.split('aria-invalid={fieldError === ').length - 1).toBe(8);
    // Khóa trường đi kèm nhãn trong bảng kiểm tra; Px/Score/blmbId đặt thẳng.
    for (const key of ['Name', 'Bllmbmc', 'zklx', 'Score', 'Remark']) {
      expect(hangMuc).toContain(`['${key}', form.${key},`);
    }
    expect(hangMuc).toContain('setFieldError(missing[0]);');
    expect(hangMuc).toContain('setFieldError(badNum[0]);');
    expect(hangMuc).toContain("setFieldError('Px');");
    expect(hangMuc).toContain("setFieldError('Score');");
    expect(hangMuc).toContain("setFieldError('blmbId');");
    expect(hangMuc).toContain('setFieldError(null);');
  });

  it('tin QC: lỗi kiểm tra gắn id và đánh dấu đúng trường (gồm người nhận), sửa ô thì gỡ', () => {
    expect(tinNhan).toContain('id="mrqc-tin-nhan-error"');
    expect(tinNhan).toContain('const [fieldError, setFieldError] = useState<string | null>(null);');
    for (const key of ['zyysgh', 'zyys', 'fknr', 'zkrq', 'qxclsj']) {
      expect(tinNhan).toContain(`setFieldError('${key}')`);
    }
    // Select người nhận + ô nhập mã trực tiếp + các ô trong fields.map.
    expect(tinNhan.split("aria-describedby={fieldError === 'zyysgh' ? 'mrqc-tin-nhan-error' : undefined}").length - 1).toBe(2);
    expect(tinNhan.split('aria-invalid={fieldError === f.name ? true : undefined}').length - 1).toBe(3);
    expect(tinNhan.split("aria-describedby={fieldError === f.name ? 'mrqc-tin-nhan-error' : undefined}").length - 1).toBe(3);
    expect(tinNhan).toContain('setFieldError(null);');
  });

  it('chấm điểm: ô Số lỗi của đúng dòng sai khai aria-invalid + describedby tới lỗi', () => {
    expect(chamDiem).toContain('id="mrqc-cham-diem-error"');
    expect(chamDiem).toContain('const [invalidQxsKey, setInvalidQxsKey] = useState<string | null>(null);');
    expect(chamDiem).toContain('setInvalidQxsKey(String(bad.__qxsKey));');
    expect(chamDiem).toContain(
      "aria-invalid={invalidQxsKey === String(r.__qxsKey) ? true : undefined}",
    );
    expect(chamDiem).toContain(
      "aria-describedby={invalidQxsKey === String(r.__qxsKey) ? 'mrqc-cham-diem-error' : undefined}",
    );
    expect(chamDiem).toContain('setInvalidQxsKey(null);');
  });

  it('DRG: để trống số hồ sơ thì ô khai aria-invalid + describedby gồm gợi ý và lỗi', () => {
    expect(drg).toContain('const [zyhInvalid, setZyhInvalid] = useState(false);');
    expect(drg).toContain('setZyhInvalid(true);');
    expect(drg).toContain('aria-invalid={zyhInvalid ? true : undefined}');
    expect(drg).toContain(
      "aria-describedby={zyhInvalid ? 'mrqc-drg-zyh-hint mrqc-drg-zyh-error' : 'mrqc-drg-zyh-hint'}",
    );
    expect(drg).toContain('id="mrqc-drg-zyh-error"');
    expect(drg).toContain('setZyhInvalid(false);');
  });
});
