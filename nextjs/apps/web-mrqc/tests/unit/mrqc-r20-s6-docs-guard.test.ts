import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * Guard tài liệu web-mrqc vòng review 20/100 (lát S6).
 * Khóa ma trận 48 mục gốc trong docs/kiem-ke-vong-20.md theo chốt
 * parent vòng 20: 45 PASS + 2 PARTIAL + 0 MISSING + 1 LOẠI TRỪ,
 * mẫu số hiệu dụng 47, tiến độ 45/47. Đúng 2 PARTIAL còn lại là
 * mục 5 toàn văn hồ sơ (MedicalCenter/PreView) và mục 35
 * SysUser/UpdateUserRole (phần ghi mục 31 Roles đi kèm mục 35);
 * vòng 20 đóng hai mục này bằng bằng chứng live, tài liệu không
 * tự nâng PASS trước bằng chứng live. Mục 9 DCWriter LOẠI TRỪ,
 * không ghi PASS. Mục 45 Home/SwithOrg PASS theo chốt parent,
 * không còn nằm trong 2 PARTIAL. Số đếm thật tại nền 4afece107:
 * 26 trang, 39 route API, 282 unit, 39 docs trước lát này.
 */

const here = dirname(fileURLToPath(import.meta.url));
const appRoot = resolve(here, '../..');
const doc20 = readFileSync(join(appRoot, 'docs/kiem-ke-vong-20.md'), 'utf8');
const doc19 = readFileSync(join(appRoot, 'docs/kiem-ke-vong-19.md'), 'utf8');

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

// Chuyển trạng thái vòng 19 -> 20 cho 10 mục chờ live vòng 19.
const TRANSITIONS: Record<string, [string, string]> = {
  'MedicalCenter/PreView': ['PARTIAL', 'PARTIAL'],
  'SysUser/PersonalInfo': ['PARTIAL', 'PASS'],
  'SysUser/Roles': ['PARTIAL', 'PASS'],
  'SysUser/Selector': ['MISSING', 'PASS'],
  'SysUser/GetSysUserSelectorTree': ['MISSING', 'PASS'],
  'SysUser/UpdateUserRole': ['MISSING', 'PARTIAL'],
  'ClientsData/GetAsyncClientsDataJson': ['PARTIAL', 'PASS'],
  'Home/Default': ['PARTIAL', 'PASS'],
  'Home/UserOrgChoose': ['PARTIAL', 'PASS'],
  'Home/SwithOrg': ['MISSING', 'PASS'],
};

describe('tài liệu web-mrqc vòng 20 — guard S6', () => {
  it('ma trận gốc 48 mục, mẫu số hiệu dụng 47: chốt parent 45 PASS + 2 PARTIAL + 0 MISSING + 1 LOẠI TRỪ', () => {
    const rows = matrixRows(doc20);
    expect(rows.size).toBe(48);
    const tally: Record<string, number> = {};
    for (const status of rows.values()) tally[status] = (tally[status] ?? 0) + 1;
    expect(tally).toEqual({ PASS: 45, PARTIAL: 2, 'LOẠI TRỪ': 1 });
    expect(45 + 2).toBe(47);
    expect(doc20).toContain('mẫu số hiệu dụng 47');
    expect(doc20).toContain('45/47');
    expect(doc20).toContain('Chốt parent vòng 20: 45/47');
  });

  it('đúng 2 PARTIAL là mục 5 toàn văn hồ sơ và mục 35 UpdateUserRole, vòng 20 đóng bằng live', () => {
    const rows = matrixRows(doc20);
    const partials = [...rows.entries()]
      .filter(([, status]) => status === 'PARTIAL')
      .map(([action]) => action)
      .sort();
    expect(partials).toEqual(['MedicalCenter/PreView', 'SysUser/UpdateUserRole']);
    // Mục 31 Roles PASS phần đọc, phần ghi đi kèm mục 35.
    expect(rows.get('SysUser/Roles')).toBe('PASS');
    for (const key of [
      'phần ghi của mục 31',
      'đi kèm mục 35',
      'vòng 20 đóng bằng live',
      'không tự nâng PASS',
      'BFF `GET /api/qc/toan-van-ho-so` chưa được gọi',
      'chưa gửi POST ghi nào',
    ]) {
      expect(doc20, key).toContain(key);
    }
  });

  it('mục 9 DCWriter LOẠI TRỪ không PASS; mục 45 SwithOrg PASS theo chốt parent, không còn PARTIAL', () => {
    const rows = matrixRows(doc20);
    expect(rows.get('MedicalCenter/MoreHandleDCWriterServicePage')).toBe('LOẠI TRỪ');
    expect(rows.get('Home/SwithOrg')).toBe('PASS');
    for (const key of [
      'LOẠI TRỪ** khỏi ma trận hiệu dụng theo phê duyệt parent',
      'không ghi PASS',
      'không mô phỏng',
      'SwithOrg không còn nằm trong 2 PARTIAL',
      'PASS theo chốt parent vòng 20',
      'không tuyên bố đã chứng minh chuyển hai cơ sở thật',
    ]) {
      expect(doc20, key).toContain(key);
    }
  });

  it('chuyển trạng thái 10 mục khớp vòng 19, ngoài 10 mục này không mục nào đổi', () => {
    const rows20 = matrixRows(doc20);
    const rows19 = matrixRows(doc19);
    expect(Object.keys(TRANSITIONS)).toHaveLength(10);
    for (const [action, [before, after]] of Object.entries(TRANSITIONS)) {
      expect(rows19.get(action), `${action} vòng 19`).toBe(before);
      expect(rows20.get(action), `${action} vòng 20`).toBe(after);
    }
    for (const [action, status] of rows20) {
      if (action in TRANSITIONS) continue;
      expect(status, action).toBe(rows19.get(action));
    }
    expect(doc20).toContain('docs/kiem-ke-vong-19.md');
  });

  it('số thứ tự tuần tự 1–48, tách bạch 48 mục / 47 hiệu dụng / vòng 20/100', () => {
    const numbers = doc20
      .split('\n')
      .filter((line) => /^\| \d+ \|/.test(line))
      .map((line) => Number(line.split('|')[1].trim()));
    expect(numbers).toEqual(Array.from({ length: 48 }, (_, i) => i + 1));
    expect(doc20).toContain('vòng review 20/100');
    expect(doc20).toContain('**48** là số **mục**');
    expect(doc20).toContain('Chưa đạt điều kiện xóa Web MVC');
    expect(doc20).toContain('4afece107');
  });

  it('số đếm thật tại nền khớp cây mã hiện tại (không tụt dưới nền)', () => {
    for (const stated of ['| 26 |', '| 39 |', '| 282 |', '| 39 |']) {
      expect(doc20, stated).toContain(stated);
    }
    expect(doc20).toContain('find src/app -name page.tsx');
    expect(doc20).toContain('find src/app/api -name route.ts');
    expect(countFiles(join(appRoot, 'src/app'), 'page.tsx')).toBeGreaterThanOrEqual(26);
    expect(countFiles(join(appRoot, 'src/app/api'), 'route.ts')).toBeGreaterThanOrEqual(39);
    const unitFiles = readdirSync(join(appRoot, 'tests/unit')).filter((f) =>
      /\.test\.tsx?$/.test(f),
    );
    expect(unitFiles.length).toBeGreaterThanOrEqual(283); // 282 tại nền + guard này
    expect(readdirSync(join(appRoot, 'docs')).length).toBeGreaterThanOrEqual(40);
  });

  it('đủ workflow sáu bước và residual trung thực vòng 20', () => {
    for (const step of ['Planning', 'Review', 'Development', 'Testing', 'Publishing']) {
      expect(doc20, step).toContain(step);
    }
    expect(doc20).toContain('Tồn đọng chuyển vòng sau (residual)');
    for (const key of [
      'Live vòng 20 đóng mục 5 toàn văn hồ sơ',
      'Live vòng 20 đóng mục 35',
      'chỉ trên tài khoản ZZFAKE',
      'counts `Sys_UserRole`',
      'screen-reader',
      'Sổ thiếu sót',
      '≥32 ký tự',
      'giám định BHYT',
      'quản trị khép kín kết',
      'cổng EMR',
      'Shell mẫu 3',
      '46/46',
    ]) {
      expect(doc20, key).toContain(key);
    }
  });

  it('tiếng Việt có dấu và không có chữ Hán trong tài liệu', () => {
    expect(doc20).toMatch(
      /[àáảãạăắằẳẵặâấầẩẫậèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵđ]/i,
    );
    expect(doc20).not.toMatch(/[一-鿿]/);
  });
});
