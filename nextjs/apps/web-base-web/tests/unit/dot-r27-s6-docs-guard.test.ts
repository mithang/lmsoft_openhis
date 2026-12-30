import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const matrix = readFileSync(join(root, 'docs/review100-matrix.md'), 'utf8');
const plan = readFileSync(join(root, 'docs/livecheck112-plan.md'), 'utf8');
const workflow = readFileSync(
  join(root, 'docs/round27-s6-workflow.md'),
  'utf8',
);

/**
 * Vòng 27 slice S6 — khóa trạng thái thật đầu vòng 27 của
 * web-base-web trong tài liệu: PASS-code 112/112, PASS live
 * 112/112 theo trạng thái được giao, slice tài liệu không tự
 * nâng PASS cho mục nào, LC-019 giao diện đã đóng còn defect
 * backend tự-cha đang sửa ở slice S1 vòng 27, cột Name kiểu
 * varchar theo bảng mã GBK mất dấu chờ quyết định migration
 * nvarchar cho môi trường production và không tự làm, sổ vòng
 * review hướng cổng xóa Web MVC chưa đủ 100 vòng, cổng xóa
 * chưa mở vì chưa đủ 100 vòng review thật và parent chưa kiểm
 * chứng xong, cùng danh mục kiểm thử mức tối thiểu 296 file
 * (295 file tại nền 88bd8c97c cộng chính guard này).
 */
describe('vòng 27 slice S6 guard tài liệu và danh mục kiểm thử', () => {
  it('ma trận ghi đúng trạng thái thật vòng 27, không tự nâng PASS', () => {
    expect(matrix).toContain('Vòng 27');
    expect(matrix).toContain('88bd8c97c');
    expect(matrix).toContain('PASS-code | **112/112**');
    expect(matrix).toContain('PASS live | **112/112**');
    expect(matrix).toContain('không tự nâng');
  });

  it('LC-019 giao diện đã đóng, defect backend tự-cha đang sửa ở S1', () => {
    expect(matrix).toContain('LC-019 giao diện đã đóng');
    expect(matrix).toContain(
      'defect backend tự-cha đang sửa ở slice S1 vòng 27',
    );
    expect(plan).toContain('LC-019 giao diện đã đóng');
    expect(plan).toContain(
      'defect backend tự-cha đang sửa ở slice S1 vòng 27',
    );
    expect(workflow).toContain('LC-019 giao diện đã đóng');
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

  it('kế hoạch 112 mục ghi cùng bộ trạng thái vòng 27', () => {
    expect(plan).toContain('Cập nhật vòng 27');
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

  it('danh mục kiểm thử đơn vị không dưới mức tối thiểu 296 file', () => {
    const unitFiles = readdirSync(join(root, 'tests/unit')).filter((name) =>
      name.endsWith('.test.ts'),
    );
    expect(unitFiles.length).toBeGreaterThanOrEqual(296);
    expect(matrix).toContain('**295 file**');
    expect(workflow).toContain('**295 file**');
  });

  it('tài liệu vòng 27 không có ký tự CJK và ghi đủ sáu bước', () => {
    expect(workflow).not.toMatch(/[㐀-鿿]/);
    expect(workflow).toContain('## 1. Planning (kế hoạch)');
    expect(workflow).toContain('## 2. Review (rà soát kế hoạch)');
    expect(workflow).toContain('## 3. Development (thực hiện)');
    expect(workflow).toContain('## 4. Testing (kiểm thử)');
    expect(workflow).toContain('## 5. Review (rà soát sau thực hiện)');
    expect(workflow).toContain('## 6. Publishing (xuất bản)');
    expect(workflow).toContain('dot-r27-baseweb-s6-docs');
    expect(workflow).toContain('tám cây vòng 26');
  });
});
