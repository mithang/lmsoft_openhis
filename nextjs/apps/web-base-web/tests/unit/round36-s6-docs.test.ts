import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const matrix = readFileSync(join(root, 'docs/review100-matrix.md'), 'utf8');
const plan = readFileSync(join(root, 'docs/livecheck112-plan.md'), 'utf8');
const doc = readFileSync(join(root, 'docs/round36-s6-workflow.md'), 'utf8');

/**
 * Vòng 36 slice S6 — khóa tài liệu review của web-base-web: mẫu 3
 * đã chốt (thanh trên xanh biển đậm #003087, menu ngang, không
 * sidebar, trắng trong và nghiêm túc, nội dung full màn hình
 * không gom giữa, cấm gradient, cấm thẻ nhiều màu, nghiên cứu
 * tham chiếu NHS/TrakCare); tách bạch số mục ma trận 112/112 mục
 * PASS live với số vòng review 36/100; cổng xóa Web MVC chưa mở
 * vì chưa đủ 100 vòng review thật và parent chưa kiểm chứng xong;
 * residual còn lại giữ nguyên, không bịa kết quả chưa kiểm; danh
 * mục kiểm thử mức tối thiểu 349 file (348 file tại nền 979184064
 * cộng chính guard này).
 */
describe('vòng 36 slice S6 guard tài liệu review', () => {
  it('mẫu 3 đã chốt ghi đúng trong cả ba tài liệu', () => {
    for (const text of [doc, matrix, plan]) {
      expect(text).toContain('#003087');
      expect(text).toContain('menu ngang');
      expect(text).toContain('không sidebar');
      expect(text).toContain('trắng trong và nghiêm túc');
      expect(text).toContain('full màn hình');
      expect(text).toContain('không gom');
      expect(text).toContain('NHS/TrakCare');
    }
    expect(doc).toContain('Cấm gradient');
    expect(doc).toContain('cấm thẻ nhiều màu');
    expect(doc).toContain('Mẫu 3 đã chốt');
  });

  it('tách bạch số mục 112/112 với số vòng 36/100', () => {
    expect(doc).toContain('112/112 mục');
    expect(doc).toContain('36/100');
    expect(doc).toContain('Tách bạch số mục và số vòng');
    expect(doc).toContain('không thay thế nhau');
    expect(matrix).toContain('Vòng 36');
    expect(matrix).toContain('36/100');
    expect(matrix).toContain('PASS-code | **112/112**');
    expect(matrix).toContain('PASS live | **112/112**');
    expect(plan).toContain('Cập nhật vòng 36');
    expect(plan).toContain('36/100');
    expect(plan).toContain('112/112 mục');
  });

  it('không tự nâng PASS và không bịa kết quả chưa kiểm', () => {
    expect(doc).toContain('không tự nâng');
    expect(doc).toContain('không bịa kết quả chưa kiểm');
    expect(matrix).toContain('không bịa kết');
    expect(plan).toContain('không bịa kết quả chưa kiểm');
    expect(doc).toContain('979184064');
    expect(doc).toContain('dot-r36-baseweb-s6-docs');
  });

  it('cổng xóa Web MVC chưa mở vì mới 36/100 vòng review thật', () => {
    expect(doc).toContain('Cổng xóa Web MVC chưa mở');
    expect(matrix).toContain('Cổng xóa Web MVC | **Chưa mở**');
    expect(matrix).toContain('chưa đủ');
    expect(matrix).toContain('100 vòng');
    expect(matrix).toContain('parent chưa kiểm chứng xong');
    expect(plan).toContain('Cổng xóa Web MVC **chưa mở**');
  });

  it('residual còn lại giữ nguyên, không bị số 112/112 che đi', () => {
    expect(doc).toContain('cột `Name`');
    expect(doc).toContain('`varchar` theo bảng mã GBK');
    expect(doc).toContain('mất dấu tiếng Việt');
    expect(doc).toContain(
      'migration `nvarchar` cho môi trường production',
    );
    expect(doc).toContain('LC-019');
    expect(doc).toContain('Login/GetUALoginAddres');
    expect(matrix).toContain('Residual còn lại giữ nguyên');
    expect(plan).toContain('Residual còn lại');
  });

  it('danh mục kiểm thử đơn vị không dưới mức tối thiểu 349 file', () => {
    const unitFiles = readdirSync(join(root, 'tests/unit')).filter((name) =>
      name.endsWith('.test.ts'),
    );
    expect(unitFiles.length).toBeGreaterThanOrEqual(349);
    expect(doc).toContain('**348 file**');
    expect(matrix).toContain('**348 file**');
    expect(plan).toContain('**348');
  });

  it('tài liệu vòng 36 không có ký tự CJK và ghi đủ sáu bước', () => {
    expect(doc).not.toMatch(/[㐀-鿿]/);
    expect(doc).toContain('## 1. Planning (kế hoạch)');
    expect(doc).toContain('## 2. Review (rà soát kế hoạch)');
    expect(doc).toContain('## 3. Development (thực hiện)');
    expect(doc).toContain('## 4. Testing (kiểm thử)');
    expect(doc).toContain('## 5. Review (rà soát sau thực hiện)');
    expect(doc).toContain('## 6. Publishing (xuất bản)');
  });
});
