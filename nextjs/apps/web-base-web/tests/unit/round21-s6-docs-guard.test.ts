import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const matrix = readFileSync(join(root, 'docs/review100-matrix.md'), 'utf8');
const plan = readFileSync(join(root, 'docs/livecheck112-plan.md'), 'utf8');
const workflow = readFileSync(
  join(root, 'docs/round21-s6-workflow.md'),
  'utf8',
);

/**
 * Vòng 21 slice S6 — khóa trạng thái thật đầu vòng 21 của
 * web-base-web trong tài liệu: PASS-code 112/112, PASS live
 * 56/112, PARTIAL 8/112 là LC-016, LC-023, LC-040, LC-042,
 * LC-050, LC-052, LC-055 và LC-058 chờ quyết đường kiểm, chưa
 * kiểm tra trực tiếp 48/112, đợt L5 là mục tiêu vòng 21 với
 * trần 76/112 và danh mục kiểm thử mức tối thiểu 260 file
 * (259 file tại nền c6294d298 cộng chính guard này).
 */
describe('vòng 21 slice S6 guard tài liệu và danh mục kiểm thử', () => {
  it('ma trận ghi đúng trạng thái thật vòng 21, không tự nâng PASS', () => {
    expect(matrix).toContain('PASS live | **56/112**');
    expect(matrix).toContain('PARTIAL tầng kiểm tra trực tiếp | **8/112**');
    expect(matrix).toContain(
      'LC-016, LC-023, LC-040, LC-042, LC-050, LC-052, LC-055 và LC-058',
    );
    expect(matrix).toContain('chờ quyết đường kiểm');
    expect(matrix).toContain('Chưa kiểm tra trực tiếp | **48/112**');
    expect(matrix).toContain('56 + 8 + 48 = 112');
  });

  it('đợt L5 là mục tiêu vòng 21 với trần 76/112, chưa phải kết quả', () => {
    expect(matrix).toContain('mục tiêu vòng 21');
    expect(matrix).toContain('LC-065 đến LC-084');
    expect(matrix).toContain('**76/112**');
    expect(plan).toContain('**76/112**');
    expect(workflow).toContain('56 + 20 = 76');
  });

  it('kế hoạch 112 mục ghi cùng bộ số vòng 21', () => {
    expect(plan).toContain('PASS live **56/112**');
    expect(plan).toContain('kiểm tra trực tiếp 8/112 là LC-016');
    expect(plan).toContain('chưa kiểm tra trực tiếp 48/112');
  });

  it('danh mục kiểm thử đơn vị không dưới mức tối thiểu 260 file', () => {
    const unitFiles = readdirSync(join(root, 'tests/unit')).filter((name) =>
      name.endsWith('.test.ts'),
    );
    expect(unitFiles.length).toBeGreaterThanOrEqual(260);
    expect(matrix).toContain('**259 file**');
  });

  it('tài liệu vòng 21 không có ký tự CJK', () => {
    expect(workflow).not.toMatch(/[㐀-鿿]/);
  });
});
