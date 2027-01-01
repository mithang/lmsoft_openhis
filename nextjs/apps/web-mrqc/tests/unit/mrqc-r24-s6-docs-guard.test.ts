import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * Guard tài liệu web-mrqc vòng review 24/100 (lát S6, bản thay thế).
 * Khóa ma trận 48 mục gốc trong docs/kiem-ke-vong-24.md tại nền
 * b64a0d0c2: giữ 46 PASS + 1 PARTIAL + 0 MISSING + 1 LOẠI TRỪ,
 * mẫu số hiệu dụng 47, tiến độ 46/47. PARTIAL duy nhất là mục 5
 * toàn văn hồ sơ (MedicalCenter/PreView); chỉ nâng 47/47 khi
 * web-checker vòng 24 chứng minh toàn văn ZZFAKE hiện thật máy
 * tính + điện thoại và parent xác nhận — docs không tự nâng.
 * Residual gồm hai màn hồi quy /nguoi-dung limit=100 và /nhat-ky
 * sau fix S4 vòng 22–23. Mục 9 DCWriter LOẠI TRỪ, không PASS.
 * Từng mục giữ nguyên trạng thái vòng 23. Số đếm thật tại nền:
 * 26 trang, 39 route API, 310 unit, 47 docs trước lát này.
 */

const here = dirname(fileURLToPath(import.meta.url));
const appRoot = resolve(here, '../..');
const doc24 = readFileSync(join(appRoot, 'docs/kiem-ke-vong-24.md'), 'utf8');
const doc23 = readFileSync(join(appRoot, 'docs/kiem-ke-vong-23.md'), 'utf8');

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

describe('tài liệu web-mrqc vòng 24 — guard S6', () => {
  it('ma trận gốc 48 mục, mẫu số hiệu dụng 47: giữ 46 PASS + 1 PARTIAL + 0 MISSING + 1 LOẠI TRỪ', () => {
    const rows = matrixRows(doc24);
    expect(rows.size).toBe(48);
    const tally: Record<string, number> = {};
    for (const status of rows.values()) tally[status] = (tally[status] ?? 0) + 1;
    expect(tally).toEqual({ PASS: 46, PARTIAL: 1, 'LOẠI TRỪ': 1 });
    expect(46 + 1).toBe(47);
    expect(doc24).toContain('mẫu số hiệu dụng 47');
    expect(doc24).toContain('46/47');
    expect(doc24).toContain('giữ 46/47 mục hiệu dụng PASS');
    expect(doc24).toContain('"ma trận 47 mục" là nói mẫu số hiệu');
  });

  it('PARTIAL duy nhất là mục 5; chỉ nâng 47/47 khi web-checker vòng 24 chứng minh ZZFAKE máy tính + điện thoại và parent xác nhận', () => {
    const rows = matrixRows(doc24);
    const partials = [...rows.entries()]
      .filter(([, status]) => status === 'PARTIAL')
      .map(([action]) => action);
    expect(partials).toEqual(['MedicalCenter/PreView']);
    for (const key of [
      'còn đúng 1 PARTIAL',
      'không tự\n  nâng PASS',
      'không tự nâng trong docs này',
      'Tiêu chí nâng mục 5 lên 47/47',
      'web-checker vòng 24 chứng minh toàn văn ZZFAKE hiện thật',
      'cả máy\n   tính và điện thoại',
      'parent xác nhận',
      'không nâng từng phần',
      'EMR.API 5335',
      'BFF `GET /api/qc/toan-van-ho-so`',
      'không hiện toàn văn rỗng giả như thành công',
      'zero-ZZFAKE',
      'ZZFAKE137',
      'tuyệt đối không seed ZZFAKE lên production',
    ]) {
      expect(doc24, key).toContain(key);
    }
  });

  it('hai màn hồi quy /nguoi-dung limit=100 và /nhat-ky sau fix S4 vòng 22–23', () => {
    for (const key of [
      'Hai màn hồi quy bắt buộc vòng 24 sau fix S4 vòng 22–23',
      '`/nguoi-dung limit=100`',
      '`/nhat-ky`',
      'secret-guard báo "field bí\nmật" oan trên GUID/mã định danh lành tính',
      'BFF trả 502',
      'mrqc-r22-s4-typed-secret',
      'mrqc-r23-s4-typed-secret',
      'chưa phải bằng chứng live vòng 24',
      'không\ntuyên bố đã hết hồi quy BFF 502 vòng 21 trên live',
      'parent phải\nchốt lại trạng thái mục liên quan',
    ]) {
      expect(doc24, key).toContain(key);
    }
  });

  it('mục 9 DCWriter LOẠI TRỪ không PASS; mục 35/31 giữ PASS', () => {
    const rows = matrixRows(doc24);
    expect(rows.get('MedicalCenter/MoreHandleDCWriterServicePage')).toBe('LOẠI TRỪ');
    expect(rows.get('SysUser/UpdateUserRole')).toBe('PASS');
    expect(rows.get('SysUser/Roles')).toBe('PASS');
    for (const key of [
      'LOẠI TRỪ** khỏi ma trận hiệu dụng theo phê duyệt parent',
      'không ghi PASS',
      'không mô phỏng',
      'PASS theo chốt parent vòng 21',
    ]) {
      expect(doc24, key).toContain(key);
    }
  });

  it('từng mục khớp vòng 23, không mục nào chuyển trạng thái đầu vòng 24', () => {
    const rows24 = matrixRows(doc24);
    const rows23 = matrixRows(doc23);
    expect(rows24.size).toBe(rows23.size);
    for (const [action, status] of rows24) {
      expect(status, action).toBe(rows23.get(action));
    }
    expect(doc24).toContain('docs/kiem-ke-vong-23.md');
    expect(doc24).toContain('Cả 48/48 dòng ma trận giữ');
    expect(doc24).toContain('Không mục nào chuyển trạng thái ở đầu vòng 24');
  });

  it('số thứ tự tuần tự 1–48, tách bạch 48 mục / 47 hiệu dụng / vòng 24/100', () => {
    const numbers = doc24
      .split('\n')
      .filter((line) => /^\| \d+ \|/.test(line))
      .map((line) => Number(line.split('|')[1].trim()));
    expect(numbers).toEqual(Array.from({ length: 48 }, (_, i) => i + 1));
    expect(doc24).toContain('vòng review 24/100');
    expect(doc24).toContain('**48** là số **mục**');
    expect(doc24).toContain('Chưa đạt điều kiện xóa Web MVC');
    expect(doc24).toContain('b64a0d0c2');
  });

  it('số đếm thật tại nền khớp cây mã hiện tại (không tụt dưới nền)', () => {
    for (const stated of ['| 26 |', '| 39 |', '| 310 |', '| 47 |']) {
      expect(doc24, stated).toContain(stated);
    }
    expect(doc24).toContain('find src/app -name page.tsx');
    expect(doc24).toContain('find src/app/api -name route.ts');
    expect(countFiles(join(appRoot, 'src/app'), 'page.tsx')).toBeGreaterThanOrEqual(26);
    expect(countFiles(join(appRoot, 'src/app/api'), 'route.ts')).toBeGreaterThanOrEqual(39);
    const unitFiles = readdirSync(join(appRoot, 'tests/unit')).filter((f) =>
      /\.test\.tsx?$/.test(f),
    );
    expect(unitFiles.length).toBeGreaterThanOrEqual(311); // 310 tại nền + guard này
    expect(readdirSync(join(appRoot, 'docs')).length).toBeGreaterThanOrEqual(48);
  });

  it('đủ workflow sáu bước và residual trung thực vòng 24', () => {
    for (const step of ['Planning', 'Review', 'Development', 'Testing', 'Publishing']) {
      expect(doc24, step).toContain(step);
    }
    expect(doc24).toContain('Tồn đọng chuyển vòng sau (residual)');
    for (const key of [
      'trên tài khoản\n   ZZFAKE',
      'screen-reader',
      'Sổ thiếu sót',
      '≥32 ký tự',
      'giám định BHYT',
      'quản trị khép kín kết',
      'cổng EMR',
      'Shell mẫu 3',
      'danh sách shed',
      'làm sạch HTML toàn văn',
      'CSP hai nhịp',
      'dấu vết bản in/bản sao toàn văn',
      'quản trị dữ liệu mẫu/demo theo\n   nghiên cứu vòng 22',
      'bàn giao/chuyển\n   tiếp chăm sóc theo nghiên cứu vòng 23',
    ]) {
      expect(doc24, key).toContain(key);
    }
  });

  it('tiếng Việt có dấu và không có chữ Hán trong tài liệu', () => {
    expect(doc24).toMatch(
      /[àáảãạăắằẳẵặâấầẩẫậèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵđ]/i,
    );
    expect(doc24).not.toMatch(/[一-鿿]/);
  });
});
