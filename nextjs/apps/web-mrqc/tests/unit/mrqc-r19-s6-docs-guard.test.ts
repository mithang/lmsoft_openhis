import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * Guard tài liệu web-mrqc vòng review 19/100 (lát S6).
 * Khóa ma trận 48 mục gốc trong docs/kiem-ke-vong-19.md: 37 PASS +
 * 6 PARTIAL + 4 MISSING + 1 LOẠI TRỪ, mẫu số hiệu dụng 47. Mục 9
 * DCWriter LOẠI TRỪ khỏi ma trận hiệu dụng theo phê duyệt parent
 * (tiền lệ route chết tại gốc, nghiên cứu vòng 18), KHÔNG ghi PASS.
 * 10 mục PARTIAL/MISSING (5, 30, 31, 32, 34, 35, 38, 43, 44, 45) giữ
 * đúng trạng thái vòng 17 chờ bằng chứng live vòng 19 dù vòng 18 đã
 * code ở mức mã nguồn — không tự nâng PASS. Số đếm thật tại nền
 * 283bb1b24: 26 trang, 39 route API, 275 unit, 36 docs trước lát này.
 */

const here = dirname(fileURLToPath(import.meta.url));
const appRoot = resolve(here, '../..');
const doc19 = readFileSync(join(appRoot, 'docs/kiem-ke-vong-19.md'), 'utf8');
const doc17 = readFileSync(join(appRoot, 'docs/kiem-ke-vong-17.md'), 'utf8');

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

const PENDING_LIVE: Record<string, string> = {
  'MedicalCenter/PreView': 'PARTIAL',
  'SysUser/PersonalInfo': 'PARTIAL',
  'SysUser/Roles': 'PARTIAL',
  'SysUser/Selector': 'MISSING',
  'SysUser/GetSysUserSelectorTree': 'MISSING',
  'SysUser/UpdateUserRole': 'MISSING',
  'ClientsData/GetAsyncClientsDataJson': 'PARTIAL',
  'Home/Default': 'PARTIAL',
  'Home/UserOrgChoose': 'PARTIAL',
  'Home/SwithOrg': 'MISSING',
};

describe('tài liệu web-mrqc vòng 19 — guard S6', () => {
  it('ma trận gốc 48 mục, mẫu số hiệu dụng 47: 37 PASS + 6 PARTIAL + 4 MISSING + 1 LOẠI TRỪ', () => {
    const rows = matrixRows(doc19);
    expect(rows.size).toBe(48);
    const tally: Record<string, number> = {};
    for (const status of rows.values()) tally[status] = (tally[status] ?? 0) + 1;
    expect(tally).toEqual({ PASS: 37, PARTIAL: 6, MISSING: 4, 'LOẠI TRỪ': 1 });
    expect(37 + 6 + 4).toBe(47);
    expect(doc19).toContain('mẫu số hiệu dụng 47');
    expect(doc19).toContain('37/47');
  });

  it('mục 9 DCWriter LOẠI TRỪ theo phê duyệt parent, không ghi PASS', () => {
    const rows = matrixRows(doc19);
    expect(rows.get('MedicalCenter/MoreHandleDCWriterServicePage')).toBe('LOẠI TRỪ');
    expect(matrixRows(doc17).get('MedicalCenter/MoreHandleDCWriterServicePage')).toBe('BLOCKED');
    for (const key of [
      'LOẠI TRỪ khỏi ma trận hiệu dụng theo phê duyệt parent',
      'route chết tại gốc',
      '56 route chết',
      'docs/round18-research.md',
      'Không ghi PASS',
      'không mô phỏng lại giao thức',
    ]) {
      expect(doc19, key).toContain(key);
    }
  });

  it('10 mục PARTIAL/MISSING giữ trạng thái vòng 17, chờ bằng chứng live vòng 19', () => {
    const rows19 = matrixRows(doc19);
    const rows17 = matrixRows(doc17);
    expect(Object.keys(PENDING_LIVE)).toHaveLength(10);
    for (const [action, status] of Object.entries(PENDING_LIVE)) {
      expect(rows19.get(action), action).toBe(status);
      expect(rows17.get(action), action).toBe(status);
    }
    expect(doc19).toContain('chờ bằng chứng live vòng 19');
    expect(doc19).toContain('không tự nâng PASS');
    // Ngoài mục 9, không mục nào đổi trạng thái so với vòng 17.
    for (const [action, status] of rows19) {
      if (action === 'MedicalCenter/MoreHandleDCWriterServicePage') continue;
      expect(status, action).toBe(rows17.get(action));
    }
  });

  it('số thứ tự tuần tự 1–48, tách bạch 48 mục / 47 hiệu dụng / vòng 19/100', () => {
    const numbers = doc19
      .split('\n')
      .filter((line) => /^\| \d+ \|/.test(line))
      .map((line) => Number(line.split('|')[1].trim()));
    expect(numbers).toEqual(Array.from({ length: 48 }, (_, i) => i + 1));
    expect(doc19).toContain('vòng review 19/100');
    expect(doc19).toContain('48** là số **mục**');
    expect(doc19).toContain('PASS mức mã nguồn');
    expect(doc19).toContain('Chưa đạt điều kiện xóa Web MVC');
    expect(doc19).toContain('283bb1b24');
  });

  it('số đếm thật tại nền khớp cây mã hiện tại (không tụt dưới nền)', () => {
    for (const stated of ['| 26 |', '| 39 |', '| 275 |', '| 36 |']) {
      expect(doc19, stated).toContain(stated);
    }
    expect(doc19).toContain('find src/app -name page.tsx');
    expect(doc19).toContain('find src/app/api -name route.ts');
    expect(countFiles(join(appRoot, 'src/app'), 'page.tsx')).toBeGreaterThanOrEqual(26);
    expect(countFiles(join(appRoot, 'src/app/api'), 'route.ts')).toBeGreaterThanOrEqual(39);
    const unitFiles = readdirSync(join(appRoot, 'tests/unit')).filter((f) =>
      /\.test\.tsx?$/.test(f),
    );
    expect(unitFiles.length).toBeGreaterThanOrEqual(276); // 275 tại nền + guard này
    expect(readdirSync(join(appRoot, 'docs')).length).toBeGreaterThanOrEqual(37);
  });

  it('đủ workflow sáu bước, mã vòng 18 của 10 mục và residual trung thực', () => {
    for (const step of ['Planning', 'Review', 'Development', 'Testing', 'Publishing']) {
      expect(doc19, step).toContain(step);
    }
    expect(doc19).toContain('Tồn đọng chuyển vòng sau (residual)');
    for (const key of [
      '/nguoi-dung/chon',
      '/thong-tin-ca-nhan',
      'POST /api/nguoi-dung/[account]/vai-tro',
      'POST /api/auth/switch-org',
      'GET /api/qc/clients-data',
      'itemDetails',
      'GET /api/qc/toan-van-ho-so',
      'GetRecordContent',
      'screen-reader',
      'Sổ thiếu sót',
      'chờ live-check vòng 19',
      '≥32 ký tự',
      'Tràn ngang trên điện thoại ở trang chấm điểm',
      'giám định BHYT',
      'quản trị khép kín kết',
      'cổng EMR',
    ]) {
      expect(doc19, key).toContain(key);
    }
  });

  it('tiếng Việt có dấu và không có chữ Hán trong tài liệu', () => {
    expect(doc19).toMatch(
      /[àáảãạăắằẳẵặâấầẩẫậèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵđ]/i,
    );
    expect(doc19).not.toMatch(/[一-鿿]/);
  });
});
