import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round64-research.md'), 'utf8');

const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 64 nghiên cứu bảng ánh xạ mã web-base-web', () => {
  it('ghi đúng nền, nhánh và chủ đề chưa lặp vòng 54-63', () => {
    expect(doc).toContain('`9ff1892d7`');
    expect(doc).toContain('`dot-r64-baseweb-research`');
    expect(doc).toContain('bảng ánh xạ mã');
    expect(doc).toContain('mã địa phương');
    expect(doc).toContain('ConceptMap');
    for (const round of ['vòng 54', 'vòng 58', 'vòng 60', 'vòng 61', 'vòng 62', 'vòng 63']) {
      expect(doc).toContain(round);
    }
    expect(doc).toContain('0 lần nhắc');
    expect(doc).toContain('không sửa mã nguồn');
  });

  it('đối chiếu đủ Epic, Oracle, MEDITECH, TrakCare, NHS, FHIR và Việt Nam', () => {
    for (const name of [
      'Epic',
      'Oracle Health',
      'MEDITECH',
      'TrakCare',
      'NHS England',
      'HL7 FHIR',
      'CodeSystem',
      'ValueSet',
      'VNPT',
      'Viettel',
      'FPT',
      'Quyết định 7603/QĐ-BYT',
      'Quyết định 3176/QĐ-BYT',
      'Thông tư 06/2026/TT-BYT',
      'Thông tư 54/2017/TT-BYT',
      'Thông tư 13/2025/TT-BYT',
      'Luật Khám bệnh, chữa bệnh 2023',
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

  it('mô hình ánh xạ đủ phiên bản, mức tương đương, hiệu lực và căn cứ', () => {
    for (const term of [
      'Phiên bản bộ mã đích',
      'Mức tương đương',
      'Khoảng hiệu lực',
      'Căn cứ ánh xạ',
      'không có mã tương đương',
      'Không xóa cứng',
      'hàng đợi mã chưa ánh xạ',
      'độ phủ',
    ]) {
      expect(doc).toContain(term);
    }
  });

  it('quy trình duyệt hai người và kiểm tra trước trích xuất', () => {
    expect(doc).toContain('Duyệt hai người');
    expect(doc).toContain('không tự duyệt');
    expect(doc).toContain('Kiểm tra độ phủ trước trích xuất');
    expect(doc).toContain('không trích xuất lặng lẽ');
    expect(doc).toContain('$translate');
    expect(doc).toContain('$validate-code');
  });

  it('có mẫu áp dụng, loại bỏ, phê duyệt senior và P0-P2 đo được', () => {
    expect(doc).toContain('### 6.1. Áp dụng');
    expect(doc).toContain('### 6.2. Loại bỏ');
    expect(doc).toContain('Senior tự duyệt cấu trúc');
    expect(doc).toContain('### P0');
    expect(doc).toContain('### P1');
    expect(doc).toContain('### P2');
    expect(doc).toContain('Planning → Review →');
    expect(doc).toContain('90 phần trăm');
  });

  it('nguồn tham khảo có địa chỉ đầy đủ và phân hạng A/B/C', () => {
    for (const url of [
      'https://digital.nhs.uk/services/terminology-server',
      'https://hl7.org/fhir/6.0.0-ballot4/terminology-service.html',
      'https://www.benhvien103.vn/vanban/9._Quyet_dinh_mo_tuong_duong_7603.pdf',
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
    expect(doc).toContain('bảo hiểm y tế');
    expect(doc).toContain('hồ sơ bệnh án điện tử');
    expect(doc).toContain('danh mục dùng chung');
  });
});
