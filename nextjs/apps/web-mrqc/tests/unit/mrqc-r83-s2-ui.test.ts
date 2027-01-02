import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 83 — S2 UI mẫu 3, nền 1627d364c. Ma trận 47/47 mục
 * hiệu dụng (mục 9 DCWriter loại trừ, không tính là đạt).
 * Residual vòng 82: TinNhanClient form.zyys/form.fknr chưa
 * trim khi gửi — kiểm bắt buộc đã qua nameLabel từ vòng 78
 * (gạch trần "-"/" — " bị chặn) nhưng body gửi sendvo: form
 * nguyên văn, nên bác sĩ điều trị/nội dung phản hồi đệm khoảng
 * trắng hai đầu ghi nguyên đệm vào nội dung tin QC, lệch giá
 * trị chuẩn đã kiểm. Nay zyys/fknr chuẩn hóa một lần qua
 * nameLabel (trim, gạch trần thành rỗng) dùng chung cho kiểm
 * bắt buộc và gửi đi; nội dung thật bên trong giữ nguyên, ô
 * nhập vẫn giữ nguyên văn người dùng đang gõ như mã người
 * nhận vòng 82.
 * Rà thêm cùng component: các trường chữ tự do còn lại của
 * form (xm/jzh/ks/ch/zklx/hzwd) gõ tay gạch trần/toàn khoảng
 * trắng/đệm khoảng trắng cũng gửi nguyên văn như giá trị thật
 * (xm/jzh chỉ chuẩn hóa ở tham số URL lúc khởi tạo) — nay
 * cùng chuẩn hóa nameLabel trong payload gửi, gạch trần/
 * toàn khoảng trắng thành rỗng, giá trị thật trim hai đầu.
 * wtdj (ô chọn 0–3) và zkrq/qxclsj (ô ngày) là giá trị ràng
 * buộc sẵn, giữ nguyên đường cũ. Không đổi API/nghiệp vụ
 * (BFF gui vẫn nhận nguyên văn từ client khác, client này nay
 * gửi giá trị đã trim), không sửa Shell/globals/docs/lib,
 * không màu mới, mẫu 3 giữ nguyên (trắng, một xanh #003087).
 * Assertion cũ cần parent cập nhật: mrqc-r82-s2-ui ghim body
 * 'sendvo: form' nguyên văn — nay sendvo là payload đã chuẩn
 * hóa; dot1492/dot1624/dot1695/dot1744 đã đỏ sẵn từ vòng 82
 * vì zyysgh: zyysghCode, vòng này đổi thêm phần sendvo.
 * Regression họ S2 UI (mrqc-r*-s2-ui): sau sửa 73 file 123
 * đỏ/362 xanh; nền 1627d364c qua git archive (72 file, trừ
 * test này) 122 đỏ/359 xanh — chênh đúng 1 đỏ r82 nêu trên
 * và 4 xanh mới của test này, 0 đỏ mới khác theo tên test.
 */

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const tinNhan = read('src/components/TinNhanClient.tsx');

describe('MRQC r83 S2 — TinNhanClient trim zyys/fknr và trường chữ tự do khi gửi', () => {
  it('zyys/fknr chuẩn hóa một lần qua nameLabel cho cả kiểm bắt buộc và gửi', () => {
    expect(tinNhan).toContain("const zyys = nameLabel(form.zyys, '');");
    expect(tinNhan).toContain("const fknr = nameLabel(form.fknr, '');");
    // Kiểm bắt buộc dùng đúng giá trị sẽ gửi — gạch trần/toàn
    // khoảng trắng vẫn bị chặn như vòng 78.
    expect(tinNhan).toContain("if (!zyys) { setFieldError('zyys');");
    expect(tinNhan).toContain("if (!fknr) { setFieldError('fknr');");
    expect(tinNhan).not.toContain("if (!nameLabel(form.zyys, '')) {");
    expect(tinNhan).not.toContain("if (!nameLabel(form.fknr, '')) {");
  });

  it('payload gửi là sendvo đã chuẩn hóa, không gửi form nguyên văn đệm khoảng trắng', () => {
    expect(tinNhan).toContain('body: JSON.stringify({ sendvo, zyysgh: zyysghCode }),');
    expect(tinNhan).not.toContain('sendvo: form');
    // zyys/fknr trong payload là giá trị đã trim ở trên.
    expect(tinNhan).toContain('zyys,');
    expect(tinNhan).toContain('fknr,');
  });

  it('trường chữ tự do còn lại (xm/jzh/ks/ch/zklx/hzwd) cùng chuẩn hóa gạch trần/khoảng trắng khi gửi', () => {
    for (const field of ['xm', 'jzh', 'ks', 'ch', 'zklx', 'hzwd']) {
      expect(tinNhan).toContain(`${field}: nameLabel(form.${field}, ''),`);
    }
    // Giá trị ràng buộc sẵn giữ nguyên đường cũ trong payload:
    // wtdj/zkrq/qxclsj đi qua ...form, không qua nameLabel.
    expect(tinNhan).toContain('...form,');
    expect(tinNhan).not.toContain('wtdj: nameLabel(');
    expect(tinNhan).not.toContain('zkrq: nameLabel(');
    expect(tinNhan).not.toContain('qxclsj: nameLabel(');
  });

  it('ô nhập vẫn giữ nguyên văn đang gõ, chỉ payload gửi mới trim; mẫu 3 không màu mới', () => {
    // Form state không bị ghi đè lúc gõ — value vẫn form[f.name].
    expect(tinNhan).toContain('value={form[f.name]}');
    expect(tinNhan).not.toContain('gradient');
    expect(tinNhan).toContain('#003087');
  });
});
