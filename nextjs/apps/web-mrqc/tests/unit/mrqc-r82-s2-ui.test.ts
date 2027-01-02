import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 82 — S2 UI mẫu 3, nền f63f803f5. Ma trận 47/47 mục
 * hiệu dụng (mục 9 DCWriter loại trừ, không tính là đạt).
 * Residual vòng 81: ô từ khóa SysConfigClient và ô srz
 * PatientSearch chưa tắt viết hoa/tự sửa mobile; TinNhanClient
 * so mã người nhận chưa trim.
 * SysConfigClient: ô mã/giá trị cấu hình đã tắt cả ba thuộc
 * tính từ vòng trước nhưng ô "Từ khóa (Mã/Tên cấu hình)" kề
 * bên thì chưa — bàn phím mobile tự viết hoa/tự sửa mã cấu
 * hình gõ vào ô tìm, từ khóa bị đổi im lặng trước khi gửi.
 * PatientSearch: ô srz tìm theo tên/số nhập viện/số giường
 * cũng vậy — mã số nhập viện/số giường bị tự sửa, tên tiếng
 * Việt bị sửa sai dấu. Nay cả hai ô tắt autoCapitalize/
 * autoCorrect/spellCheck như các ô mã/tên đã làm; giá trị gõ
 * giữ nguyên văn, không đổi cách gửi/tìm.
 * TinNhanClient: kiểm bắt buộc gạch trần "-"/" — " đã có từ
 * vòng 78 qua nameLabel (giữ nguyên, ghim lại ở đây), nhưng
 * so khớp mã nhập trực tiếp với lựa chọn bác sĩ (value đã
 * trim) vẫn so nguyên văn nên mã đệm khoảng trắng trùng bác
 * sĩ thật vẫn sinh lựa chọn "mã trực tiếp" trùng và ô chọn
 * không hiện bác sĩ đó; body gửi zyysgh nguyên văn đệm. Nay
 * mã chuẩn zyysghCode = nameLabel(zyysgh, '') (trim, gạch
 * trần thành rỗng) dùng cho kiểm bắt buộc, so khớp, giá trị
 * ô chọn/lựa chọn trực tiếp và gửi đi; ô nhập trực tiếp vẫn
 * giữ nguyên văn người dùng gõ, mã thật gửi nguyên phần lõi
 * sau trim. Không đổi API/nghiệp vụ, không sửa Shell/
 * globals/docs/lib, không màu mới, mẫu 3 giữ nguyên.
 * Assertion cũ cần parent cập nhật: mrqc-r78-s2-ui ghim dạng
 * if (!nameLabel(zyysgh, '')) và showDirectCodeOption so
 * o.value === zyysgh nguyên văn (2 test đỏ mới do vòng này
 * thay bằng zyysghCode, hành vi gạch trần giữ nguyên);
 * dot1492/dot1624/dot1695/dot1744 ghim body zyysgh nguyên
 * văn, nay zyysgh: zyysghCode. mrqc-r52-s2-ui ghim ô keyword
 * SysConfig là "ô chữ tự do không tắt gợi ý" — quyết định
 * vòng này coi là ô hỗn hợp mã/tên nên tắt; test đó đã đỏ sẵn
 * ở nền (keyword StaffByDuty vòng 81, value SysConfig vòng
 * trước), không phải đỏ mới.
 * Regression họ S2 UI (mrqc-r*-s2-ui): sau sửa 72 file 122
 * đỏ/359 xanh; nền f63f803f5 qua git archive (71 file, trừ
 * test này) 120 đỏ/358 xanh — chênh đúng 2 đỏ r78 nêu trên
 * và 3 xanh mới của test này, 0 đỏ mới khác theo tên test.
 */

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const sysConfig = read('src/components/SysConfigClient.tsx');
const patient = read('src/components/PatientSearch.tsx');
const tinNhan = read('src/components/TinNhanClient.tsx');

describe('MRQC r82 S2 — ô từ khóa/srz tắt tự sửa mobile, mã người nhận trim khi so/gửi', () => {
  it('SysConfigClient: ô từ khóa Mã/Tên cấu hình tắt viết hoa/tự sửa/kiểm chính tả như ô mã/giá trị', () => {
    expect(sysConfig).toContain(
      '<input type="search" name="keyword" enterKeyHint="search" autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} className={inputCls} value={keyword}',
    );
    expect(sysConfig).not.toContain(
      '<input type="search" name="keyword" enterKeyHint="search" autoComplete="off" className={inputCls} value={keyword}',
    );
  });

  it('PatientSearch: ô srz tên/số nhập viện/số giường tắt viết hoa/tự sửa/kiểm chính tả', () => {
    const srzInput = patient.slice(patient.indexOf('name="srz"'), patient.indexOf('placeholder="Tên / số nhập viện / số giường…"'));
    expect(srzInput).toContain('autoCapitalize="none"');
    expect(srzInput).toContain('autoCorrect="off"');
    expect(srzInput).toContain('spellCheck={false}');
  });

  it('TinNhanClient: mã người nhận chuẩn hóa trim một lần cho kiểm bắt buộc, so khớp và gửi', () => {
    // Mã chuẩn: trim + gạch trần "-"/" — " thành rỗng qua nameLabel.
    expect(tinNhan).toContain("const zyysghCode = nameLabel(zyysgh, '');");
    // Kiểm bắt buộc dùng mã chuẩn — gạch trần không qua được.
    expect(tinNhan).toContain('if (!zyysghCode) {');
    expect(tinNhan).not.toContain("if (!nameLabel(zyysgh, '')) {");
    // Gửi mã đã trim, không gửi nguyên văn đệm khoảng trắng.
    expect(tinNhan).toContain('body: JSON.stringify({ sendvo: form, zyysgh: zyysghCode }),');
    expect(tinNhan).not.toContain('body: JSON.stringify({ sendvo: form, zyysgh }),');
    // So khớp lựa chọn bác sĩ bằng mã chuẩn, không so nguyên văn.
    expect(tinNhan).toContain(
      "const showDirectCodeOption = zyysghCode !== '' && !doctorOptions.some((o) => o.value === zyysghCode);",
    );
    expect(tinNhan).not.toContain('o.value === zyysgh)');
    // Ô chọn hiện theo mã chuẩn: mã đệm trùng bác sĩ thật thì
    // hiện đúng bác sĩ đó, mã trực tiếp hiện lựa chọn mã trim.
    expect(tinNhan).toContain('required value={zyysghCode} onChange=');
    expect(tinNhan).toContain('<option value={zyysghCode}>Mã đã nhập trực tiếp: {zyysghCode}</option>');
    expect(tinNhan).not.toContain('<option value={zyysgh}>');
  });
});
