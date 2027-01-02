import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * Guard tài liệu web-mrqc vòng review 79/100 (lát S6).
 * Khóa ma trận 48 mục gốc trong docs/kiem-ke-vong-79.md tại nền
 * cc6176471: giữ nguyên 47/47 mục hiệu dụng PASS
 * (47 PASS + 0 PARTIAL + 0 MISSING + 1 LOẠI TRỪ, mẫu số hiệu dụng 47;
 * số vòng review 79 khác 48 mục gốc và mẫu số hiệu dụng 47),
 * không mục nào chuyển trạng thái so với vòng 78 — cả 48 dòng khớp
 * từng mục với docs/kiem-ke-vong-78.md (so hai tài liệu khác nhau).
 * Mục 9 DCWriter LOẠI TRỪ (loại trừ không phải PASS), năng lực BLOCKED;
 * screen-reader thật BLOCKED; nhãn menu DB gốc không dấu;
 * ZZFAKE phải về zero trước production; phiên BFF liên cổng chưa hủy chéo.
 * Nợ live các lát vòng 75, vòng 76, vòng 77 và vòng 78 chưa trả tại nền,
 * chờ web-check vòng 79 đang chạy song song trên nền (residual 49–52);
 * lát S6 không tự nhận đóng nợ live vòng 79.
 * Nợ vòng 73–74 thuộc phạm vi web-check vòng 74–75, chưa có tài liệu kết
 * quả trong docs/ tại nền nên không tự chốt thay parent (residual 47–48).
 * Số đếm thật tại nền: 26 trang, 39 route API, 700 unit, 157 docs
 * trước lát này.
 */

const here = dirname(fileURLToPath(import.meta.url));
const appRoot = resolve(here, '../..');
const doc79 = readFileSync(join(appRoot, 'docs/kiem-ke-vong-79.md'), 'utf8');
const doc78 = readFileSync(join(appRoot, 'docs/kiem-ke-vong-78.md'), 'utf8');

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

describe('tài liệu web-mrqc vòng 79 — guard S6', () => {
  it('ma trận gốc 48 mục, mẫu số hiệu dụng 47: giữ nguyên 47 PASS + 0 PARTIAL + 0 MISSING + 1 LOẠI TRỪ', () => {
    const rows = matrixRows(doc79);
    expect(rows.size).toBe(48);
    const tally: Record<string, number> = {};
    for (const status of rows.values()) tally[status] = (tally[status] ?? 0) + 1;
    expect(tally).toEqual({ PASS: 47, 'LOẠI TRỪ': 1 });
    expect(doc79).toContain('mẫu số hiệu dụng 47');
    expect(doc79).toContain('giữ nguyên 47/47 mục hiệu dụng PASS');
    expect(doc79).toContain('47/47');
  });

  it('từng mục khớp vòng 78, không mục nào chuyển trạng thái (48/48 dòng)', () => {
    const rows79 = matrixRows(doc79);
    const rows78prev = matrixRows(doc78);
    expect(rows79.size).toBe(48);
    expect(rows79.size).toBe(rows78prev.size);
    const changed: string[] = [];
    for (const [action, status] of rows79) {
      if (status !== rows78prev.get(action)) changed.push(action);
    }
    expect(changed).toEqual([]);
    expect(doc79).toContain('không mục nào chuyển trạng thái');
    expect(doc79).toContain('khớp từng mục với `docs/kiem-ke-vong-78.md`');
    expect(doc79).toContain('Đối chiếu vòng 78 sang vòng 79: không chuyển trạng thái');
    expect(matrixRows(doc79).get('MedicalCenter/PreView')).toBe('PASS');
  });

  it('mục 9 DCWriter LOẠI TRỪ + BLOCKED không PASS; screen-reader BLOCKED; nhãn menu DB không dấu', () => {
    const rows = matrixRows(doc79);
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
      'Sổ thiếu sót khép kín theo nghiên cứu vòng 1–78',
      'truy vết đơn vị máu theo lô',
      'quản lý kháng sinh trong bệnh viện',
      'kiểm soát chất lượng hồ sơ xạ trị ung thư',
      'kiểm soát chất lượng hồ sơ bỏng',
      'kiểm soát chất lượng hồ sơ đa chấn thương',
    ]) {
      expect(doc79, key).toContain(key);
    }
  });

  it('số thứ tự tuần tự 1–48, tách bạch 48 mục / 47 hiệu dụng / vòng 79/100', () => {
    const numbers = doc79
      .split('\n')
      .filter((line) => /^\| \d+ \|/.test(line))
      .map((line) => Number(line.split('|')[1].trim()));
    expect(numbers).toEqual(Array.from({ length: 48 }, (_, i) => i + 1));
    expect(doc79).toContain('vòng review 79/100');
    expect(doc79).toContain('**48** là số **mục**');
    expect(doc79).toContain('ma trận mục không phải vòng review');
    expect(doc79).toContain('Chưa đạt điều kiện xóa Web MVC');
    expect(doc79).toContain('cc6176471');
  });

  it('số đếm thật tại nền khớp cây mã hiện tại (không tụt dưới nền)', () => {
    for (const stated of ['| 26 |', '| 39 |', '| 700 |', '| 157 |']) {
      expect(doc79, stated).toContain(stated);
    }
    expect(doc79).toContain('find src/app -name page.tsx');
    expect(doc79).toContain('find src/app/api -name route.ts');
    expect(doc79).toContain('ls tests/unit/*.test.ts tests/unit/*.test.tsx');
    expect(doc79).toContain('ls docs/');
    expect(countFiles(join(appRoot, 'src/app'), 'page.tsx')).toBeGreaterThanOrEqual(26);
    expect(countFiles(join(appRoot, 'src/app/api'), 'route.ts')).toBeGreaterThanOrEqual(39);
    const unitFiles = readdirSync(join(appRoot, 'tests/unit')).filter((f) =>
      /\.test\.tsx?$/.test(f),
    );
    expect(unitFiles.length).toBeGreaterThanOrEqual(701); // 700 tại nền + guard này
    expect(readdirSync(join(appRoot, 'docs')).length).toBeGreaterThanOrEqual(158);
  });

  it('đủ workflow sáu bước và residual trung thực vòng 79', () => {
    for (const step of ['Planning', 'Review', 'Development', 'Testing', 'Publishing']) {
      expect(doc79, step).toContain(step);
    }
    expect(doc79).toContain('Tồn đọng chuyển vòng sau (residual)');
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
      'nghiên cứu vòng 75 về quản lý kháng sinh trong bệnh viện',
      'nghiên cứu vòng 76 về kiểm soát chất lượng hồ sơ xạ trị ung thư',
      'nghiên cứu vòng 77 về kiểm soát chất lượng hồ sơ bỏng',
      'nghiên cứu vòng 78 về kiểm soát chất lượng hồ sơ đa chấn thương',
    ]) {
      expect(doc79, key).toContain(key);
    }
  });

  it('nợ vòng 73–74 thuộc phạm vi web-check vòng 74–75, không tự chốt thay parent (residual 47–48)', () => {
    for (const key of [
      'Nợ live các lát vòng 73–74 thuộc phạm vi web-check vòng 74–75',
      'Nợ live vòng 73, thuộc phạm vi web-check vòng 74',
      'Nợ live vòng 74, thuộc phạm vi web-check vòng 75',
      'không có tài liệu kết quả web-check vòng 74 hay vòng 75',
      'không tự nhận',
      'nợ live vòng 73 đã đóng',
      'nợ live vòng 74 đã đóng',
      'Console Hồ sơ QC đã đóng live ở vòng 73',
      'TypeError: Error in input stream',
      'residual 36',
      'residual 42–46',
      'không bịa chi tiết lượt chạy',
    ]) {
      expect(doc79, key).toContain(key);
    }
  });

  it('các lát vòng 75, 76, 77 và 78 chưa trả tại nền, chờ web-check vòng 79 song song trên nền, không tự nhận đóng nợ live vòng 79 (residual 49–52)', () => {
    for (const key of [
      'Nợ live các lát vòng 75, vòng 76, vòng 77 và vòng 78 chưa trả tại nền,',
      'Nợ live vòng 75 vẫn chưa trả tại nền, chờ web-check vòng 79 đang',
      'Nợ live vòng 76 chưa trả tại nền, chờ web-check vòng 79 đang chạy',
      'Nợ live vòng 77 chưa trả tại nền, chờ web-check vòng 79 đang chạy',
      'Nợ live vòng 78 chưa trả tại nền, chờ web-check vòng 79 đang chạy',
      'Cache-Control: no-store',
      'tầng trang RSC/HTML sau đăng nhập',
      'helper response người dùng trong lib luôn',
      'usersOk/usersError/usersUnauthorized',
      'SysConfig ba nút khóa',
      'ChamDiem bốn nút khóa',
      'aria-describedby',
      'chặn khóa bí mật BLS48-581 B8sk/B8esk Tezos trần',
      'chặn passphrase ngữ cảnh khóa chặt',
      'label/KDF',
      'nút lọc viện chưa chọn có nền',
      'hover xám mẫu 3',
      'nút dữ liệu gạch chân',
      'dày gạch chân 2px khi hover',
      'chuẩn hóa tên đăng nhập trước CheckPwd',
      'bẩn giữa chuỗi trả 400',
      'trần không còn thành mã chọn/gửi ở component A–H',
      'TinNhan bốn',
      'chặn passphrase vật liệu',
      'extraWord/KDF đơn độc/văn xuôi',
      'nút thử lại/xóa viền đỏ có nền hover header-grey',
      'máy chỉ chạm trả nền gốc',
      'đăng xuất trực tiếp quét phiên anh em cùng người như',
      'giá trị bắt buộc gạch trần gõ trực tiếp không còn qua',
      'kiểm trim ở TinNhan/HangMuc',
      'tải danh sách khoa có trạng thái bận và',
      'vùng status luôn mounted',
      'chặn khóa riêng Move-chain trần',
      'Sui suiprivkey/Aptos AIP-80',
      'nút/liên kết phụ viền slate-300 có nền hover xám mẫu 3',
      'nghiên cứu vòng 75 về quản lý kháng sinh trong bệnh viện',
      'nghiên cứu vòng 76 về kiểm soát chất lượng hồ sơ xạ trị ung thư',
      'nghiên cứu vòng 77 về kiểm soát chất lượng hồ sơ bỏng',
      'nghiên cứu vòng 78 về kiểm soát chất lượng hồ sơ đa chấn thương',
      '(residual 5, 6, 12, 13, 36, 49, 50, 51, 52)',
      'không tự nhận đóng nợ live vòng 79',
      'không tự nhận nợ live vòng 75 đã đóng',
      'không tự nhận nợ live vòng 76 đã đóng',
      'không tự nhận nợ live vòng 77 đã đóng',
      'không tự nhận nợ live vòng 78 đã đóng',
      'Tài liệu tại nền không tự nhận đóng các khoản',
    ]) {
      expect(doc79, key).toContain(key);
    }
    expect(doc79).not.toContain('nợ live vòng 75 đã trả ở web-check vòng 79');
    expect(doc79).not.toContain('nợ live vòng 76 đã trả ở web-check vòng 79');
    expect(doc79).not.toContain('nợ live vòng 77 đã trả ở web-check vòng 79');
    expect(doc79).not.toContain('nợ live vòng 78 đã trả ở web-check vòng 79');
    expect(doc79).not.toContain('đã đóng nợ live vòng 79');
  });

  it('tiếng Việt có dấu và không có chữ Hán trong tài liệu', () => {
    expect(doc79).toContain('kiểm soát chất lượng');
    expect(doc79).toContain('bệnh án');
    expect(doc79).not.toMatch(/[一-鿿]/);
  });
});
