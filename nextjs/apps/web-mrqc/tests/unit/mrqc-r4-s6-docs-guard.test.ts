import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * Guard tài liệu web-mrqc vòng review 4/100 (lát S6).
 * Khóa ma trận 48 mục trong docs/kiem-ke-vong-4.md: tổng trạng thái
 * 37 PASS + 6 PARTIAL + 4 MISSING + 1 BLOCKED, trạng thái từng mục khớp
 * tài liệu vòng 3 (đổi trạng thái phải có bằng chứng vòng mới), số mục
 * tách bạch với số vòng, số đếm thật tại nền d9d241f59 (24 trang,
 * 35 route API, 170 unit, 6 docs trước lát này), workflow sáu bước và
 * residual trung thực (toàn văn hồ sơ BLOCKED-NO-API, DCWriter BLOCKED,
 * Selector/cây chọn người dùng/gán vai trò/chuyển cơ sở MISSING,
 * itemDetails thiếu API, screen-reader BLOCKED).
 */

const here = dirname(fileURLToPath(import.meta.url));
const appRoot = resolve(here, '../..');
const doc4 = readFileSync(join(appRoot, 'docs/kiem-ke-vong-4.md'), 'utf8');
const doc3 = readFileSync(join(appRoot, 'docs/kiem-ke-vong-3.md'), 'utf8');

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

function countFiles(dir: string, name: string): number {
  let total = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) total += countFiles(join(dir, entry.name), name);
    else if (entry.name === name) total += 1;
  }
  return total;
}

describe('tài liệu web-mrqc vòng 4 — guard S6', () => {
  it('ma trận đúng 48 mục, tổng 37 PASS + 6 PARTIAL + 4 MISSING + 1 BLOCKED', () => {
    const rows = matrixRows(doc4);
    expect(rows.size).toBe(48);
    const tally: Record<string, number> = {};
    for (const status of rows.values()) tally[status] = (tally[status] ?? 0) + 1;
    expect(tally).toEqual({ PASS: 37, PARTIAL: 6, MISSING: 4, BLOCKED: 1 });
  });

  it('trạng thái từng mục khớp vòng 3, không đổi trạng thái không bằng chứng', () => {
    expect(matrixRows(doc4)).toEqual(matrixRows(doc3));
  });

  it('tách bạch 48 mục với vòng review 4/100, không nhận PASS live', () => {
    expect(doc4).toContain('vòng review 4/100');
    expect(doc4).toContain('48** là số **mục**');
    expect(doc4).toContain('PASS mức mã nguồn');
    expect(doc4).toContain('Chưa đạt điều kiện xóa Web MVC');
    expect(doc4).toContain('d9d241f59');
  });

  it('số đếm thật tại nền khớp cây mã hiện tại (không tụt dưới nền)', () => {
    // Số tại nền d9d241f59 trước lát này, ghi trong tài liệu.
    for (const stated of ['| 24 |', '| 35 |', '| 170 |', '| 6 |']) {
      expect(doc4, stated).toContain(stated);
    }
    // Cây mã hiện tại không được ít hơn nền (lát song song chỉ thêm).
    expect(countFiles(join(appRoot, 'src/app'), 'page.tsx')).toBeGreaterThanOrEqual(24);
    expect(countFiles(join(appRoot, 'src/app/api'), 'route.ts')).toBeGreaterThanOrEqual(35);
    const unitFiles = readdirSync(join(appRoot, 'tests/unit')).filter((f) =>
      /\.test\.tsx?$/.test(f),
    );
    expect(unitFiles.length).toBeGreaterThanOrEqual(171); // 170 tại nền + guard này
    expect(readdirSync(join(appRoot, 'docs')).length).toBeGreaterThanOrEqual(7);
  });

  it('đủ workflow sáu bước và residual trung thực chuyển vòng sau', () => {
    for (const step of ['Planning', 'Review', 'Development', 'Testing', 'Publishing']) {
      expect(doc4, step).toContain(step);
    }
    expect(doc4).toContain('Tồn đọng chuyển vòng sau (residual)');
    for (const key of [
      'mrqc-full-preview',
      'BLOCKED-NO-API',
      'MoreHandleDCWriterServicePage',
      'GetSysUserSelectorTree',
      'UpdateUserRole',
      'GetAsyncClientsDataJson',
      'itemDetails',
      'SwithOrg',
      'screen-reader',
      'Sổ thiếu sót',
      'chờ live-check',
      '≥32 ký tự',
    ]) {
      expect(doc4, key).toContain(key);
    }
  });

  it('tiếng Việt có dấu và không có chữ Hán trong tài liệu', () => {
    expect(doc4).toMatch(
      /[àáảãạăắằẳẵặâấầẩẫậèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵđ]/i,
    );
    expect(doc4).not.toMatch(/[一-鿿]/);
  });
});
