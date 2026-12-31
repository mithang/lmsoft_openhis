import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round61-research.md'), 'utf8');

const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 61 nghiên cứu nhập/xuất Excel an toàn web-base-web', () => {
  it('ghi đúng nền, nhánh và chủ đề chưa lặp vòng 54/58/60', () => {
    expect(doc).toContain('`45e64ca5b`');
    expect(doc).toContain('`dot-r61-baseweb-research`');
    expect(doc).toContain('Nhập/xuất Excel an toàn cho danh mục nền');
    expect(doc).toContain('vòng 54');
    expect(doc).toContain('vòng 58');
    expect(doc).toContain('vòng 60');
    expect(doc).toContain('không sửa mã nguồn');
  });

  it('đối chiếu đủ Epic, Oracle, MEDITECH, TrakCare, NHS và Việt Nam', () => {
    for (const name of [
      'Epic',
      'Oracle',
      'MEDITECH Expanse',
      'TrakCare',
      'NHS',
      'GOV.UK',
      'OWASP',
      'VNPT',
      'Viettel',
      'FPT',
      'Thông tư 13/2025/TT-BYT',
      'Nghị định 13/2023/NĐ-CP',
      'Quyết định 130/QĐ-BYT',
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

  it('luồng nhập an toàn: tệp mẫu có phiên bản, kiểm tra thử không ghi, tệp lỗi nhập lại', () => {
    expect(doc).toContain('tệp mẫu');
    expect(doc).toContain('phiên bản');
    expect(doc).toContain('Kiểm tra thử không ghi');
    expect(doc).toContain('tệp lỗi');
    expect(doc).toContain('nhập lại');
    expect(doc).toContain('hoàn tác theo lô');
    expect(doc).toContain('đối soát');
  });

  it('quyền nhập/xuất tách riêng, nhật ký theo lô và chống chèn công thức', () => {
    expect(doc).toContain('quyền nhập hàng loạt');
    expect(doc).toContain('quyền xuất tệp');
    expect(doc).toContain('ẩn nút không phải phân quyền');
    expect(doc).toContain('mã lô');
    expect(doc).toContain('dấu băm');
    expect(doc).toContain('chèn công thức');
    expect(doc).toContain('không xoá cứng');
  });

  it('có quyết định áp dụng, không áp dụng, phê duyệt senior và P0-P2 đo được', () => {
    expect(doc).toContain('### 11.1. Áp dụng');
    expect(doc).toContain('### 11.2. Không áp dụng');
    expect(doc).toContain('Senior tự duyệt cấu trúc');
    expect(doc).toContain('### P0');
    expect(doc).toContain('### P1');
    expect(doc).toContain('### P2');
    expect(doc).toContain('Planning → Review →');
  });

  it('nguồn tham khảo có địa chỉ đầy đủ và phân hạng A/B/C', () => {
    for (const url of [
      'https://www.impact-advisors.com/article/epic-importing-helpful-guidelines/',
      'https://docs.oracle.com/cd/F74686_01/help/user/en/10310975.htm',
      'https://service-manual.nhs.uk/design-system/components/file-upload',
      'https://owasp.github.io/www-project-web-security-testing-guide/latest/4-Web_Application_Security_Testing/07-Injection/21-CSV_Injection',
      'https://vnptit.vn/en/products/health/home-clinic',
    ]) {
      expect(doc).toContain(url);
    }
    expect(doc).toContain('Hạng A');
    expect(doc).toContain('Hạng B');
    expect(doc).toContain('Hạng C');
  });

  it('tiếng Việt có dấu, không ký tự CJK', () => {
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('danh mục nền');
    expect(doc).toContain('phân quyền');
    expect(doc).toContain('bảo hiểm y tế');
  });
});
