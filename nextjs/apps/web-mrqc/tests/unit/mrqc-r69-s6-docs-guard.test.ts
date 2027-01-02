import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * Guard tài liệu web-mrqc vòng review 69/100 (lát S6).
 * Khóa ma trận 48 mục gốc trong docs/kiem-ke-vong-69.md tại nền
 * 09a75b320: giữ nguyên 47/47 mục hiệu dụng PASS
 * (47 PASS + 0 PARTIAL + 0 MISSING + 1 LOẠI TRỪ, mẫu số hiệu dụng 47;
 * số vòng review 69 khác 48 mục gốc và mẫu số hiệu dụng 47),
 * không mục nào chuyển trạng thái so với vòng 68 — cả 48 dòng khớp
 * từng mục với docs/kiem-ke-vong-68.md (so hai tài liệu khác nhau).
 * Mục 9 DCWriter LOẠI TRỪ (loại trừ không phải PASS), năng lực BLOCKED;
 * screen-reader thật BLOCKED; nhãn menu DB gốc không dấu.
 * Nợ live cũ tới hết vòng 67 đã trả ở web-check vòng 68 theo chốt parent
 * (không có tài liệu kết quả trong docs/ tại nền, không bịa chi tiết lượt
 * chạy); các lát vòng 68 chờ web-check vòng 69; console Hồ sơ QC chờ truy
 * vết vòng 69, chưa rõ nguồn, chưa đóng (residual 36, residual 42).
 * Số đếm thật tại nền: 26 trang, 39 route API, 630 unit, 137 docs
 * trước lát này.
 */

const here = dirname(fileURLToPath(import.meta.url));
const appRoot = resolve(here, '../..');
const doc69 = readFileSync(join(appRoot, 'docs/kiem-ke-vong-69.md'), 'utf8');
const doc68 = readFileSync(join(appRoot, 'docs/kiem-ke-vong-68.md'), 'utf8');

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

describe('tài liệu web-mrqc vòng 69 — guard S6', () => {
  it('ma trận gốc 48 mục, mẫu số hiệu dụng 47: giữ nguyên 47 PASS + 0 PARTIAL + 0 MISSING + 1 LOẠI TRỪ', () => {
    const rows = matrixRows(doc69);
    expect(rows.size).toBe(48);
    const tally: Record<string, number> = {};
    for (const status of rows.values()) tally[status] = (tally[status] ?? 0) + 1;
    expect(tally).toEqual({ PASS: 47, 'LOẠI TRỪ': 1 });
    expect(doc69).toContain('mẫu số hiệu dụng 47');
    expect(doc69).toContain('giữ nguyên 47/47 mục hiệu dụng PASS');
    expect(doc69).toContain('47/47');
  });

  it('từng mục khớp vòng 68, không mục nào chuyển trạng thái (48/48 dòng)', () => {
    const rows69 = matrixRows(doc69);
    const rows68 = matrixRows(doc68);
    expect(rows69.size).toBe(48);
    expect(rows69.size).toBe(rows68.size);
    const changed: string[] = [];
    for (const [action, status] of rows69) {
      if (status !== rows68.get(action)) changed.push(action);
    }
    expect(changed).toEqual([]);
    expect(doc69).toContain('không mục nào chuyển trạng thái');
    expect(doc69).toContain('khớp từng mục với `docs/kiem-ke-vong-68.md`');
    expect(doc69).toContain('Đối chiếu vòng 68 sang vòng 69: không chuyển trạng thái');
    expect(matrixRows(doc69).get('MedicalCenter/PreView')).toBe('PASS');
  });

  it('mục 9 DCWriter LOẠI TRỪ + BLOCKED không PASS; screen-reader BLOCKED; nhãn menu DB không dấu', () => {
    const rows = matrixRows(doc69);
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
      'Sổ thiếu sót khép kín theo nghiên cứu vòng 1–68',
      'truy vết đơn vị máu theo lô',
    ]) {
      expect(doc69, key).toContain(key);
    }
  });

  it('số thứ tự tuần tự 1–48, tách bạch 48 mục / 47 hiệu dụng / vòng 69/100', () => {
    const numbers = doc69
      .split('\n')
      .filter((line) => /^\| \d+ \|/.test(line))
      .map((line) => Number(line.split('|')[1].trim()));
    expect(numbers).toEqual(Array.from({ length: 48 }, (_, i) => i + 1));
    expect(doc69).toContain('vòng review 69/100');
    expect(doc69).toContain('**48** là số **mục**');
    expect(doc69).toContain('ma trận mục không phải vòng review');
    expect(doc69).toContain('Chưa đạt điều kiện xóa Web MVC');
    expect(doc69).toContain('09a75b320');
  });

  it('số đếm thật tại nền khớp cây mã hiện tại (không tụt dưới nền)', () => {
    for (const stated of ['| 26 |', '| 39 |', '| 630 |', '| 137 |']) {
      expect(doc69, stated).toContain(stated);
    }
    expect(doc69).toContain('find src/app -name page.tsx');
    expect(doc69).toContain('find src/app/api -name route.ts');
    expect(doc69).toContain('ls tests/unit/*.test.ts tests/unit/*.test.tsx');
    expect(doc69).toContain('ls docs/');
    expect(countFiles(join(appRoot, 'src/app'), 'page.tsx')).toBeGreaterThanOrEqual(26);
    expect(countFiles(join(appRoot, 'src/app/api'), 'route.ts')).toBeGreaterThanOrEqual(39);
    const unitFiles = readdirSync(join(appRoot, 'tests/unit')).filter((f) =>
      /\.test\.tsx?$/.test(f),
    );
    expect(unitFiles.length).toBeGreaterThanOrEqual(631); // 630 tại nền + guard này
    expect(readdirSync(join(appRoot, 'docs')).length).toBeGreaterThanOrEqual(138);
  });

  it('đủ workflow sáu bước và residual trung thực vòng 69', () => {
    for (const step of ['Planning', 'Review', 'Development', 'Testing', 'Publishing']) {
      expect(doc69, step).toContain(step);
    }
    expect(doc69).toContain('Tồn đọng chuyển vòng sau (residual)');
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
      'nghiên cứu vòng 68 về hồ sơ truyền máu',
    ]) {
      expect(doc69, key).toContain(key);
    }
  });

  it('nợ live cũ đã trả ở web-check vòng 68 theo chốt parent, không bịa chi tiết lượt chạy', () => {
    for (const key of [
      'Nợ live cũ đã trả ở web-check vòng 68',
      'đã trả ở web-check vòng 68 theo chốt parent',
      'không có tài liệu kết quả web-check vòng 68',
      'không tự bịa số lượt',
      'vòng 30\n  kẹt RAM, vòng 31 reboot cắt 21/46 lượt',
      'build fail vòng 44 đã sửa ở S7',
      'live vòng 63\n  PARTIAL do build fail type `hexSeedMaterial`',
      'Nợ live vòng 64 đã trả ở web-check vòng 68',
      'Nợ live vòng 65 đã trả ở web-check vòng 68',
      'Nợ live vòng 66 đã trả ở web-check vòng 68',
      'Nợ live vòng 67 đã trả ở web-check vòng 68',
      '(residual 5, 6, 12, 13, 42)',
    ]) {
      expect(doc69, key).toContain(key);
    }
    // Không còn ghi nợ cũ là chưa trả/chờ web-check vòng 68.
    expect(doc69).not.toContain('chờ web-check vòng 68');
    expect(doc69).not.toContain('nợ live vòng 67 chưa trả');
    expect(doc69).not.toContain('chưa có tài liệu kết quả web-check vòng 64');
  });

  it('các lát vòng 68 chờ web-check vòng 69, residual 42', () => {
    for (const key of [
      'Nợ live mới của các lát vòng 68, chờ web-check vòng 69',
      'Nợ live vòng 68, chờ web-check vòng 69',
      'chuẩn hóa `roleIdList` trước enrich/menu/',
      'ô mã động ManageBrowse/TinNhan tắt tự sửa mobile',
      'nhãn\n  người dùng/khoa hết đệm',
      'a11y ChamDiem/HangMuc status đang tải, cứu',
      'placeholder Label-in-Name',
      'chặn mnemonic TON 24 từ',
      'fail-closed trong secret-guard/strip',
      '`summary` có nền hover xám',
      'mẫu 3 ở chế độ thường',
      'nghiên cứu\n  vòng 68 về kiểm soát chất lượng hồ sơ truyền máu',
      'residual 42',
    ]) {
      expect(doc69, key).toContain(key);
    }
  });

  it('console Hồ sơ QC chờ truy vết vòng 69, chưa rõ nguồn, chưa đóng, residual 36', () => {
    for (const key of [
      'Console Hồ sơ QC chờ truy vết vòng 69',
      'Console mờ Hồ sơ QC, chờ truy vết vòng 69, chưa rõ nguồn, chưa',
      'chưa xác định được là',
      'chữ/nhãn bị mờ thiếu tương phản hay cảnh báo/lỗi console trình duyệt',
      'truy vết live trên máy',
      'chụp bằng chứng và báo riêng kết quả',
      'không tự suy nguyên nhân',
      'residual 36',
    ]) {
      expect(doc69, key).toContain(key);
    }
    expect(doc69).not.toContain('console Hồ sơ QC đã đóng');
  });

  it('tiếng Việt có dấu và không có chữ Hán trong tài liệu', () => {
    expect(doc69).toContain('kiểm soát chất lượng');
    expect(doc69).toContain('bệnh án');
    expect(doc69).not.toMatch(/[一-鿿]/);
  });
});
