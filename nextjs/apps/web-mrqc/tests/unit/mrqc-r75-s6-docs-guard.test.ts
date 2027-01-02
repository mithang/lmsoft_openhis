import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * Guard tài liệu web-mrqc vòng review 75/100 (lát S6).
 * Khóa ma trận 48 mục gốc trong docs/kiem-ke-vong-75.md tại nền
 * 62a153a86: giữ nguyên 47/47 mục hiệu dụng PASS
 * (47 PASS + 0 PARTIAL + 0 MISSING + 1 LOẠI TRỪ, mẫu số hiệu dụng 47;
 * số vòng review 75 khác 48 mục gốc và mẫu số hiệu dụng 47),
 * không mục nào chuyển trạng thái so với vòng 74 — cả 48 dòng khớp
 * từng mục với docs/kiem-ke-vong-74.md (so hai tài liệu khác nhau).
 * Mục 9 DCWriter LOẠI TRỪ (loại trừ không phải PASS), năng lực BLOCKED;
 * screen-reader thật BLOCKED; nhãn menu DB gốc không dấu;
 * ZZFAKE phải về zero trước production; phiên BFF liên cổng chưa hủy chéo.
 * Nợ live các lát vòng 74 chờ web-check vòng 75 đang chạy song song trên
 * nền (residual 48); lát S6 không tự nhận đóng nợ live vòng 75.
 * Nợ vòng 73 thuộc phạm vi web-check vòng 74, chưa có tài liệu kết quả
 * trong docs/ tại nền nên không tự chốt thay parent (residual 47).
 * Số đếm thật tại nền: 26 trang, 39 route API, 672 unit, 149 docs
 * trước lát này.
 */

const here = dirname(fileURLToPath(import.meta.url));
const appRoot = resolve(here, '../..');
const doc75 = readFileSync(join(appRoot, 'docs/kiem-ke-vong-75.md'), 'utf8');
const doc74 = readFileSync(join(appRoot, 'docs/kiem-ke-vong-74.md'), 'utf8');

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

describe('tài liệu web-mrqc vòng 75 — guard S6', () => {
  it('ma trận gốc 48 mục, mẫu số hiệu dụng 47: giữ nguyên 47 PASS + 0 PARTIAL + 0 MISSING + 1 LOẠI TRỪ', () => {
    const rows = matrixRows(doc75);
    expect(rows.size).toBe(48);
    const tally: Record<string, number> = {};
    for (const status of rows.values()) tally[status] = (tally[status] ?? 0) + 1;
    expect(tally).toEqual({ PASS: 47, 'LOẠI TRỪ': 1 });
    expect(doc75).toContain('mẫu số hiệu dụng 47');
    expect(doc75).toContain('giữ nguyên 47/47 mục hiệu dụng PASS');
    expect(doc75).toContain('47/47');
  });

  it('từng mục khớp vòng 74, không mục nào chuyển trạng thái (48/48 dòng)', () => {
    const rows75 = matrixRows(doc75);
    const rows74 = matrixRows(doc74);
    expect(rows75.size).toBe(48);
    expect(rows75.size).toBe(rows74.size);
    const changed: string[] = [];
    for (const [action, status] of rows75) {
      if (status !== rows74.get(action)) changed.push(action);
    }
    expect(changed).toEqual([]);
    expect(doc75).toContain('không mục nào chuyển trạng thái');
    expect(doc75).toContain('khớp từng mục với `docs/kiem-ke-vong-74.md`');
    expect(doc75).toContain('Đối chiếu vòng 74 sang vòng 75: không chuyển trạng thái');
    expect(matrixRows(doc75).get('MedicalCenter/PreView')).toBe('PASS');
  });

  it('mục 9 DCWriter LOẠI TRỪ + BLOCKED không PASS; screen-reader BLOCKED; nhãn menu DB không dấu', () => {
    const rows = matrixRows(doc75);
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
      'Nhãn menu DB gốc không dấu',
      'nhãn menu DB không dấu',
      'ZZFAKE phải về zero trước production',
      'tuyệt đối không seed ZZFAKE lên production',
      'EMR.API 5335',
      'Phiên BFF liên cổng chưa hủy chéo',
      'Sổ thiếu sót khép kín theo nghiên cứu vòng 1–74',
      'truy vết đơn vị máu theo lô',
      'mê sảng trong bệnh viện',
    ]) {
      expect(doc75, key).toContain(key);
    }
  });

  it('số thứ tự tuần tự 1–48, tách bạch 48 mục / 47 hiệu dụng / vòng 75/100', () => {
    const numbers = doc75
      .split('\n')
      .filter((line) => /^\| \d+ \|/.test(line))
      .map((line) => Number(line.split('|')[1].trim()));
    expect(numbers).toEqual(Array.from({ length: 48 }, (_, i) => i + 1));
    expect(doc75).toContain('vòng review 75/100');
    expect(doc75).toContain('**48** là số **mục**');
    expect(doc75).toContain('ma trận mục không phải vòng review');
    expect(doc75).toContain('Chưa đạt điều kiện xóa Web MVC');
    expect(doc75).toContain('62a153a86');
  });

  it('số đếm thật tại nền khớp cây mã hiện tại (không tụt dưới nền)', () => {
    for (const stated of ['| 26 |', '| 39 |', '| 672 |', '| 149 |']) {
      expect(doc75, stated).toContain(stated);
    }
    expect(doc75).toContain('find src/app -name page.tsx');
    expect(doc75).toContain('find src/app/api -name route.ts');
    expect(doc75).toContain('ls tests/unit/*.test.ts tests/unit/*.test.tsx');
    expect(doc75).toContain('ls docs/');
    expect(countFiles(join(appRoot, 'src/app'), 'page.tsx')).toBeGreaterThanOrEqual(26);
    expect(countFiles(join(appRoot, 'src/app/api'), 'route.ts')).toBeGreaterThanOrEqual(39);
    const unitFiles = readdirSync(join(appRoot, 'tests/unit')).filter((f) =>
      /\.test\.tsx?$/.test(f),
    );
    expect(unitFiles.length).toBeGreaterThanOrEqual(673); // 672 tại nền + guard này
    expect(readdirSync(join(appRoot, 'docs')).length).toBeGreaterThanOrEqual(150);
  });

  it('đủ workflow sáu bước và residual trung thực vòng 75', () => {
    for (const step of ['Planning', 'Review', 'Development', 'Testing', 'Publishing']) {
      expect(doc75, step).toContain(step);
    }
    expect(doc75).toContain('Tồn đọng chuyển vòng sau (residual)');
    for (const key of [
      'Giới hạn bằng chứng mục 5 toàn văn hồ sơ',
      'zero-ZZFAKE',
      'ZZFAKE137',
      'Selector (mục 32/34) hồi quy live thường trực',
      '`/nguoi-dung/chon`',
      '`/nguoi-dung limit=100`',
      '`/nhat-ky`',
      'BFF 502',
      'trên tài khoản ZZFAKE',
      '≥32 ký tự',
      'giám định BHYT',
      'Shell mẫu 3',
      'làm sạch HTML toàn văn',
      'CSP hai nhịp',
      'nghiên cứu vòng 74 về mê sảng trong bệnh viện',
    ]) {
      expect(doc75, key).toContain(key);
    }
  });

  it('nợ vòng 73 thuộc phạm vi web-check vòng 74, không tự chốt thay parent (residual 47)', () => {
    for (const key of [
      'Nợ live các lát vòng 73 thuộc phạm vi web-check vòng 74',
      'Nợ live vòng 73, thuộc phạm vi web-check vòng 74',
      'không có tài liệu kết quả web-check vòng 74 trong `docs/`',
      'không tự nhận',
      'nợ live vòng 73 đã đóng',
      'Console Hồ sơ QC đã đóng live ở vòng 73',
      'TypeError: Error in input stream',
      'residual 36',
      'residual 42–46',
      'không bịa chi tiết lượt chạy',
    ]) {
      expect(doc75, key).toContain(key);
    }
  });

  it('các lát vòng 74 chờ web-check vòng 75 song song trên nền, không tự nhận đóng nợ live vòng 75 (residual 48)', () => {
    for (const key of [
      'Nợ live các lát vòng 74, chờ web-check vòng 75 đang chạy song song trên',
      'Nợ live vòng 74, chờ web-check vòng 75 đang chạy song song trên',
      'Cache-Control: no-store',
      'DonXin hai nút Thử lại bị',
      'aria-describedby',
      'chặn khóa SLH-DSA SLsk/SLesk trần',
      'tab chưa chọn có vòng ring 2px ở',
      'prefers-contrast',
      'nghiên cứu vòng 74 về mê sảng trong bệnh viện',
      '(residual 5, 6, 12, 13, 36, 48)',
      'không tự nhận đóng nợ live vòng 75',
      'không tự nhận nợ live vòng 74 đã đóng',
    ]) {
      expect(doc75, key).toContain(key);
    }
    expect(doc75).not.toContain('nợ live vòng 74 đã trả ở web-check vòng 75');
    expect(doc75).not.toContain('đã đóng nợ live vòng 75');
  });

  it('tiếng Việt có dấu và không có chữ Hán trong tài liệu', () => {
    expect(doc75).toContain('kiểm soát chất lượng');
    expect(doc75).toContain('bệnh án');
    expect(doc75).not.toMatch(/[一-鿿]/);
  });
});
