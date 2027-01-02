import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 79 — S2 UI mẫu 3, nền cc6176471. Ma trận 47/47 mục
 * hiệu dụng (DCWriter loại trừ), review 79/100. Residual họ
 * nameLabel/gạch trần: vòng 78 chặn giá trị bắt buộc gõ trực
 * tiếp gạch trần ở TinNhan/HangMuc, nhưng hai biểu mẫu bắt
 * buộc còn lại vẫn kiểm trim() cũ — SysConfigClient mã/giá
 * trị "-" qua kiểm, hộp xác nhận hỏi lưu cho mã "-" rồi POST
 * ghi thật; bấm dòng mã/giá trị gạch trần (ô bảng hiện
 * fallback "(không rõ…)") lại điền "-" vào biểu mẫu trông hợp
 * lệ và aria-pressed coi mã "-" là đang chọn; LoginForm tên
 * đăng nhập "-" cũng qua kiểm và gửi đăng nhập thật. Nay kiểm
 * bắt buộc qua nameLabel như vòng 78, điền sẵn gạch trần
 * thành trống (giá trị thật giữ nguyên văn kể cả đệm), mã
 * gạch trần không còn trạng thái đang chọn; mật khẩu giữ
 * nguyên kiểm cũ vì "-" có thể là mật khẩu thật. Không đổi
 * API/dữ liệu, không sửa Shell/globals/docs/lib, không màu
 * mới. Assertion cũ cần parent cập nhật (đỏ mới đúng 6,
 * ngoài họ S2): mrqc-r10-s3 ghim kiểm trim() đăng nhập/cấu
 * hình + aria-pressed dạng trimmedCode, mrqc-r34-s3 ghim
 * kiểm tên đăng nhập dạng username.trim(), mrqc-round42-s5
 * và mrqc-round67-s5 ghim tiền đề aria-pressed/onClick điền
 * gốc SysConfigClient (dot1884 + mrqc-r36-s3 đã đỏ sẵn ở nền
 * cùng tên test). Regression họ S2 (69 file): 120 đỏ/352
 * xanh; nền cc6176471 git archive cùng bộ trừ test này (68
 * file): 120 đỏ/348 xanh — chênh đúng 4 xanh của test này,
 * 120 đỏ sẵn giữ nguyên. Bộ 6 file assertion cũ ngoài họ:
 * sau 10 đỏ/28 xanh, nền 4 đỏ/34 xanh.
 */

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const sys = read('src/components/SysConfigClient.tsx');
const login = read('src/components/LoginForm.tsx');

describe('MRQC r79 S2 — giá trị bắt buộc gạch trần còn lại không còn qua kiểm trim() (SysConfig/Login)', () => {
  it('SysConfigClient: mã/giá trị gạch trần gõ trực tiếp như chưa nhập, không POST ghi thật', () => {
    expect(sys).toContain("if (!nameLabel(code, '')) { setFieldError('code');");
    expect(sys).toContain("if (!nameLabel(value, '')) { setFieldError('value');");
    expect(sys).not.toContain('if (!code.trim())');
    expect(sys).not.toContain('if (!value.trim())');
    // Giá trị thật vẫn gửi nguyên văn như cũ.
    expect(sys).toContain('body: JSON.stringify({ code, value }),');
  });

  it('SysConfigClient: bấm dòng/bấm mã gạch trần điền trống, giá trị thật giữ nguyên văn', () => {
    const prefill = "setCode(nameLabel(row.Code, '') ? row.Code ?? '' : ''); setValue(nameLabel(row.Value, '') ? row.Value ?? '' : '');";
    expect(sys.split(prefill).length - 1).toBe(2);
    expect(sys).not.toContain("setCode(row.Code ?? ''); setValue(row.Value ?? '')");
  });

  it('SysConfigClient: mã gạch trần không còn trạng thái đang chọn aria-pressed', () => {
    expect(sys).toContain("aria-pressed={nameLabel(code, '') !== '' && trimmedCode(code) === trimmedCode(row.Code)}");
    expect(sys).not.toContain("aria-pressed={trimmedCode(code) !== ''");
  });

  it('LoginForm: tên đăng nhập gạch trần như chưa nhập, mật khẩu gạch trần vẫn gửi được', () => {
    expect(login).toContain("if (!nameLabel(username, '')) { setFieldError('username');");
    expect(login).not.toContain('if (!username.trim())');
    expect(login).toContain("if (!password) { setFieldError('password');");
  });
});
