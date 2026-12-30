import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const matrix = readFileSync(join(root, 'docs/review100-matrix.md'), 'utf8');
const plan = readFileSync(join(root, 'docs/livecheck112-plan.md'), 'utf8');
const workflow = readFileSync(
  join(root, 'docs/round24-s6-workflow.md'),
  'utf8',
);

/**
 * Vòng 24 slice S6 — khóa trạng thái thật đầu vòng 24 của
 * web-base-web trong tài liệu: PASS-code 112/112, PASS live
 * 88/112 giữ nguyên như đầu vòng 23 (sáu slice vòng 23 đã hợp
 * nhất không tự nâng PASS live), kế hoạch kiểm tra trực tiếp
 * lại LC-090 đến LC-094, nhóm phân trang phía trình duyệt
 * LC-067, LC-075, LC-077, LC-080 và LC-082, lưới chẩn đoán
 * LC-070, LC-071 và LC-072, đợt L7 LC-100 đến LC-112, trần
 * tuyệt đối 112/112 không suy tổng PARTIAL hay tổng chưa kiểm
 * tra trực tiếp, các mục PARTIAL còn lại giữ nguyên, bối cảnh
 * web-base-hosp 461/461 mục với pilot 99 PASS cộng 1 PASS* và
 * 0 FAIL, demo tối 30/12 PASS sát giờ, giao diện xanh nước
 * biển chờ user duyệt, và danh mục kiểm thử mức tối thiểu 278
 * file (277 file tại nền fe5f4c6db cộng chính guard này).
 */
describe('vòng 24 slice S6 guard tài liệu và danh mục kiểm thử', () => {
  it('ma trận ghi đúng trạng thái thật vòng 24, không tự nâng PASS', () => {
    expect(matrix).toContain('PASS-code | **112/112**');
    expect(matrix).toContain('PASS live | **88/112**, giữ nguyên');
    expect(matrix).toContain('LC-090 đến LC-094');
    expect(matrix).toContain(
      'LC-067, LC-075, LC-077, LC-080 và LC-082',
    );
    expect(matrix).toContain('LC-070, LC-071 và LC-072');
    expect(matrix).toContain('LC-100 đến LC-112');
    expect(matrix).toContain('kiểm tra trực tiếp lại trong vòng 24');
    expect(matrix).toContain('kiểm tra trực tiếp trong vòng 24');
    expect(matrix).toContain('sáu slice vòng 23 đã hợp nhất');
  });

  it('trần tuyệt đối 112/112, không suy tổng PARTIAL', () => {
    expect(matrix).toContain('Trần tuyệt đối không vượt **112/112**');
    expect(matrix).toContain(
      'không tự suy tổng số mục PARTIAL hay tổng số',
    );
    expect(plan).toContain('Không tự suy');
    expect(plan).toContain('tổng số mục PARTIAL');
    expect(workflow).toContain('không cộng máy');
    expect(matrix).toContain('các mục PARTIAL');
    expect(matrix).toContain('còn lại ngoài');
    expect(matrix).toContain('phạm vi vòng 24');
    expect(matrix).not.toContain('88 + 26');
  });

  it('kế hoạch 112 mục ghi cùng bộ trạng thái vòng 24', () => {
    expect(plan).toContain('PASS-code **112/112**');
    expect(plan).toContain('PASS live **88/112**');
    expect(plan).toContain('năm mục LC-090 đến LC-094');
    expect(plan).toContain(
      'LC-067, LC-075, LC-077, LC-080 và',
    );
    expect(plan).toContain('LC-070, LC-071 và LC-072');
    expect(plan).toContain('đợt L7 đủ mười ba mục LC-100 đến LC-112');
  });

  it('bối cảnh web-base-hosp ghi đúng, chờ user duyệt giao diện', () => {
    expect(matrix).toContain('**461/461 mục**');
    expect(matrix).toContain('**99 PASS + 1 PASS\\* + 0');
    expect(matrix).toContain('demo tối 30/12 đã PASS sát giờ');
    expect(matrix).toContain('chờ user duyệt');
    expect(plan).toContain('**461/461');
    expect(plan).toContain('demo tối');
  });

  it('danh mục kiểm thử đơn vị không dưới mức tối thiểu 278 file', () => {
    const unitFiles = readdirSync(join(root, 'tests/unit')).filter((name) =>
      name.endsWith('.test.ts'),
    );
    expect(unitFiles.length).toBeGreaterThanOrEqual(278);
    expect(matrix).toContain('**277 file**');
    expect(plan).toContain('**277');
    expect(workflow).toContain('**277 file**');
  });

  it('tài liệu vòng 24 không có ký tự CJK và ghi đủ sáu bước', () => {
    expect(workflow).not.toMatch(/[㐀-鿿]/);
    expect(workflow).toContain('## 1. Planning (kế hoạch)');
    expect(workflow).toContain('## 2. Review (rà soát kế hoạch)');
    expect(workflow).toContain('## 3. Development (thực hiện)');
    expect(workflow).toContain('## 4. Testing (kiểm thử)');
    expect(workflow).toContain('## 5. Review (rà soát sau thực hiện)');
    expect(workflow).toContain('## 6. Publishing (xuất bản)');
    expect(workflow).toContain('35 cây');
    expect(workflow).toContain('fe5f4c6db');
  });
});
