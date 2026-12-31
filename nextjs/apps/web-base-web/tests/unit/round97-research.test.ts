import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round97-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 97 nghiên cứu quản trị báo cáo và phân tích dữ liệu bệnh viện web-base-web', () => {
  it('ghi đúng nền, nhánh, phạm vi và chủ đề chưa trùng vòng 54–96', () => {
    expect(doc).toContain('`11b81516f`');
    expect(doc).toContain('`dot-r97-baseweb-research`');
    expect(doc).toContain('quản trị báo cáo và phân tích dữ liệu bệnh viện');
    expect(doc).toContain('vòng 54–96');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không sửa cơ sở dữ liệu');
    expect(doc).toContain('không merge, không push');
  });

  it('phân biệt với vòng 61, 81, 82, 85 gần nhất', () => {
    for (const s of ['Vòng 82 là chất lượng dữ liệu danh mục nền', 'Vòng 61 là nhập/xuất Excel', 'Vòng 85 là giám sát sức khỏe vận hành', 'Vòng 81 là sổ đăng ký hoạt động xử lý dữ liệu']) {
      expect(doc).toContain(s);
    }
  });

  it('đối chiếu Epic, Oracle, MEDITECH, TrakCare, NHS và Việt Nam', () => {
    for (const name of ['Epic Cogito', 'Radar', 'Reporting Workbench', 'SlicerDicer', 'Analytics Catalog', 'Oracle Health', 'HealtheAnalytics', 'MEDITECH', 'Business and Clinical Analytics', 'TrakCare', 'NHS', 'VNPT HIS', 'Viettel HIS', 'FPT.eHospital']) {
      expect(doc).toContain(name);
    }
    expect(doc).toContain('không công bố công khai');
    expect(doc).toContain('không suy diễn');
    expect(doc).toContain('không bịa thành khẳng định');
  });

  it('nêu pháp lý Việt Nam và ghi rõ chưa xác minh văn bản gốc', () => {
    for (const s of ['15/2023/QH15', '38/2024/TT-BYT', '7051/QĐ-BYT', '19/2013/TT-BYT', '46/2018/TT-BYT', '13/2023/NĐ-CP', 'chưa xác minh văn bản gốc']) {
      expect(doc).toContain(s);
    }
  });

  it('đề xuất P0 sổ đăng ký, từ điển chỉ số tử số mẫu số và dấu chứng nhận', () => {
    for (const s of ['Sổ đăng ký báo cáo', 'tử số, mẫu số', 'Dấu chứng nhận', 'chủ sở hữu nghiệp vụ', 'phiên bản định nghĩa']) {
      expect(doc).toContain(s);
    }
    expect(doc).toContain('P0');
  });

  it('đề xuất P1 đóng băng kỳ, đối soát chéo và kiểm soát xuất định danh', () => {
    for (const s of ['Đóng băng số liệu kỳ báo cáo', 'Đối soát chéo tự động', 'nhật ký xuất', 'bản điều chỉnh có lý do']) {
      expect(doc).toContain(s);
    }
    expect(doc).toContain('P1');
  });

  it('đề xuất P2 tự phục vụ có quản trị và dòng dõi dữ liệu', () => {
    for (const s of ['Tự phục vụ có quản trị', 'dòng dõi dữ liệu', 'báo cáo chết', 'chưa chứng nhận']) {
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
