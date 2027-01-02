import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * Guard tài liệu web-mrqc vòng review 82/100 (lát S6).
 * Khóa ma trận 48 mục gốc trong docs/kiem-ke-vong-82.md tại nền
 * f63f803f5: giữ nguyên 47/47 mục hiệu dụng PASS
 * (47 PASS + 0 PARTIAL + 0 MISSING + 1 LOẠI TRỪ, mẫu số hiệu dụng 47;
 * số vòng review 82 khác 48 mục gốc và mẫu số hiệu dụng 47),
 * không mục nào chuyển trạng thái so với vòng 81 — cả 48 dòng khớp
 * từng mục với docs/kiem-ke-vong-81.md (so hai tài liệu khác nhau).
 * Mục 9 DCWriter LOẠI TRỪ (loại trừ không phải PASS), năng lực BLOCKED;
 * screen-reader thật BLOCKED; nhãn menu DB gốc không dấu;
 * ZZFAKE phải về zero trước production; phiên BFF liên cổng chưa hủy chéo.
 * Live-check vòng 81 PASS trọn 46/46 theo bàn giao parent; nợ live
 * vòng 75–78 đã trả ở web-check vòng 79, web-check vòng 80 PASS trọn.
 * Nợ mới là các lát vòng 81 chờ web-check vòng 82 (residual 55);
 * vòng 82 đang chờ web-checker, không tự nhận PASS.
 * Nợ vòng 73–74 thuộc phạm vi web-check vòng 74–75, không tự chốt thay
 * parent (residual 47–48).
 * Số đếm thật tại nền: 26 trang, 39 route API, 721 unit, 163 docs
 * trước lát này.
 */

const here = dirname(fileURLToPath(import.meta.url));
const appRoot = resolve(here, '../..');
const doc82 = readFileSync(join(appRoot, 'docs/kiem-ke-vong-82.md'), 'utf8');
const doc81prev = readFileSync(join(appRoot, 'docs/kiem-ke-vong-81.md'), 'utf8');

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

describe('tài liệu web-mrqc vòng 82 — guard S6', () => {
  it('ma trận gốc 48 mục, mẫu số hiệu dụng 47: giữ nguyên 47 PASS + 0 PARTIAL + 0 MISSING + 1 LOẠI TRỪ', () => {
    const rows = matrixRows(doc82);
    expect(rows.size).toBe(48);
    const tally: Record<string, number> = {};
    for (const status of rows.values()) tally[status] = (tally[status] ?? 0) + 1;
    expect(tally).toEqual({ PASS: 47, 'LOẠI TRỪ': 1 });
    expect(doc82).toContain('mẫu số hiệu dụng 47');
    expect(doc82).toContain('giữ nguyên 47/47 mục hiệu dụng PASS');
    expect(doc82).toContain('47/47');
  });

  it('từng mục khớp vòng 81, không mục nào chuyển trạng thái (48/48 dòng)', () => {
    const rows82 = matrixRows(doc82);
    const rows81prev = matrixRows(doc81prev);
    expect(rows82.size).toBe(48);
    expect(rows82.size).toBe(rows81prev.size);
    const changed: string[] = [];
    for (const [action, status] of rows82) {
      if (status !== rows81prev.get(action)) changed.push(action);
    }
    expect(changed).toEqual([]);
    expect(doc82).toContain('không mục nào chuyển trạng thái');
    expect(doc82).toContain('khớp từng mục với `docs/kiem-ke-vong-81.md`');
    expect(doc82).toContain('Đối chiếu vòng 81 sang vòng 82: không chuyển trạng thái');
    expect(matrixRows(doc82).get('MedicalCenter/PreView')).toBe('PASS');
  });

  it('mục 9 DCWriter LOẠI TRỪ + BLOCKED không PASS; screen-reader BLOCKED; nhãn menu DB không dấu', () => {
    const rows = matrixRows(doc82);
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
      'Sổ thiếu sót khép kín theo nghiên cứu vòng 1–81',
      'truy vết đơn vị máu theo lô',
      'quản lý kháng sinh trong bệnh viện',
      'kiểm soát chất lượng hồ sơ xạ trị ung thư',
      'kiểm soát chất lượng hồ sơ bỏng',
      'kiểm soát chất lượng hồ sơ đa chấn thương',
      'hỗ trợ sinh sản và thụ tinh trong ống nghiệm',
      'kiểm soát chất lượng hồ sơ giải phẫu bệnh và\n    tế bào học',
      'khối nến và lam kính',
      'kiểm soát chất lượng hồ sơ nhãn khoa phẫu thuật\n    đục thủy tinh thể',
      'đúng người đúng mắt đúng kính',
      'viêm\n    nội nhãn, thị lực kết cục hiệu chỉnh độ phức tạp',
    ]) {
      expect(doc82, key).toContain(key);
    }
  });

  it('số thứ tự tuần tự 1–48, tách bạch 48 mục / 47 hiệu dụng / vòng 82/100', () => {
    const numbers = doc82
      .split('\n')
      .filter((line) => /^\| \d+ \|/.test(line))
      .map((line) => Number(line.split('|')[1].trim()));
    expect(numbers).toEqual(Array.from({ length: 48 }, (_, i) => i + 1));
    expect(doc82).toContain('vòng review 82/100');
    expect(doc82).toContain('**48** là số **mục**');
    expect(doc82).toContain('ma trận mục không phải vòng review');
    expect(doc82).toContain('Chưa đạt điều kiện xóa Web MVC');
    expect(doc82).toContain('f63f803f5');
  });

  it('số đếm thật tại nền khớp cây mã hiện tại (không tụt dưới nền)', () => {
    for (const stated of ['| 26 |', '| 39 |', '| 721 |', '| 163 |']) {
      expect(doc82, stated).toContain(stated);
    }
    expect(doc82).toContain('find src/app -name page.tsx');
    expect(doc82).toContain('find src/app/api -name route.ts');
    expect(doc82).toContain('ls tests/unit/*.test.ts tests/unit/*.test.tsx');
    expect(doc82).toContain('ls docs/');
    expect(countFiles(join(appRoot, 'src/app'), 'page.tsx')).toBeGreaterThanOrEqual(26);
    expect(countFiles(join(appRoot, 'src/app/api'), 'route.ts')).toBeGreaterThanOrEqual(39);
    const unitFiles = readdirSync(join(appRoot, 'tests/unit')).filter((f) =>
      /\.test\.tsx?$/.test(f),
    );
    expect(unitFiles.length).toBeGreaterThanOrEqual(722); // 721 tại nền + guard này
    expect(readdirSync(join(appRoot, 'docs')).length).toBeGreaterThanOrEqual(164);
  });

  it('đủ workflow sáu bước và residual trung thực vòng 82', () => {
    for (const step of ['Planning', 'Review', 'Development', 'Testing', 'Publishing']) {
      expect(doc82, step).toContain(step);
    }
    expect(doc82).toContain('Tồn đọng chuyển vòng sau (residual)');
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
      'nghiên cứu vòng 81 về kiểm soát chất lượng hồ sơ nhãn khoa',
    ]) {
      expect(doc82, key).toContain(key);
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
      expect(doc82, key).toContain(key);
    }
  });

  it('live-check vòng 81 PASS trọn 46/46; nợ 75–78 đã trả vòng 79; vòng 80 PASS trọn (residual 49–54)', () => {
    for (const key of [
      'Live-check vòng 81 PASS trọn 46/46, nợ vòng 75–78 đã trả ở vòng 79',
      'web-check live vòng 81\n  web-mrqc PASS trọn 46/46',
      'theo bàn giao parent giao lát S6 vòng 82',
      'verify-mrqc-r79-webcheck/REPORT.md',
      'verify-mrqc-r80-webcheck/REPORT.md',
      'PASS\n  46/46, trả nợ live vòng 75–78',
      'cc6176471',
      'kwjEplCUymoecc-rUPa05',
      'web-check live vòng 80 PASS\n  46/46 trọn trên nền `cfe136c6f`',
      'O0AysMtYaGMM26cLXze3P',
      'đăng nhập đúng 1',
      'POST ghi 0',
      '13,13,3,2,0,0,10,56,255',
      'Nợ live vòng 75 đã trả ở web-check vòng 79',
      'Nợ live vòng 76 đã trả ở web-check vòng 79',
      'Nợ live vòng 77 đã trả ở web-check vòng 79',
      'Nợ live vòng 78 đã trả ở web-check vòng 79',
      'Các lát vòng 79 nằm trong nền web-check vòng 80 PASS trọn',
      'Nợ live vòng 80 đã trả ở web-check vòng 81 PASS trọn 46/46',
      'không bịa chi tiết lượt chạy vòng 81',
      'việc chốt đóng nợ vòng 80 thuộc\n    parent',
      'Cache-Control: no-store',
      'usersOk/usersError/usersUnauthorized',
      'chặn khóa bí mật BLS48-581 B8sk/B8esk Tezos trần',
      'chặn passphrase ngữ cảnh khóa chặt',
      'chuẩn hóa tên đăng nhập trước CheckPwd',
      'chặn khóa riêng Move-chain trần',
      'đăng nhập trực tiếp đổi người thu hồi token SSO người',
      'HangMuc năm nút khóa',
      'chặn khóa bí mật NEAR trần',
      'chặn khóa Tailscale trần',
    ]) {
      expect(doc82, key).toContain(key);
    }
    expect(doc82).not.toContain('Nợ live vòng 75 vẫn chưa trả tại nền');
    expect(doc82).not.toContain('Nợ live vòng 80 chưa trả tại nền, chờ web-check vòng 81');
  });

  it('nợ mới là các lát vòng 81 chờ web-check vòng 82; vòng 82 chờ web-checker, không tự nhận PASS (residual 55)', () => {
    for (const key of [
      'Nợ live mới là các lát vòng 81, chờ web-check vòng 82',
      'Nợ live vòng 81 chưa trả tại nền, chờ web-check vòng 82',
      'Vòng 82 đang chờ web-checker',
      'đăng xuất chặn token SSO chưa từng validate ở cổng này theo\n  LoginTime, adopt không hồi sinh phiên',
      'ô từ khóa tên/mã tắt tự sửa\n  trên điện thoại, mã cơ sở trim khi gửi/so khớp',
      'TinNhanClient\n  nút lọc tin có `aria-describedby` lý do đang tải',
      'chặn khóa Airtable\n  trần (PAT/legacy) fail-closed',
      'nền hover\n  xám cho nút Chọn hồ sơ viền xanh PatientSearch mẫu 3',
      'nghiên cứu vòng 81 về kiểm soát chất lượng hồ sơ nhãn khoa phẫu\n  thuật đục thủy tinh thể và kính nội nhãn',
      'residual 55',
      'không tự nhận PASS cho vòng 82',
      'không tự nhận nợ live vòng 81 đã\n  đóng',
      'parent chốt kết quả web-check vòng 82',
    ]) {
      expect(doc82, key).toContain(key);
    }
    expect(doc82).not.toContain('nợ live vòng 81 đã trả ở web-check vòng 82');
    expect(doc82).not.toContain('web-check vòng 82 PASS');
  });

  it('tiếng Việt có dấu và không có chữ Hán trong tài liệu', () => {
    expect(doc82).toContain('kiểm soát chất lượng');
    expect(doc82).toContain('bệnh án');
    expect(doc82).not.toMatch(/[一-鿿]/);
  });
});
