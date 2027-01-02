import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 84 — S2 UI mẫu 3, nền a07f0599e. Ma trận 47/47 mục
 * hiệu dụng (mục 9 DCWriter loại trừ, không tính là đạt).
 * Residual vòng 83: HangMucClient save() kiểm bắt buộc đã qua
 * nameLabel từ vòng 78 (gạch trần "-"/" — " bị chặn) và điền sẵn
 * khi Sửa đã trim từ vòng 74, nhưng payload gửi Name/Bllmbmc/
 * Remark nguyên văn form — tên hạng mục/tên loại mẫu/ghi chú gõ
 * tay đệm khoảng trắng hai đầu ghi nguyên đệm vào dữ liệu thật
 * (BFF hang-muc chỉ trim BlmbId/Code, ba trường chữ chỉ refine
 * không rỗng nên không cắt đệm), lệch giá trị chuẩn đã kiểm và
 * lệch chính đường Sửa (điền sẵn đã trim). Nay payload chuẩn hóa
 * qua nameLabel như TinNhanClient vòng 83: trim hai đầu, nội
 * dung thật bên trong giữ nguyên, ô nhập vẫn giữ nguyên văn
 * người dùng đang gõ. BlmbId đích lưu cũng chuẩn hóa một lần ở
 * saveBlmbId (loadedFor từ ô nhập mã trực tiếp đệm khoảng trắng
 * trước đây đi nguyên văn vào payload + lần tải lại sau lưu,
 * chỉ thông báo mới trim) — mã thật giữ nguyên đã trim.
 * zklx (ô chọn 1/2), Score/Px (số) là giá trị ràng buộc sẵn,
 * giữ nguyên đường cũ. Không đổi API/nghiệp vụ, không sửa
 * Shell/globals/docs/lib, không màu mới, mẫu 3 giữ nguyên
 * (trắng, một xanh #003087).
 * Assertion cũ cần parent cập nhật: dot1616/dot1659 ghim
 * 'const saveBlmbId = loadedFor ?? blmbId;' nguyên văn và
 * dot313 ghim 'Bllmbmc: form.Bllmbmc' — nay saveBlmbId qua
 * nameLabel và Bllmbmc payload đã trim.
 * Regression họ S2 UI (mrqc-r*-s2-ui): sau sửa 74 file 123
 * đỏ/366 xanh; nền a07f0599e qua git archive (73 file, trừ
 * test này) 123 đỏ/362 xanh — chênh đúng 4 xanh mới của test
 * này, 0 đỏ mới (123 đỏ cũ giữ nguyên số lượng; test này đỏ
 * 2/4 trên nền trước sửa, xanh 4/4 sau sửa).
 */

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const hangMuc = read('src/components/HangMucClient.tsx');

describe('MRQC r84 S2 — HangMucClient trim payload lưu hạng mục', () => {
  it('Name/Bllmbmc/Remark trong payload qua nameLabel, không gửi form nguyên văn đệm khoảng trắng', () => {
    expect(hangMuc).toContain("Name: nameLabel(form.Name, ''),");
    expect(hangMuc).toContain("Bllmbmc: nameLabel(form.Bllmbmc, ''),");
    expect(hangMuc).toContain("Remark: nameLabel(form.Remark, ''),");
    expect(hangMuc).not.toContain('Name: form.Name,');
    expect(hangMuc).not.toContain('Bllmbmc: form.Bllmbmc,');
    expect(hangMuc).not.toContain('Remark: form.Remark,');
  });

  it('kiểm bắt buộc gạch trần/toàn khoảng trắng vẫn chặn trước khi gửi như vòng 78', () => {
    // Payload trim không mở đường lưu tên/ghi chú gạch trần:
    // required vẫn tìm trường nameLabel rỗng và chặn tại client.
    expect(hangMuc).toContain('const missing = required.find(([, v]) => !nameLabel(v, \'\'));');
    expect(hangMuc).toContain("['Name', form.Name, 'Tên hạng mục']");
    expect(hangMuc).toContain("['Remark', form.Remark, 'Ghi chú']");
  });

  it('BlmbId đích lưu chuẩn hóa một lần ở saveBlmbId cho payload và tải lại sau lưu', () => {
    expect(hangMuc).toContain("const saveBlmbId = nameLabel(loadedFor ?? blmbId, '');");
    expect(hangMuc).not.toContain('const saveBlmbId = loadedFor ?? blmbId;');
    expect(hangMuc).toContain('BlmbId: saveBlmbId,');
    expect(hangMuc).toContain('await load(saveBlmbId);');
  });

  it('ô nhập vẫn giữ nguyên văn đang gõ, giá trị ràng buộc sẵn giữ đường cũ; mẫu 3 không màu mới', () => {
    expect(hangMuc).toContain('value={form.Name}');
    expect(hangMuc).toContain('value={form.Bllmbmc}');
    expect(hangMuc).toContain('value={form.Remark}');
    // zklx ô chọn 1/2 và Score/Px số không qua nameLabel payload.
    expect(hangMuc).toContain('zklx: form.zklx,');
    expect(hangMuc).toContain('Score: Number(form.Score || 0),');
    expect(hangMuc).not.toContain('gradient');
    expect(hangMuc).toContain('#003087');
  });
});
