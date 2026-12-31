import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round99-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 99 nghiên cứu quản trị mẫu biểu điện tử và mẫu in hồ sơ bệnh án web-base-web', () => {
  it('ghi đúng nền, nhánh, phạm vi và chủ đề chưa trùng vòng 54–98', () => {
    expect(doc).toContain('`f43c78c8a`');
    expect(doc).toContain('`dot-r99-baseweb-research`');
    expect(doc).toContain('quản trị mẫu biểu điện tử và mẫu in hồ sơ bệnh án');
    expect(doc).toContain('vòng 54–98');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không sửa cơ sở dữ liệu');
    expect(doc).toContain('không merge, không push');
  });

  it('phân biệt với vòng 72, 75, 83, 84 gần nhất', () => {
    for (const s of ['Vòng 72 là lịch lưu trữ', 'Vòng 75 là phiên bản danh mục', 'Vòng 83 là vòng đời chứng thư số', 'Vòng 84 là vòng đời chính sách']) {
      expect(doc).toContain(s);
    }
  });

  it('đối chiếu Epic, Oracle, MEDITECH, TrakCare, NHS và Việt Nam', () => {
    for (const name of ['Epic', 'SmartText', 'SmartPhrase', 'Oracle Health', 'Auto Text', 'MEDITECH', 'TrakCare', 'Canned Text', 'PRSB', 'VNPT HIS', 'Viettel HIS', 'FPT.eHospital']) {
      expect(doc).toContain(name);
    }
    expect(doc).toContain('không công bố công khai');
    expect(doc).toContain('không suy diễn');
    expect(doc).toContain('không bịa thành khẳng định');
  });

  it('nêu pháp lý Việt Nam và ghi rõ chưa xác minh văn bản gốc', () => {
    for (const s of ['15/2023/QH15', 'Điều 69', '32/2023/TT-BYT', 'Phụ lục XXVIII', '13/2025/TT-BYT', '20/2023/QH15', 'chưa xác minh văn bản gốc']) {
      expect(doc).toContain(s);
    }
  });

  it('đề xuất P0 sổ đăng ký mẫu, phiên bản bất biến và phê duyệt hai người', () => {
    for (const s of ['Sổ đăng ký mẫu duy nhất', 'bất biến sau ký', 'trường bắt buộc', 'Phê duyệt hai người', 'kiểm thử hiển thị in trước kích hoạt']) {
      expect(doc).toContain(s);
    }
    expect(doc).toContain('P0');
  });

  it('đề xuất P1 phân tầng mẫu, chống sao chép sai và chuyển đổi đợt điều trị', () => {
    for (const s of ['Phân tầng mẫu hệ thống, khoa và cá nhân', 'cấm chứa tên, mã số, kết quả của người bệnh cụ thể', 'Chuyển đổi mẫu giữa đợt điều trị', 'mã tra cứu xác thực']) {
      expect(doc).toContain(s);
    }
    expect(doc).toContain('P1');
  });

  it('đề xuất P2 phân tích sử dụng, thư viện đoạn văn và kiểm tra tự động', () => {
    for (const s of ['Thống kê sử dụng và chất lượng ghi chép theo mẫu', 'Thư viện đoạn văn dùng chung có phiên bản', 'Kiểm tra tự động trước kích hoạt phiên bản mẫu']) {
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
    expect(doc).toContain('quản trị');
    expect(doc.length).toBeGreaterThan(8000);
  });
});
