import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * Guard tài liệu web-mrqc vòng review 9/100 (lát S6).
 * Khóa ma trận 48 mục trong docs/kiem-ke-vong-9.md: tổng trạng thái
 * 37 PASS + 6 PARTIAL + 4 MISSING + 1 BLOCKED, trạng thái từng mục khớp
 * tài liệu vòng 8 (đổi trạng thái phải có bằng chứng vòng mới), số thứ tự
 * tuần tự 1–48, số mục tách bạch với số vòng, số đếm thật tại nền
 * e674628c6 (24 trang, 35 route API, 205 unit, 16 docs trước lát này),
 * workflow sáu bước và residual trung thực (toàn văn hồ sơ BLOCKED-NO-API,
 * DCWriter BLOCKED, Selector/cây chọn người dùng/gán vai trò/chuyển cơ sở
 * MISSING, itemDetails thiếu API, screen-reader BLOCKED, tràn ngang
 * điện thoại trang chấm điểm vòng 8 đang sửa ở S2 vòng 9).
 */

const here = dirname(fileURLToPath(import.meta.url));
const appRoot = resolve(here, '../..');
const doc9 = readFileSync(join(appRoot, 'docs/kiem-ke-vong-9.md'), 'utf8');
const doc8 = readFileSync(join(appRoot, 'docs/kiem-ke-vong-8.md'), 'utf8');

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

describe('tài liệu web-mrqc vòng 9 — guard S6', () => {
  it('ma trận đúng 48 mục, tổng 37 PASS + 6 PARTIAL + 4 MISSING + 1 BLOCKED', () => {
    const rows = matrixRows(doc9);
    expect(rows.size).toBe(48);
    const tally: Record<string, number> = {};
    for (const status of rows.values()) tally[status] = (tally[status] ?? 0) + 1;
    expect(tally).toEqual({ PASS: 37, PARTIAL: 6, MISSING: 4, BLOCKED: 1 });
  });

  it('số thứ tự tuần tự 1–48', () => {
    const numbers = doc9
      .split('\n')
      .filter((line) => /^\| \d+ \|/.test(line))
      .map((line) => Number(line.split('|')[1].trim()));
    expect(numbers).toEqual(Array.from({ length: 48 }, (_, i) => i + 1));
  });

  it('trạng thái từng mục khớp vòng 8, không đổi trạng thái không bằng chứng', () => {
    expect(matrixRows(doc9)).toEqual(matrixRows(doc8));
  });

  it('tách bạch 48 mục với vòng review 9/100, không nhận PASS live', () => {
    expect(doc9).toContain('vòng review 9/100');
    expect(doc9).toContain('48** là số **mục**');
    expect(doc9).toContain('PASS mức mã nguồn');
    expect(doc9).toContain('Chưa đạt điều kiện xóa Web MVC');
    expect(doc9).toContain('e674628c6');
  });

  it('số đếm thật tại nền khớp cây mã hiện tại (không tụt dưới nền)', () => {
    for (const stated of ['| 24 |', '| 35 |', '| 205 |', '| 16 |']) {
      expect(doc9, stated).toContain(stated);
    }
    expect(countFiles(join(appRoot, 'src/app'), 'page.tsx')).toBeGreaterThanOrEqual(24);
    expect(countFiles(join(appRoot, 'src/app/api'), 'route.ts')).toBeGreaterThanOrEqual(35);
    const unitFiles = readdirSync(join(appRoot, 'tests/unit')).filter((f) =>
      /\.test\.tsx?$/.test(f),
    );
    expect(unitFiles.length).toBeGreaterThanOrEqual(206); // 205 tại nền + guard này
    expect(readdirSync(join(appRoot, 'docs')).length).toBeGreaterThanOrEqual(17);
  });

  it('đủ workflow sáu bước và residual trung thực chuyển vòng sau', () => {
    for (const step of ['Planning', 'Review', 'Development', 'Testing', 'Publishing']) {
      expect(doc9, step).toContain(step);
    }
    expect(doc9).toContain('Tồn đọng chuyển vòng sau (residual)');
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
      'Tràn ngang trên điện thoại ở trang chấm điểm',
      'đang sửa ở lát S2 vòng 9',
    ]) {
      expect(doc9, key).toContain(key);
    }
  });

  it('tiếng Việt có dấu và không có chữ Hán trong tài liệu', () => {
    expect(doc9).toMatch(
      /[àáảãạăắằẳẵặâấầẩẫậèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵđ]/i,
    );
    expect(doc9).not.toMatch(/[一-鿿]/);
  });
});
