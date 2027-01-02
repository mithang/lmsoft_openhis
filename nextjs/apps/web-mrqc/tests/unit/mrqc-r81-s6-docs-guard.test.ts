import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * Guard tài liệu web-mrqc vòng review 81/100 (lát S6).
 * Khóa ma trận 48 mục gốc trong docs/kiem-ke-vong-81.md tại nền
 * 72407b604: giữ nguyên 47/47 mục hiệu dụng PASS
 * (47 PASS + 0 PARTIAL + 0 MISSING + 1 LOẠI TRỪ, mẫu số hiệu dụng 47;
 * số vòng review 81 khác 48 mục gốc và mẫu số hiệu dụng 47),
 * không mục nào chuyển trạng thái so với vòng 80 — cả 48 dòng khớp
 * từng mục với docs/kiem-ke-vong-80.md (so hai tài liệu khác nhau).
 * Mục 9 DCWriter LOẠI TRỪ (loại trừ không phải PASS), năng lực BLOCKED;
 * screen-reader thật BLOCKED; nhãn menu DB gốc không dấu;
 * ZZFAKE phải về zero trước production; phiên BFF liên cổng chưa hủy chéo.
 * Sửa dòng nợ live sai của tài liệu vòng 80: thư mục
 * verify-mrqc-r79-webcheck có tồn tại, web-check vòng 79 PASS 46/46 trả
 * nợ live vòng 75–78, web-check vòng 80 PASS 46/46 trọn trên nền
 * cfe136c6f đã merge đủ vòng 79; đính chính nằm ở cuối
 * docs/kiem-ke-vong-80.md, bản ghi đúng hiện hành là tài liệu vòng 81.
 * Nợ mới là các lát vòng 80 chờ web-check vòng 81 (residual 54);
 * nợ vòng 73–74 thuộc phạm vi web-check vòng 74–75, không tự chốt thay
 * parent (residual 47–48).
 * Số đếm thật tại nền: 26 trang, 39 route API, 714 unit, 161 docs
 * trước lát này.
 */

const here = dirname(fileURLToPath(import.meta.url));
const appRoot = resolve(here, '../..');
const doc81 = readFileSync(join(appRoot, 'docs/kiem-ke-vong-81.md'), 'utf8');
const doc80prev = readFileSync(join(appRoot, 'docs/kiem-ke-vong-80.md'), 'utf8');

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

describe('tài liệu web-mrqc vòng 81 — guard S6', () => {
  it('ma trận gốc 48 mục, mẫu số hiệu dụng 47: giữ nguyên 47 PASS + 0 PARTIAL + 0 MISSING + 1 LOẠI TRỪ', () => {
    const rows = matrixRows(doc81);
    expect(rows.size).toBe(48);
    const tally: Record<string, number> = {};
    for (const status of rows.values()) tally[status] = (tally[status] ?? 0) + 1;
    expect(tally).toEqual({ PASS: 47, 'LOẠI TRỪ': 1 });
    expect(doc81).toContain('mẫu số hiệu dụng 47');
    expect(doc81).toContain('giữ nguyên 47/47 mục hiệu dụng PASS');
    expect(doc81).toContain('47/47');
  });

  it('từng mục khớp vòng 80, không mục nào chuyển trạng thái (48/48 dòng)', () => {
    const rows81 = matrixRows(doc81);
    const rows80prev = matrixRows(doc80prev);
    expect(rows81.size).toBe(48);
    expect(rows81.size).toBe(rows80prev.size);
    const changed: string[] = [];
    for (const [action, status] of rows81) {
      if (status !== rows80prev.get(action)) changed.push(action);
    }
    expect(changed).toEqual([]);
    expect(doc81).toContain('không mục nào chuyển trạng thái');
    expect(doc81).toContain('khớp từng mục với `docs/kiem-ke-vong-80.md`');
    expect(doc81).toContain('Đối chiếu vòng 80 sang vòng 81: không chuyển trạng thái');
    expect(matrixRows(doc81).get('MedicalCenter/PreView')).toBe('PASS');
  });

  it('mục 9 DCWriter LOẠI TRỪ + BLOCKED không PASS; screen-reader BLOCKED; nhãn menu DB không dấu', () => {
    const rows = matrixRows(doc81);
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
      'Sổ thiếu sót khép kín theo nghiên cứu vòng 1–80',
      'truy vết đơn vị máu theo lô',
      'quản lý kháng sinh trong bệnh viện',
      'kiểm soát chất lượng hồ sơ xạ trị ung thư',
      'kiểm soát chất lượng hồ sơ bỏng',
      'kiểm soát chất lượng hồ sơ đa chấn thương',
      'hỗ trợ sinh sản và thụ tinh trong ống nghiệm',
      'kiểm soát chất lượng hồ sơ giải phẫu bệnh và tế bào học',
      'khối nến và lam kính',
    ]) {
      expect(doc81, key).toContain(key);
    }
  });

  it('số thứ tự tuần tự 1–48, tách bạch 48 mục / 47 hiệu dụng / vòng 81/100', () => {
    const numbers = doc81
      .split('\n')
      .filter((line) => /^\| \d+ \|/.test(line))
      .map((line) => Number(line.split('|')[1].trim()));
    expect(numbers).toEqual(Array.from({ length: 48 }, (_, i) => i + 1));
    expect(doc81).toContain('vòng review 81/100');
    expect(doc81).toContain('**48** là số **mục**');
    expect(doc81).toContain('ma trận mục không phải vòng review');
    expect(doc81).toContain('Chưa đạt điều kiện xóa Web MVC');
    expect(doc81).toContain('72407b604');
  });

  it('số đếm thật tại nền khớp cây mã hiện tại (không tụt dưới nền)', () => {
    for (const stated of ['| 26 |', '| 39 |', '| 714 |', '| 161 |']) {
      expect(doc81, stated).toContain(stated);
    }
    expect(doc81).toContain('find src/app -name page.tsx');
    expect(doc81).toContain('find src/app/api -name route.ts');
    expect(doc81).toContain('ls tests/unit/*.test.ts tests/unit/*.test.tsx');
    expect(doc81).toContain('ls docs/');
    expect(countFiles(join(appRoot, 'src/app'), 'page.tsx')).toBeGreaterThanOrEqual(26);
    expect(countFiles(join(appRoot, 'src/app/api'), 'route.ts')).toBeGreaterThanOrEqual(39);
    const unitFiles = readdirSync(join(appRoot, 'tests/unit')).filter((f) =>
      /\.test\.tsx?$/.test(f),
    );
    expect(unitFiles.length).toBeGreaterThanOrEqual(715); // 714 tại nền + guard này
    expect(readdirSync(join(appRoot, 'docs')).length).toBeGreaterThanOrEqual(162);
  });

  it('đủ workflow sáu bước và residual trung thực vòng 81', () => {
    for (const step of ['Planning', 'Review', 'Development', 'Testing', 'Publishing']) {
      expect(doc81, step).toContain(step);
    }
    expect(doc81).toContain('Tồn đọng chuyển vòng sau (residual)');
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
      'kiểm soát chất lượng hồ sơ xạ trị ung thư',
      'nghiên cứu vòng 77 về kiểm soát chất lượng hồ sơ bỏng',
      '78 về kiểm soát chất lượng hồ sơ đa chấn thương',
      'hỗ trợ sinh sản và thụ tinh trong ống nghiệm, định danh và chứng kiến',
      'nghiên cứu vòng 80 về kiểm soát chất lượng hồ sơ giải phẫu bệnh',
    ]) {
      expect(doc81, key).toContain(key);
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
      expect(doc81, key).toContain(key);
    }
  });

  it('sửa dòng nợ live sai vòng 80: verify-mrqc-r79-webcheck có tồn tại, r79 PASS trả nợ 75–78, r80 PASS trọn (residual 49–53)', () => {
    for (const key of [
      'Sửa dòng nợ live sai của tài liệu vòng 80',
      'verify-mrqc-r79-webcheck',
      'verify-mrqc-r79-webcheck/REPORT.md',
      'verify-mrqc-r80-webcheck/REPORT.md',
      'web-check live vòng 79 web-mrqc',
      'PASS 46/46, trả nợ live vòng 75–78',
      'cc6176471',
      'kwjEplCUymoecc-rUPa05',
      'web-check live vòng 80 PASS 46/46 trọn trên nền `cfe136c6f`',
      'O0AysMtYaGMM26cLXze3P',
      'đăng nhập đúng 1',
      'POST ghi 0',
      '13,13,3,2,0,0,10,56,255',
      'Nợ live vòng 75 đã trả ở web-check vòng 79',
      'Nợ live vòng 76 đã trả ở web-check vòng 79',
      'Nợ live vòng 77 đã trả ở web-check vòng 79',
      'Nợ live vòng 78 đã trả ở web-check vòng 79',
      'Các lát vòng 79 nằm trong nền web-check vòng 80 PASS trọn',
      'Thư mục\n    `verify-mrqc-r79-webcheck` có tồn tại',
      'không tự khẳng định',
      'việc chốt đóng nợ vòng 79 thuộc parent',
      'Cache-Control: no-store',
      'usersOk/usersError/usersUnauthorized',
      'chặn khóa bí mật BLS48-581 B8sk/B8esk Tezos trần',
      'chặn passphrase ngữ cảnh khóa chặt',
      'chuẩn hóa tên đăng nhập trước CheckPwd',
      'chặn khóa riêng Move-chain trần',
      'đăng nhập trực tiếp đổi người thu hồi token SSO người',
      'HangMuc năm nút khóa',
      'chặn khóa bí mật NEAR trần',
    ]) {
      expect(doc81, key).toContain(key);
    }
    // Dòng sai cũ không còn là kết luận hiện hành của tài liệu vòng 81
    expect(doc81).not.toContain('Nợ live vòng 75 vẫn chưa trả tại nền, chờ web-check vòng 80');
    expect(doc81).not.toContain('Nợ live vòng 76 chưa trả tại nền, chờ web-check vòng 80');
    expect(doc81).not.toContain('Nợ live vòng 77 chưa trả tại nền, chờ web-check vòng 80');
    expect(doc81).not.toContain('Nợ live vòng 78 chưa trả tại nền, chờ web-check vòng 80');
    expect(doc81).not.toContain('Nợ live vòng 79 chưa trả tại nền, chờ web-check vòng 80');
    // Đính chính ở cuối tài liệu vòng 80 thay thế kết luận nợ live sai
    for (const key of [
      'Đính chính vòng 81 (lát S6 vòng 81) — sửa dòng nợ live sai ở trên',
      'verify-mrqc-r79-webcheck/`',
      'verify-mrqc-r80-webcheck/REPORT.md',
      'PASS\n46/46, trả nợ live vòng 75–78',
      'web-check live vòng 80 PASS 46/46 trọn trên nền `cfe136c6f`',
      'docs/kiem-ke-vong-81.md',
    ]) {
      expect(doc80prev, key).toContain(key);
    }
  });

  it('nợ mới là các lát vòng 80 chờ web-check vòng 81, không tự nhận đã đóng (residual 54)', () => {
    for (const key of [
      'Nợ live mới là các lát vòng 80, chờ web-check vòng 81',
      'Nợ live vòng 80 chưa trả tại nền, chờ web-check vòng 81',
      'đăng xuất chặn token SSO đã biết của',
      'adopt không hồi sinh phiên',
      'mã gạch trần không còn thành',
      'đích liên kết ở PatientSearch/ManageBrowse',
      'DrgGroupForm hai nút',
      'aria-describedby',
      'chặn khóa Tailscale trần',
      'auth/api/client',
      'nền hover nút phụ viền D0D7DE mẫu 3',
      'nghiên cứu vòng 80 về kiểm soát chất lượng hồ sơ giải phẫu bệnh',
      'residual 54',
      'không tự nhận nợ live\n  vòng 80 đã đóng',
      'parent chốt kết quả\n  web-check vòng 81',
    ]) {
      expect(doc81, key).toContain(key);
    }
    expect(doc81).not.toContain('nợ live vòng 80 đã trả ở web-check vòng 81');
  });

  it('tiếng Việt có dấu và không có chữ Hán trong tài liệu', () => {
    expect(doc81).toContain('kiểm soát chất lượng');
    expect(doc81).toContain('bệnh án');
    expect(doc81).not.toMatch(/[一-鿿]/);
  });
});
