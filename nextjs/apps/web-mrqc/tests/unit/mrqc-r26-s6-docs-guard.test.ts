import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * Guard tài liệu web-mrqc vòng review 26/100 (lát S6).
 * Khóa ma trận 48 mục gốc trong docs/kiem-ke-vong-26.md tại nền
 * 5667794a4: giữ nguyên 47/47 mục hiệu dụng PASS
 * (47 PASS + 0 PARTIAL + 0 MISSING + 1 LOẠI TRỪ, mẫu số hiệu dụng 47),
 * không mục nào chuyển trạng thái so với vòng 25 — cả 48 dòng khớp
 * từng mục với docs/kiem-ke-vong-25.md. Mục 9 DCWriter LOẠI TRỪ, năng
 * lực BLOCKED, không PASS; screen-reader thật BLOCKED; giới hạn bằng
 * chứng toàn văn ZZFAKE (mục 5) và hồi quy Selector (mục 32/34) ghi ở
 * residual. Số đếm thật tại nền: 26 trang, 39 route API, 324 unit,
 * 51 docs trước lát này.
 */

const here = dirname(fileURLToPath(import.meta.url));
const appRoot = resolve(here, '../..');
const doc26 = readFileSync(join(appRoot, 'docs/kiem-ke-vong-26.md'), 'utf8');
const doc25 = readFileSync(join(appRoot, 'docs/kiem-ke-vong-25.md'), 'utf8');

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

describe('tài liệu web-mrqc vòng 26 — guard S6', () => {
  it('ma trận gốc 48 mục, mẫu số hiệu dụng 47: giữ nguyên 47 PASS + 0 PARTIAL + 0 MISSING + 1 LOẠI TRỪ', () => {
    const rows = matrixRows(doc26);
    expect(rows.size).toBe(48);
    const tally: Record<string, number> = {};
    for (const status of rows.values()) tally[status] = (tally[status] ?? 0) + 1;
    expect(tally).toEqual({ PASS: 47, 'LOẠI TRỪ': 1 });
    expect(doc26).toContain('mẫu số hiệu dụng 47');
    expect(doc26).toContain('giữ nguyên 47/47 mục hiệu dụng PASS');
    expect(doc26).toContain('47/47');
  });

  it('từng mục khớp vòng 25, không mục nào chuyển trạng thái', () => {
    const rows26 = matrixRows(doc26);
    const rows25 = matrixRows(doc25);
    expect(rows26.size).toBe(rows25.size);
    const changed: string[] = [];
    for (const [action, status] of rows26) {
      if (status !== rows25.get(action)) changed.push(action);
    }
    expect(changed).toEqual([]);
    expect(doc26).toContain('không mục nào chuyển trạng thái');
    expect(doc26).toContain('khớp từng mục với `docs/kiem-ke-vong-25.md`');
    expect(matrixRows(doc26).get('MedicalCenter/PreView')).toBe('PASS');
  });

  it('mục 9 DCWriter LOẠI TRỪ + BLOCKED không PASS; screen-reader BLOCKED', () => {
    const rows = matrixRows(doc26);
    expect(rows.get('MedicalCenter/MoreHandleDCWriterServicePage')).toBe('LOẠI TRỪ');
    expect(rows.get('SysUser/Selector')).toBe('PASS');
    expect(rows.get('SysUser/UpdateUserRole')).toBe('PASS');
    expect(rows.get('Home/SwithOrg')).toBe('PASS');
    for (const key of [
      'DCWriter BLOCKED',
      'Screen-reader BLOCKED',
      'không có NVDA/VoiceOver/Orca',
      'không ghi PASS',
      'không hồi sinh ActiveX/Internet Explorer',
      'cổng EMR',
    ]) {
      expect(doc26, key).toContain(key);
    }
  });

  it('số thứ tự tuần tự 1–48, tách bạch 48 mục / 47 hiệu dụng / vòng 26/100', () => {
    const numbers = doc26
      .split('\n')
      .filter((line) => /^\| \d+ \|/.test(line))
      .map((line) => Number(line.split('|')[1].trim()));
    expect(numbers).toEqual(Array.from({ length: 48 }, (_, i) => i + 1));
    expect(doc26).toContain('vòng review 26/100');
    expect(doc26).toContain('**48** là số **mục**');
    expect(doc26).toContain('Chưa đạt điều kiện xóa Web MVC');
    expect(doc26).toContain('5667794a4');
  });

  it('số đếm thật tại nền khớp cây mã hiện tại (không tụt dưới nền)', () => {
    for (const stated of ['| 26 |', '| 39 |', '| 324 |', '| 51 |']) {
      expect(doc26, stated).toContain(stated);
    }
    expect(doc26).toContain('find src/app -name page.tsx');
    expect(doc26).toContain('find src/app/api -name route.ts');
    expect(countFiles(join(appRoot, 'src/app'), 'page.tsx')).toBeGreaterThanOrEqual(26);
    expect(countFiles(join(appRoot, 'src/app/api'), 'route.ts')).toBeGreaterThanOrEqual(39);
    const unitFiles = readdirSync(join(appRoot, 'tests/unit')).filter((f) =>
      /\.test\.tsx?$/.test(f),
    );
    expect(unitFiles.length).toBeGreaterThanOrEqual(325); // 324 tại nền + guard này
    expect(readdirSync(join(appRoot, 'docs')).length).toBeGreaterThanOrEqual(52);
  });

  it('đủ workflow sáu bước và residual trung thực vòng 26', () => {
    for (const step of ['Planning', 'Review', 'Development', 'Testing', 'Publishing']) {
      expect(doc26, step).toContain(step);
    }
    expect(doc26).toContain('Tồn đọng chuyển vòng sau (residual)');
    for (const key of [
      'Giới hạn bằng chứng mục 5 toàn văn hồ sơ',
      'EMR.API 5335',
      'zero-ZZFAKE',
      'ZZFAKE137',
      'tuyệt đối không seed ZZFAKE lên production',
      'không hiện toàn văn rỗng giả như thành\n   công',
      'Selector (mục 32/34) hồi quy sau S2 vòng 25',
      '`/nguoi-dung/chon`',
      '`/nguoi-dung limit=100`',
      '`/nhat-ky`',
      'BFF 502',
      'trên tài khoản ZZFAKE',
      'Sổ thiếu sót',
      '≥32 ký\n   tự',
      'giám định BHYT',
      'Shell mẫu 3',
      'sạch HTML toàn văn',
      'CSP hai nhịp',
      'nghiên cứu vòng 25',
      'Chưa kiểm tra live trong lát S6 này',
    ]) {
      expect(doc26, key).toContain(key);
    }
  });

  it('tiếng Việt có dấu và không có chữ Hán trong tài liệu', () => {
    expect(doc26).toMatch(
      /[àáảãạăắằẳẵặâấầẩẫậèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵđ]/i,
    );
    expect(doc26).not.toMatch(/[一-鿿]/);
  });
});
