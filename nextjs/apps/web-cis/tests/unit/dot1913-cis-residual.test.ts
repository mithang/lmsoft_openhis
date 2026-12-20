import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { workspaceCellArg } from '@/lib/text-normalize';

/**
 * dot-1913 CIS residual (stacked dot-1907 411c67ace, base V2.2
 * 544f734ca): verify dot-1907 PASS (xuất hiện trước commit, residual
 * duy nhất là ô generic CisWorkspace/Patient360 mục này xử lý) nên
 * không fix-forward bắt buộc; verify dot-1900 PASS đóng
 * CONDITIONAL1892.
 * Phân xử từng cột ô generic CisWorkspace thay blanket: chỉ cột
 * ngày/tên/mã chứng minh được kiểu vô hướng (fixture VO dot-1336,
 * schema BFF nullableStr, nhãn field-labels, tiền lệ birth/ryrq
 * dot-1863 + ghrq dot-1907 + account dot-1900) mới chuẩn hoá
 * boolean/mảng/object sai kiểu thành null -> '—' thay Có/Không/
 * JSON thô của formatCellValue. Cột boolean/mảng thật trong cùng
 * grid (Gender/bdsfxm/Paras/Tools/Paralist/HeadIcon fixture
 * dot-1336), cột giới tính/trạng thái (sex/xb/zt) và cột lạ giữ
 * nguyên. Patient360 cell() không sửa: mọi call-site ngoài DRG
 * (quyết riêng, không chạm) đã normalizeYplxCode/sexLabel/
 * zybzLabel, banner date qua firstNonBlank chỉ nhận chuỗi nên
 * boolean/mảng/object không tới được cell(). LisPacs yjbz +
 * CatalogClient boolean chủ đích, RealMenu/chon-co-so/DRG/
 * sett-query/F-API-01/KcApply/menu numeric không chạm; giữ widen
 * outpRegTotalFee dot-1795, userCellText dot-1900, ghrq dot-1907.
 */
const src = (rel: string) =>
  readFileSync(join(process.cwd(), 'src', rel), 'utf8');

// Đối số cũ CisWorkspace đưa vào formatCellValue (non-string thô).
const oldArg = (v: unknown) =>
  typeof v === 'string' ? v.trim() || null : v;

const SCALAR_COLS = [
  'birth', 'Birthday', 'csny', 'csrq', 'BRCSRQ', 'ryrq', 'rqrq',
  'cqrq', 'cyrq', 'sqsj', 'jzsj', 'ghsj', 'ghrq', 'CreateTime',
  'LastModifyTime', 'rq', 'ksrq', 'jsrq', 'kssj', 'jssj', 'RYSJ',
  'CYSJ', 'sssj', 'startDate', 'endDate', 'startTime', 'endTime',
  'xm', 'hzxm', 'brxm', 'zyh', 'mzh', 'blh', 'cfh', 'kh', 'account',
];

describe('dot-1913 CisWorkspace ô generic phân xử từng cột', () => {
  it('cột ngày/tên/mã: boolean/mảng/object sai kiểu -> null, cũ thô Có/Không/JSON', () => {
    for (const col of SCALAR_COLS) {
      for (const bad of [true, false, ['2026-01-10'], { x: 1 }, null, undefined]) {
        expect(workspaceCellArg(bad, col), `${col}:${String(bad)}`).toBeNull();
      }
      // Discriminating: hành vi cũ truyền thẳng cho formatCellValue
      // (boolean -> Có/Không, mảng/object -> JSON.stringify thô).
      expect(oldArg(true)).toBe(true);
      expect(oldArg(['2026-01-10'])).toEqual(['2026-01-10']);
    }
    // Khóa đệm/hoa thường vẫn nhận diện cột.
    expect(workspaceCellArg(true, ' Birth ')).toBeNull();
    expect(workspaceCellArg(false, 'XM')).toBeNull();
  });

  it('giá trị thật cột vô hướng giữ nguyên: ngày đệm trim, số kể cả 0, mã/tên', () => {
    expect(workspaceCellArg('2024-10-22 11:25:35', 'ryrq')).toBe('2024-10-22 11:25:35');
    expect(workspaceCellArg(' 1996-01-01 ', 'birth')).toBe('1996-01-01');
    expect(workspaceCellArg('   ', 'xm')).toBeNull();
    expect(workspaceCellArg('BN A', 'xm')).toBe('BN A');
    expect(workspaceCellArg('01000', 'zyh')).toBe('01000');
    expect(workspaceCellArg(0, 'zyh')).toBe(0);
    expect(workspaceCellArg(12345, 'mzh')).toBe(12345);
    expect(workspaceCellArg('bs01', 'account')).toBe('bs01');
  });

  it('cột boolean/mảng thật + giới tính/trạng thái + cột lạ giữ nguyên, cấm blanket', () => {
    // Fixture dot-1336: Gender/bdsfxm boolean thật, Paralist mảng
    // thật, Paras/Tools/HeadIcon object/null thật trong cùng grid.
    expect(workspaceCellArg(true, 'Gender')).toBe(true);
    expect(workspaceCellArg(false, 'bdsfxm')).toBe(false);
    expect(workspaceCellArg([{ p: 'zyh' }], 'Paralist')).toEqual([{ p: 'zyh' }]);
    expect(workspaceCellArg({ a: 1 }, 'Paras')).toEqual({ a: 1 });
    expect(workspaceCellArg(null, 'HeadIcon')).toBeNull();
    // dot-1926: sex string InpWardPatTreeVO nên boolean sai kiểu
    // -> null; xb/zt có VO boolean trùng tên nên vẫn không đoán.
    expect(workspaceCellArg(true, 'sex')).toBeNull();
    expect(workspaceCellArg(false, 'xb')).toBe(false);
    expect(workspaceCellArg(true, 'zt')).toBe(true);
    expect(workspaceCellArg('1', 'zt')).toBe('1');
    expect(workspaceCellArg(true, 'cotLa')).toBe(true);
    expect(workspaceCellArg(['a'], 'cotLa')).toEqual(['a']);
    // Chuỗi đệm cột lạ vẫn trim như dot-1578.
    expect(workspaceCellArg(' 1 ', 'zt')).toBe('1');
  });

  it('source-lock: CisWorkspace qua workspaceCellArg, Patient360/boolean chủ đích không đổi', () => {
    const ws = src('components/CisWorkspace.tsx');
    // dot-2058: Paralist format riêng trước, còn lại như dot-1913.
    expect(ws).toContain('workspaceCellText(r[c], c) ?? formatCellValue(workspaceCellArg(r[c], c, slug), c)');
    expect(ws).not.toContain('typeof r[c] === \'string\'');
    // Patient360: cell() giữ nguyên; banner date string-only qua
    // firstNonBlank, tên/khoa đã normalizeYplxCode.
    const p360 = src('components/PatientRecord360Search.tsx');
    expect(p360).toContain(
      'return formatCellValue(typeof v === \'string\' ? v.trim() || null : v, key);',
    );
    expect(src('lib/patient-360.ts')).toContain(
      'const date = firstNonBlank(inpatient?.ryrq, treatment?.ghsj) || null;',
    );
    expect(src('lib/text-normalize.ts')).toContain(
      "if (typeof v !== 'string') continue;",
    );
    // Boolean thật/chủ đích ngoài phạm vi + tiền lệ giữ nguyên.
    expect(src('components/LisPacsBrowser.tsx')).toContain(
      "key: 'yjbz', header: 'Có yêu cầu'",
    );
    expect(src('components/CatalogClient.tsx')).toContain(
      "if (typeof value === 'boolean') return value ? 'Có' : 'Không';",
    );
    expect(src('components/OutpRegSearch.tsx')).toContain(
      'ghrq: normalizeYplxCode(r.ghrq) || null',
    );
    expect(src('lib/outp-reg.ts')).toContain('ghf?: unknown;');
    expect(src('app/nguoi-dung/UsersClient.tsx')).toContain('userCellText');
  });
});
