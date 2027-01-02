import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 78 — S2 UI mẫu 3, nền beb13a505. Ma trận 47/47 mục
 * hiệu dụng (DCWriter loại trừ), review 78/100. Residual họ
 * nameLabel/gạch trần: vòng 77 chặn mã gạch trần thành mã
 * chọn/gửi ở ChamDiem/HangMuc, vòng 74 điền sẵn form sửa
 * HangMuc gạch trần thành trống cho kiểm bắt buộc — nhưng giá
 * trị bắt buộc GÕ TRỰC TIẾP chỉ là "-"/" — " vẫn qua kiểm
 * trim() cũ: TinNhanClient mã người nhận "-" thành lựa chọn
 * "Mã đã nhập trực tiếp: -" trông hợp lệ rồi gửi zyysgh "-",
 * bác sĩ điều trị/nội dung phản hồi "-" cũng qua và gửi đi;
 * HangMucClient tên hạng mục/tên loại mẫu/ghi chú "-" lưu
 * thành dữ liệu thật rồi ô bảng hiện fallback che mất. Nay
 * kiểm bắt buộc qua nameLabel như mã vòng 77: gạch trần như
 * trống, chặn tại client kèm lỗi/focus sẵn có, giá trị thật
 * (kể cả "0") giữ nguyên. Không đổi API/dữ liệu, không sửa
 * Shell/globals/docs/lib, không màu mới. Assertion cũ cần
 * parent cập nhật (đỏ mới đúng 2, ngoài họ S2): mrqc-r30-s3
 * ghim showDirectCodeOption dạng zyysgh.trim(), mrqc-r48-s3
 * ghim kiểm bác sĩ chọn được dạng trimmedCode(d.RYDM).
 * Regression họ S2 (68 file): 119 đỏ/349 xanh; nền beb13a505
 * git archive cùng bộ trừ test này (67 file): 119 đỏ/346
 * xanh — chênh đúng 3 xanh của test này, 119 đỏ sẵn giữ
 * nguyên. Cặp ghim ngoài họ (r30/r48-s3): sau 7 đỏ/13 xanh,
 * nền 5 đỏ/15 xanh.
 */

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const hang = read('src/components/HangMucClient.tsx');
const tin = read('src/components/TinNhanClient.tsx');

describe('MRQC r78 S2 — giá trị bắt buộc gạch trần gõ trực tiếp không còn qua kiểm trim()', () => {
  it('TinNhanClient: mã người nhận/bác sĩ điều trị/nội dung phản hồi gạch trần như chưa nhập', () => {
    expect(tin).toContain("if (!nameLabel(zyysgh, '')) { setFieldError('zyysgh');");
    expect(tin).toContain("if (!nameLabel(form.zyys, '')) { setFieldError('zyys');");
    expect(tin).toContain("if (!nameLabel(form.fknr, '')) { setFieldError('fknr');");
    expect(tin).not.toContain('if (!zyysgh.trim())');
    expect(tin).not.toContain('if (!form.zyys.trim())');
    expect(tin).not.toContain('if (!form.fknr.trim())');
  });

  it('TinNhanClient: mã gạch trần không thành lựa chọn trực tiếp, bác sĩ mã gạch trần không chặn focus ô nhập trực tiếp', () => {
    expect(tin).toContain("const showDirectCodeOption = nameLabel(zyysgh, '') !== '' && !doctorOptions.some((o) => o.value === zyysgh);");
    expect(tin).not.toContain("zyysgh.trim() !== '' && !doctorOptions");
    expect(tin).toContain("if (!doctors.some((d) => nameLabel(d.RYDM, '')))");
    expect(tin).not.toContain('doctors.some((d) => trimmedCode(d.RYDM))');
  });

  it('HangMucClient: trường bắt buộc gạch trần như trống, không lưu tên/ghi chú gạch trần', () => {
    expect(hang).toContain("const missing = required.find(([, v]) => !nameLabel(v, ''));");
    expect(hang).not.toContain('required.find(([, v]) => !v.trim())');
  });
});
