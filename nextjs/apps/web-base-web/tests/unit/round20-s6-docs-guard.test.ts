import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const matrix = readFileSync(join(root, 'docs/review100-matrix.md'), 'utf8');
const plan = readFileSync(join(root, 'docs/livecheck112-plan.md'), 'utf8');
const workflow = readFileSync(
  join(root, 'docs/round20-s6-workflow.md'),
  'utf8',
);

/**
 * Vòng 20 slice S6 — khóa trạng thái thật mở vòng 20 của
 * web-base-web trong tài liệu: PASS-code 112/112, PASS live
 * 37/112, PARTIAL 2/112 là LC-016 và LC-023 chờ quyết đường
 * kiểm, chưa kiểm tra trực tiếp 73/112, đợt L4 là mục tiêu vòng
 * 20 với trần 62/112, bối cảnh demo web-base-hosp và danh mục
 * kiểm thử mức tối thiểu 254 file tại nền 54c209b75.
 */
describe('vòng 20 slice S6 guard tài liệu và danh mục kiểm thử', () => {
  it('ma trận ghi đúng trạng thái thật vòng 20, không tự nâng PASS', () => {
    expect(matrix).toContain('PASS live | **37/112**');
    expect(matrix).toContain('PARTIAL tầng kiểm tra trực tiếp | **2/112**');
    expect(matrix).toContain('LC-016 và LC-023');
    expect(matrix).toContain('chờ quyết đường kiểm');
    expect(matrix).toContain('Chưa kiểm tra trực tiếp | **73/112**');
    expect(matrix).toContain('37 + 2 + 73 = 112');
  });

  it('đợt L4 là mục tiêu vòng 20 với trần 62/112, chưa phải kết quả', () => {
    expect(matrix).toContain('mục tiêu vòng 20');
    expect(matrix).toContain('LC-040 đến LC-064');
    expect(matrix).toContain('**62/112**');
    expect(plan).toContain('**62/112**');
    expect(workflow).toContain('37 + 25 = 62');
  });

  it('kế hoạch 112 mục ghi cùng bộ số vòng 20', () => {
    expect(plan).toContain('PASS live **37/112**');
    expect(plan).toContain('kiểm tra trực tiếp 2/112 là LC-016');
    expect(plan).toContain('chưa kiểm tra trực tiếp 73/112');
  });

  it('bối cảnh web-base-hosp ghi đúng, giao diện ocean chờ user duyệt', () => {
    expect(matrix).toContain('461/461');
    expect(matrix).toContain('99 PASS + 1 PASS\\*');
    expect(workflow).toContain('chờ user duyệt');
  });

  it('danh mục kiểm thử đơn vị không dưới mức tối thiểu 254 file', () => {
    const unitFiles = readdirSync(join(root, 'tests/unit')).filter((name) =>
      name.endsWith('.test.ts'),
    );
    expect(unitFiles.length).toBeGreaterThanOrEqual(254);
    expect(matrix).toContain('**254 file**');
  });

  it('tài liệu vòng 20 không có ký tự CJK', () => {
    expect(workflow).not.toMatch(/[㐀-鿿]/);
  });
});
