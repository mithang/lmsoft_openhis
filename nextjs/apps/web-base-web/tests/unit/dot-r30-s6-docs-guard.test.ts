import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const matrix = readFileSync(join(root, 'docs/review100-matrix.md'), 'utf8');
const plan = readFileSync(join(root, 'docs/livecheck112-plan.md'), 'utf8');
const workflow = readFileSync(
  join(root, 'docs/round30-s6-workflow.md'),
  'utf8',
);

/**
 * Vòng 30 slice S6 — khóa trạng thái thật đầu vòng 30 của
 * web-base-web trong tài liệu: PASS-code 112/112, PASS live
 * 112/112 theo trạng thái được giao, slice tài liệu không tự
 * nâng PASS cho mục nào, thăm dò CSRF và chụp ảnh liên kết đổi
 * mật khẩu là việc của web-checker vòng này, cột Name kiểu
 * varchar theo bảng mã GBK mất dấu chờ quyết định migration
 * nvarchar cho môi trường production và không tự làm, sổ vòng
 * review hướng cổng xóa Web MVC chưa đủ 100 vòng, cổng xóa chưa
 * mở vì chưa đủ 100 vòng review thật và parent chưa kiểm chứng
 * xong, cùng danh mục kiểm thử mức tối thiểu 313 file (312 file
 * tại nền 1983409d3 cộng chính guard này).
 */
describe('vòng 30 slice S6 guard tài liệu và danh mục kiểm thử', () => {
  it('ma trận ghi đúng trạng thái thật vòng 30, không tự nâng PASS', () => {
    expect(matrix).toContain('Vòng 30');
    expect(matrix).toContain('1983409d3');
    expect(matrix).toContain('PASS-code | **112/112**');
    expect(matrix).toContain('PASS live | **112/112**');
    expect(matrix).toContain('không tự nâng');
  });

  it('thăm dò CSRF và chụp liên kết đổi mật khẩu là việc của web-checker', () => {
    expect(matrix).toContain('Thăm dò CSRF và chụp ảnh liên kết đổi mật khẩu');
    expect(matrix).toContain('web-checker vòng này');
    expect(plan).toContain('thăm dò\n  CSRF và chụp ảnh liên kết đổi mật khẩu');
    expect(workflow).toContain('thăm dò CSRF và chụp ảnh liên');
    expect(workflow).toContain('kết đổi mật khẩu');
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

  it('kế hoạch 112 mục ghi cùng bộ trạng thái vòng 30', () => {
    expect(plan).toContain('Cập nhật vòng 30');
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

  it('danh mục kiểm thử đơn vị không dưới mức tối thiểu 313 file', () => {
    const unitFiles = readdirSync(join(root, 'tests/unit')).filter((name) =>
      name.endsWith('.test.ts'),
    );
    expect(unitFiles.length).toBeGreaterThanOrEqual(313);
    expect(matrix).toContain('**312 file**');
    expect(workflow).toContain('**312 file**');
  });

  it('tài liệu vòng 30 không có ký tự CJK và ghi đủ sáu bước', () => {
    expect(workflow).not.toMatch(/[㐀-鿿]/);
    expect(workflow).toContain('## 1. Planning (kế hoạch)');
    expect(workflow).toContain('## 2. Review (rà soát kế hoạch)');
    expect(workflow).toContain('## 3. Development (thực hiện)');
    expect(workflow).toContain('## 4. Testing (kiểm thử)');
    expect(workflow).toContain('## 5. Review (rà soát sau thực hiện)');
    expect(workflow).toContain('## 6. Publishing (xuất bản)');
    expect(workflow).toContain('dot-r30-baseweb-s6-docs');
    expect(workflow).toContain('mười hai cây');
  });
});
