import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * Guard tài liệu web-mrqc vòng review 31/100 (lát S6).
 * Khóa ma trận 48 mục gốc trong docs/kiem-ke-vong-31.md tại nền
 * 708745511: giữ nguyên 47/47 mục hiệu dụng PASS
 * (47 PASS + 0 PARTIAL + 0 MISSING + 1 LOẠI TRỪ, mẫu số hiệu dụng 47),
 * không mục nào chuyển trạng thái so với vòng 30 — cả 48 dòng khớp
 * từng mục với docs/kiem-ke-vong-30.md (so hai tài liệu khác nhau).
 * Mục 9 DCWriter LOẠI TRỪ (loại trừ không phải PASS), năng lực BLOCKED;
 * screen-reader thật BLOCKED; nhãn menu DB không dấu, giới hạn bằng
 * chứng toàn văn ZZFAKE (mục 5), ZZFAKE về zero trước production,
 * hồi quy Selector (mục 32/34) và nợ live vòng 30 kẹt RAM được bù ở
 * vòng 31 ghi ở residual. Số đếm thật tại nền: 26 trang, 39 route API,
 * 362 unit, 61 docs trước lát này.
 */

const here = dirname(fileURLToPath(import.meta.url));
const appRoot = resolve(here, '../..');
const doc31 = readFileSync(join(appRoot, 'docs/kiem-ke-vong-31.md'), 'utf8');
const doc30 = readFileSync(join(appRoot, 'docs/kiem-ke-vong-30.md'), 'utf8');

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

describe('tài liệu web-mrqc vòng 31 — guard S6', () => {
  it('ma trận gốc 48 mục, mẫu số hiệu dụng 47: giữ nguyên 47 PASS + 0 PARTIAL + 0 MISSING + 1 LOẠI TRỪ', () => {
    const rows = matrixRows(doc31);
    expect(rows.size).toBe(48);
    const tally: Record<string, number> = {};
    for (const status of rows.values()) tally[status] = (tally[status] ?? 0) + 1;
    expect(tally).toEqual({ PASS: 47, 'LOẠI TRỪ': 1 });
    expect(doc31).toContain('mẫu số hiệu dụng 47');
    expect(doc31).toContain('giữ nguyên 47/47 mục hiệu dụng PASS');
    expect(doc31).toContain('47/47');
  });

  it('từng mục khớp vòng 30, không mục nào chuyển trạng thái', () => {
    const rows31 = matrixRows(doc31);
    const rows30 = matrixRows(doc30);
    expect(rows31.size).toBe(rows30.size);
    const changed: string[] = [];
    for (const [action, status] of rows31) {
      if (status !== rows30.get(action)) changed.push(action);
    }
    expect(changed).toEqual([]);
    expect(doc31).toContain('không mục nào chuyển trạng thái');
    expect(doc31).toContain('khớp từng mục với `docs/kiem-ke-vong-30.md`');
    expect(matrixRows(doc31).get('MedicalCenter/PreView')).toBe('PASS');
  });

  it('mục 9 DCWriter LOẠI TRỪ + BLOCKED không PASS; screen-reader BLOCKED; nhãn menu DB không dấu', () => {
    const rows = matrixRows(doc31);
    expect(rows.get('MedicalCenter/MoreHandleDCWriterServicePage')).toBe('LOẠI TRỪ');
    expect(rows.get('SysUser/Selector')).toBe('PASS');
    expect(rows.get('SysUser/UpdateUserRole')).toBe('PASS');
    expect(rows.get('Home/SwithOrg')).toBe('PASS');
    for (const key of [
      'DCWriter BLOCKED',
      'Screen-reader BLOCKED',
      'không có NVDA/VoiceOver/Orca',
      'không ghi PASS',
      'Loại trừ không phải PASS',
      'không hồi sinh ActiveX/Internet Explorer',
      'cổng EMR',
      'Nhãn menu DB không dấu',
      'nhãn menu DB không dấu',
    ]) {
      expect(doc31, key).toContain(key);
    }
  });

  it('số thứ tự tuần tự 1–48, tách bạch 48 mục / 47 hiệu dụng / vòng 31/100', () => {
    const numbers = doc31
      .split('\n')
      .filter((line) => /^\| \d+ \|/.test(line))
      .map((line) => Number(line.split('|')[1].trim()));
    expect(numbers).toEqual(Array.from({ length: 48 }, (_, i) => i + 1));
    expect(doc31).toContain('vòng review 31/100');
    expect(doc31).toContain('**48** là số **mục**');
    expect(doc31).toContain('ma trận mục không phải vòng review');
    expect(doc31).toContain('Chưa đạt điều kiện xóa Web MVC');
    expect(doc31).toContain('708745511');
  });

  it('số đếm thật tại nền khớp cây mã hiện tại (không tụt dưới nền)', () => {
    for (const stated of ['| 26 |', '| 39 |', '| 362 |', '| 61 |']) {
      expect(doc31, stated).toContain(stated);
    }
    expect(doc31).toContain('find src/app -name page.tsx');
    expect(doc31).toContain('find src/app/api -name route.ts');
    expect(doc31).toContain('ls tests/unit/*.test.ts tests/unit/*.test.tsx');
    expect(doc31).toContain('ls docs/');
    expect(countFiles(join(appRoot, 'src/app'), 'page.tsx')).toBeGreaterThanOrEqual(26);
    expect(countFiles(join(appRoot, 'src/app/api'), 'route.ts')).toBeGreaterThanOrEqual(39);
    const unitFiles = readdirSync(join(appRoot, 'tests/unit')).filter((f) =>
      /\.test\.tsx?$/.test(f),
    );
    expect(unitFiles.length).toBeGreaterThanOrEqual(363); // 362 tại nền + guard này
    expect(readdirSync(join(appRoot, 'docs')).length).toBeGreaterThanOrEqual(62);
  });

  it('đủ workflow sáu bước và residual trung thực vòng 31', () => {
    for (const step of ['Planning', 'Review', 'Development', 'Testing', 'Publishing']) {
      expect(doc31, step).toContain(step);
    }
    expect(doc31).toContain('Tồn đọng chuyển vòng sau (residual)');
    for (const key of [
      'Giới hạn bằng chứng mục 5 toàn văn hồ sơ',
      'EMR.API 5335',
      'zero-ZZFAKE',
      'ZZFAKE phải về zero trước production',
      'ZZFAKE137',
      'tuyệt đối không seed ZZFAKE lên production',
      'Selector (mục 32/34) hồi quy live',
      '`/nguoi-dung/chon`',
      '`/nguoi-dung limit=100`',
      '`/nhat-ky`',
      'BFF 502',
      'trên tài khoản ZZFAKE',
      'Sổ thiếu sót',
      '≥32 ký tự',
      'giám định BHYT',
      'Shell mẫu 3',
      'sạch HTML toàn văn',
      'CSP hai nhịp',
      'nghiên cứu vòng 28',
      'nghiên cứu vòng 29',
      'nghiên cứu vòng 30',
      'sao chép-chuyển tiếp',
      'ghi chép nhân bản',
      'trách nhiệm người ký',
      'web-checker vòng 30 bị kẹt RAM',
      'được bù ở vòng 31',
      'không tự nhận khoản bù đó đã xong',
      'quản trị phiên bản hạng mục',
      'không sửa hồi tố điểm đã chấm',
      'sẵn sàng giám định chủ',
      'chưa đủ cổng xóa Web MVC',
      'không tự nhận bằng chứng live',
      'kiểm toán truy cập hồ sơ',
      'Chưa kiểm tra live trong lát S6 này',
    ]) {
      expect(doc31, key).toContain(key);
    }
  });

  it('tiếng Việt có dấu và không có chữ Hán trong tài liệu', () => {
    expect(doc31).toMatch(
      /[àáảãạăắằẳẵặâấầẩẫậèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵđ]/i,
    );
    expect(doc31).not.toMatch(/[一-鿿]/);
  });
});
