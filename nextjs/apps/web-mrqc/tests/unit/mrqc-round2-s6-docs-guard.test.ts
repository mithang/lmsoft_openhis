import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * Guard tài liệu web-mrqc vòng review 2/100 (lát S6, round2-s6).
 * Khóa ma trận 48 mục trong docs/kiem-ke-vong-2.md: tổng trạng thái
 * 37 PASS + 6 PARTIAL + 4 MISSING + 1 BLOCKED, trạng thái từng mục khớp
 * tài liệu vòng 1 (đổi trạng thái phải có bằng chứng vòng mới), số mục
 * tách bạch với số vòng, workflow sáu bước và residual đầy đủ.
 */

const here = dirname(fileURLToPath(import.meta.url));
const appRoot = resolve(here, '../..');
const doc2 = readFileSync(join(appRoot, 'docs/kiem-ke-vong-2.md'), 'utf8');
const doc1 = readFileSync(join(appRoot, 'docs/kiem-ke-vong-1.md'), 'utf8');

function matrixRows(doc: string): Map<string, string> {
  const rows = new Map<string, string>();
  for (const line of doc.split('\n')) {
    if (!/^\| \d+ \|/.test(line)) continue;
    const cells = line.split('|').map((c) => c.trim());
    const action = cells[2].replace(/`/g, '');
    expect(rows.has(action), `trùng mục ${action}`).toBe(false);
    rows.set(action, cells[4]);
  }
  return rows;
}

describe('tài liệu web-mrqc vòng 2 — guard round2-s6', () => {
  it('ma trận đúng 48 mục, tổng 37 PASS + 6 PARTIAL + 4 MISSING + 1 BLOCKED', () => {
    const rows = matrixRows(doc2);
    expect(rows.size).toBe(48);
    const tally: Record<string, number> = {};
    for (const status of rows.values()) tally[status] = (tally[status] ?? 0) + 1;
    expect(tally).toEqual({ PASS: 37, PARTIAL: 6, MISSING: 4, BLOCKED: 1 });
  });

  it('trạng thái từng mục khớp vòng 1, không đổi trạng thái không bằng chứng', () => {
    expect(matrixRows(doc2)).toEqual(matrixRows(doc1));
  });

  it('tách bạch 48 mục với vòng review 2/100, không nhận PASS live', () => {
    expect(doc2).toContain('vòng review 2/100');
    expect(doc2).toContain('48** là số **mục**');
    expect(doc2).toContain('PASS mức mã nguồn');
    expect(doc2).toContain('Chưa đạt điều kiện xóa Web MVC');
  });

  it('đủ workflow sáu bước và residual chuyển vòng sau', () => {
    for (const step of ['Planning', 'Review', 'Development', 'Testing', 'Publishing']) {
      expect(doc2, step).toContain(step);
    }
    expect(doc2).toContain('Tồn đọng chuyển vòng sau (residual)');
    for (const key of [
      'mrqc-full-preview', 'MoreHandleDCWriterServicePage',
      'GetSysUserSelectorTree', 'UpdateUserRole', 'GetAsyncClientsDataJson',
      'SwithOrg', 'Sổ thiếu sót',
    ]) {
      expect(doc2, key).toContain(key);
    }
  });

  it('tiếng Việt có dấu và không có chữ Hán trong tài liệu', () => {
    expect(doc2).toMatch(/[àáảãạăắằẳẵặâấầẩẫậèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵđ]/i);
    expect(doc2).not.toMatch(/[一-鿿]/);
  });
});
