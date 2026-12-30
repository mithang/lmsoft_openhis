import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const matrix = readFileSync(join(root, 'docs/review100-matrix.md'), 'utf8');
const plan = readFileSync(join(root, 'docs/livecheck112-plan.md'), 'utf8');
const doc = readFileSync(join(root, 'docs/round39-s6-workflow.md'), 'utf8');

/**
 * Vòng 39 slice 6 — khóa tài liệu review của web-base-web: tách
 * bạch số mục ma trận 112/112 mục PASS live từ vòng 24 với số
 * vòng review 39/100 hướng tới 100 vòng thật; mẫu 3 full màn
 * hình đã chốt (thanh trên xanh biển đậm #003087, menu ngang,
 * không sidebar, trắng trong và nghiêm túc, nội dung full màn
 * hình không gom giữa, cấm gradient, cấm thẻ nhiều màu, tham
 * chiếu NHS/TrakCare); gradient legacy còn 15 dòng gradient và
 * 19 dòng biến --his-gradient trong globals.css tại nền
 * 2ba303b0a, đang xóa ở slice 1 vòng 39, chưa tuyên bố đã xóa
 * xong; manifest/icon đã đồng bộ #003087 tại nền, sửa ghi nhận
 * lệch vòng 38 về màu cũ #073B5C; Web MVC chưa xóa và cổng xóa
 * chưa mở vì chưa đủ 100 vòng review thật và parent chưa kiểm
 * chứng xong; residual còn lại giữ nguyên, không bịa kết quả
 * chưa kiểm; danh mục kiểm thử mức tối thiểu 362 file (361 file
 * tại nền 2ba303b0a cộng chính guard này).
 */
describe('vòng 39 slice 6 guard tài liệu review', () => {
  it('tách bạch số mục 112/112 PASS live từ vòng 24 với số vòng 39/100', () => {
    for (const text of [doc, matrix, plan]) {
      expect(text).toContain('112/112 mục');
      expect(text).toContain('từ vòng 24');
      expect(text).toContain('39/100');
      expect(text).toContain('không thay thế nhau');
    }
    expect(doc).toContain('Tách bạch số mục và số vòng');
    expect(matrix).toContain('PASS-code | **112/112**');
    expect(matrix).toContain('PASS live | **112/112**');
    expect(plan).toContain('Cập nhật vòng 39');
  });

  it('mẫu 3 full màn hình đã chốt ghi đúng trong cả ba tài liệu', () => {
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
    expect(doc).toContain('Mẫu 3 full màn hình đã chốt');
  });

  it('gradient legacy tại nền đang xóa ở slice 1, chưa tuyên bố xong', () => {
    for (const text of [doc, matrix, plan]) {
      expect(text).toContain('15 dòng');
      expect(text).toContain('19 dòng');
      expect(text).toContain('--his-gradient');
      expect(text).toContain('globals.css');
      expect(text).toContain('slice 1');
    }
    expect(doc).toContain('Gradient legacy đang xóa ở slice 1 vòng 39');
    expect(doc).toContain('không tự tuyên bố đã xóa');
    expect(plan).toContain('không tự tuyên bố đã xóa xong');
  });

  it('manifest/icon đã đồng bộ #003087, sửa ghi nhận lệch vòng 38', () => {
    for (const text of [doc, matrix, plan]) {
      expect(text).toContain('manifest/icon');
      expect(text).toContain('đã đồng bộ `#003087`');
      expect(text).toContain('#073B5C');
    }
    expect(doc).toContain('lệch so với code thật');
    expect(matrix).toContain('lệch so với code thật');
  });

  it('Web MVC chưa xóa và cổng xóa chưa mở vì mới 39/100 vòng', () => {
    for (const text of [doc, matrix, plan]) {
      expect(text).toContain('Newtouch.HIS.Base.Web');
      expect(text).toContain('chưa đủ 100');
      expect(text).toContain('parent chưa kiểm chứng xong');
    }
    expect(doc).toContain('Cổng xóa Web MVC chưa mở');
    expect(doc).toContain('Web MVC gốc chưa xóa');
    expect(matrix).toContain('Cổng xóa Web MVC | **Chưa mở**');
    expect(plan).toContain('Cổng xóa Web MVC **chưa mở**');
    expect(plan).toContain('Web MVC gốc chưa xóa');
  });

  it('RAM gate heap1536, tối thiểu 1400MB, không ép dựng dưới cổng', () => {
    for (const text of [doc, matrix, plan]) {
      expect(text).toContain('RAM gate');
      expect(text).toContain('heap1536');
      expect(text).toContain('1400MB');
      expect(text).toContain('một bản dựng tại một thời điểm');
    }
    expect(doc).toContain('không ép dựng');
  });

  it('không tự nâng PASS và không bịa kết quả chưa kiểm', () => {
    for (const text of [doc, matrix, plan]) {
      expect(text).toContain('không tự nâng');
      expect(text).toContain('không bịa');
      expect(text).toContain('2ba303b0a');
      expect(text).toContain('dot-r39-baseweb-s6-docs');
      expect(text).toContain('HO71');
    }
    expect(doc).toContain('không bịa kết quả chưa kiểm');
  });

  it('residual còn lại giữ nguyên, không bị số 112/112 che đi', () => {
    expect(doc).toContain('cột `Name`');
    expect(doc).toContain('`varchar` theo bảng mã');
    expect(doc).toContain('mất dấu tiếng Việt');
    expect(doc).toContain(
      'migration `nvarchar` cho môi trường production',
    );
    expect(doc).toContain('LC-019');
    expect(doc).toContain('Login/GetUALoginAddres');
    expect(matrix).toContain('Residual còn lại giữ nguyên');
    expect(plan).toContain('Residual còn lại');
  });

  it('danh mục kiểm thử đơn vị không dưới mức tối thiểu 362 file', () => {
    const unitFiles = readdirSync(join(root, 'tests/unit')).filter((name) =>
      name.endsWith('.test.ts'),
    );
    expect(unitFiles.length).toBeGreaterThanOrEqual(362);
    expect(doc).toContain('**361 file**');
    expect(matrix).toContain('**361 file**');
    expect(plan).toContain('**361');
  });

  it('tài liệu vòng 39 không có ký tự CJK và ghi đủ sáu bước', () => {
    expect(doc).not.toMatch(/[㐀-鿿]/);
    expect(doc).toContain('## 1. Planning (kế hoạch)');
    expect(doc).toContain('## 2. Review (rà soát kế hoạch)');
    expect(doc).toContain('## 3. Development (thực hiện)');
    expect(doc).toContain('## 4. Testing (kiểm thử)');
    expect(doc).toContain('## 5. Review (rà soát sau thực hiện)');
    expect(doc).toContain('## 6. Publishing (xuất bản)');
  });
});
