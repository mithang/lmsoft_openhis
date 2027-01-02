import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * Guard tài liệu web-mrqc vòng review 74/100 (lát S6).
 * Khóa ma trận 48 mục gốc trong docs/kiem-ke-vong-74.md tại nền
 * 9962b7ea7: giữ nguyên 47/47 mục hiệu dụng PASS
 * (47 PASS + 0 PARTIAL + 0 MISSING + 1 LOẠI TRỪ, mẫu số hiệu dụng 47;
 * số vòng review 74 khác 48 mục gốc và mẫu số hiệu dụng 47),
 * không mục nào chuyển trạng thái so với vòng 73 — cả 48 dòng khớp
 * từng mục với docs/kiem-ke-vong-73.md (so hai tài liệu khác nhau).
 * Mục 9 DCWriter LOẠI TRỪ (loại trừ không phải PASS), năng lực BLOCKED;
 * screen-reader thật BLOCKED; nhãn menu DB gốc không dấu;
 * ZZFAKE phải về zero trước production; phiên BFF liên cổng chưa hủy chéo.
 * Nợ live vòng 72 đã trả ở web-check vòng 73 và console Hồ sơ QC đã đóng
 * live ở vòng 73 theo bàn giao parent (residual 36, 46);
 * nợ live các lát vòng 73 chờ web-check vòng 74 (residual 47).
 * Số đếm thật tại nền: 26 trang, 39 route API, 665 unit, 147 docs
 * trước lát này.
 */

const here = dirname(fileURLToPath(import.meta.url));
const appRoot = resolve(here, '../..');
const doc74 = readFileSync(join(appRoot, 'docs/kiem-ke-vong-74.md'), 'utf8');
const doc73 = readFileSync(join(appRoot, 'docs/kiem-ke-vong-73.md'), 'utf8');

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

describe('tài liệu web-mrqc vòng 74 — guard S6', () => {
  it('ma trận gốc 48 mục, mẫu số hiệu dụng 47: giữ nguyên 47 PASS + 0 PARTIAL + 0 MISSING + 1 LOẠI TRỪ', () => {
    const rows = matrixRows(doc74);
    expect(rows.size).toBe(48);
    const tally: Record<string, number> = {};
    for (const status of rows.values()) tally[status] = (tally[status] ?? 0) + 1;
    expect(tally).toEqual({ PASS: 47, 'LOẠI TRỪ': 1 });
    expect(doc74).toContain('mẫu số hiệu dụng 47');
    expect(doc74).toContain('giữ nguyên 47/47 mục hiệu dụng PASS');
    expect(doc74).toContain('47/47');
  });

  it('từng mục khớp vòng 73, không mục nào chuyển trạng thái (48/48 dòng)', () => {
    const rows74 = matrixRows(doc74);
    const rows73 = matrixRows(doc73);
    expect(rows74.size).toBe(48);
    expect(rows74.size).toBe(rows73.size);
    const changed: string[] = [];
    for (const [action, status] of rows74) {
      if (status !== rows73.get(action)) changed.push(action);
    }
    expect(changed).toEqual([]);
    expect(doc74).toContain('không mục nào chuyển trạng thái');
    expect(doc74).toContain('khớp từng mục với `docs/kiem-ke-vong-73.md`');
    expect(doc74).toContain('Đối chiếu vòng 73 sang vòng 74: không chuyển trạng thái');
    expect(matrixRows(doc74).get('MedicalCenter/PreView')).toBe('PASS');
  });

  it('mục 9 DCWriter LOẠI TRỪ + BLOCKED không PASS; screen-reader BLOCKED; nhãn menu DB không dấu', () => {
    const rows = matrixRows(doc74);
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
      'Sổ thiếu sót khép kín theo nghiên cứu vòng 1–73',
      'truy vết đơn vị máu theo lô',
      'nhiễm khuẩn huyết',
    ]) {
      expect(doc74, key).toContain(key);
    }
  });

  it('số thứ tự tuần tự 1–48, tách bạch 48 mục / 47 hiệu dụng / vòng 74/100', () => {
    const numbers = doc74
      .split('\n')
      .filter((line) => /^\| \d+ \|/.test(line))
      .map((line) => Number(line.split('|')[1].trim()));
    expect(numbers).toEqual(Array.from({ length: 48 }, (_, i) => i + 1));
    expect(doc74).toContain('vòng review 74/100');
    expect(doc74).toContain('**48** là số **mục**');
    expect(doc74).toContain('ma trận mục không phải vòng review');
    expect(doc74).toContain('Chưa đạt điều kiện xóa Web MVC');
    expect(doc74).toContain('9962b7ea7');
  });

  it('số đếm thật tại nền khớp cây mã hiện tại (không tụt dưới nền)', () => {
    for (const stated of ['| 26 |', '| 39 |', '| 665 |', '| 147 |']) {
      expect(doc74, stated).toContain(stated);
    }
    expect(doc74).toContain('find src/app -name page.tsx');
    expect(doc74).toContain('find src/app/api -name route.ts');
    expect(doc74).toContain('ls tests/unit/*.test.ts tests/unit/*.test.tsx');
    expect(doc74).toContain('ls docs/');
    expect(countFiles(join(appRoot, 'src/app'), 'page.tsx')).toBeGreaterThanOrEqual(26);
    expect(countFiles(join(appRoot, 'src/app/api'), 'route.ts')).toBeGreaterThanOrEqual(39);
    const unitFiles = readdirSync(join(appRoot, 'tests/unit')).filter((f) =>
      /\.test\.tsx?$/.test(f),
    );
    expect(unitFiles.length).toBeGreaterThanOrEqual(666); // 665 tại nền + guard này
    expect(readdirSync(join(appRoot, 'docs')).length).toBeGreaterThanOrEqual(148);
  });

  it('đủ workflow sáu bước và residual trung thực vòng 74', () => {
    for (const step of ['Planning', 'Review', 'Development', 'Testing', 'Publishing']) {
      expect(doc74, step).toContain(step);
    }
    expect(doc74).toContain('Tồn đọng chuyển vòng sau (residual)');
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
      'nghiên cứu vòng 73 về nhiễm khuẩn huyết',
    ]) {
      expect(doc74, key).toContain(key);
    }
  });

  it('nợ live vòng 72 đã trả ở web-check vòng 73, console Hồ sơ QC đã đóng live vòng 73', () => {
    for (const key of [
      'Nợ live vòng 72 đã trả ở web-check vòng 73 theo bàn giao parent',
      'web-check vòng 72 từng bị BLOCKED-RAM 0/46',
      'Nợ live vòng 72 đã trả ở web-check vòng 73:',
      'Console Hồ sơ QC đã đóng live ở vòng 73',
      'TypeError: Error in input stream',
      'hết hover prefetch RSC',
      'chốt chống điều hướng chồng',
      'NavLink/ContentLink hết cắt stream RSC',
      'residual 36',
      'residual 42–46',
      'không bịa chi tiết lượt chạy',
    ]) {
      expect(doc74, key).toContain(key);
    }
    expect(doc74).not.toContain('chờ web-check vòng 73 xác minh live, chưa tự nhận đóng');
    expect(doc74).not.toContain('không tự nhận nợ live vòng 72 đã đóng');
  });

  it('các lát vòng 73 chờ web-check vòng 74, residual 47', () => {
    for (const key of [
      'Nợ live các lát vòng 73, chờ web-check vòng 74',
      'Nợ live vòng 73, chờ web-check vòng 74',
      'chuẩn hóa trường danh tính vô hướng tại cửa đăng nhập',
      'PatientSearch',
      'chặn _sask/mdsk/mdesk/seesk Tezos trần',
      'khung viền 2px ở',
      'prefers-contrast',
      'nghiên cứu vòng 73 về nhiễm khuẩn huyết tại hồi sức tích cực',
      '(residual 5, 6, 12, 13, 36,',
      'không tự nhận nợ live vòng 73 đã đóng',
    ]) {
      expect(doc74, key).toContain(key);
    }
    expect(doc74).not.toContain('chờ web-check vòng 73:');
  });

  it('tiếng Việt có dấu và không có chữ Hán trong tài liệu', () => {
    expect(doc74).toContain('kiểm soát chất lượng');
    expect(doc74).toContain('bệnh án');
    expect(doc74).not.toMatch(/[一-鿿]/);
  });
});
