import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const matrix = readFileSync(join(root, 'docs/review100-matrix.md'), 'utf8');
const plan = readFileSync(join(root, 'docs/livecheck112-plan.md'), 'utf8');
const workflow = readFileSync(
  join(root, 'docs/round34-s6b-workflow.md'),
  'utf8',
);

/**
 * Vòng 34 slice S6b — khóa trạng thái thật đầu vòng 34 của
 * web-base-web trong tài liệu: PASS-code 112/112, PASS live
 * 112/112 theo trạng thái được giao, slice tài liệu không tự
 * nâng PASS cho mục nào, cột Name kiểu varchar theo bảng mã GBK
 * mất dấu chờ quyết định migration nvarchar cho môi trường
 * production và không tự làm, sổ vòng review hướng cổng xóa
 * Web MVC chưa đủ 100 vòng, cổng xóa chưa mở vì chưa đủ 100
 * vòng review thật và parent chưa kiểm chứng xong, cùng danh
 * mục kiểm thử mức tối thiểu 337 file (336 file tại nền
 * efeccfbee cộng chính guard này). Slice S6 gốc bị chặn tại
 * wt-r34-s6 giữ nguyên, không đụng vào.
 */
describe('vòng 34 slice S6b guard tài liệu và danh mục kiểm thử', () => {
  it('ma trận ghi đúng trạng thái thật vòng 34, không tự nâng PASS', () => {
    expect(matrix).toContain('Vòng 34');
    expect(matrix).toContain('efeccfbee');
    expect(matrix).toContain('PASS-code | **112/112**');
    expect(matrix).toContain('PASS live | **112/112**');
    expect(matrix).toContain('không tự nâng');
    expect(matrix).toContain('dot-r34-baseweb-s6b-docs');
    expect(matrix).toContain('wt-r34-s6');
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

  it('kế hoạch 112 mục ghi cùng bộ trạng thái vòng 34', () => {
    expect(plan).toContain('Cập nhật vòng 34');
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

  it('danh mục kiểm thử đơn vị không dưới mức tối thiểu 337 file', () => {
    const unitFiles = readdirSync(join(root, 'tests/unit')).filter((name) =>
      name.endsWith('.test.ts'),
    );
    expect(unitFiles.length).toBeGreaterThanOrEqual(337);
    expect(matrix).toContain('**336 file**');
    expect(workflow).toContain('**336 file**');
  });

  it('tài liệu vòng 34 không có ký tự CJK và ghi đủ sáu bước', () => {
    expect(workflow).not.toMatch(/[㐀-鿿]/);
    expect(workflow).toContain('## 1. Planning (kế hoạch)');
    expect(workflow).toContain('## 2. Review (rà soát kế hoạch)');
    expect(workflow).toContain('## 3. Development (thực hiện)');
    expect(workflow).toContain('## 4. Testing (kiểm thử)');
    expect(workflow).toContain('## 5. Review (rà soát sau thực hiện)');
    expect(workflow).toContain('## 6. Publishing (xuất bản)');
    expect(workflow).toContain('dot-r34-baseweb-s6b-docs');
    expect(workflow).toContain('sáu cây vòng 33');
    expect(workflow).toContain('wt-r14-*');
  });
});
