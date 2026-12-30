import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const matrix = readFileSync(join(root, 'docs/review100-matrix.md'), 'utf8');
const plan = readFileSync(join(root, 'docs/livecheck112-plan.md'), 'utf8');
const workflow = readFileSync(
  join(root, 'docs/round28-s6-workflow.md'),
  'utf8',
);

/**
 * Vòng 28 slice S6 — khóa trạng thái thật đầu vòng 28 của
 * web-base-web trong tài liệu: PASS-code 112/112, PASS live
 * 112/112 theo trạng thái được giao, slice tài liệu không tự
 * nâng PASS cho mục nào, LC-019 chờ kiểm chứng trực tiếp lại
 * phần sửa backend tự-cha đã hợp nhất, cột Name kiểu varchar
 * theo bảng mã GBK mất dấu chờ quyết định migration nvarchar
 * cho môi trường production và không tự làm, sổ vòng review
 * hướng cổng xóa Web MVC chưa đủ 100 vòng, cổng xóa chưa mở vì
 * chưa đủ 100 vòng review thật và parent chưa kiểm chứng xong,
 * cùng danh mục kiểm thử mức tối thiểu 301 file (300 file tại
 * nền 900269683 cộng chính guard này).
 */
describe('vòng 28 slice S6 guard tài liệu và danh mục kiểm thử', () => {
  it('ma trận ghi đúng trạng thái thật vòng 28, không tự nâng PASS', () => {
    expect(matrix).toContain('Vòng 28');
    expect(matrix).toContain('900269683');
    expect(matrix).toContain('PASS-code | **112/112**');
    expect(matrix).toContain('PASS live | **112/112**');
    expect(matrix).toContain('không tự nâng');
  });

  it('LC-019 chờ kiểm chứng trực tiếp lại phần sửa backend tự-cha', () => {
    expect(matrix).toContain(
      'chờ kiểm chứng trực tiếp lại ở vòng 28',
    );
    expect(plan).toContain('chờ kiểm chứng trực tiếp lại ở vòng 28');
    expect(workflow).toContain(
      'chờ kiểm chứng trực tiếp lại ở vòng 28',
    );
  });

  it('residual cột Name giữ nguyên, chờ quyết định migration production', () => {
    expect(matrix).toContain('cột `Name`');
    expect(matrix).toContain('`varchar` theo bảng mã GBK');
    expect(matrix).toContain('mất dấu tiếng Việt');
    expect(matrix).toContain(
      'migration `nvarchar` cho môi trường production',
    );
    expect(matrix).toContain('không tự làm');
    expect(plan).toContain(
      'migration `nvarchar` cho môi trường production',
    );
    expect(workflow).toContain('chờ quyết định migration');
  });

  it('kế hoạch 112 mục ghi cùng bộ trạng thái vòng 28', () => {
    expect(plan).toContain('Cập nhật vòng 28');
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

  it('danh mục kiểm thử đơn vị không dưới mức tối thiểu 301 file', () => {
    const unitFiles = readdirSync(join(root, 'tests/unit')).filter((name) =>
      name.endsWith('.test.ts'),
    );
    expect(unitFiles.length).toBeGreaterThanOrEqual(301);
    expect(matrix).toContain('**300 file**');
    expect(workflow).toContain('**300 file**');
  });

  it('tài liệu vòng 28 không có ký tự CJK và ghi đủ sáu bước', () => {
    expect(workflow).not.toMatch(/[㐀-鿿]/);
    expect(workflow).toContain('## 1. Planning (kế hoạch)');
    expect(workflow).toContain('## 2. Review (rà soát kế hoạch)');
    expect(workflow).toContain('## 3. Development (thực hiện)');
    expect(workflow).toContain('## 4. Testing (kiểm thử)');
    expect(workflow).toContain('## 5. Review (rà soát sau thực hiện)');
    expect(workflow).toContain('## 6. Publishing (xuất bản)');
    expect(workflow).toContain('dot-r28-baseweb-s6-docs');
    expect(workflow).toContain('sáu cây vòng 27');
  });
});
