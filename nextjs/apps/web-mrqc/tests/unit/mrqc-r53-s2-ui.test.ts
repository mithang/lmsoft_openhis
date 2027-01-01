import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 53 — S2 UI mẫu 3 (trắng, một xanh #003087, menu ngang,
 * không sidebar, content full-screen), nền 2885f269f.
 * Lỗi UI thật còn sót: aria-label của ô Số lỗi (ChamDiemClient),
 * nút Sửa/Xóa (HangMucClient) và ô chọn phê duyệt (DonXinClient)
 * còn ghép fmt() trần — tên/mã/họ tên rỗng, toàn khoảng trắng
 * (cột char đệm) hoặc sai kiểu hiện "—" trong tên truy cập, trình
 * đọc màn hình đọc "gạch ngang" thay vì fallback tiếng Việt có
 * dấu như xác nhận xóa/thông báo đã dùng từ vòng 45/50; giá trị
 * thật đệm khoảng trắng cũng lọt nguyên văn vào aria-label.
 * Assertion cũ cần parent cập nhật (ghép fmt() trần trong
 * aria-label): mrqc-r1-s3, r10-s3, r20-s3 (Sửa hạng mục),
 * mrqc-r5-s3 (Số lỗi hạng mục), mrqc-r6-s3 + round24-s5
 * (Chọn đơn ${fmt(r.Id)}).
 */

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const chamDiem = read('src/components/ChamDiemClient.tsx');
const hangMuc = read('src/components/HangMucClient.tsx');
const donXin = read('src/components/DonXinClient.tsx');

describe('MRQC r53 S2 — aria-label fallback tiếng Việt có dấu, không gạch trần', () => {
  it('ChamDiemClient: ô Số lỗi dùng nameLabel cho mã + tên hạng mục', () => {
    expect(chamDiem).toContain(
      "aria-label={`Số lỗi hạng mục ${nameLabel(r.Code, '(không rõ mã hạng mục)')} ${nameLabel(r.Name, '(không rõ tên hạng mục)')}, nhập từ 0 đến 20`}",
    );
    expect(chamDiem).not.toContain('aria-label={`Số lỗi hạng mục ${fmt(r.Code)}');
  });

  it('HangMucClient: nút Sửa/Xóa (kể cả đang xóa) dùng nameLabel cho tên + mã', () => {
    expect(hangMuc).toContain(
      "aria-label={`Sửa hạng mục ${nameLabel(r.Name, '(không rõ tên hạng mục)')}, mã ${nameLabel(r.Code, '(không rõ mã hạng mục)')}`}",
    );
    expect(hangMuc).toContain(
      "`Đang xóa… hạng mục ${nameLabel(r.Name, '(không rõ tên hạng mục)')}, mã ${nameLabel(r.Code, '(không rõ mã hạng mục)')}`",
    );
    expect(hangMuc).toContain(
      "`Xóa hạng mục ${nameLabel(r.Name, '(không rõ tên hạng mục)')}, mã ${nameLabel(r.Code, '(không rõ mã hạng mục)')}`",
    );
    expect(hangMuc).not.toMatch(/aria-label=\{`(?:Sửa|Xóa) hạng mục \$\{fmt\(/);
    expect(hangMuc).not.toContain('Đang xóa… hạng mục ${fmt(r.Name)}');
  });

  it('DonXinClient: có nameLabel như ChamDiem/HangMuc, ô chọn dùng fallback cho số đơn/họ tên/tên hồ sơ', () => {
    expect(donXin).toContain('function nameLabel(v: unknown, fallback: string): string {');
    expect(donXin).toContain(
      "aria-label={`Chọn đơn ${nameLabel(r.Id, '(không rõ số đơn)')} của ${nameLabel(r.PatName, '(không rõ họ tên)')}, hồ sơ ${nameLabel(r.MedicalName, '(không rõ tên hồ sơ)')}`}",
    );
    expect(donXin).not.toContain('aria-label={`Chọn đơn ${fmt(r.Id)}');
  });

  it('giữ đích chạm 44px + chống tràn chuỗi liền, không gradient/sidebar (mẫu 3)', () => {
    for (const src of [chamDiem, hangMuc]) {
      expect(src).toContain("'min-h-[44px] w-full min-w-0 max-w-full");
    }
    expect(donXin).toContain('inline-flex min-h-[44px] min-w-[44px]');
    for (const src of [chamDiem, hangMuc, donXin]) {
      expect(src).toContain('[overflow-wrap:anywhere]');
      expect(src).not.toMatch(/linear-gradient|radial-gradient/);
      expect(src).not.toContain('<aside');
    }
  });
});
