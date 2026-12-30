import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const matrix = readFileSync(join(root, 'docs/review100-matrix.md'), 'utf8');
const plan = readFileSync(join(root, 'docs/livecheck112-plan.md'), 'utf8');
const workflow = readFileSync(
  join(root, 'docs/round25-s6-workflow.md'),
  'utf8',
);

/**
 * Vòng 25 slice S6 — khóa trạng thái thật đầu vòng 25 của
 * web-base-web trong tài liệu: PASS-code 112/112, PASS live
 * 112/112 theo trạng thái được giao (sổ vòng 24 chốt 108/112,
 * slice tài liệu không tự nâng mục nào), ba residual nêu tên
 * gồm LC-019 PASS* với thăm dò tự-cha còn nợ, hợp đồng phân
 * trang tầng API chưa đóng và cột Name kiểu varchar theo bảng
 * mã GBK chờ migration production, cổng xóa Web MVC chưa mở vì
 * chưa đủ 100 vòng review thật và parent chưa kiểm chứng xong,
 * bối cảnh web-base-hosp 461/461 mục với pilot 99 PASS cộng 1
 * PASS* và 0 FAIL, demo tối 30/12 PASS sát giờ, giao diện xanh
 * nước biển chờ user duyệt, và danh mục kiểm thử mức tối thiểu
 * 284 file (283 file tại nền 6bd1c3c86 cộng chính guard này).
 */
describe('vòng 25 slice S6 guard tài liệu và danh mục kiểm thử', () => {
  it('ma trận ghi đúng trạng thái thật vòng 25, không tự nâng PASS', () => {
    expect(matrix).toContain('PASS-code | **112/112**');
    expect(matrix).toContain('PASS live | **112/112**');
    expect(matrix).toContain('Sổ vòng 24 chốt PASS live 108/112');
    expect(matrix).toContain('không tự nâng');
    expect(matrix).toContain('6bd1c3c86');
  });

  it('ba residual nêu tên giữ nguyên, không trình bày là đã đóng', () => {
    expect(matrix).toContain('LC-019 | **PASS\\***');
    expect(matrix).toContain('thăm dò tự-cha còn nợ');
    expect(matrix).toContain('hợp đồng phân trang tầng API');
    expect(matrix).toContain('cột `Name`');
    expect(matrix).toContain('`varchar` theo bảng mã GBK');
    expect(matrix).toContain('migration chờ môi trường production');
    expect(plan).toContain('LC-019 là **PASS\\***');
    expect(plan).toContain('hợp đồng phân trang tầng API');
    expect(plan).toContain('migration chờ môi trường production');
    expect(workflow).toContain('LC-019 là **PASS\\***');
  });

  it('kế hoạch 112 mục ghi cùng bộ trạng thái vòng 25', () => {
    expect(plan).toContain('PASS-code **112/112**');
    expect(plan).toContain('PASS live **112/112**');
    expect(plan).toContain('Sổ vòng 24 chốt');
    expect(plan).toContain('108/112');
  });

  it('cổng xóa Web MVC chưa mở vì chưa đủ 100 vòng và parent chưa kiểm chứng', () => {
    expect(matrix).toContain('Cổng xóa Web MVC | **Chưa mở**');
    expect(matrix).toContain('chưa đủ **100 vòng**');
    expect(matrix).toContain('parent chưa kiểm chứng xong');
    expect(plan).toContain('Cổng xóa Web MVC **chưa mở**');
    expect(plan).toContain('chưa đủ **100 vòng**');
    expect(workflow).toContain('Cổng xóa Web MVC **chưa mở**');
  });

  it('bối cảnh web-base-hosp ghi đúng, chờ user duyệt giao diện', () => {
    expect(matrix).toContain('**461/461 mục**');
    expect(matrix).toContain('**99 PASS + 1 PASS\\* + 0');
    expect(matrix).toContain('demo tối 30/12 đã PASS sát giờ');
    expect(matrix).toContain('chờ user duyệt');
    expect(plan).toContain('**461/461');
    expect(plan).toContain('demo tối');
  });

  it('danh mục kiểm thử đơn vị không dưới mức tối thiểu 284 file', () => {
    const unitFiles = readdirSync(join(root, 'tests/unit')).filter((name) =>
      name.endsWith('.test.ts'),
    );
    expect(unitFiles.length).toBeGreaterThanOrEqual(284);
    expect(matrix).toContain('**283 file**');
    expect(plan).toContain('**283');
    expect(workflow).toContain('**283 file**');
  });

  it('tài liệu vòng 25 không có ký tự CJK và ghi đủ sáu bước', () => {
    expect(workflow).not.toMatch(/[㐀-鿿]/);
    expect(workflow).toContain('## 1. Planning (kế hoạch)');
    expect(workflow).toContain('## 2. Review (rà soát kế hoạch)');
    expect(workflow).toContain('## 3. Development (thực hiện)');
    expect(workflow).toContain('## 4. Testing (kiểm thử)');
    expect(workflow).toContain('## 5. Review (rà soát sau thực hiện)');
    expect(workflow).toContain('## 6. Publishing (xuất bản)');
    expect(workflow).toContain('39 cây');
    expect(workflow).toContain('6bd1c3c86');
  });
});
