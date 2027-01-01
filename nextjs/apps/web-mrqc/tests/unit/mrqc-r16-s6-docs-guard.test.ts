import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * Guard tài liệu web-mrqc vòng review 16/100 (lát S6).
 * Khóa ma trận 48 mục trong docs/kiem-ke-vong-16.md: tổng trạng thái
 * 37 PASS + 6 PARTIAL + 4 MISSING + 1 BLOCKED, trạng thái từng mục khớp
 * tài liệu vòng 14 (đổi trạng thái phải có bằng chứng vòng mới), số thứ tự
 * tuần tự 1–48, số mục tách bạch với số vòng, số đếm thật tại nền
 * 62137a60e (24 trang, 35 route API, 254 unit, 30 docs trước lát này),
 * workflow sáu bước và residual trung thực (toàn văn hồ sơ BLOCKED-NO-API,
 * DCWriter BLOCKED, Selector/cây chọn người dùng/gán vai trò/chuyển cơ sở
 * MISSING, itemDetails thiếu API, screen-reader BLOCKED, tràn ngang
 * điện thoại trang chấm điểm đã sửa mức mã nguồn ở S2 vòng 9, chờ live-check vòng 16).
 */

const here = dirname(fileURLToPath(import.meta.url));
const appRoot = resolve(here, '../..');
const doc16 = readFileSync(join(appRoot, 'docs/kiem-ke-vong-16.md'), 'utf8');
const doc15 = readFileSync(join(appRoot, 'docs/kiem-ke-vong-15.md'), 'utf8');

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

describe('tài liệu web-mrqc vòng 16 — guard S6', () => {
  it('ma trận đúng 48 mục, tổng 37 PASS + 6 PARTIAL + 4 MISSING + 1 BLOCKED', () => {
    const rows = matrixRows(doc16);
    expect(rows.size).toBe(48);
    const tally: Record<string, number> = {};
    for (const status of rows.values()) tally[status] = (tally[status] ?? 0) + 1;
    expect(tally).toEqual({ PASS: 37, PARTIAL: 6, MISSING: 4, BLOCKED: 1 });
  });

  it('số thứ tự tuần tự 1–48', () => {
    const numbers = doc16
      .split('\n')
      .filter((line) => /^\| \d+ \|/.test(line))
      .map((line) => Number(line.split('|')[1].trim()));
    expect(numbers).toEqual(Array.from({ length: 48 }, (_, i) => i + 1));
  });

  it('trạng thái từng mục khớp vòng 15, không đổi trạng thái không bằng chứng', () => {
    expect(matrixRows(doc16)).toEqual(matrixRows(doc15));
  });

  it('tách bạch 48 mục với vòng review 16/100, không nhận PASS live', () => {
    expect(doc16).toContain('vòng review 16/100');
    expect(doc16).toContain('48** là số **mục**');
    expect(doc16).toContain('PASS mức mã nguồn');
    expect(doc16).toContain('Chưa đạt điều kiện xóa Web MVC');
    expect(doc16).toContain('62137a60e');
  });

  it('số đếm thật tại nền khớp cây mã hiện tại (không tụt dưới nền)', () => {
    for (const stated of ['| 24 |', '| 35 |', '| 254 |', '| 30 |']) {
      expect(doc16, stated).toContain(stated);
    }
    expect(doc16).toContain('find src/app -name page.tsx');
    expect(doc16).toContain('find src/app/api -name route.ts');
    expect(countFiles(join(appRoot, 'src/app'), 'page.tsx')).toBeGreaterThanOrEqual(24);
    expect(countFiles(join(appRoot, 'src/app/api'), 'route.ts')).toBeGreaterThanOrEqual(35);
    const unitFiles = readdirSync(join(appRoot, 'tests/unit')).filter((f) =>
      /\.test\.tsx?$/.test(f),
    );
    expect(unitFiles.length).toBeGreaterThanOrEqual(255); // 254 tại nền + guard này
    expect(readdirSync(join(appRoot, 'docs')).length).toBeGreaterThanOrEqual(31);
  });

  it('đủ workflow sáu bước và residual trung thực chuyển vòng sau', () => {
    for (const step of ['Planning', 'Review', 'Development', 'Testing', 'Publishing']) {
      expect(doc16, step).toContain(step);
    }
    expect(doc16).toContain('Tồn đọng chuyển vòng sau (residual)');
    for (const key of [
      'mrqc-full-preview',
      'BLOCKED-NO-API',
      'MoreHandleDCWriterServicePage',
      'SysUser/Selector',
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
      'đã sửa ở mức mã nguồn tại lát S2 vòng 9',
      'đồng ký và giá trị pháp lý',
      'không giấy/lưu trữ dài hạn',
      'giám định BHYT',
    ]) {
      expect(doc16, key).toContain(key);
    }
  });

  it('tiếng Việt có dấu và không có chữ Hán trong tài liệu', () => {
    expect(doc16).toMatch(
      /[àáảãạăắằẳẵặâấầẩẫậèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵđ]/i,
    );
    expect(doc16).not.toMatch(/[一-鿿]/);
  });
});
