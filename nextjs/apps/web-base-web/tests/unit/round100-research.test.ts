import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round100-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 100 nghiên cứu quản trị khả năng tiếp cận số web-base-web', () => {
  it('ghi đúng nền, nhánh, phạm vi và chủ đề chưa trùng vòng 54–99', () => {
    expect(doc).toContain('`f344af86e`');
    expect(doc).toContain('`dot-r100-baseweb-research`');
    expect(doc).toContain('quản trị khả năng tiếp cận số trong HIS');
    expect(doc).toContain('vòng 54–99');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không sửa cơ sở dữ liệu');
    expect(doc).toContain('không merge, không push');
  });

  it('phân biệt với vòng 71, 76, 70, 96, 99 gần nhất', () => {
    for (const s of ['Vòng 71 là hỗ trợ người dùng', 'Vòng 76 là đào tạo', 'Vòng 70 là chính sách mật khẩu', 'Vòng 96 là vòng đời tài khoản', 'Vòng 99 là mẫu biểu']) {
      expect(doc).toContain(s);
    }
  });

  it('đối chiếu Epic, Oracle, MEDITECH, TrakCare, NHS và Việt Nam', () => {
    for (const name of ['Epic', 'MyChart', 'Oracle Health', 'VPAT', 'MEDITECH', 'TrakCare', 'MEUI', 'NHS', 'VNPT HIS', 'Viettel HIS', 'FPT.eHospital']) {
      expect(doc).toContain(name);
    }
    expect(doc).toContain('không công bố công khai');
    expect(doc).toContain('không suy diễn');
    expect(doc).toContain('không bịa thành khẳng định');
  });

  it('nêu pháp lý Việt Nam và ghi rõ chưa xác minh văn bản gốc', () => {
    for (const s of ['148/2025/QH15', 'Điều 8', '61/2026/TT-BKHCN', '26/2020/TT-BTTTT', '51/2010/QH12', 'WCAG 2.2', 'chưa xác minh văn bản gốc']) {
      expect(doc).toContain(s);
    }
  });

  it('đề xuất P0 tuyên bố, sổ đăng ký rào cản và cổng phát hành ba lớp', () => {
    for (const s of ['Tuyên bố khả năng tiếp cận tiếng Việt có dấu', 'Sổ đăng ký rào cản duy nhất', 'Cổng phát hành ba lớp kiểm thử', 'trình đọc màn hình thật', 'không truyền đạt bằng màu đơn độc']) {
      expect(doc).toContain(s);
    }
    expect(doc).toContain('P0');
  });

  it('đề xuất P1 điều chỉnh hợp lý, tài liệu xuất ra và xác thực có khả năng tiếp cận', () => {
    for (const s of ['yêu cầu điều chỉnh hợp lý', 'không bắt khai chẩn đoán', 'Tài liệu xuất ra dễ tiếp cận', 'Xác thực có khả năng tiếp cận', 'phụ đề tiếng Việt']) {
      expect(doc).toContain(s);
    }
    expect(doc).toContain('P1');
  });

  it('đề xuất P2 người dùng khuyết tật thật, báo cáo VPAT và chỉ số quý', () => {
    for (const s of ['Kiểm thử với người dùng khuyết tật thật', 'Báo cáo tuân thủ theo phiên bản dạng VPAT', 'Chỉ số khả năng tiếp cận theo quý']) {
      expect(doc).toContain(s);
    }
    expect(doc).toContain('P2');
  });

  it('áp mẫu 3 một xanh #003087 trắng nghiêm túc full màn hình và senior tự phê duyệt', () => {
    expect(doc).toContain('#003087');
    expect(doc).toContain('mẫu 3');
    expect(doc).toContain('full màn hình');
    expect(doc).toContain('trắng nghiêm túc');
    expect(doc).toContain('senior tự phê duyệt');
    expect(doc).toContain('Quyết định senior tự phê duyệt');
  });

  it('nguồn phân hạng A/B/C, tiếng Việt có dấu, không CJK và có residual', () => {
    for (const s of ['[A]', '[B]', '[C]', 'Residual']) {
      expect(doc).toContain(s);
    }
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('khả năng tiếp cận');
    expect(doc.length).toBeGreaterThan(8000);
  });
});
