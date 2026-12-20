import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  deptOptionsFromRows,
  deptOptionsNextOffset,
} from '@/app/he-thong/UsersClient';

/**
 * dot-2029 Partial A (base V2.2 1d94ff71c): PDS dropdown khoa người
 * dùng từng chỉ gom 100 user đầu + nuốt lỗi im lặng (CIS đã sửa
 * dot-1690/1964); nay phân trang tới total/trần 1000, dedupe mã
 * đệm/hoa-thường, cờ lỗi + thử lại. Cùng file: text() String(v) thô
 * ('[object Object]'), error/total envelope chưa guard, link giả khi
 * account rỗng (Sett dot-1832), appliedKeyword chưa trim.
 */
const src = (rel: string) => readFileSync(join(process.cwd(), 'src', rel), 'utf8');

describe('dot-2029 PDS deptOptionsFromRows/NextOffset', () => {
  it('một option/khoa, bỏ mã trắng/NaN/Infinity, nâng tên thật', () => {
    expect(
      deptOptionsFromRows([
        { departmentCode: ' KS01 ', departmentName: null },
        { departmentCode: 'ks01', departmentName: 'Khoa Nội' },
        { departmentCode: '  ', departmentName: 'Khoa trắng' },
        { departmentCode: 'Infinity', departmentName: 'Khoa Inf' },
        { departmentCode: 'KB02', departmentName: '  ' },
      ]),
    ).toEqual([
      { code: 'KB02', name: 'KB02' },
      { code: 'KS01', name: 'Khoa Nội' },
    ]);
    expect(deptOptionsNextOffset(0, 250, 98)).toBe(100);
    expect(deptOptionsNextOffset(200, 250, 50)).toBeNull();
    expect(deptOptionsNextOffset(900, 5000, 0)).toBeNull();
    expect(deptOptionsNextOffset(0, Number.NaN, 0)).toBeNull();
  });

  it('effect gom khoa phân trang + retry; envelope/link giả đã guard', () => {
    const s = src('app/he-thong/UsersClient.tsx');
    expect(s).toContain('deptOptionsNextOffset(');
    expect(s).toContain('setDeptOptionsError(failed);');
    expect(s).toContain('data-testid="nguoi-dung-dept-retry"');
    expect(s).not.toContain("fetch('/api/nguoi-dung?offset=0&limit=100");
    expect(s).not.toContain('.catch(() => undefined)');
    expect(s).not.toContain("if (v === null || v === undefined || v === '') return '—';");
    expect(s).not.toContain("encodeURIComponent(r.account ?? '')");
    expect(s).toContain('setAppliedKeyword(keyword.trim());');
  });
});
