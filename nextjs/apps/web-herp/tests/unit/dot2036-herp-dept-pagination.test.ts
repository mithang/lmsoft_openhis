import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { deptOptionsFromRows, deptOptionsNextOffset } from '@/lib/department-options';

/**
 * dot-2036 Partial: dropdown khoa người dùng Herp là cổng cuối còn
 * chỉ gom 100 user đầu + nuốt lỗi im lặng (các cổng khác dot-2029/
 * 2032/2033 đã sửa) — nay phân trang tới total/trần 1000, dedupe mã
 * đệm/hoa-thường, cờ lỗi + thử lại riêng phần khoa.
 */
const src = (rel: string) => readFileSync(join(process.cwd(), 'src', rel), 'utf8');

describe('dot-2036 web-herp dropdown khoa', () => {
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

  it('UI gom phân trang, có cờ lỗi + nút thử lại khoa, không nuốt lỗi im lặng', () => {
    const list = src('app/nguoi-dung/UsersClient.tsx');
    expect(list).toContain('offset=${offset}&limit=100');
    expect(list).toContain('data-testid="nguoi-dung-dept-retry"');
    expect(list).toContain('setDeptOptionsError(failed)');
    expect(list).not.toContain('.catch(() => undefined)');
    expect(list).not.toContain('offset=0&limit=100');
  });
});
