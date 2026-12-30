import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const matrix = readFileSync(join(root, 'docs/review100-matrix.md'), 'utf8');
const plan = readFileSync(join(root, 'docs/livecheck112-plan.md'), 'utf8');
const workflow = readFileSync(
  join(root, 'docs/round22-s6b-workflow.md'),
  'utf8',
);

/**
 * Vòng 22 slice S6b — khóa trạng thái thật đầu vòng 22 của
 * web-base-web trong tài liệu: PASS-code 112/112, PASS live
 * 75/112, các mục nêu tên LC-040 và LC-042 chờ kiểm tra trực
 * tiếp, LC-055 chờ kiểm tra trực tiếp phần kiểm chứng dữ liệu
 * đầu vào, LC-067, LC-075, LC-077, LC-080 và LC-082 đang sửa
 * phân trang phía trình duyệt, LC-070, LC-071 và LC-072 đang
 * sửa phạm vi tổ chức, đợt L6 sắp chạy, không tự suy tổng
 * PARTIAL hay tổng chưa kiểm tra trực tiếp, bối cảnh
 * web-base-hosp 461/461 mục với pilot 99 PASS cộng 1 PASS*
 * và 0 FAIL, demo PASS, giao diện xanh nước biển chờ user
 * duyệt, hạn chế cột Name kiểu varchar theo bảng mã GBK mất
 * dấu với migration nvarchar chờ quyết định production, và
 * danh mục kiểm thử mức tối thiểu 266 file (265 file tại nền
 * e56d9c9e7 cộng chính guard này).
 */
describe('vòng 22 slice S6b guard tài liệu và danh mục kiểm thử', () => {
  it('ma trận ghi đúng trạng thái thật vòng 22, không tự nâng PASS', () => {
    expect(matrix).toContain('PASS-code | **112/112**');
    expect(matrix).toContain('PASS live | **75/112**');
    expect(matrix).toContain('LC-040 và LC-042');
    expect(matrix).toContain('LC-055');
    expect(matrix).toContain(
      'LC-067, LC-075, LC-077, LC-080 và LC-082',
    );
    expect(matrix).toContain('LC-070, LC-071 và LC-072');
    expect(matrix).toContain('đang sửa trong vòng 22');
    expect(matrix).toContain('Đợt L6');
    expect(matrix).toContain('Sắp chạy');
  });

  it('không tự suy tổng PARTIAL hay tổng chưa kiểm tra trực tiếp', () => {
    expect(matrix).toContain(
      'Không tự suy tổng số mục PARTIAL hay tổng số mục chưa kiểm tra',
    );
    expect(plan).toContain(
      'Không tự suy tổng số mục PARTIAL hay tổng số mục chưa kiểm',
    );
    expect(workflow).toContain('không cộng dồn thành tổng');
    expect(matrix).not.toContain('75 + ');
  });

  it('kế hoạch 112 mục ghi cùng bộ trạng thái vòng 22', () => {
    expect(plan).toContain('PASS-code **112/112**');
    expect(plan).toContain('PASS live **75/112**');
    expect(plan).toContain('LC-040 và');
    expect(plan).toContain('LC-042 chờ kiểm tra trực tiếp');
    expect(plan).toContain('LC-055 kiểm');
    expect(plan).toContain(
      'LC-067, LC-075, LC-077, LC-080 và LC-082',
    );
    expect(plan).toContain('LC-070, LC-071 và LC-072');
    expect(plan).toContain('Đợt L6 sắp chạy');
  });

  it('bối cảnh web-base-hosp và hạn chế cột Name ghi đúng', () => {
    expect(matrix).toContain('**461/461 mục**');
    expect(matrix).toContain('**99 PASS + 1 PASS\\* +');
    expect(matrix).toContain('demo đã PASS');
    expect(matrix).toContain('chờ user duyệt');
    expect(plan).toContain('**461/461');
    expect(matrix).toContain('cột `Name` kiểu `varchar` theo bảng mã');
    expect(matrix).toContain('GBK làm mất dấu tiếng Việt');
    expect(matrix).toContain('`nvarchar` là migration chờ quyết định');
    expect(plan).toContain('chờ quyết định ở môi trường production');
  });

  it('danh mục kiểm thử đơn vị không dưới mức tối thiểu 266 file', () => {
    const unitFiles = readdirSync(join(root, 'tests/unit')).filter((name) =>
      name.endsWith('.test.ts'),
    );
    expect(unitFiles.length).toBeGreaterThanOrEqual(266);
    expect(matrix).toContain('**265 file**');
    expect(plan).toContain('**265 file**');
  });

  it('tài liệu vòng 22 không có ký tự CJK và ghi đủ sáu bước', () => {
    expect(workflow).not.toMatch(/[㐀-鿿]/);
    expect(workflow).toContain('## 1. Planning (kế hoạch)');
    expect(workflow).toContain('## 2. Review (rà soát kế hoạch)');
    expect(workflow).toContain('## 3. Development (thực hiện)');
    expect(workflow).toContain('## 4. Testing (kiểm thử)');
    expect(workflow).toContain('## 5. Review (rà soát sau thực hiện)');
    expect(workflow).toContain('## 6. Publishing (xuất bản)');
    expect(workflow).toContain('từ 41 xuống 36');
  });
});
