import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const matrix = readFileSync(join(root, 'docs/review100-matrix.md'), 'utf8');
const plan = readFileSync(join(root, 'docs/livecheck112-plan.md'), 'utf8');
const mau3 = readFileSync(join(root, 'docs/round35-mau3.md'), 'utf8');

/**
 * Vòng 35 slice S6b — khóa quyết định mẫu 3 của user và trạng
 * thái thật đầu vòng 35 của web-base-web trong tài liệu: thanh
 * trên xanh biển đậm #003087, menu ngang, không sidebar, trắng
 * trong và nghiêm túc, nội dung full màn hình không gom giữa,
 * cấm gradient và cấm thẻ nhiều màu; phạm vi 6 slice vòng 35;
 * vòng review 35/100; ma trận 112/112 mục giữ nguyên, slice tài
 * liệu không tự nâng PASS; cổng xóa Web MVC chưa mở vì chưa đủ
 * 100 vòng review thật và parent chưa kiểm chứng xong; danh mục
 * kiểm thử mức tối thiểu 343 file (342 file tại nền cf14fefbf
 * cộng chính guard này). Slice S6 gốc bị chặn tại worktree
 * lmsoft_openhis-r35s6 giữ nguyên, không đụng vào.
 */
describe('vòng 35 slice S6b guard tài liệu mẫu 3', () => {
  it('tài liệu mẫu 3 ghi đúng quyết định của user', () => {
    expect(mau3).toContain('#003087');
    expect(mau3).toContain('menu ngang');
    expect(mau3).toContain('không sidebar');
    expect(mau3).toContain('trắng trong và nghiêm túc');
    expect(mau3).toContain('full màn hình');
    expect(mau3).toContain('không gom');
    expect(mau3).toContain('Cấm gradient');
    expect(mau3).toContain('cấm thẻ nhiều màu');
    expect(matrix).toContain('#003087');
    expect(plan).toContain('#003087');
  });

  it('phạm vi 6 slice vòng 35 ghi đủ branch', () => {
    for (const branch of [
      'dot-r35-baseweb-s1-shell',
      'dot-r35-baseweb-s2-login-home',
      'dot-r35-baseweb-s3-tables',
      'dot-r35-baseweb-s4-components',
      'dot-r35-baseweb-s5-review',
      'dot-r35-baseweb-s6b-docs',
    ]) {
      expect(mau3).toContain(branch);
    }
    expect(mau3).toContain('lmsoft_openhis-r35s6');
    expect(mau3).toContain('cf14fefbf');
  });

  it('vòng review 35/100 và ma trận 112/112 mục giữ nguyên', () => {
    expect(mau3).toContain('35/100');
    expect(mau3).toContain('112/112 mục');
    expect(mau3).toContain('không tự nâng');
    expect(matrix).toContain('Vòng 35');
    expect(matrix).toContain('35/100');
    expect(matrix).toContain('PASS-code | **112/112**');
    expect(matrix).toContain('PASS live | **112/112**');
    expect(plan).toContain('Cập nhật vòng 35');
    expect(plan).toContain('35/100');
    expect(plan).toContain('112/112');
  });

  it('cổng xóa Web MVC chưa mở vì chưa đủ 100 vòng review thật', () => {
    expect(mau3).toContain('Cổng xóa Web MVC chưa mở');
    expect(matrix).toContain('Cổng xóa Web MVC | **Chưa mở**');
    expect(matrix).toContain('chưa đủ');
    expect(matrix).toContain('100 vòng');
    expect(matrix).toContain('parent chưa kiểm chứng xong');
    expect(plan).toContain('Cổng xóa Web MVC **chưa mở**');
  });

  it('residual cột Name giữ nguyên, chờ quyết định migration production', () => {
    expect(mau3).toContain('cột `Name`');
    expect(mau3).toContain('`varchar` theo bảng mã GBK');
    expect(mau3).toContain('mất dấu tiếng Việt');
    expect(mau3).toContain(
      'migration `nvarchar` cho môi trường production',
    );
    expect(mau3).toContain('không tự làm');
  });

  it('danh mục kiểm thử đơn vị không dưới mức tối thiểu 343 file', () => {
    const unitFiles = readdirSync(join(root, 'tests/unit')).filter((name) =>
      name.endsWith('.test.ts'),
    );
    expect(unitFiles.length).toBeGreaterThanOrEqual(343);
    expect(mau3).toContain('**342 file**');
    expect(matrix).toContain('**342 file**');
  });

  it('tài liệu vòng 35 không có ký tự CJK và ghi đủ sáu bước', () => {
    expect(mau3).not.toMatch(/[㐀-鿿]/);
    expect(mau3).toContain('## 1. Planning (kế hoạch)');
    expect(mau3).toContain('## 2. Review (rà soát kế hoạch)');
    expect(mau3).toContain('## 3. Development (thực hiện)');
    expect(mau3).toContain('## 4. Testing (kiểm thử)');
    expect(mau3).toContain('## 5. Review (rà soát sau thực hiện)');
    expect(mau3).toContain('## 6. Publishing (xuất bản)');
  });
});
