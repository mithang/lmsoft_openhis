import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * Guard tài liệu web-mrqc vòng review 71/100 (lát S6).
 * Khóa ma trận 48 mục gốc trong docs/kiem-ke-vong-71.md tại nền
 * be8c9c579: giữ nguyên 47/47 mục hiệu dụng PASS
 * (47 PASS + 0 PARTIAL + 0 MISSING + 1 LOẠI TRỪ, mẫu số hiệu dụng 47;
 * số vòng review 71 khác 48 mục gốc và mẫu số hiệu dụng 47),
 * không mục nào chuyển trạng thái so với vòng 70 — cả 48 dòng khớp
 * từng mục với docs/kiem-ke-vong-71.md (so hai tài liệu khác nhau).
 * Mục 9 DCWriter LOẠI TRỪ (loại trừ không phải PASS), năng lực BLOCKED;
 * screen-reader thật BLOCKED; nhãn menu DB gốc không dấu.
 * Console Hồ sơ QC đã sửa ở S2 vòng 69 (menu chính hết hover prefetch RSC
 * gây Error in input stream), mở rộng cho liên kết nội dung ContentLink ở
 * S2 vòng 70, chờ web-check vòng 71 xác minh live, không tự nhận đóng
 * (residual 36) vì không có tài liệu kết quả web-check vòng 70 trong docs/
 * tại nền; các lát vòng 70 chờ web-check vòng 71 (residual 44); nợ vòng
 * 68-69 chưa tự nhận đóng theo từng lát (residual 42, 43).
 * Số đếm thật tại nền: 26 trang, 39 route API, 644 unit, 141 docs
 * trước lát này.
 */

const here = dirname(fileURLToPath(import.meta.url));
const appRoot = resolve(here, '../..');
const doc71 = readFileSync(join(appRoot, 'docs/kiem-ke-vong-71.md'), 'utf8');
const doc70 = readFileSync(join(appRoot, 'docs/kiem-ke-vong-70.md'), 'utf8');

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

describe('tài liệu web-mrqc vòng 71 — guard S6', () => {
  it('ma trận gốc 48 mục, mẫu số hiệu dụng 47: giữ nguyên 47 PASS + 0 PARTIAL + 0 MISSING + 1 LOẠI TRỪ', () => {
    const rows = matrixRows(doc71);
    expect(rows.size).toBe(48);
    const tally: Record<string, number> = {};
    for (const status of rows.values()) tally[status] = (tally[status] ?? 0) + 1;
    expect(tally).toEqual({ PASS: 47, 'LOẠI TRỪ': 1 });
    expect(doc71).toContain('mẫu số hiệu dụng 47');
    expect(doc71).toContain('giữ nguyên 47/47 mục hiệu dụng PASS');
    expect(doc71).toContain('47/47');
  });

  it('từng mục khớp vòng 70, không mục nào chuyển trạng thái (48/48 dòng)', () => {
    const rows71 = matrixRows(doc71);
    const rows70 = matrixRows(doc70);
    expect(rows71.size).toBe(48);
    expect(rows71.size).toBe(rows70.size);
    const changed: string[] = [];
    for (const [action, status] of rows71) {
      if (status !== rows70.get(action)) changed.push(action);
    }
    expect(changed).toEqual([]);
    expect(doc71).toContain('không mục nào chuyển trạng thái');
    expect(doc71).toContain('khớp từng mục với `docs/kiem-ke-vong-70.md`');
    expect(doc71).toContain('Đối chiếu vòng 70 sang vòng 71: không chuyển trạng thái');
    expect(matrixRows(doc71).get('MedicalCenter/PreView')).toBe('PASS');
  });

  it('mục 9 DCWriter LOẠI TRỪ + BLOCKED không PASS; screen-reader BLOCKED; nhãn menu DB không dấu', () => {
    const rows = matrixRows(doc71);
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
      'Sổ thiếu sót khép kín theo nghiên cứu vòng 1–70',
      'truy vết đơn vị máu theo lô',
      'dự phòng huyết khối tĩnh mạch',
    ]) {
      expect(doc71, key).toContain(key);
    }
  });

  it('số thứ tự tuần tự 1–48, tách bạch 48 mục / 47 hiệu dụng / vòng 71/100', () => {
    const numbers = doc71
      .split('\n')
      .filter((line) => /^\| \d+ \|/.test(line))
      .map((line) => Number(line.split('|')[1].trim()));
    expect(numbers).toEqual(Array.from({ length: 48 }, (_, i) => i + 1));
    expect(doc71).toContain('vòng review 71/100');
    expect(doc71).toContain('**48** là số **mục**');
    expect(doc71).toContain('ma trận mục không phải vòng review');
    expect(doc71).toContain('Chưa đạt điều kiện xóa Web MVC');
    expect(doc71).toContain('be8c9c579');
  });

  it('số đếm thật tại nền khớp cây mã hiện tại (không tụt dưới nền)', () => {
    for (const stated of ['| 26 |', '| 39 |', '| 644 |', '| 141 |']) {
      expect(doc71, stated).toContain(stated);
    }
    expect(doc71).toContain('find src/app -name page.tsx');
    expect(doc71).toContain('find src/app/api -name route.ts');
    expect(doc71).toContain('ls tests/unit/*.test.ts tests/unit/*.test.tsx');
    expect(doc71).toContain('ls docs/');
    expect(countFiles(join(appRoot, 'src/app'), 'page.tsx')).toBeGreaterThanOrEqual(26);
    expect(countFiles(join(appRoot, 'src/app/api'), 'route.ts')).toBeGreaterThanOrEqual(39);
    const unitFiles = readdirSync(join(appRoot, 'tests/unit')).filter((f) =>
      /\.test\.tsx?$/.test(f),
    );
    expect(unitFiles.length).toBeGreaterThanOrEqual(645); // 644 tại nền + guard này
    expect(readdirSync(join(appRoot, 'docs')).length).toBeGreaterThanOrEqual(142);
  });

  it('đủ workflow sáu bước và residual trung thực vòng 71', () => {
    for (const step of ['Planning', 'Review', 'Development', 'Testing', 'Publishing']) {
      expect(doc71, step).toContain(step);
    }
    expect(doc71).toContain('Tồn đọng chuyển vòng sau (residual)');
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
      'nghiên cứu vòng 70 về dự phòng huyết khối tĩnh mạch',
    ]) {
      expect(doc71, key).toContain(key);
    }
  });

  it('console Hồ sơ QC đã sửa vòng 69 chờ web-check vòng 71 xác minh live, không tự nhận đóng', () => {
    for (const key of [
      'Console Hồ sơ QC đã sửa ở vòng 69, chờ web-check vòng 71 xác minh',
      'Console Hồ sơ QC đã sửa vòng 69, chờ web-check vòng 71 xác minh',
      'TypeError: Error in input stream',
      'hết hover prefetch RSC',
      'không tự',
      'không tự nhận tồn đọng console này đã',
      'đóng sau web-check vòng 71',
      'residual 36',
    ]) {
      expect(doc71, key).toContain(key);
    }
    expect(doc71).not.toContain('console Hồ sơ QC đã đóng');
    expect(doc71).not.toContain('chờ web-check vòng 70 xác minh');
    expect(doc71).not.toContain('chưa rõ nguồn');
  });

  it('các lát vòng 70 chờ web-check vòng 71, residual 44; nợ vòng 68-69 chưa tự nhận đóng', () => {
    for (const key of [
      'Nợ live các lát vòng 70, chờ web-check vòng 71',
      'Nợ live vòng 70, chờ web-check vòng 71',
      'chuẩn hóa fail-closed mã người thao tác đường ghi QC',
      'liên kết nội dung bỏ `next/link` hover-prefetch, dùng `ContentLink`',
      '`aria-describedby` lý do khóa cho',
      'LoginForm/LogoutButton/OrgSwitchList',
      'chặn seed XRPL trần',
      'nhãn chọn đơn `cursor-pointer` có viền',
      'nghiên cứu vòng 70 về dự phòng huyết khối tĩnh mạch',
      'residual 44',
      'không có tài liệu kết quả',
      'web-check vòng 70 trong `docs/`',
      'không tự nhận nợ vòng 68 và',
      'vòng 69 đã đóng theo từng lát',
      '(residual 5, 6, 12, 13, 36, 44)',
    ]) {
      expect(doc71, key).toContain(key);
    }
    expect(doc71).not.toContain('chờ web-check vòng 70');
  });

  it('tiếng Việt có dấu và không có chữ Hán trong tài liệu', () => {
    expect(doc71).toContain('kiểm soát chất lượng');
    expect(doc71).toContain('bệnh án');
    expect(doc71).not.toMatch(/[一-鿿]/);
  });
});
