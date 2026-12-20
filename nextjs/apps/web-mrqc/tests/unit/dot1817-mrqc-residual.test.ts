import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { INT32_MAX, isAlignedPageOffset } from '@/lib/int-param';

/**
 * dot-1817 MRQC residual (stacked dot-1804 tip 835acee40; base V2.2
 * 544f734ca; verify dot-1804 PASS tĩnh không fix-forward): offset/
 * limit nguoi-dung từng trường đã trần int gốc (dot-1804) nhưng tổ
 * hợp vẫn sai im lặng — GetSysUserPage gốc đổi offset/limit thành
 * số trang PageIndexOffset(offset, limit) = offset/limit + 1 (chia
 * nguyên int, BaseDmnService) rồi ToPageList(page, limit), nên
 * offset=15&limit=20 trả trang đầu (skip 0), offset=101&limit=100
 * skip 100, và offset=2147483647&limit=1 tràn int số trang thành
 * âm. Nay route chỉ nhận offset là bội của limit với số trang còn
 * trong miền int khi không lọc khoa; có departmentCode BFF tự
 * slice exact (lib/users) nên mọi offset giữ nguyên. Client thật
 * offset=(page-1)*pageSize hoặc offset=0&limit=100 luôn thẳng
 * hàng; sai tổ hợp 400 wording cũ. Không đụng health/sso-adopt/
 * drug-usage, Sfzh/HealthCardNo, ManageBrowse wording, yzlx
 * default, Shell/HO71.
 */
const SRC = join(process.cwd(), 'src');
const read = (p: string) => readFileSync(join(SRC, p), 'utf8');

describe('dot-1817: offset/limit nguoi-dung thẳng hàng trang gốc', () => {
  it('hành vi thật: thẳng hàng qua, lệch/tràn số trang chặn', () => {
    // Client thật: offset=(page-1)*pageSize và offset=0&limit=100.
    expect(isAlignedPageOffset(0, 20)).toBe(true);
    expect(isAlignedPageOffset(0, 100)).toBe(true);
    expect(isAlignedPageOffset(40, 20)).toBe(true);
    expect(isAlignedPageOffset(100, 100)).toBe(true);
    // Trước sửa qua BFF rồi gốc làm tròn xuống trang trước.
    expect(isAlignedPageOffset(15, 20)).toBe(false);
    expect(isAlignedPageOffset(101, 100)).toBe(false);
    expect(isAlignedPageOffset(1, 100)).toBe(false);
    // Biên số trang int: offset/limit+1 phải còn trong miền int.
    expect(isAlignedPageOffset(INT32_MAX - 1, 1)).toBe(true);
    expect(isAlignedPageOffset(INT32_MAX, 1)).toBe(false);
  });

  it('route refine tổ hợp, nhánh lọc khoa + wording 400 giữ nguyên', () => {
    const lib = read('lib/int-param.ts');
    expect(lib).toContain('export function isAlignedPageOffset(offset: number, limit: number): boolean {');
    expect(lib).toContain('return offset % limit === 0 && offset / limit < INT32_MAX;');
    const users = read('app/api/nguoi-dung/route.ts');
    expect(users).toContain("import { decimalIntParam, isAlignedPageOffset } from '@/lib/int-param';");
    expect(users).toContain("offset: decimalIntParam(0).default('0'),"); // dot-1993 default chuỗi, vắng param không 400
    expect(users).toContain("limit: decimalIntParam(1, 100).default('20'),");
    expect(users).toContain(
      '}).refine((q) => Boolean(q.departmentCode) || isAlignedPageOffset(q.offset, q.limit));',
    );
    expect(users).toContain("error: 'Tham số truy vấn không hợp lệ', kind: 'VALIDATION'");
    // Nhánh lọc khoa vẫn slice exact theo offset ở BFF.
    const usersLib = read('lib/users.ts');
    expect(usersLib).toContain('rows: filtered.slice(opts.offset, opts.offset + opts.limit),');
  });
});
