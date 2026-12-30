import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const matrix = readFileSync(join(root, 'docs/review100-matrix.md'), 'utf8');
const plan = readFileSync(join(root, 'docs/livecheck112-plan.md'), 'utf8');
const doc = readFileSync(join(root, 'docs/round40-s6-workflow.md'), 'utf8');

/**
 * Vòng 40 slice 6 — khóa tài liệu review của web-base-web: tách
 * bạch số mục ma trận 112/112 mục PASS live từ vòng 24 với số
 * vòng review 40/100 hướng tới 100 vòng thật; mẫu 3 full màn
 * hình đã chốt (thanh trên xanh biển đậm #003087, menu ngang,
 * không sidebar, trắng trong và nghiêm túc, nội dung full màn
 * hình không gom giữa, cấm gradient, cấm thẻ nhiều màu, tham
 * chiếu NHS/TrakCare); token xám mẫu 3 tại nền 17e1df18e
 * (--his-mau3-bg #f0f4f5, --his-mau3-header-grey #e8edee,
 * --his-mau3-border #d8dde0, --his-mau3-control-border #768692,
 * --his-mau3-muted #4c6272, --his-mau3-text #212b32); gradient
 * legacy đã hết hàm chuyển màu tại nền (0 dòng hàm gradient, 19
 * dòng tên biến --his-gradient phẳng một màu); rà dấu tiếng Việt
 * trong 117 file docs không có cụm thiếu dấu thật và không ký tự
 * CJK; Web MVC chưa xóa và cổng xóa chưa mở vì chưa đủ 100 vòng
 * review thật và parent chưa kiểm chứng xong; residual còn lại
 * giữ nguyên, không bịa kết quả chưa kiểm; danh mục kiểm thử mức
 * tối thiểu 368 file (367 file tại nền 17e1df18e cộng chính
 * guard này).
 */
describe('vòng 40 slice 6 guard tài liệu review', () => {
  it('tách bạch số mục 112/112 PASS live từ vòng 24 với số vòng 40/100', () => {
    for (const text of [doc, matrix, plan]) {
      expect(text).toContain('112/112 mục');
      expect(text).toContain('từ vòng 24');
      expect(text).toContain('40/100');
      expect(text).toContain('không thay thế nhau');
    }
    expect(doc).toContain('Tách bạch số mục và số vòng');
    expect(matrix).toContain('PASS-code | **112/112**');
    expect(matrix).toContain('PASS live | **112/112**');
    expect(plan).toContain('Cập nhật vòng 40');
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

  it('token xám mẫu 3 tại nền ghi đúng trong cả ba tài liệu', () => {
    for (const text of [doc, matrix, plan]) {
      expect(text).toContain('--his-mau3-bg');
      expect(text).toContain('#f0f4f5');
      expect(text).toContain('--his-mau3-header-grey');
      expect(text).toContain('#e8edee');
      expect(text).toContain('--his-mau3-border');
      expect(text).toContain('#d8dde0');
      expect(text).toContain('--his-mau3-control-border');
      expect(text).toContain('#768692');
      expect(text).toContain('--his-mau3-muted');
      expect(text).toContain('#4c6272');
      expect(text).toContain('--his-mau3-text');
      expect(text).toContain('#212b32');
    }
    expect(doc).toContain('Token xám mẫu 3 ghi nhận tại nền');
  });

  it('gradient legacy đã hết hàm chuyển màu tại nền, residual đổi tên biến', () => {
    for (const text of [doc, matrix, plan]) {
      expect(text).toContain('0 dòng');
      expect(text).toContain('19 dòng');
      expect(text).toContain('--his-gradient');
      expect(text).toContain('globals.css');
      expect(text).toContain('phẳng một màu');
    }
    expect(doc).toContain('Gradient legacy đã hết hàm chuyển màu tại nền');
  });

  it('rà dấu tiếng Việt trong docs: không cụm thiếu dấu thật, không CJK', () => {
    for (const text of [doc, matrix, plan]) {
      expect(text).toContain('117 file');
      expect(text).toContain('không cụm thiếu dấu thật');
      expect(text).toContain('CJK');
      const stripped = text
        .replace(/```[\s\S]*?```/g, ' ')
        .replace(/`[^`]*`/g, ' ');
      expect(stripped).not.toMatch(/[㐀-鿿]/);
      expect(stripped).not.toMatch(
        /(?<![A-Za-zÀ-ỹ])(khong|duoc|nguoi|benh|chuc|nang|tieng|viet|nhap|khau|quyen|kiem|vong|dinh|thuc)(?![A-Za-zÀ-ỹ])/i,
      );
    }
    expect(doc).toContain('Kiểm tra tiếng Việt có dấu trong tài liệu');
  });

  it('Web MVC chưa xóa và cổng xóa chưa mở vì mới 40/100 vòng', () => {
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
      expect(text).toContain('17e1df18e');
      expect(text).toContain('dot-r40-baseweb-s6-docs');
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

  it('danh mục kiểm thử đơn vị không dưới mức tối thiểu 368 file', () => {
    const unitFiles = readdirSync(join(root, 'tests/unit')).filter((name) =>
      name.endsWith('.test.ts'),
    );
    expect(unitFiles.length).toBeGreaterThanOrEqual(368);
    expect(doc).toContain('**367 file**');
    expect(matrix).toContain('**367 file**');
    expect(plan).toContain('**367');
  });

  it('tài liệu vòng 40 không có ký tự CJK và ghi đủ sáu bước', () => {
    expect(doc).not.toMatch(/[㐀-鿿]/);
    expect(doc).toContain('## 1. Planning (kế hoạch)');
    expect(doc).toContain('## 2. Review (rà soát kế hoạch)');
    expect(doc).toContain('## 3. Development (thực hiện)');
    expect(doc).toContain('## 4. Testing (kiểm thử)');
    expect(doc).toContain('## 5. Review (rà soát sau thực hiện)');
    expect(doc).toContain('## 6. Publishing (xuất bản)');
  });
});
