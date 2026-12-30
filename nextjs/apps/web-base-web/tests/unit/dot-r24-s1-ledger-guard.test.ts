import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const matrix = readFileSync(join(root, 'docs/review100-matrix.md'), 'utf8');
const plan = readFileSync(join(root, 'docs/livecheck112-plan.md'), 'utf8');
const workflow = readFileSync(
  join(root, 'docs/round24-s1-workflow.md'),
  'utf8',
);

/**
 * Vòng 24 slice S1 — sổ PASS live từng mục LC-001 đến LC-112
 * chốt 108/112 ở vòng 24. Cập nhật vòng 36 S1: từ vòng 25 tài
 * liệu chính ghi PASS-code 112/112 và PASS live 112/112 trên
 * mẫu số hiệu lực 112, residual nêu tên, cổng xóa Web MVC
 * chưa mở vì chưa đủ 100 vòng review thật và parent chưa
 * kiểm chứng phê duyệt. Guard khóa đúng trạng thái tài liệu
 * hiện tại, không quay lại số 108/112 làm trạng thái hiện hành.
 */
describe('guard sổ PASS live 112/112 (cập nhật vòng 36 S1)', () => {
  it('ma trận và kế hoạch cùng ghi 112/112, cổng xóa chưa mở', () => {
    for (const doc of [matrix, plan]) {
      expect(doc).toContain('112/112');
      expect(doc).toContain('100 vòng');
      expect(doc).not.toMatch(/[㐀-鿿]/);
    }
    expect(matrix).toContain('PASS live | **112/112**');
    expect(matrix).toContain('Cổng xóa Web MVC | **Chưa mở**');
    expect(plan).toContain(
      'Cập nhật vòng 25: PASS-code 112/112, PASS live 112/112',
    );
    expect(plan).toContain('Cổng xóa Web MVC **chưa mở**');
  });

  it('lịch sử vòng 24 giữ nguyên: sổ chốt 108/112, bốn mục cuối nêu tên', () => {
    expect(plan).toContain('Sổ vòng 24 chốt');
    expect(plan).toContain('PASS live 108/112');
    expect(plan).toContain('LC-090');
    expect(plan).toContain('LC-094');
    expect(workflow).toContain('108/112');
  });

  it('residual không bị số 112/112 che: LC-019, phân trang API, cột Name', () => {
    expect(plan).toContain('LC-019');
    expect(plan).toContain('nvarchar');
    expect(matrix).toContain('nvarchar');
  });

  it('quy trình vòng 24 ghi đủ sáu bước', () => {
    expect(workflow).toContain('## 1. Planning (kế hoạch)');
    expect(workflow).toContain('## 2. Review (rà soát kế hoạch)');
    expect(workflow).toContain('## 3. Development (thực hiện)');
    expect(workflow).toContain('## 4. Testing (kiểm thử)');
    expect(workflow).toContain('## 5. Review (rà soát sau thực hiện)');
    expect(workflow).toContain('## 6. Publishing (xuất bản)');
  });
});
