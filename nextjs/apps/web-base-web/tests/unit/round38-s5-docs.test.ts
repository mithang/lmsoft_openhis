import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const matrix = readFileSync(join(root, 'docs/review100-matrix.md'), 'utf8');
const plan = readFileSync(join(root, 'docs/livecheck112-plan.md'), 'utf8');
const doc = readFileSync(join(root, 'docs/round38-s5-workflow.md'), 'utf8');

/**
 * Vòng 38 slice S5 — khóa tài liệu review của web-base-web: mẫu 3
 * full màn hình đã chốt (thanh trên xanh biển đậm #003087, menu
 * ngang, không sidebar, trắng trong và nghiêm túc, nội dung full
 * màn hình không gom giữa, cấm gradient, cấm thẻ nhiều màu, tham
 * chiếu NHS/TrakCare); mục tiêu đồng bộ manifest/icon về #003087
 * ở slice S2, tại nền vẫn là màu cũ #073B5C; parent dọn 41
 * worktree đã hợp nhất giải phóng khoảng 11GB; RAM gate heap1536
 * và bộ nhớ khả dụng tối thiểu 1400MB; tách bạch số mục ma trận
 * 112/112 mục PASS live với số vòng review 38/100; cổng xóa Web
 * MVC chưa mở vì chưa đủ 100 vòng review thật và parent chưa kiểm
 * chứng xong; residual còn lại giữ nguyên, không bịa kết quả chưa
 * kiểm; danh mục kiểm thử mức tối thiểu 360 file (359 file tại
 * nền 99c1cb015 cộng chính guard này).
 */
describe('vòng 38 slice S5 guard tài liệu review', () => {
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

  it('manifest/icon đồng bộ #003087 là mục tiêu slice S2, nền vẫn màu cũ', () => {
    for (const text of [doc, matrix, plan]) {
      expect(text).toContain('manifest/icon');
      expect(text).toContain('#073B5C');
    }
    expect(doc).toContain('dot-r38-baseweb-s2-manifest-icon');
    expect(doc).toContain('không tự tuyên bố');
    expect(plan).toContain('không tự tuyên bố đã đồng bộ xong');
  });

  it('dọn 41 worktree đã hợp nhất giải phóng khoảng 11GB', () => {
    for (const text of [doc, matrix, plan]) {
      expect(text).toContain('41 worktree');
      expect(text).toContain('11GB');
      expect(text).toContain('HO71');
    }
    expect(doc).toContain('worktree chưa hợp nhất');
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

  it('tách bạch số mục 112/112 với số vòng 38/100', () => {
    expect(doc).toContain('112/112 mục');
    expect(doc).toContain('38/100');
    expect(doc).toContain('Tách bạch số mục và số vòng');
    expect(doc).toContain('không thay thế nhau');
    expect(matrix).toContain('Vòng 38');
    expect(matrix).toContain('38/100');
    expect(matrix).toContain('PASS-code | **112/112**');
    expect(matrix).toContain('PASS live | **112/112**');
    expect(plan).toContain('Cập nhật vòng 38');
    expect(plan).toContain('38/100');
    expect(plan).toContain('112/112 mục');
  });

  it('không tự nâng PASS và không bịa kết quả chưa kiểm', () => {
    expect(doc).toContain('không tự nâng');
    expect(doc).toContain('không bịa kết quả chưa kiểm');
    expect(matrix).toContain('không bịa kết');
    expect(plan).toContain('không bịa kết quả chưa kiểm');
    expect(doc).toContain('99c1cb015');
    expect(doc).toContain('dot-r38-baseweb-s5-docs');
  });

  it('cổng xóa Web MVC chưa mở vì mới 38/100 vòng review thật', () => {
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

  it('danh mục kiểm thử đơn vị không dưới mức tối thiểu 360 file', () => {
    const unitFiles = readdirSync(join(root, 'tests/unit')).filter((name) =>
      name.endsWith('.test.ts'),
    );
    expect(unitFiles.length).toBeGreaterThanOrEqual(360);
    expect(doc).toContain('**359 file**');
    expect(matrix).toContain('**359 file**');
    expect(plan).toContain('**359');
  });

  it('tài liệu vòng 38 không có ký tự CJK và ghi đủ sáu bước', () => {
    expect(doc).not.toMatch(/[\u3400-\u9fff]/);
    expect(doc).toContain('## 1. Planning (kế hoạch)');
    expect(doc).toContain('## 2. Review (rà soát kế hoạch)');
    expect(doc).toContain('## 3. Development (thực hiện)');
    expect(doc).toContain('## 4. Testing (kiểm thử)');
    expect(doc).toContain('## 5. Review (rà soát sau thực hiện)');
    expect(doc).toContain('## 6. Publishing (xuất bản)');
  });
});
