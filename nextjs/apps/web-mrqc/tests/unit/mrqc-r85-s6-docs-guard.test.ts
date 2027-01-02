import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * Guard tài liệu web-mrqc vòng review 85/100 (lát S6).
 * Khóa ma trận 48 mục gốc trong docs/kiem-ke-vong-85.md tại nền
 * 07ae14b1f: giữ nguyên 47/47 mục hiệu dụng PASS
 * (47 PASS + 0 PARTIAL + 0 MISSING + 1 LOẠI TRỪ, mẫu số hiệu dụng 47;
 * số vòng review 85 khác 48 mục gốc và mẫu số hiệu dụng 47),
 * không mục nào chuyển trạng thái so với vòng 84 — cả 48 dòng khớp
 * từng mục với docs/kiem-ke-vong-84.md (so hai tài liệu khác nhau).
 * Mục 9 DCWriter LOẠI TRỪ (loại trừ không phải PASS), năng lực BLOCKED;
 * screen-reader thật BLOCKED; nhãn menu DB gốc không dấu;
 * ZZFAKE phải về zero trước production; phiên BFF liên cổng chưa hủy chéo.
 * Nợ live vòng 82, vòng 83 và vòng 84 CHƯA trả tại nền, đang trả đầu
 * vòng 85; parent đối chiếu khi merge, không ghi PASS live chưa có
 * bằng chứng (residual 56–58). Bằng chứng live gần nhất là web-check
 * vòng 82 PASS trọn theo bàn giao parent (residual 55).
 * Nợ vòng 73–74 thuộc phạm vi web-check vòng 74–75, không tự chốt thay
 * parent (residual 47–48).
 * Số đếm thật tại nền: 26 trang, 39 route API, 742 unit, 169 docs
 * trước lát này.
 */

const here = dirname(fileURLToPath(import.meta.url));
const appRoot = resolve(here, '../..');
const doc85 = readFileSync(join(appRoot, 'docs/kiem-ke-vong-85.md'), 'utf8');
const doc84prev = readFileSync(join(appRoot, 'docs/kiem-ke-vong-84.md'), 'utf8');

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

describe('tài liệu web-mrqc vòng 85 — guard S6', () => {
  it('ma trận gốc 48 mục, mẫu số hiệu dụng 47: giữ nguyên 47 PASS + 0 PARTIAL + 0 MISSING + 1 LOẠI TRỪ', () => {
    const rows = matrixRows(doc85);
    expect(rows.size).toBe(48);
    const tally: Record<string, number> = {};
    for (const status of rows.values()) tally[status] = (tally[status] ?? 0) + 1;
    expect(tally).toEqual({ PASS: 47, 'LOẠI TRỪ': 1 });
    expect(doc85).toContain('mẫu số hiệu dụng 47');
    expect(doc85).toContain('giữ nguyên 47/47 mục hiệu dụng PASS');
    expect(doc85).toContain('47/47');
  });

  it('từng mục khớp vòng 84, không mục nào chuyển trạng thái (48/48 dòng)', () => {
    const rows85 = matrixRows(doc85);
    const rows84prev = matrixRows(doc84prev);
    expect(rows85.size).toBe(48);
    expect(rows85.size).toBe(rows84prev.size);
    const changed: string[] = [];
    for (const [action, status] of rows85) {
      if (status !== rows84prev.get(action)) changed.push(action);
    }
    expect(changed).toEqual([]);
    expect(doc85).toContain('không mục nào chuyển trạng thái');
    expect(doc85).toContain('khớp từng mục với `docs/kiem-ke-vong-84.md`');
    expect(doc85).toContain('Đối chiếu vòng 84 sang vòng 85: không chuyển trạng thái');
    expect(matrixRows(doc85).get('MedicalCenter/PreView')).toBe('PASS');
  });

  it('mục 9 DCWriter LOẠI TRỪ + BLOCKED không PASS; screen-reader BLOCKED; nhãn menu DB không dấu', () => {
    const rows = matrixRows(doc85);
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
      'Sổ thiếu sót khép kín theo nghiên cứu vòng 1–84',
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
      'về kiểm soát chất lượng hồ sơ điều trị bệnh lao và lao kháng thuốc,',
      'chẩn đoán vi khuẩn học và kháng sinh đồ',
      'kết cục điều trị theo định nghĩa\n    chuẩn',
      'nghiên cứu vòng 83 về kiểm soát chất lượng hồ sơ thay khớp\n    háng và khớp gối toàn phần',
      'truy xuất implant theo số sê-ri và lô, nhiễm\n    khuẩn quanh khớp giả',
      'thay lại khớp\n    suốt đời',
      'nghiên cứu vòng 84 về kiểm soát chất lượng hồ sơ hồi sức\n    sơ sinh',
    ]) {
      expect(doc85, key).toContain(key);
    }
  });

  it('số thứ tự tuần tự 1–48, tách bạch 48 mục / 47 hiệu dụng / vòng 85/100', () => {
    const numbers = doc85
      .split('\n')
      .filter((line) => /^\| \d+ \|/.test(line))
      .map((line) => Number(line.split('|')[1].trim()));
    expect(numbers).toEqual(Array.from({ length: 48 }, (_, i) => i + 1));
    expect(doc85).toContain('vòng review 85/100');
    expect(doc85).toContain('**48** là số **mục**');
    expect(doc85).toContain('ma trận mục không phải vòng review');
    expect(doc85).toContain('Chưa đạt điều kiện xóa Web MVC');
    expect(doc85).toContain('07ae14b1f');
  });

  it('số đếm thật tại nền khớp cây mã hiện tại (không tụt dưới nền)', () => {
    for (const stated of ['| 26 |', '| 39 |', '| 742 |', '| 169 |']) {
      expect(doc85, stated).toContain(stated);
    }
    expect(doc85).toContain('find src/app -name page.tsx');
    expect(doc85).toContain('find src/app/api -name route.ts');
    expect(doc85).toContain('ls tests/unit/*.test.ts tests/unit/*.test.tsx');
    expect(doc85).toContain('ls docs/');
    expect(countFiles(join(appRoot, 'src/app'), 'page.tsx')).toBeGreaterThanOrEqual(26);
    expect(countFiles(join(appRoot, 'src/app/api'), 'route.ts')).toBeGreaterThanOrEqual(39);
    const unitFiles = readdirSync(join(appRoot, 'tests/unit')).filter((f) =>
      /\.test\.tsx?$/.test(f),
    );
    expect(unitFiles.length).toBeGreaterThanOrEqual(743); // 742 tại nền + guard này
    expect(readdirSync(join(appRoot, 'docs')).length).toBeGreaterThanOrEqual(170);
  });

  it('đủ workflow sáu bước và residual trung thực vòng 85', () => {
    for (const step of ['Planning', 'Review', 'Development', 'Testing', 'Publishing']) {
      expect(doc85, step).toContain(step);
    }
    expect(doc85).toContain('Tồn đọng chuyển vòng sau (residual)');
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
      'nghiên cứu vòng 82\n    về kiểm soát chất lượng hồ sơ điều trị bệnh lao',
        'nghiên cứu vòng 83 về kiểm soát chất lượng hồ sơ thay khớp',
      'nghiên cứu vòng 84 về kiểm soát chất lượng hồ sơ hồi sức',
    ]) {
      expect(doc85, key).toContain(key);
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
      expect(doc85, key).toContain(key);
    }
  });

  it('bằng chứng live gần nhất vòng 82 PASS trọn; nợ 75–78 đã trả vòng 79; vòng 80/81 PASS trọn (residual 49–55)', () => {
    for (const key of [
      'verify-mrqc-r79-webcheck/REPORT.md',
      'verify-mrqc-r80-webcheck/REPORT.md',
      'Nợ live vòng 75 đã trả ở web-check vòng 79',
      'Nợ live vòng 76 đã trả ở web-check vòng 79',
      'Nợ live vòng 77 đã trả ở web-check vòng 79',
      'Nợ live vòng 78 đã trả ở web-check vòng 79',
      'Các lát vòng 79 nằm trong nền web-check vòng 80 PASS trọn',
      'Nợ live vòng 80 đã trả ở web-check vòng 81 PASS trọn 46/46',
      'Nợ live vòng 81 đã trả ở web-check vòng 82 PASS trọn',
      'web-check vòng 82 PASS trọn theo bàn giao parent',
      'việc chốt đóng nợ vòng 81 thuộc parent',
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
      'chặn khóa Airtable trần (PAT/legacy)',
      'chặn token dịch vụ 1Password trần (ops_) fail-closed',
    ]) {
      expect(doc85, key).toContain(key);
    }
  });

  it('nợ live vòng 82/83/84 CHƯA trả tại nền, đang trả đầu vòng 85, không ghi PASS chưa có bằng chứng (residual 56–58)', () => {
    for (const key of [
      'Nợ live vòng 82, vòng 83 và vòng 84 CHƯA trả tại nền, đang trả đầu',
      'nợ live vòng 82/83/84 chưa trả tại nền',
      'Nợ live vòng 82 chưa trả tại nền, đang trả đầu vòng 85',
      'Nợ live vòng 83 chưa trả tại nền, đang trả đầu vòng 85',
      'Nợ live vòng 84 chưa trả tại nền, đang trả đầu vòng 85',
      'Web-check đầu vòng 85 đang',
      'parent đối chiếu',
      'khi merge',
      'không ghi PASS live chưa có bằng chứng',
      'validateSsoToken tự chặn token đã thu hồi trước khi gia hạn TTL Redis',
      'HangMucClient trim payload lưu hạng mục qua nameLabel',
      'ô số dòng người dùng nghe được lý do đang tải',
      'S4 đóng token Pulumi trần',
      'gạch chân hover cho nút đang',
      'về kiểm soát chất lượng hồ sơ hồi sức sơ sinh',
      'S1 bền vững hóa mốc đăng xuất qua Redis',
      'TinNhanClient trim zyys/fknr và trường chữ tự do khi gửi tin QC',
      'residual 56',
      'residual 57',
      'residual 58',
      'vòng 83 hay vòng 84 đã đóng',
      'không tự nhận nợ live vòng 84 đã đóng',
    ]) {
      expect(doc85, key).toContain(key);
    }
    expect(doc85).not.toContain('web-check vòng 83 PASS');
    expect(doc85).not.toContain('web-check vòng 84 PASS');
    expect(doc85).not.toContain('web-check đầu vòng 85 PASS');
    expect(doc85).not.toContain('nợ live vòng 82 đã trả ở web-check');
    expect(doc85).not.toContain('nợ live vòng 83 đã trả ở web-check');
    expect(doc85).not.toContain('nợ live vòng 84 đã trả ở web-check');
  });

  it('tiếng Việt có dấu và không có chữ Hán trong tài liệu', () => {
    expect(doc85).toContain('kiểm soát chất lượng');
    expect(doc85).toContain('bệnh án');
    expect(doc85).not.toMatch(/[一-鿿]/);
  });
});
