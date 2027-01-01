import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * Guard tài liệu web-mrqc vòng review 22/100 (lát S6).
 * Khóa ma trận 48 mục gốc trong docs/kiem-ke-vong-22.md theo chốt
 * parent vòng 22: 46 PASS + 1 PARTIAL + 0 MISSING + 1 LOẠI TRỪ,
 * mẫu số hiệu dụng 47, tiến độ 46/47. PARTIAL duy nhất còn lại là
 * mục 5 toàn văn hồ sơ (MedicalCenter/PreView), chờ seed ZZFAKE
 * tệp HTML toàn văn chứng minh live trong vòng 22; tài liệu không
 * tự nâng PASS cho mục 5. Quy trình seed ZZFAKE phải đủ restore
 * và kiểm tra zero-ZZFAKE trước production. Residual phải gồm 2
 * hồi quy BFF 502 vòng 21 chưa đóng. Mục 9 DCWriter LOẠI TRỪ,
 * không ghi PASS. Từng mục giữ nguyên trạng thái vòng 21. Số đếm
 * thật tại nền 5c118b244: 26 trang, 39 route API, 296 unit, 43
 * docs trước lát này.
 */

const here = dirname(fileURLToPath(import.meta.url));
const appRoot = resolve(here, '../..');
const doc22 = readFileSync(join(appRoot, 'docs/kiem-ke-vong-22.md'), 'utf8');
const doc21 = readFileSync(join(appRoot, 'docs/kiem-ke-vong-21.md'), 'utf8');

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

describe('tài liệu web-mrqc vòng 22 — guard S6', () => {
  it('ma trận gốc 48 mục, mẫu số hiệu dụng 47: chốt parent 46 PASS + 1 PARTIAL + 0 MISSING + 1 LOẠI TRỪ', () => {
    const rows = matrixRows(doc22);
    expect(rows.size).toBe(48);
    const tally: Record<string, number> = {};
    for (const status of rows.values()) tally[status] = (tally[status] ?? 0) + 1;
    expect(tally).toEqual({ PASS: 46, PARTIAL: 1, 'LOẠI TRỪ': 1 });
    expect(46 + 1).toBe(47);
    expect(doc22).toContain('mẫu số hiệu dụng 47');
    expect(doc22).toContain('46/47');
    expect(doc22).toContain('Chốt parent vòng 22: 46/47');
    expect(doc22).toContain('"ma trận 47 mục" là nói mẫu số hiệu');
  });

  it('PARTIAL duy nhất là mục 5 toàn văn, chờ seed ZZFAKE chứng minh live vòng 22, không tự nâng PASS', () => {
    const rows = matrixRows(doc22);
    const partials = [...rows.entries()]
      .filter(([, status]) => status === 'PARTIAL')
      .map(([action]) => action);
    expect(partials).toEqual(['MedicalCenter/PreView']);
    for (const key of [
      'còn đúng 1 PARTIAL',
      'chờ seed ZZFAKE tệp HTML',
      'chứng minh live trong vòng 22 này',
      'không tự\n  nâng PASS',
      'EMR.API cổng 5335',
      'BFF `GET /api/qc/toan-van-ho-so` thật sự được gọi',
      'không\n   bấm dòng bảng',
      'Tiêu chí nâng',
      'giữ PARTIAL và ghi rõ phần thiếu',
      'không nâng từng phần',
    ]) {
      expect(doc22, key).toContain(key);
    }
  });

  it('quy trình seed ZZFAKE đủ ba lớp quan hệ/bản ghi/tệp HTML, restore và zero-ZZFAKE trước production', () => {
    for (const key of [
      'Quy trình seed ZZFAKE tệp HTML toàn văn, restore và zero-ZZFAKE',
      'tuyệt đối không seed ZZFAKE lên\n  production',
      'ZZFAKE — DỮ LIỆU GIẢ LẬP KIỂM\n  THỬ, KHÔNG PHẢI HỒ SƠ BỆNH ÁN',
      'không dùng tên, số nhập\n  viện hay thông tin của người bệnh thật',
      'RequireRelation',
      'blxtml',
      'SafeFileName(blxtmc_yj) + ".html"',
      'EmrFileRoot',
      'ZZFAKE-MRQC-R22',
      'không tài nguyên\n   ngoài',
      'Restore là bắt buộc ngay sau lượt chạy',
      'counts trở về số nền trước seed',
      'kiểm tra **zero-ZZFAKE**',
      'cổng chặn go-live',
      'ZZFAKE137',
      'Production chỉ nạp dữ liệu thật của bệnh viện',
      'lát S6 này chỉ ghi quy trình, không tự seed',
    ]) {
      expect(doc22, key).toContain(key);
    }
  });

  it('residual trung thực gồm 2 hồi quy BFF 502 vòng 21 chưa đóng, không bịa endpoint', () => {
    for (const key of [
      '2 hồi quy BFF 502 vòng 21 chưa đóng',
      'không nằm trong nền mã',
      'không bịa endpoint hay nguyên nhân',
      'phân biệt rõ lỗi do dịch\n   vụ thượng nguồn đang tắt/shed với hồi quy mã thật',
      'không tuyên bố BFF\n   đã sạch hồi quy 502',
      'parent phải chốt lại trạng thái mục đó',
    ]) {
      expect(doc22, key).toContain(key);
    }
  });

  it('mục 9 DCWriter LOẠI TRỪ không PASS; mục 35/31 giữ PASS từ vòng 21', () => {
    const rows = matrixRows(doc22);
    expect(rows.get('MedicalCenter/MoreHandleDCWriterServicePage')).toBe('LOẠI TRỪ');
    expect(rows.get('SysUser/UpdateUserRole')).toBe('PASS');
    expect(rows.get('SysUser/Roles')).toBe('PASS');
    for (const key of [
      'LOẠI TRỪ** khỏi ma trận hiệu dụng theo phê duyệt parent',
      'không ghi PASS',
      'không mô phỏng',
      'PASS theo chốt parent vòng 21',
    ]) {
      expect(doc22, key).toContain(key);
    }
  });

  it('từng mục khớp vòng 21, không mục nào chuyển trạng thái đầu vòng 22', () => {
    const rows22 = matrixRows(doc22);
    const rows21 = matrixRows(doc21);
    expect(rows22.size).toBe(rows21.size);
    for (const [action, status] of rows22) {
      expect(status, action).toBe(rows21.get(action));
    }
    expect(doc22).toContain('docs/kiem-ke-vong-21.md');
    expect(doc22).toContain('Cả 48/48 dòng ma trận giữ');
    expect(doc22).toContain('Không mục nào chuyển trạng thái ở đầu vòng 22');
  });

  it('số thứ tự tuần tự 1–48, tách bạch 48 mục / 47 hiệu dụng / vòng 22/100', () => {
    const numbers = doc22
      .split('\n')
      .filter((line) => /^\| \d+ \|/.test(line))
      .map((line) => Number(line.split('|')[1].trim()));
    expect(numbers).toEqual(Array.from({ length: 48 }, (_, i) => i + 1));
    expect(doc22).toContain('vòng review 22/100');
    expect(doc22).toContain('**48** là số **mục**');
    expect(doc22).toContain('Chưa đạt điều kiện xóa Web MVC');
    expect(doc22).toContain('5c118b244');
  });

  it('số đếm thật tại nền khớp cây mã hiện tại (không tụt dưới nền)', () => {
    for (const stated of ['| 26 |', '| 39 |', '| 296 |', '| 43 |']) {
      expect(doc22, stated).toContain(stated);
    }
    expect(doc22).toContain('find src/app -name page.tsx');
    expect(doc22).toContain('find src/app/api -name route.ts');
    expect(countFiles(join(appRoot, 'src/app'), 'page.tsx')).toBeGreaterThanOrEqual(26);
    expect(countFiles(join(appRoot, 'src/app/api'), 'route.ts')).toBeGreaterThanOrEqual(39);
    const unitFiles = readdirSync(join(appRoot, 'tests/unit')).filter((f) =>
      /\.test\.tsx?$/.test(f),
    );
    expect(unitFiles.length).toBeGreaterThanOrEqual(297); // 296 tại nền + guard này
    expect(readdirSync(join(appRoot, 'docs')).length).toBeGreaterThanOrEqual(44);
  });

  it('đủ workflow sáu bước và residual trung thực vòng 22', () => {
    for (const step of ['Planning', 'Review', 'Development', 'Testing', 'Publishing']) {
      expect(doc22, step).toContain(step);
    }
    expect(doc22).toContain('Tồn đọng chuyển vòng sau (residual)');
    for (const key of [
      'trên tài khoản\n   ZZFAKE',
      'screen-reader',
      'Sổ thiếu sót',
      '≥32 ký tự',
      'giám định BHYT',
      'quản trị khép kín kết',
      'cổng EMR',
      'Shell mẫu 3',
      'không hiện toàn văn rỗng giả',
      'danh sách shed',
      'làm sạch HTML toàn văn bằng trình phân tích cú pháp',
      'CSP hai nhịp',
      'dấu vết bản in/bản sao toàn văn',
    ]) {
      expect(doc22, key).toContain(key);
    }
  });

  it('tiếng Việt có dấu và không có chữ Hán trong tài liệu', () => {
    expect(doc22).toMatch(
      /[àáảãạăắằẳẵặâấầẩẫậèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵđ]/i,
    );
    expect(doc22).not.toMatch(/[一-鿿]/);
  });
});
