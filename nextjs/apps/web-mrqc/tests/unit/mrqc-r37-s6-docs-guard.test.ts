import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * Guard tài liệu web-mrqc vòng review 37/100 (lát S6).
 * Khóa ma trận 48 mục gốc trong docs/kiem-ke-vong-37.md tại nền
 * bae57cb5e: giữ nguyên 47/47 mục hiệu dụng PASS
 * (47 PASS + 0 PARTIAL + 0 MISSING + 1 LOẠI TRỪ, mẫu số hiệu dụng 47),
 * không mục nào chuyển trạng thái so với vòng 36 — cả 48 dòng khớp
 * từng mục với docs/kiem-ke-vong-36.md (so hai tài liệu khác nhau).
 * Mục 9 DCWriter LOẠI TRỪ (loại trừ không phải PASS), năng lực BLOCKED;
 * screen-reader thật BLOCKED; nhãn menu DB gốc không dấu, giới hạn bằng
 * chứng toàn văn ZZFAKE (mục 5), ZZFAKE về zero trước production,
 * hồi quy Selector (mục 32/34), nợ live vòng 30 kẹt RAM và vòng 31
 * reboot cắt 21/46 lượt chưa có kết quả bù ghi tại nền, và route
 * sso-adopt/cookie BFF chết/deep link còn nợ hồi quy live ghi ở residual.
 * Số đếm thật tại nền: 26 trang, 39 route API, 404 unit, 73 docs
 * trước lát này.
 */

const here = dirname(fileURLToPath(import.meta.url));
const appRoot = resolve(here, '../..');
const doc37 = readFileSync(join(appRoot, 'docs/kiem-ke-vong-37.md'), 'utf8');
const doc36 = readFileSync(join(appRoot, 'docs/kiem-ke-vong-36.md'), 'utf8');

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

describe('tài liệu web-mrqc vòng 37 — guard S6', () => {
  it('ma trận gốc 48 mục, mẫu số hiệu dụng 47: giữ nguyên 47 PASS + 0 PARTIAL + 0 MISSING + 1 LOẠI TRỪ', () => {
    const rows = matrixRows(doc37);
    expect(rows.size).toBe(48);
    const tally: Record<string, number> = {};
    for (const status of rows.values()) tally[status] = (tally[status] ?? 0) + 1;
    expect(tally).toEqual({ PASS: 47, 'LOẠI TRỪ': 1 });
    expect(doc37).toContain('mẫu số hiệu dụng 47');
    expect(doc37).toContain('giữ nguyên 47/47 mục hiệu dụng PASS');
    expect(doc37).toContain('47/47');
  });

  it('từng mục khớp vòng 36, không mục nào chuyển trạng thái', () => {
    const rows37 = matrixRows(doc37);
    const rows36 = matrixRows(doc36);
    expect(rows37.size).toBe(rows36.size);
    const changed: string[] = [];
    for (const [action, status] of rows37) {
      if (status !== rows36.get(action)) changed.push(action);
    }
    expect(changed).toEqual([]);
    expect(doc37).toContain('không mục nào chuyển trạng thái');
    expect(doc37).toContain('khớp từng mục với `docs/kiem-ke-vong-36.md`');
    expect(matrixRows(doc37).get('MedicalCenter/PreView')).toBe('PASS');
  });

  it('mục 9 DCWriter LOẠI TRỪ + BLOCKED không PASS; screen-reader BLOCKED; nhãn menu DB không dấu', () => {
    const rows = matrixRows(doc37);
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
      expect(doc37, key).toContain(key);
    }
  });

  it('số thứ tự tuần tự 1–48, tách bạch 48 mục / 47 hiệu dụng / vòng 37/100', () => {
    const numbers = doc37
      .split('\n')
      .filter((line) => /^\| \d+ \|/.test(line))
      .map((line) => Number(line.split('|')[1].trim()));
    expect(numbers).toEqual(Array.from({ length: 48 }, (_, i) => i + 1));
    expect(doc37).toContain('vòng review 37/100');
    expect(doc37).toContain('**48** là số **mục**');
    expect(doc37).toContain('ma trận mục không phải vòng review');
    expect(doc37).toContain('Chưa đạt điều kiện xóa Web MVC');
    expect(doc37).toContain('bae57cb5e');
  });

  it('số đếm thật tại nền khớp cây mã hiện tại (không tụt dưới nền)', () => {
    for (const stated of ['| 26 |', '| 39 |', '| 404 |', '| 73 |']) {
      expect(doc37, stated).toContain(stated);
    }
    expect(doc37).toContain('find src/app -name page.tsx');
    expect(doc37).toContain('find src/app/api -name route.ts');
    expect(doc37).toContain('ls tests/unit/*.test.ts tests/unit/*.test.tsx');
    expect(doc37).toContain('ls docs/');
    expect(countFiles(join(appRoot, 'src/app'), 'page.tsx')).toBeGreaterThanOrEqual(26);
    expect(countFiles(join(appRoot, 'src/app/api'), 'route.ts')).toBeGreaterThanOrEqual(39);
    const unitFiles = readdirSync(join(appRoot, 'tests/unit')).filter((f) =>
      /\.test\.tsx?$/.test(f),
    );
    expect(unitFiles.length).toBeGreaterThanOrEqual(405); // 404 tại nền + guard này
    expect(readdirSync(join(appRoot, 'docs')).length).toBeGreaterThanOrEqual(74);
  });

  it('đủ workflow sáu bước và residual trung thực vòng 37', () => {
    for (const step of ['Planning', 'Review', 'Development', 'Testing', 'Publishing']) {
      expect(doc37, step).toContain(step);
    }
    expect(doc37).toContain('Tồn đọng chuyển vòng sau (residual)');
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
      'nghiên cứu vòng 29',
      'nghiên cứu vòng 30',
      'nghiên cứu vòng 31',
      'nghiên cứu vòng 32',
      'nghiên cứu vòng 33',
      'nghiên cứu vòng 34',
      'quản trị viết tắt',
      'danh mục viết tắt cấm tuyệt đối',
      'một viết tắt một nghĩa',
      'mở rộng đầy đủ lần đầu',
      'phím tắt mở',
      'bảo toàn tính toàn vẹn hồ sơ dài hạn',
      'chuỗi băm',
      'dấu thời gian tin cậy gia hạn được',
      'kho WORM',
      'di trú định dạng',
      'phân đoạn nội dung nhạy cảm',
      'nhãn bảo',
      'tiết lộ chọn lọc',
      'sao chép-chuyển tiếp',
      'ghi chép nhân bản',
      'trách nhiệm người ký',
      'đóng vòng phản hồi lỗi chất lượng hồ sơ tới khoa/phòng',
      'xác minh sửa độc lập',
      'leo thang quá hạn',
      'chỉ số tái phạm',
      'web-checker vòng 30 bị kẹt RAM',
      'vòng 30 chưa web-check',
      'reboot cắt 21/46 lượt',
      'đang được bù vòng 32',
      'tài liệu kết quả bù live vòng 32',
      'quả bù live vòng 32, vòng 33, vòng 34, vòng 35 hay vòng 36',
      'chưa có kết quả bù ghi tại nền',
      'route sso-adopt/cookie BFF chết/deep link',
      'cookie BFF chết còn SSO sống thì nhận lại phiên',
      'Route sso-adopt, cookie BFF chết và deep link, còn nợ hồi quy live',
      'GET /api/auth/sso-adopt',
      'đổi người ở SSO thì hủy phiên cũ',
      'Nhãn menu DB gốc không dấu',
      'không tự nhận khoản bù đó đã xong',
      'không tự nâng trạng thái',
      'quản trị phiên bản hạng mục',
      'không sửa hồi tố điểm đã chấm',
      'sẵn sàng giám định chủ',
      'chưa đủ cổng xóa Web MVC',
      'không tự nhận bằng chứng live',
      'Sổ thiếu sót khép kín theo nghiên cứu vòng 1–36',
      'nghiên cứu vòng 36',
      'đối soát thuốc tại các điểm',
      'tiền sử dùng thuốc tốt nhất có thể',
      'quyết định cho từng thuốc',
      'phân loại chênh lệch có chủ đích và không chủ đích',
      'danh sách thuốc ra viện',
      'điều hướng client RSC khi cookie BFF chết',
      'lượng tài liệu quét và đính kèm',
      'trạng thái chờ gán chỉ mục với bốn',
      'đối chiếu hai định danh trước khi gán',
      'OCR chỉ là lớp',
      'tìm kiếm không phải lớp sự thật',
      'tài liệu gán nhầm cách ly và gán lại',
      'không xóa lặng lẽ',
      'giữ deep link an toàn sau',
      'đích nội bộ hợp lệ mới được giữ',
      'đích ngoài/mở chuyển hướng phải bị chặn',
      'kiểm toán truy cập hồ sơ',
      'Chưa kiểm tra live trong lát S6 này',
    ]) {
      expect(doc37, key).toContain(key);
    }
  });

  it('tiếng Việt có dấu và không có chữ Hán trong tài liệu', () => {
    expect(doc37).toMatch(
      /[àáảãạăắằẳẵặâấầẩẫậèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵđ]/i,
    );
    expect(doc37).not.toMatch(/[一-鿿]/);
  });
});
