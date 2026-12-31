import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round67-research.md'), 'utf8');

const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 67 nghiên cứu hiệu năng danh mục lớn web-base-web', () => {
  it('ghi đúng nền, nhánh và chủ đề chưa lặp vòng 54-66', () => {
    expect(doc).toContain('`8bf70d5c7`');
    expect(doc).toContain('`dot-r67-baseweb-research`');
    expect(doc).toContain('hiệu năng danh mục lớn');
    expect(doc).toContain('tìm kiếm không dấu phía máy chủ');
    for (const round of [
      'vòng 54',
      'vòng 58',
      'vòng 60',
      'vòng 61',
      'vòng 62',
      'vòng 63',
      'vòng 64',
      'vòng 65',
      'vòng 66',
    ]) {
      expect(doc).toContain(round);
    }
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

  it('chuẩn hóa không dấu đủ NFD, đ/Đ, ca kiểm thử và cảnh báo collation', () => {
    for (const term of [
      'NFD',
      'đ thành d',
      '"dau" khớp "Đau"',
      '"duong" khớp "Đường"',
      '"vien nen" khớp',
      'Vietnamese_100_CI_AI',
      'Latin1_General_100_CI_AI',
      'tên hiển thị',
      'giữ dấu đầy đủ',
    ]) {
      expect(doc).toContain(term);
    }
  });

  it('xếp hạng, hợp đồng phân trang và phạm vi quyền khóa trước khi tìm', () => {
    expect(doc).toContain('Khớp chính xác mã');
    expect(doc).toContain('không phụ thuộc');
    expect(doc).toContain('khóa phá hòa');
    expect(doc).toContain('tối đa 100');
    expect(doc).toContain('250 mili giây');
    expect(doc).toContain('Phạm vi quyền');
    expect(doc).toContain('trước khi tìm và trước khi đếm');
    expect(doc).toContain('phân trang theo khóa');
  });

  it('hiện trạng thật: chẩn đoán 37.781 dòng, lọc trình duyệt, searchText cục bộ', () => {
    expect(doc).toContain('37.781 dòng');
    expect(doc).toContain('CatalogClient');
    expect(doc).toContain('searchText');
    expect(doc).toContain('60 giây');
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
    expect(doc).toContain('p95');
    expect(doc).toContain('300 mili giây');
    expect(doc).toContain('100.000 dòng');
  });

  it('nguồn tham khảo có địa chỉ đầy đủ và phân hạng A/B/C', () => {
    for (const url of [
      'https://open.epic.com/Interface/FHIR',
      'https://docs.oracle.com/en/industries/health/millennium-platform-apis/mfrap/proprietary.html',
      'https://ehr.meditech.com/ehr-solutions/meditech-expanse',
      'https://www.intersystems.com/products/trakcare/',
      'https://nhsengland.kahootz.com/t_c_home/view?objectId=50805008',
      'http://hl7.org/fhir/R4//search.html',
      'https://vnptit.vn/en/products/health',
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
