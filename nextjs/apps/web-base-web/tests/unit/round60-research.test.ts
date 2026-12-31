import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round60-research.md'), 'utf8');

const CJK = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/;

describe('vòng 60 nghiên cứu quản trị web-base-web', () => {
  it('ghi đúng nền, nhánh và phạm vi bốn chủ đề', () => {
    expect(doc).toContain('`b7d89f472`');
    expect(doc).toContain('`dot-r60-baseweb-research`');
    for (const topic of ['bố cục', 'mật độ bảng', 'tìm kiếm', 'kiểm toán']) {
      expect(doc.toLowerCase()).toContain(topic);
    }
    expect(doc).toContain('không sửa mã');
  });

  it('đối chiếu đủ Epic, Oracle Health, MEDITECH, TrakCare, NHS và Việt Nam', () => {
    for (const name of [
      'Epic',
      'Oracle Health',
      'MEDITECH Expanse',
      'TrakCare',
      'NHS',
      'VNPT',
      'Viettel',
      'FPT',
      'Thông tư 13/2025/TT-BYT',
    ]) {
      expect(doc).toContain(name);
    }
  });

  it('mẫu 3 và thông số mật độ đo được, nêu hiện trạng 5 và 10 dòng', () => {
    expect(doc).toContain('#003087');
    expect(doc).toContain('#005eb8');
    expect(doc).toContain('menu ngang');
    expect(doc).toContain('không thanh bên');
    expect(doc).toContain('toàn màn hình');
    expect(doc).toContain('PAGE_SIZES = [5, 10]');
    expect(doc).toContain('40 điểm ảnh');
    expect(doc).toContain('Mặc định 20');
    expect(doc).toContain('10, 20, 50, 100');
    expect(doc).toContain('không dựa riêng vào màu');
  });

  it('tìm kiếm không dấu, nhãn điều kiện lọc và trạng thái trên địa chỉ trang', () => {
    expect(doc).toContain('không phân biệt dấu tiếng Việt');
    expect(doc).toContain('Xóa bộ lọc');
    expect(doc).toContain('địa chỉ trang (URL)');
    expect(doc).toContain('bảng rỗng giả');
  });

  it('nhật ký kiểm toán hai lớp, đủ trường và hàng đợi rà soát', () => {
    expect(doc).toContain('nhật ký truy');
    expect(doc).toContain('Giá trị trước và sau');
    expect(doc).toContain('Không sửa, không xóa nhật ký');
    expect(doc).toContain('hàng đợi rà soát');
    expect(doc).toContain('truy cập khẩn cấp');
  });

  it('có quyết định áp dụng, không áp dụng và phê duyệt senior', () => {
    expect(doc).toContain('### 12.1. Áp dụng');
    expect(doc).toContain('### 12.2. Không áp dụng');
    expect(doc).toContain('Senior tự duyệt cấu trúc');
    expect(doc).toContain('Ẩn menu không phải phân quyền');
    expect(doc).toContain('xem, nhập, sửa, hủy, khôi');
  });

  it('nguồn tham khảo có địa chỉ đầy đủ và phân hạng', () => {
    for (const url of [
      'https://service-manual.nhs.uk/design-system/styles/colour',
      'https://docs.oracle.com/en-us/iaas/Content/access-governance/oracle-health-ehr-formerly-cerner-millennium-integration-reference.htm',
      'https://cerecore.net/resources/5-key-steps-to-building-provider-access-in-meditech-expanse',
      'https://vnpt.vn/doanh-nghiep/tu-van/lo-trinh-trien-khai-emr-quy-dinh-dieu-kien-va-cac-buoc-thuc-hien.html',
    ]) {
      expect(doc).toContain(url);
    }
    expect(doc).toContain('Hạng A');
    expect(doc).toContain('Hạng B');
    expect(doc).toContain('Hạng C');
  });

  it('tiếng Việt có dấu, không ký tự CJK', () => {
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('quản trị hệ thống');
    expect(doc).toContain('phân quyền');
  });
});
