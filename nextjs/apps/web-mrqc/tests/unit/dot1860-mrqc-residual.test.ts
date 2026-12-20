import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1860 MRQC residual (stacked dot-1851 tip 6c485de99; base V2.2
 * 544f734ca; verify dot-1851 PASS tĩnh, không fix-forward
 * bắt buộc): lớp tên/giá trị trắng dot-1451/dot-1851 còn
 * sót ở helper hiển thị — fmt/text trong 8 component chỉ nhận
 * null/undefined/'' là trống, giá trị toàn khoảng trắng (cột char
 * đệm từ hệ gốc) qua nguyên văn thành ô trắng như không có nhãn,
 * và HangMucTypes `t.name || '—'`/`t.code || '—'` cũng vậy. Nay
 * toàn khoảng trắng hiện '—'; giá trị thật (kể cả đệm hai đầu, số
 * 0) giữ nguyên văn, không trim hiển thị. Không đụng ManageBrowse
 * (wording sweep parent quyết), Sfzh/HealthCardNo, yzlx default,
 * health/sso-adopt/drug-usage, Shell/HO71.
 */
const SRC = join(process.cwd(), 'src');
const read = (p: string) => readFileSync(join(SRC, p), 'utf8');

const FMT_FILES = [
  'BllxTree',
  'ChamDiemClient',
  'DonXinClient',
  'HangMucClient',
  'PatientSearch',
  'StaffByDuty',
  'TinNhanClient',
  'SsoAdminGrids',
];

// Mô phỏng đúng helper sau sửa để khóa hành vi.
function fmt(v: unknown): string {
  return v === null || v === undefined || String(v).trim() === '' ? '—' : String(v);
}

describe('dot-1860: giá trị toàn khoảng trắng hiện — thay vì ô trắng', () => {
  it('8 helper fmt/text đều kiểm trim, hết nhánh chỉ rỗng tuyệt đối', () => {
    for (const f of FMT_FILES) {
      const s = read(`components/${f}.tsx`);
      expect(s, f).toContain("String(v).trim() === '' ? '—' : String(v)");
      expect(s, f).not.toContain("v === '' ? '—'");
    }
  });

  it('HangMucTypes tên/mã loại toàn khoảng trắng hiện —', () => {
    const s = read('components/HangMucTypes.tsx');
    expect(s).toContain("{t.name.trim() ? t.name : '—'}");
    expect(s).toContain("Mã loại {t.code.trim() ? t.code : '—'}");
    expect(s).not.toContain("{t.name || '—'}");
    expect(s).not.toContain("{t.code || '—'}");
  });

  it('trống/khoảng trắng/null thành —, giá trị thật và số 0 giữ nguyên', () => {
    expect(fmt('')).toBe('—');
    expect(fmt('   ')).toBe('—');
    expect(fmt('\t\n')).toBe('—');
    expect(fmt(null)).toBe('—');
    expect(fmt(undefined)).toBe('—');
    expect(fmt('Khoa Nội')).toBe('Khoa Nội');
    expect(fmt(' ABC ')).toBe(' ABC ');
    expect(fmt(0)).toBe('0');
  });
});
