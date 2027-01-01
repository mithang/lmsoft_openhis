import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * Guard tài liệu web-mrqc vòng review 25/100 (lát S6).
 * Khóa ma trận 48 mục gốc trong docs/kiem-ke-vong-25.md tại nền
 * d4a8d6842: chốt parent vòng 25 giữ 47/47 mục hiệu dụng PASS
 * (47 PASS + 0 PARTIAL + 0 MISSING + 1 LOẠI TRỪ, mẫu số hiệu dụng 47).
 * Trung thực nguồn số: tài liệu vòng 24 tại nền ghi 46/47, mục 5
 * PARTIAL chờ web-checker vòng 24 chứng minh toàn văn ZZFAKE máy
 * tính + điện thoại và parent xác nhận; chuyển trạng thái duy nhất
 * vòng 25 là mục 5 PARTIAL → PASS theo chốt parent, 47 dòng còn lại
 * khớp từng mục vòng 24. Mục 9 DCWriter LOẠI TRỪ, năng lực BLOCKED,
 * không PASS; screen-reader thật BLOCKED. Số đếm thật tại nền:
 * 26 trang, 39 route API, 317 unit, 49 docs trước lát này.
 */

const here = dirname(fileURLToPath(import.meta.url));
const appRoot = resolve(here, '../..');
const doc25 = readFileSync(join(appRoot, 'docs/kiem-ke-vong-25.md'), 'utf8');
const doc24 = readFileSync(join(appRoot, 'docs/kiem-ke-vong-24.md'), 'utf8');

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

describe('tài liệu web-mrqc vòng 25 — guard S6', () => {
  it('ma trận gốc 48 mục, mẫu số hiệu dụng 47: chốt 47 PASS + 0 PARTIAL + 0 MISSING + 1 LOẠI TRỪ', () => {
    const rows = matrixRows(doc25);
    expect(rows.size).toBe(48);
    const tally: Record<string, number> = {};
    for (const status of rows.values()) tally[status] = (tally[status] ?? 0) + 1;
    expect(tally).toEqual({ PASS: 47, 'LOẠI TRỪ': 1 });
    expect(doc25).toContain('mẫu số hiệu dụng 47');
    expect(doc25).toContain('giữ nguyên 47/47 mục hiệu dụng PASS');
    expect(doc25).toContain('47/47');
  });

  it('nguồn chốt 47/47 trung thực: vòng 24 tại nền 46/47, mục 5 là chuyển trạng thái duy nhất', () => {
    expect(matrixRows(doc24).get('MedicalCenter/PreView')).toBe('PARTIAL');
    expect(matrixRows(doc25).get('MedicalCenter/PreView')).toBe('PASS');
    for (const key of [
      'tài liệu vòng 24 tại nền (`docs/kiem-ke-vong-24.md`) ghi 46/47',
      'không tự nâng\n  PASS',
      'không chép sai rằng\n  tài liệu vòng 24 đã ghi 47/47',
      'Chuyển trạng thái duy nhất',
      'mục 5 PARTIAL → PASS',
      'parent xác nhận bằng chứng web-checker vòng 24',
      'EMR.API 5335',
      'zero-ZZFAKE',
      'ZZFAKE137',
      'tuyệt đối không seed\n   ZZFAKE lên production',
      'không hiện toàn văn rỗng giả như thành công',
    ]) {
      expect(doc25, key).toContain(key);
    }
  });

  it('từng mục khớp vòng 24, trừ đúng mục 5', () => {
    const rows25 = matrixRows(doc25);
    const rows24 = matrixRows(doc24);
    expect(rows25.size).toBe(rows24.size);
    const changed: string[] = [];
    for (const [action, status] of rows25) {
      if (status !== rows24.get(action)) changed.push(action);
    }
    expect(changed).toEqual(['MedicalCenter/PreView']);
    expect(doc25).toContain('47 dòng còn lại (46 PASS + 1\n  LOẠI TRỪ) khớp từng mục với vòng 24');
  });

  it('mục 9 DCWriter LOẠI TRỪ + BLOCKED không PASS; screen-reader BLOCKED', () => {
    const rows = matrixRows(doc25);
    expect(rows.get('MedicalCenter/MoreHandleDCWriterServicePage')).toBe('LOẠI TRỪ');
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
      expect(doc25, key).toContain(key);
    }
  });

  it('số thứ tự tuần tự 1–48, tách bạch 48 mục / 47 hiệu dụng / vòng 25/100', () => {
    const numbers = doc25
      .split('\n')
      .filter((line) => /^\| \d+ \|/.test(line))
      .map((line) => Number(line.split('|')[1].trim()));
    expect(numbers).toEqual(Array.from({ length: 48 }, (_, i) => i + 1));
    expect(doc25).toContain('vòng review 25/100');
    expect(doc25).toContain('**48** là số **mục**');
    expect(doc25).toContain('Chưa đạt điều kiện xóa Web MVC');
    expect(doc25).toContain('d4a8d6842');
  });

  it('số đếm thật tại nền khớp cây mã hiện tại (không tụt dưới nền)', () => {
    for (const stated of ['| 26 |', '| 39 |', '| 317 |', '| 49 |']) {
      expect(doc25, stated).toContain(stated);
    }
    expect(doc25).toContain('find src/app -name page.tsx');
    expect(doc25).toContain('find src/app/api -name route.ts');
    expect(countFiles(join(appRoot, 'src/app'), 'page.tsx')).toBeGreaterThanOrEqual(26);
    expect(countFiles(join(appRoot, 'src/app/api'), 'route.ts')).toBeGreaterThanOrEqual(39);
    const unitFiles = readdirSync(join(appRoot, 'tests/unit')).filter((f) =>
      /\.test\.tsx?$/.test(f),
    );
    expect(unitFiles.length).toBeGreaterThanOrEqual(318); // 317 tại nền + guard này
    expect(readdirSync(join(appRoot, 'docs')).length).toBeGreaterThanOrEqual(50);
  });

  it('đủ workflow sáu bước và residual trung thực vòng 25', () => {
    for (const step of ['Planning', 'Review', 'Development', 'Testing', 'Publishing']) {
      expect(doc25, step).toContain(step);
    }
    expect(doc25).toContain('Tồn đọng chuyển vòng sau (residual)');
    for (const key of [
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
      'nghiên cứu vòng 24',
      'Chưa kiểm tra live trong lát S6 này',
    ]) {
      expect(doc25, key).toContain(key);
    }
  });

  it('tiếng Việt có dấu và không có chữ Hán trong tài liệu', () => {
    expect(doc25).toMatch(
      /[àáảãạăắằẳẵặâấầẩẫậèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵđ]/i,
    );
    expect(doc25).not.toMatch(/[一-鿿]/);
  });
});
