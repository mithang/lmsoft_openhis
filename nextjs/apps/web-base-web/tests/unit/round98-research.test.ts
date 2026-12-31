import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round98-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 98 nghiên cứu quản trị giá dịch vụ khám chữa bệnh và bảo hiểm y tế web-base-web', () => {
  it('ghi đúng nền, nhánh, phạm vi và chủ đề chưa trùng vòng 54–97', () => {
    expect(doc).toContain('`9289ead0b`');
    expect(doc).toContain('`dot-r98-baseweb-researchb`');
    expect(doc).toContain('quản trị giá dịch vụ khám chữa bệnh và bảo hiểm y tế');
    expect(doc).toContain('vòng 54–97');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không sửa cơ sở dữ liệu');
    expect(doc).toContain('không merge, không push');
  });

  it('phân biệt với vòng 75, 82, 95, 97 gần nhất', () => {
    for (const s of ['Vòng 75 là phiên bản danh mục', 'Vòng 82 là chất lượng dữ liệu danh mục nền', 'Vòng 95 là danh mục thuốc và vật tư y tế', 'Vòng 97 là quản trị báo cáo và chỉ số']) {
      expect(doc).toContain(s);
    }
  });

  it('đối chiếu Epic, Oracle, MEDITECH, TrakCare, NHS và Việt Nam', () => {
    for (const name of ['Epic', 'chargemaster', 'Charge Router', 'Oracle Health', 'Charge Services', 'Charge Worklist', 'MEDITECH', 'TrakCare', 'NHS Payment Scheme', 'VNPT HIS', 'Viettel HIS', 'FPT.eHospital']) {
      expect(doc).toContain(name);
    }
    expect(doc).toContain('không công bố công khai');
    expect(doc).toContain('không suy diễn');
    expect(doc).toContain('không bịa thành khẳng định');
  });

  it('nêu pháp lý Việt Nam và ghi rõ chưa xác minh văn bản gốc', () => {
    for (const s of ['15/2023/QH15', '22/2023/TT-BYT', '21/2024/TT-BYT', '16/2023/QH15', '85/2024/NĐ-CP', 'chưa xác minh văn bản gốc', 'niêm yết giá', 'kê khai giá']) {
      expect(doc).toContain(s);
    }
  });

  it('đề xuất P0 bảng giá chủ, tách biểu giá và phiên bản ngày hiệu lực', () => {
    for (const s of ['Bảng giá chủ', 'biểu giá bảo hiểm y tế', 'biểu giá dịch vụ theo yêu cầu', 'ngày hiệu lực', 'căn cứ văn bản', 'Phê duyệt hai người']) {
      expect(doc).toContain(s);
    }
    expect(doc).toContain('P0');
  });

  it('đề xuất P1 chuyển đổi giữa đợt điều trị, niêm yết và đối soát giám định', () => {
    for (const s of ['chuyển đổi giá giữa đợt điều trị', 'Niêm yết công khai sinh từ chính biểu giá', 'xuất toán giám định', 'năm ngày làm việc']) {
      expect(doc).toContain(s);
    }
    expect(doc).toContain('P1');
  });

  it('đề xuất P2 kiểm tra trước kích hoạt, mô phỏng doanh thu và hàng đợi bất thường', () => {
    for (const s of ['Kiểm tra tự động trước kích hoạt', 'Mô phỏng tác động doanh thu', 'Hàng đợi chi phí bất thường']) {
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
