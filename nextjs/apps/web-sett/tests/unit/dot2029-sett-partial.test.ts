import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  deptOptionsFromRows,
  deptOptionsNextOffset,
} from '@/app/nguoi-dung/UsersClient';

/**
 * dot-2029 Partial A (base V2.2 1d94ff71c): Sett dropdown khoa người
 * dùng từng chỉ gom 100 user đầu + nuốt lỗi im lặng (CIS đã sửa
 * dot-1690/1964, Sett/PDS còn sót); nay phân trang tới total/trần
 * 1000, dedupe mã đệm/hoa-thường, cờ lỗi + thử lại. Kèm sửa text
 * trùng từ hiển thị: 'BHYT BHYT' x2, 'bản sao bản sao', 'mã mã vần' x5.
 */
const src = (rel: string) => readFileSync(join(process.cwd(), 'src', rel), 'utf8');

describe('dot-2029 Sett deptOptionsFromRows', () => {
  it('một option/khoa: mã đệm/hoa-thường dedupe, tên thật đến sau nâng tên', () => {
    expect(
      deptOptionsFromRows([
        { departmentCode: ' KS01 ', departmentName: null },
        { departmentCode: 'ks01', departmentName: 'Khoa Nội' },
        { departmentCode: '  ', departmentName: 'Khoa trắng' },
        { departmentCode: 'NaN', departmentName: 'Khoa NaN' },
        { departmentCode: '-Infinity', departmentName: 'Khoa Inf' },
        { departmentCode: 'KB02', departmentName: '  ' },
      ]),
    ).toEqual([
      { code: 'KB02', name: 'KB02' },
      { code: 'KS01', name: 'Khoa Nội' },
    ]);
  });
});

describe('dot-2029 Sett deptOptionsNextOffset', () => {
  it('bước theo cửa sổ vendor, dừng ở total/trần 1000', () => {
    expect(deptOptionsNextOffset(0, 150, 98)).toBe(100);
    expect(deptOptionsNextOffset(100, 150, 50)).toBeNull();
    expect(deptOptionsNextOffset(0, 100, 100)).toBeNull();
    expect(deptOptionsNextOffset(800, 5000, 0)).toBe(900);
    expect(deptOptionsNextOffset(900, 5000, 0)).toBeNull();
    expect(deptOptionsNextOffset(0, Number.NaN, 0)).toBeNull();
  });

  it('effect gom khoa phân trang + cờ lỗi/thử lại, không còn fetch 1 lần nuốt lỗi', () => {
    const s = src('app/nguoi-dung/UsersClient.tsx');
    expect(s).toContain('deptOptionsNextOffset(');
    expect(s).toContain('setDeptOptionsError(failed);');
    expect(s).toContain('}, [deptReloadNonce]);');
    expect(s).toContain('data-testid="nguoi-dung-dept-retry"');
    expect(s).not.toContain("fetch('/api/nguoi-dung?offset=0&limit=100");
    expect(s).not.toContain('.catch(() => undefined)');
  });
});

describe('dot-2029 Sett text trùng từ đã sửa', () => {
  it('không còn BHYT BHYT / bản sao bản sao / mã mã vần', () => {
    expect(src('app/bao-hiem-y-te/page.tsx')).not.toContain('BHYT BHYT');
    expect(src('app/dang-ky-giu-cho/page.tsx')).not.toContain('BHYT BHYT');
    expect(src('app/hoan-tien-noi-tru/page.tsx')).not.toContain('bản sao bản sao');
    expect(src('app/hoan-tien-noi-tru/page.tsx')).toContain('(bản ghi đảo ngược)');
    for (const rel of [
      'components/PatientLookup.tsx',
      'components/QueueBoard.tsx',
      'lib/staff-handbook.ts',
    ]) {
      expect(src(rel)).not.toContain('mã mã vần');
      expect(src(rel)).toContain('mã vần');
    }
  });
});
