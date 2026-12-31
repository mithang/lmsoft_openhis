import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round65-research.md'), 'utf8');

const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 65 nghiên cứu phê duyệt hai người web-base-web', () => {
  it('ghi đúng nền, nhánh và chủ đề chưa lặp vòng 54-64', () => {
    expect(doc).toContain('`284ec8c28`');
    expect(doc).toContain('`dot-r65-baseweb-research`');
    expect(doc).toContain('phê duyệt hai người');
    expect(doc).toContain('bốn mắt');
    expect(doc).toContain('thông báo thay đổi');
    for (const round of ['vòng 54', 'vòng 58', 'vòng 60', 'vòng 61', 'vòng 62', 'vòng 63', 'vòng 64']) {
      expect(doc).toContain(round);
    }
    expect(doc).toContain('không sửa mã nguồn');
  });

  it('đối chiếu đủ Epic, Oracle, MEDITECH, TrakCare, NHS, NIST và Việt Nam', () => {
    for (const name of [
      'Epic',
      'Oracle Health',
      'MEDITECH',
      'TrakCare',
      'NHS England',
      'NIST',
      'AC-3(2)',
      'AC-5',
      'VNPT',
      'Viettel',
      'FPT',
      'Thông tư 13/2025/TT-BYT',
      'Nghị định 13/2023/NĐ-CP',
      'Luật Khám bệnh, chữa bệnh 2023',
      'Thông tư 54/2017/TT-BYT',
    ]) {
      expect(doc).toContain(name);
    }
  });

  it('mẫu 3 giữ nguyên: thanh trên, menu ngang, không thanh bên, toàn màn hình', () => {
    expect(doc).toContain('#003087');
    expect(doc).toContain('menu ngang');
    expect(doc).toContain('không thanh bên');
    expect(doc).toContain('toàn màn hình');
    expect(doc).toContain('trắng');
    expect(doc).toContain('không dựa riêng vào màu');
  });

  it('vòng đời yêu cầu đủ trạng thái, so sánh trước–sau, hết hạn và khóa nội dung', () => {
    for (const term of [
      'Chờ phê duyệt',
      'Đã áp dụng',
      'bản so sánh trước–sau',
      'phạm vi ảnh hưởng',
      'mã băm',
      'hết hạn sau 72 giờ',
      'Không xóa cứng',
      'Ủy quyền duyệt',
    ]) {
      expect(doc).toContain(term);
    }
  });

  it('không tự duyệt, duyệt khẩn cấp hậu kiểm và thông báo hai chiều', () => {
    expect(doc).toContain('không tự duyệt');
    expect(doc).toContain('người hưởng lợi');
    expect(doc).toContain('duyệt khẩn cấp hậu kiểm');
    expect(doc).toContain('24 giờ');
    expect(doc).toContain('Trước khi áp dụng');
    expect(doc).toContain('Sau khi áp dụng');
    expect(doc).toContain('không chứa dữ liệu cá nhân nhạy cảm');
  });

  it('có mẫu áp dụng, loại bỏ, phê duyệt senior và P0-P2 đo được', () => {
    expect(doc).toContain('### 6.1. Áp dụng');
    expect(doc).toContain('### 6.2. Loại bỏ');
    expect(doc).toContain('Senior tự duyệt cấu trúc');
    expect(doc).toContain('### P0');
    expect(doc).toContain('### P1');
    expect(doc).toContain('### P2');
    expect(doc).toContain('Planning → Review →');
    expect(doc).toContain('100 phần trăm');
  });

  it('nguồn tham khảo có địa chỉ đầy đủ và phân hạng A/B/C', () => {
    for (const url of [
      'https://blogs.oracle.com/cloud-infrastructure/oracle-health-ehr-access-governance',
      'https://nhimg.org/dual-control-and-four-eyes-approval-guide',
      'https://vnpt.vn/doanh-nghiep/tu-van/his-la-gi.html',
      'https://fpt-is.com/en/ehospital-2-0/',
    ]) {
      expect(doc).toContain(url);
    }
    expect(doc).toContain('Hạng A');
    expect(doc).toContain('Hạng B');
    expect(doc).toContain('Hạng C');
  });

  it('tiếng Việt có dấu, không ký tự CJK', () => {
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('hồ sơ bệnh án điện tử');
    expect(doc).toContain('dữ liệu cá nhân nhạy cảm');
    expect(doc).toContain('bảo hiểm y tế');
  });
});
