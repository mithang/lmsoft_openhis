import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const matrix = readFileSync(join(root, 'docs/review100-matrix.md'), 'utf8');
const plan = readFileSync(join(root, 'docs/livecheck112-plan.md'), 'utf8');
const workflow = readFileSync(
  join(root, 'docs/round26-s6b-workflow.md'),
  'utf8',
);

/**
 * Vòng 26 slice S6b — khóa trạng thái thật đầu vòng 26 của
 * web-base-web trong tài liệu: PASS-code 112/112, PASS live
 * 112/112 theo trạng thái được giao, slice tài liệu không tự
 * nâng PASS cho mục nào, residual LC-019 PASS* còn nợ, residual
 * phân trang tầng API chưa đóng, cột Name kiểu varchar theo
 * bảng mã GBK mất dấu chờ migration nvarchar ở môi trường
 * production và không tự làm, sổ vòng review hướng cổng xóa
 * Web MVC chưa đủ 100 vòng, cổng xóa chưa mở vì chưa đủ 100
 * vòng review thật và parent chưa kiểm chứng xong, cùng danh
 * mục kiểm thử mức tối thiểu 290 file (289 file tại nền
 * 8ff05d67d cộng chính guard này).
 */
describe('vòng 26 slice S6b guard tài liệu và danh mục kiểm thử', () => {
  it('ma trận ghi đúng trạng thái thật vòng 26, không tự nâng PASS', () => {
    expect(matrix).toContain('Vòng 26');
    expect(matrix).toContain('8ff05d67d');
    expect(matrix).toContain('PASS-code | **112/112**');
    expect(matrix).toContain('PASS live | **112/112**');
    expect(matrix).toContain('không tự nâng');
  });

  it('ba residual nêu tên giữ nguyên, không trình bày là đã đóng', () => {
    expect(matrix).toContain('LC-019 | **PASS\\***');
    expect(matrix).toContain('hợp đồng phân trang tầng API');
    expect(matrix).toContain('cột `Name`');
    expect(matrix).toContain('`varchar` theo bảng mã GBK');
    expect(matrix).toContain('mất dấu tiếng Việt');
    expect(matrix).toContain('migration `nvarchar` chờ môi trường production');
    expect(matrix).toContain('không tự làm');
    expect(plan).toContain('LC-019 là **PASS\\***');
    expect(plan).toContain('hợp đồng phân trang tầng API');
    expect(plan).toContain('migration `nvarchar` chờ môi trường production');
    expect(workflow).toContain('LC-019 là **PASS\\***');
  });

  it('kế hoạch 112 mục ghi cùng bộ trạng thái vòng 26', () => {
    expect(plan).toContain('Cập nhật vòng 26');
    expect(plan).toContain('PASS-code **112/112**');
    expect(plan).toContain('PASS live **112/112**');
    expect(plan).toContain('không tự nâng');
  });

  it('sổ vòng review hướng cổng xóa, cổng chưa mở vì chưa đủ 100 vòng', () => {
    expect(matrix).toContain('Sổ vòng review hướng cổng xóa Web MVC');
    expect(matrix).toContain('Cổng xóa Web MVC | **Chưa mở**');
    expect(matrix).toContain('chưa đủ **100 vòng**');
    expect(matrix).toContain('parent chưa kiểm chứng xong');
    expect(plan).toContain('Cổng xóa Web MVC **chưa mở**');
    expect(plan).toContain('chưa đủ **100 vòng**');
    expect(workflow).toContain('Cổng xóa Web MVC **chưa mở**');
  });

  it('danh mục kiểm thử đơn vị không dưới mức tối thiểu 290 file', () => {
    const unitFiles = readdirSync(join(root, 'tests/unit')).filter((name) =>
      name.endsWith('.test.ts'),
    );
    expect(unitFiles.length).toBeGreaterThanOrEqual(290);
    expect(matrix).toContain('**289 file**');
    expect(workflow).toContain('**289 file**');
  });

  it('tài liệu vòng 26 không có ký tự CJK và ghi đủ sáu bước', () => {
    expect(workflow).not.toMatch(/[㐀-鿿]/);
    expect(workflow).toContain('## 1. Planning (kế hoạch)');
    expect(workflow).toContain('## 2. Review (rà soát kế hoạch)');
    expect(workflow).toContain('## 3. Development (thực hiện)');
    expect(workflow).toContain('## 4. Testing (kiểm thử)');
    expect(workflow).toContain('## 5. Review (rà soát sau thực hiện)');
    expect(workflow).toContain('## 6. Publishing (xuất bản)');
    expect(workflow).toContain('dot-r26-baseweb-s6b-docs');
    expect(workflow).toContain('wt-r26-s6-docs');
  });
});
