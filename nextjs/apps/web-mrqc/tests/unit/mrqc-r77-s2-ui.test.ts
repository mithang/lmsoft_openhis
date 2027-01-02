import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 77 — S2 UI mẫu 3, nền d26d66ee8. Ma trận 47/47 mục
 * hiệu dụng (DCWriter loại trừ), review 77/100. Residual họ
 * nameLabel/gạch trần ở component A–H chưa phủ: gạch trần
 * "-"/" — " đã thành fallback có dấu khi HIỂN THỊ (vòng 67–76)
 * nhưng còn thành mã CHỌN/GỬI được ở bốn chỗ — ô chọn phê duyệt
 * DonXinClient lấy id bằng trimmedCode nên đơn Id "-" chọn được
 * và gửi shbhlist "-" dù nhãn truy cập đã nói "(không rõ số
 * đơn)"; ChamDiemClient kiểm điều kiện tải bằng trim() nên mã
 * loại mẫu/số nhập viện "-" nhập trực tiếp vẫn tải + thành đích
 * lưu, mã hạng mục "-" echo nguyên văn khi lưu; HangMucClient
 * tải/lưu với mã loại mẫu "-" nhập trực tiếp (kiểm trim() cũ,
 * tải trống cũng bắn fetch) thành BlmbId "-"; DrgGroupForm số
 * hồ sơ "-" qua trim() thành hồ sơ gửi tra. Nay mọi mã qua
 * nameLabel như nhãn dropdown vòng 67: gạch trần như vắng mặt,
 * chặn tại client kèm lỗi/focus sẵn có, mã thật giữ nguyên đã
 * trim. Kèm HangMucTypes: helper nameLabel còn kiểu string
 * thuần duy nhất trong A–H nhận dữ liệu máy chủ — error sai
 * kiểu thành TypeError nuốt mất HTTP, tên/mã loại sai kiểu
 * crash lúc render; nay nhận unknown như BllxTree cùng
 * endpoint (số hữu hạn hiện nguyên, sai kiểu lùi fallback).
 * Không đổi API/dữ liệu, không sửa globals/docs/lib, không màu
 * mới. Assertion cũ cần parent cập nhật (đỏ mới đúng 4):
 * mrqc-r64-s2 + mrqc-r74-s2 ghim nameLabel HangMucTypes dạng
 * string/`json?.error ?? ''`, mrqc-r35-s3 (2 test) ghim kiểm
 * trim() ChamDiem/HangMuc dạng cũ. Regression họ S2 (67 file):
 * 119 đỏ/346 xanh; nền d26d66ee8 git archive thư mục tạm cùng
 * bộ trừ test này (66 file): 117 đỏ/343 xanh — chênh đúng
 * 2 đỏ mới trong họ S2 + 5 xanh của test này, 117 còn lại đỏ
 * sẵn; bộ ghim ngoài họ S2 (dot1659/dot1676/dot1919/r8-s3/
 * r35-s3): sau 8 đỏ/15 xanh, nền 6 đỏ/17 xanh.
 */

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const don = read('src/components/DonXinClient.tsx');
const cham = read('src/components/ChamDiemClient.tsx');
const hang = read('src/components/HangMucClient.tsx');
const drg = read('src/components/DrgGroupForm.tsx');
const hangTypes = read('src/components/HangMucTypes.tsx');

describe('MRQC r77 S2 — mã gạch trần không còn thành mã chọn/gửi ở component A–H', () => {
  it('DonXinClient: Id gạch trần không chọn phê duyệt được như Id trắng/vắng', () => {
    expect(don).toContain("const id = nameLabel(r.Id, '');");
    expect(don).not.toContain('const id = trimmedCode(r.Id);');
  });

  it('ChamDiemClient: mã loại mẫu/số nhập viện gạch trần chặn tại client như trống, mã hạng mục gạch trần echo thành trống', () => {
    expect(cham).toContain("if (!nameLabel(requested.bllx, '') || !nameLabel(requested.zyh, '')) {");
    expect(cham).toContain("setLoadFieldError(!nameLabel(requested.bllx, '') ? 'bllx' : 'zyh');");
    expect(cham).not.toContain('requested.bllx.trim()');
    expect(cham).not.toContain('requested.zyh.trim()');
    expect(cham).toContain("Code: nameLabel(r.Code, ''),");
    expect(cham).not.toContain('Code: trimmedCode(r.Code),');
  });

  it('HangMucClient: mã loại mẫu gạch trần/trống không tải/lưu thành BlmbId gạch trần', () => {
    expect(hang).toContain("if (nameLabel(id, '') === '') {");
    expect(hang).toContain("setLoadError('Vui lòng chọn loại mẫu bệnh án trước khi tải hạng mục');");
    expect(hang).toContain("if (nameLabel(loadedFor ?? blmbId, '') === '') { setFieldError('blmbId');");
    expect(hang).not.toContain('(loadedFor ?? blmbId).trim()');
  });

  it('DrgGroupForm: số hồ sơ gạch trần như chưa nhập, không gửi tra', () => {
    expect(drg).toContain("const target = nameLabel(zyh, '');");
    expect(drg).not.toContain('const target = zyh.trim();');
  });

  it('HangMucTypes: nameLabel nhận unknown, error/tên/mã sai kiểu lùi fallback thay crash/mất HTTP', () => {
    expect(hangTypes).toContain('function nameLabel(v: unknown, fallback: string): string {');
    expect(hangTypes).toContain("typeof v === 'string'");
    expect(hangTypes).toContain('Number.isFinite(v)');
    expect(hangTypes).toContain(
      'throw new Error(nameLabel(json?.error, `Tải dữ liệu thất bại (HTTP ${res.status})`));',
    );
    expect(hangTypes).not.toContain('function nameLabel(v: string');
    expect(hangTypes).not.toContain("json?.error ?? ''");
  });
});
