import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { deptOptionsFromRows, deptOptionsNextOffset } from '@/app/to-chuc/nguoi-dung/UsersClient';

/**
 * dot-2032 Partial: dropdown khoa người dùng từng chỉ gom 100 user
 * đầu + nuốt lỗi im lặng (CIS dot-1690/1964, Sett/PDS dot-2029 đã
 * sửa; cổng này còn sót) — nay phân trang tới total/trần 1000,
 * dedupe mã đệm/hoa-thường, cờ lỗi + thử lại riêng phần khoa.
 */
const src = (rel: string) => readFileSync(join(process.cwd(), 'src', rel), 'utf8');

describe('dot-2032 web-base-hosp dropdown khoa', () => {
  it('một option/khoa: mã đệm/hoa-thường dedupe, tên thật đến sau nâng tên', () => {
    expect(
      deptOptionsFromRows([
        { departmentCode: ' KS01 ', departmentName: '' },
        { departmentCode: 'ks01', departmentName: 'Khoa Nội' },
        { departmentCode: '  ', departmentName: 'Bỏ' },
        { departmentCode: 'NaN', departmentName: 'Bỏ' },
        { departmentCode: 'KS02', departmentName: null },
      ]),
    ).toEqual([
      { code: 'KS01', name: 'Khoa Nội' },
      { code: 'KS02', name: 'KS02' },
    ]);
  });

  it('offset bước theo cửa sổ, dừng ở total/trần 1000', () => {
    expect(deptOptionsNextOffset(0, 250, 100)).toBe(100);
    expect(deptOptionsNextOffset(200, 250, 50)).toBeNull();
    expect(deptOptionsNextOffset(900, 5000, 100)).toBeNull();
    expect(deptOptionsNextOffset(0, Number.NaN, 100)).toBeNull();
  });

  it('UI có cờ lỗi + nút thử lại khoa, không nuốt lỗi im lặng', () => {
    const list = src('app/to-chuc/nguoi-dung/UsersClient.tsx');
    expect(list).toContain('data-testid="nguoi-dung-dept-retry"');
    expect(list).toContain('setDeptOptionsError(failed)');
    expect(list).not.toContain('.catch(() => undefined)');
  });

  it('không còn text trùng gốc gốc', () => {
    expect(src('app/to-chuc/page.tsx')).not.toContain('gốc gốc');
    expect(src('app/thanh-toan/du-lieu-bao-hiem-y-te/page.tsx')).not.toContain('gốc gốc');
  });
});
