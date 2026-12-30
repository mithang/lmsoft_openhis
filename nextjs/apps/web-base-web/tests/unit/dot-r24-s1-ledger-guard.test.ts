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
 * Vòng 24 slice S1 — khóa sổ PASS live từng mục LC-001 đến
 * LC-112 đối chiếu từ báo cáo kiểm tra trực tiếp vòng 13 đến
 * 23: tổng đúng 108/112, bốn mục PARTIAL LC-090, LC-091,
 * LC-092 và LC-094, gốc lệch một mục ở tiêu đề đợt L5 vòng 21
 * (ghi 13 PASS nhưng bảng từng mục chỉ có 12 PASS và 8
 * PARTIAL), nên đầu vòng 22 đúng 74/112 và đầu vòng 23 đúng
 * 87/112 thay vì 75/112 và 88/112 đã ghi lịch sử.
 */
describe('vòng 24 slice S1 guard sổ PASS live 108/112', () => {
  const start = matrix.indexOf('<!-- so-pass-live-vong24-bat-dau -->');
  const end = matrix.indexOf('<!-- so-pass-live-vong24-ket-thuc -->');
  const ledger = matrix.slice(start, end);
  const rows = [...ledger.matchAll(/\| (LC-\d{3}) \| (PASS live|PARTIAL) \| vòng (\d+) /g)];

  it('sổ đủ 112 mã duy nhất LC-001 đến LC-112', () => {
    expect(start).toBeGreaterThan(-1);
    expect(end).toBeGreaterThan(start);
    expect(rows).toHaveLength(112);
    const codes = rows.map((row) => row[1]);
    expect(new Set(codes).size).toBe(112);
    for (let i = 1; i <= 112; i += 1) {
      expect(codes).toContain(`LC-${String(i).padStart(3, '0')}`);
    }
  });

  it('đúng 108 mục PASS live và bốn mục PARTIAL nêu tên', () => {
    const pass = rows.filter((row) => row[2] === 'PASS live');
    const partial = rows.filter((row) => row[2] === 'PARTIAL');
    expect(pass).toHaveLength(108);
    expect(partial.map((row) => row[1])).toEqual([
      'LC-090',
      'LC-091',
      'LC-092',
      'LC-094',
    ]);
    expect(pass.length + partial.length).toBe(112);
  });

  it('tổng cộng dồn theo vòng khớp sổ từng mục', () => {
    const expected: Record<string, number> = {
      '13': 21,
      '16': 26,
      '18': 30,
      '19': 37,
      '20': 56,
      '21': 74,
      '22': 87,
      '23': 108,
    };
    let cumulative = 0;
    for (const round of Object.keys(expected)) {
      cumulative += rows.filter(
        (row) => row[2] === 'PASS live' && row[3] === round,
      ).length;
      expect(cumulative).toBe(expected[round]);
    }
  });

  it('hai tài liệu chính ghi cùng tổng đúng và gốc lệch vòng 21', () => {
    for (const doc of [matrix, plan, workflow]) {
      expect(doc).toContain('108/112');
      expect(doc).toContain('LC-090');
      expect(doc).toContain('LC-094');
      expect(doc).not.toMatch(/[㐀-鿿]/);
    }
    expect(matrix).toContain('74/112');
    expect(matrix).toContain('87/112');
    expect(plan).toContain('Không dùng phép');
    expect(plan).toContain('cộng 88 cộng 21 nữa');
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
