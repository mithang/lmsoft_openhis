import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildDepartmentOptions } from '@/lib/department-options';
import { filterByDepartmentCode } from '@/lib/users';

/**
 * dot-1897 MRQC residual (stacked dot-1890 tip 98f500b57; base V2.2
 * 544f734ca) — chưa có dot-1890-verify-report.md đầu vòng nên không
 * fix-forward bắt buộc. Ứng viên: dropdown khoa UsersClient dedupe
 * theo departmentCode nguyên văn nên cùng khoa đệm char 'KS01' /
 * 'KS01   ' thành 2 option, trong khi filterByDepartmentCode
 * (dot-1876) trim + không phân biệt hoa/thường cả hai phía nên hai
 * option cho cùng một kết quả lọc. Nay buildDepartmentOptions
 * (lib/department-options, client-safe) dedupe theo mã đã trim
 * (verify dot-1890 PASS tĩnh, mục 5 đề xuất đúng vòng này và tách
 * quyết định gộp hoa/thường 'ks01'/'KS01' — chưa làm); code option là mã
 * đã trim của dòng đầu (giữ hoa/thường), tên thật giữ nguyên văn,
 * tên trắng/vắng rơi về mã đã trim (dot-1865) và được nâng cấp khi
 * dòng sau cùng khoa có tên thật, mã trắng/vắng không thành option,
 * sắp theo tên đã trim + tie-break (dot-1890). Không đụng ManageBrowse
 * rawFmt/wording/map zt, page.tsx, chon-co-so, formatCellValue,
 * Sfzh/HealthCardNo, yzlx, Shell/HO71.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-1897 buildDepartmentOptions — dedupe mã khoa đệm', () => {
  it("'KS01' / 'KS01   ' gộp 1 option mã đã trim; 'ks01' gộp luôn từ dot-2033 (mẫu dot-2032)", () => {
    const opts = buildDepartmentOptions([
      { departmentCode: 'KS01', departmentName: 'Khoa Nội' },
      { departmentCode: 'KS01   ', departmentName: 'Khoa Nội' },
      { departmentCode: ' ks01', departmentName: 'Khoa Nội' },
      { departmentCode: 'KS04   ', departmentName: 'Khoa Phụ sản' },
    ]);
    expect(opts).toEqual([
      { code: 'KS01', name: 'Khoa Nội' },
      { code: 'KS04', name: 'Khoa Phụ sản' },
    ]);
  });

  it('mã đệm gặp trước: code option vẫn đã trim, giữ hoa/thường dòng đầu', () => {
    expect(
      buildDepartmentOptions([
        { departmentCode: '  KS01   ', departmentName: 'Khoa Nội' },
        { departmentCode: 'KS01', departmentName: 'Khoa Nội' },
      ]),
    ).toEqual([{ code: 'KS01', name: 'Khoa Nội' }]);
  });

  it('giá trị lọc của option gộp khớp mọi dòng đệm qua filterByDepartmentCode', () => {
    const rows = [
      { account: 'a', departmentCode: 'KS01', departmentName: 'Khoa Nội' },
      { account: 'b', departmentCode: 'KS01   ', departmentName: 'Khoa Nội' },
      { account: 'c', departmentCode: ' KS01', departmentName: 'Khoa Nội' },
      { account: 'd', departmentCode: 'KS04', departmentName: 'Khoa Phụ sản' },
    ];
    const opts = buildDepartmentOptions(rows);
    expect(opts).toHaveLength(2);
    expect(filterByDepartmentCode(rows, opts[0].code).map((r) => r.account)).toEqual([
      'a',
      'b',
      'c',
    ]);
  });

  it('tên trắng/vắng rơi về mã đã trim, dòng sau có tên thật thì nâng cấp nhãn', () => {
    expect(
      buildDepartmentOptions([
        { departmentCode: 'KS01   ', departmentName: '   ' },
        { departmentCode: 'KS01', departmentName: 'Khoa Nội' },
        { departmentCode: 'KS02', departmentName: null },
        { departmentCode: 'KS03', departmentName: '  Khoa Ngoại  ' },
      ]),
    ).toEqual([
      { code: 'KS03', name: '  Khoa Ngoại  ' },
      { code: 'KS01', name: 'Khoa Nội' },
      { code: 'KS02', name: 'KS02' },
    ]);
  });

  it('mã trắng/vắng không thành option; mã khác thật vẫn tách; sắp tên đã trim', () => {
    expect(
      buildDepartmentOptions([
        { departmentCode: '   ', departmentName: 'Ma' },
        { departmentCode: null, departmentName: 'Ma' },
        { departmentCode: undefined, departmentName: 'Ma' },
        { departmentCode: 'TM', departmentName: '  Tim mạch' },
        { departmentCode: 'CC', departmentName: 'Cấp cứu' },
        { departmentCode: 'KS01', departmentName: 'Khoa Nội' },
        { departmentCode: 'KS011', departmentName: 'Khoa Nội 11' },
      ]).map((o) => o.code),
    ).toEqual(['CC', 'KS01', 'KS011', 'TM']);
    expect(buildDepartmentOptions([])).toEqual([]);
  });

  it('UsersClient dùng hàm thật, hết dedupe nguyên văn tại chỗ', () => {
    const users = read('src/app/nguoi-dung/UsersClient.tsx');
    expect(users).toContain("import { buildDepartmentOptions, deptOptionsNextOffset } from '@/lib/department-options'");
    expect(users).toContain('setDeptOptions(buildDepartmentOptions(collected))');
    expect(users).not.toContain('seen.has(row.departmentCode)');
    const lib = read('src/lib/department-options.ts');
    expect(lib).toContain('const key = code.toLowerCase();');
    // Lib client-safe: không kéo server-only users.ts/next-server vào bundle.
    expect(lib).not.toContain('next/server');
    expect(lib).not.toContain("from './users'");
  });
});
