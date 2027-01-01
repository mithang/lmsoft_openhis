import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * Guard tài liệu web-mrqc vòng review 21/100 (lát S6).
 * Khóa ma trận 48 mục gốc trong docs/kiem-ke-vong-21.md theo chốt
 * parent vòng 21: 46 PASS + 1 PARTIAL + 0 MISSING + 1 LOẠI TRỪ,
 * mẫu số hiệu dụng 47, tiến độ 46/47. PARTIAL duy nhất còn lại là
 * mục 5 toàn văn hồ sơ (MedicalCenter/PreView), đóng bằng bằng
 * chứng live EMR.API cổng 5335 theo kế hoạch residual 1; tài liệu
 * không tự nâng PASS cho mục 5. Mục 35 SysUser/UpdateUserRole
 * chuyển PARTIAL -> PASS theo chốt parent (phần ghi mục 31 Roles
 * đi kèm mục 35). Mục 9 DCWriter LOẠI TRỪ, không ghi PASS. Ngoài
 * mục 35, từng mục còn lại giữ nguyên trạng thái vòng 20. Số đếm
 * thật tại nền 6e568df35: 26 trang, 39 route API, 289 unit, 41
 * docs trước lát này.
 */

const here = dirname(fileURLToPath(import.meta.url));
const appRoot = resolve(here, '../..');
const doc21 = readFileSync(join(appRoot, 'docs/kiem-ke-vong-21.md'), 'utf8');
const doc20 = readFileSync(join(appRoot, 'docs/kiem-ke-vong-20.md'), 'utf8');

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

describe('tài liệu web-mrqc vòng 21 — guard S6', () => {
  it('ma trận gốc 48 mục, mẫu số hiệu dụng 47: chốt parent 46 PASS + 1 PARTIAL + 0 MISSING + 1 LOẠI TRỪ', () => {
    const rows = matrixRows(doc21);
    expect(rows.size).toBe(48);
    const tally: Record<string, number> = {};
    for (const status of rows.values()) tally[status] = (tally[status] ?? 0) + 1;
    expect(tally).toEqual({ PASS: 46, PARTIAL: 1, 'LOẠI TRỪ': 1 });
    expect(46 + 1).toBe(47);
    expect(doc21).toContain('mẫu số hiệu dụng 47');
    expect(doc21).toContain('46/47');
    expect(doc21).toContain('Chốt parent vòng 21: 46/47');
  });

  it('PARTIAL duy nhất là mục 5 toàn văn hồ sơ, đóng bằng bằng chứng live EMR.API 5335', () => {
    const rows = matrixRows(doc21);
    const partials = [...rows.entries()]
      .filter(([, status]) => status === 'PARTIAL')
      .map(([action]) => action);
    expect(partials).toEqual(['MedicalCenter/PreView']);
    expect(rows.get('SysUser/UpdateUserRole')).toBe('PASS');
    expect(rows.get('SysUser/Roles')).toBe('PASS');
    for (const key of [
      'còn đúng 1 PARTIAL',
      'không tự nâng PASS',
      'EMR.API cổng **5335**',
      'Kế hoạch đóng mục 5 toàn văn hồ sơ bằng bằng chứng live EMR.API 5335',
      'BFF `GET /api/qc/toan-van-ho-so` thật sự được gọi',
      'không bấm dòng bảng',
      'Tiêu chí nâng',
      'giữ PARTIAL và ghi rõ phần thiếu',
      'phần ghi của mục 31',
      'đi kèm mục 35',
    ]) {
      expect(doc21, key).toContain(key);
    }
  });

  it('mục 9 DCWriter LOẠI TRỪ không PASS; mục 35 PASS theo chốt parent vòng 21', () => {
    const rows = matrixRows(doc21);
    expect(rows.get('MedicalCenter/MoreHandleDCWriterServicePage')).toBe('LOẠI TRỪ');
    for (const key of [
      'LOẠI TRỪ** khỏi ma trận hiệu dụng theo phê duyệt parent',
      'không ghi PASS',
      'không mô phỏng',
      'PASS theo chốt parent vòng 21',
      'không tự bịa số liệu live',
    ]) {
      expect(doc21, key).toContain(key);
    }
  });

  it('từng mục khớp vòng 20, chỉ mục 35 đổi PARTIAL -> PASS', () => {
    const rows21 = matrixRows(doc21);
    const rows20 = matrixRows(doc20);
    expect(rows20.get('SysUser/UpdateUserRole')).toBe('PARTIAL');
    expect(rows21.get('SysUser/UpdateUserRole')).toBe('PASS');
    let unchanged = 0;
    for (const [action, status] of rows21) {
      if (action === 'SysUser/UpdateUserRole') continue;
      expect(status, action).toBe(rows20.get(action));
      unchanged += 1;
    }
    expect(unchanged).toBe(47);
    expect(doc21).toContain('docs/kiem-ke-vong-20.md');
    expect(doc21).toContain('47/48 dòng ma trận giữ nguyên trạng thái như vòng 20');
  });

  it('số thứ tự tuần tự 1–48, tách bạch 48 mục / 47 hiệu dụng / vòng 21/100', () => {
    const numbers = doc21
      .split('\n')
      .filter((line) => /^\| \d+ \|/.test(line))
      .map((line) => Number(line.split('|')[1].trim()));
    expect(numbers).toEqual(Array.from({ length: 48 }, (_, i) => i + 1));
    expect(doc21).toContain('vòng review 21/100');
    expect(doc21).toContain('**48** là số **mục**');
    expect(doc21).toContain('Chưa đạt điều kiện xóa Web MVC');
    expect(doc21).toContain('6e568df35');
  });

  it('số đếm thật tại nền khớp cây mã hiện tại (không tụt dưới nền)', () => {
    for (const stated of ['| 26 |', '| 39 |', '| 289 |', '| 41 |']) {
      expect(doc21, stated).toContain(stated);
    }
    expect(doc21).toContain('find src/app -name page.tsx');
    expect(doc21).toContain('find src/app/api -name route.ts');
    expect(countFiles(join(appRoot, 'src/app'), 'page.tsx')).toBeGreaterThanOrEqual(26);
    expect(countFiles(join(appRoot, 'src/app/api'), 'route.ts')).toBeGreaterThanOrEqual(39);
    const unitFiles = readdirSync(join(appRoot, 'tests/unit')).filter((f) =>
      /\.test\.tsx?$/.test(f),
    );
    expect(unitFiles.length).toBeGreaterThanOrEqual(290); // 289 tại nền + guard này
    expect(readdirSync(join(appRoot, 'docs')).length).toBeGreaterThanOrEqual(42);
  });

  it('đủ workflow sáu bước và residual trung thực vòng 21', () => {
    for (const step of ['Planning', 'Review', 'Development', 'Testing', 'Publishing']) {
      expect(doc21, step).toContain(step);
    }
    expect(doc21).toContain('Tồn đọng chuyển vòng sau (residual)');
    for (const key of [
      'trên tài khoản ZZFAKE',
      'screen-reader',
      'Sổ thiếu sót',
      '≥32 ký tự',
      'giám định BHYT',
      'quản trị khép kín kết',
      'cổng EMR',
      'Shell mẫu 3',
      'không hiện toàn văn rỗng giả',
      'danh sách shed',
    ]) {
      expect(doc21, key).toContain(key);
    }
  });

  it('tiếng Việt có dấu và không có chữ Hán trong tài liệu', () => {
    expect(doc21).toMatch(
      /[àáảãạăắằẳẵặâấầẩẫậèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵđ]/i,
    );
    expect(doc21).not.toMatch(/[一-鿿]/);
  });
});
