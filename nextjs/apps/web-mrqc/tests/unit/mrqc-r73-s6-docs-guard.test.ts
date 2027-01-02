import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * Guard tài liệu web-mrqc vòng review 73/100 (lát S6).
 * Khóa ma trận 48 mục gốc trong docs/kiem-ke-vong-73.md tại nền
 * 0dee7ba0d: giữ nguyên 47/47 mục hiệu dụng PASS
 * (47 PASS + 0 PARTIAL + 0 MISSING + 1 LOẠI TRỪ, mẫu số hiệu dụng 47;
 * số vòng review 73 khác 48 mục gốc và mẫu số hiệu dụng 47),
 * không mục nào chuyển trạng thái so với vòng 72 — cả 48 dòng khớp
 * từng mục với docs/kiem-ke-vong-72.md (so hai tài liệu khác nhau).
 * Mục 9 DCWriter LOẠI TRỪ (loại trừ không phải PASS), năng lực BLOCKED;
 * screen-reader thật BLOCKED; nhãn menu DB gốc không dấu.
 * Web-check vòng 72 BLOCKED-RAM 0/46 nên nợ live vòng 72 chuyển vòng 73,
 * không tự nhận đã đóng; console Hồ sơ QC đã sửa ở S2 vòng 69, mở rộng
 * ContentLink ở S2 vòng 70 và bổ sung chốt chống điều hướng chồng ở S2
 * vòng 72, chưa xác minh live, chờ web-check vòng 73 (residual 36, 46);
 * nợ vòng 68-71 chưa tự nhận đóng theo từng lát (residual 42-45).
 * Số đếm thật tại nền: 26 trang, 39 route API, 658 unit, 145 docs
 * trước lát này.
 */

const here = dirname(fileURLToPath(import.meta.url));
const appRoot = resolve(here, '../..');
const doc73 = readFileSync(join(appRoot, 'docs/kiem-ke-vong-73.md'), 'utf8');
const doc72 = readFileSync(join(appRoot, 'docs/kiem-ke-vong-72.md'), 'utf8');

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

describe('tài liệu web-mrqc vòng 73 — guard S6', () => {
  it('ma trận gốc 48 mục, mẫu số hiệu dụng 47: giữ nguyên 47 PASS + 0 PARTIAL + 0 MISSING + 1 LOẠI TRỪ', () => {
    const rows = matrixRows(doc73);
    expect(rows.size).toBe(48);
    const tally: Record<string, number> = {};
    for (const status of rows.values()) tally[status] = (tally[status] ?? 0) + 1;
    expect(tally).toEqual({ PASS: 47, 'LOẠI TRỪ': 1 });
    expect(doc73).toContain('mẫu số hiệu dụng 47');
    expect(doc73).toContain('giữ nguyên 47/47 mục hiệu dụng PASS');
    expect(doc73).toContain('47/47');
  });

  it('từng mục khớp vòng 72, không mục nào chuyển trạng thái (48/48 dòng)', () => {
    const rows73 = matrixRows(doc73);
    const rows72 = matrixRows(doc72);
    expect(rows73.size).toBe(48);
    expect(rows73.size).toBe(rows72.size);
    const changed: string[] = [];
    for (const [action, status] of rows73) {
      if (status !== rows72.get(action)) changed.push(action);
    }
    expect(changed).toEqual([]);
    expect(doc73).toContain('không mục nào chuyển trạng thái');
    expect(doc73).toContain('khớp từng mục với `docs/kiem-ke-vong-72.md`');
    expect(doc73).toContain('Đối chiếu vòng 72 sang vòng 73: không chuyển trạng thái');
    expect(matrixRows(doc73).get('MedicalCenter/PreView')).toBe('PASS');
  });

  it('mục 9 DCWriter LOẠI TRỪ + BLOCKED không PASS; screen-reader BLOCKED; nhãn menu DB không dấu', () => {
    const rows = matrixRows(doc73);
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
      'Sổ thiếu sót khép kín theo nghiên cứu vòng 1–72',
      'truy vết đơn vị máu theo lô',
      'té ngã trong bệnh viện',
    ]) {
      expect(doc73, key).toContain(key);
    }
  });

  it('số thứ tự tuần tự 1–48, tách bạch 48 mục / 47 hiệu dụng / vòng 73/100', () => {
    const numbers = doc73
      .split('\n')
      .filter((line) => /^\| \d+ \|/.test(line))
      .map((line) => Number(line.split('|')[1].trim()));
    expect(numbers).toEqual(Array.from({ length: 48 }, (_, i) => i + 1));
    expect(doc73).toContain('vòng review 73/100');
    expect(doc73).toContain('**48** là số **mục**');
    expect(doc73).toContain('ma trận mục không phải vòng review');
    expect(doc73).toContain('Chưa đạt điều kiện xóa Web MVC');
    expect(doc73).toContain('0dee7ba0d');
  });

  it('số đếm thật tại nền khớp cây mã hiện tại (không tụt dưới nền)', () => {
    for (const stated of ['| 26 |', '| 39 |', '| 658 |', '| 145 |']) {
      expect(doc73, stated).toContain(stated);
    }
    expect(doc73).toContain('find src/app -name page.tsx');
    expect(doc73).toContain('find src/app/api -name route.ts');
    expect(doc73).toContain('ls tests/unit/*.test.ts tests/unit/*.test.tsx');
    expect(doc73).toContain('ls docs/');
    expect(countFiles(join(appRoot, 'src/app'), 'page.tsx')).toBeGreaterThanOrEqual(26);
    expect(countFiles(join(appRoot, 'src/app/api'), 'route.ts')).toBeGreaterThanOrEqual(39);
    const unitFiles = readdirSync(join(appRoot, 'tests/unit')).filter((f) =>
      /\.test\.tsx?$/.test(f),
    );
    expect(unitFiles.length).toBeGreaterThanOrEqual(659); // 658 tại nền + guard này
    expect(readdirSync(join(appRoot, 'docs')).length).toBeGreaterThanOrEqual(146);
  });

  it('đủ workflow sáu bước và residual trung thực vòng 73', () => {
    for (const step of ['Planning', 'Review', 'Development', 'Testing', 'Publishing']) {
      expect(doc73, step).toContain(step);
    }
    expect(doc73).toContain('Tồn đọng chuyển vòng sau (residual)');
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
      'nghiên cứu vòng 72 về té ngã trong bệnh viện',
    ]) {
      expect(doc73, key).toContain(key);
    }
  });

  it('nợ live vòng 72 BLOCKED-RAM 0/46 chuyển vòng 73, không tự nhận đã đóng', () => {
    for (const key of [
      'Nợ live vòng 72 BLOCKED-RAM 0/46, chuyển vòng 73, không tự nhận đã',
      'web-check vòng 72 bị BLOCKED-RAM 0/46',
      'không kiểm được màn nào trong 46 màn dự kiến',
      'Nợ live vòng 72, chờ web-check vòng 73',
      'không tự nhận nợ live vòng 72 đã đóng',
      'residual 46',
      '(residual 5, 6, 12, 13, 36, 44, 45, 46)',
    ]) {
      expect(doc73, key).toContain(key);
    }
    expect(doc73).not.toContain('nợ live vòng 72 đã đóng theo');
  });

  it('console Hồ sơ QC sửa vòng 69 + S2 vòng 72 chưa xác minh live, chờ web-check vòng 73', () => {
    for (const key of [
      'Console Hồ sơ QC đã sửa ở vòng 69, bổ sung chốt chống điều hướng chồng',
      'ở S2 vòng 72, chờ web-check vòng 73 xác minh live, chưa tự nhận đóng',
      'sửa console S2 vòng 72 chưa xác',
      'minh live vì web-check vòng 72 BLOCKED-RAM 0/46',
      'TypeError: Error in input stream',
      'hết hover prefetch RSC',
      'chốt chống điều hướng chồng',
      'NavLink/ContentLink hết cắt stream RSC',
      'đóng sau web-check vòng 73',
      'residual 36',
    ]) {
      expect(doc73, key).toContain(key);
    }
    expect(doc73).not.toContain('console Hồ sơ QC đã đóng');
    expect(doc73).not.toContain('chờ web-check vòng 72 xác minh');
    expect(doc73).not.toContain('chưa rõ nguồn');
  });

  it('các lát vòng 72 chờ web-check vòng 73, residual 46; nợ vòng 68-71 chưa tự nhận đóng', () => {
    for (const key of [
      'Nợ live các lát vòng 72, chờ web-check vòng 73',
      'chuẩn hóa trường danh tính vô hướng tại cửa nạp phiên',
      'StaffByDuty nút bị khóa',
      'chặn BLesk/sask Tezos trần',
      'viền active khi chạm trên máy chỉ chạm',
      'nghiên cứu vòng 72 về té ngã trong bệnh viện',
      'không có tài liệu kết quả',
      'web-check vòng 71 trong `docs/`',
      'không tự nhận nợ live vòng',
      '68, vòng 69, vòng 70 và vòng 71 đã đóng theo từng lát',
    ]) {
      expect(doc73, key).toContain(key);
    }
    expect(doc73).not.toContain('chờ web-check vòng 72:');
  });

  it('tiếng Việt có dấu và không có chữ Hán trong tài liệu', () => {
    expect(doc73).toContain('kiểm soát chất lượng');
    expect(doc73).toContain('bệnh án');
    expect(doc73).not.toMatch(/[一-鿿]/);
  });
});
