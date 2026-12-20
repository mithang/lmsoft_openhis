import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { deptOptionsFromRows } from '@/app/nguoi-dung/UsersClient';
import { workspaceCellArg } from '@/lib/text-normalize';

/**
 * dot-1951 CIS residual (stacked dot-1944 97f8ac90d, base V2.2
 * 544f734ca): việc thật ngoài slug-map — đệm/dedupe/race/applied.
 * (1) race DrugUsageDictionary: nhánh fRes rejected thiếu guard
 * isLatest, sau await json bảng usage load mới có thể đã bắt đầu
 * nên lỗi/loading cũ ghi đè load mới (uRes rejected guard đối
 * xứng). (2) applied DictionaryLookup/LisPacsBrowser/UsersClient:
 * nộp lại đúng từ khóa đã áp (chỉ khác đệm) ở trang 1 không đổi
 * state nên effect không chạy lại, không thử lại được sau lỗi;
 * Users applied còn giữ đệm thô. (3) dedupe/đệm deptOptionsFromRows:
 * -Infinity số/chuỗi đệm lọt option, dòng trùng mã đến sau có tên
 * thật bị bỏ qua giữ tên lùi mã. Không nới allowlist74, không
 * chạm slug-map/Code/Gender/DRG/LisPacs yjbz/KcApply/sett-query/
 * menu numeric.
 */
const src = (rel: string) =>
  readFileSync(join(process.cwd(), 'src', rel), 'utf8');

describe('dot-1951 deptOptions dedupe/đệm', () => {
  it('-Infinity/NaN/Infinity số và chuỗi đệm không thành option', () => {
    const rows = [
      { departmentCode: -Infinity, departmentName: 'X' },
      { departmentCode: ' -Infinity ', departmentName: 'Y' },
      { departmentCode: NaN, departmentName: 'Z' },
      { departmentCode: ' Infinity ', departmentName: 'W' },
      { departmentCode: 'KS01', departmentName: 'Khoa A' },
    ] as never[];
    expect(deptOptionsFromRows(rows)).toEqual([
      { code: 'KS01', name: 'Khoa A' },
    ]);
  });

  it('dòng trùng mã đệm/hoa-thường đến sau nâng tên thật, giữ mã đầu', () => {
    expect(
      deptOptionsFromRows([
        { departmentCode: ' KS01 ', departmentName: '   ' },
        { departmentCode: 'ks01', departmentName: ' Khoa A ' },
        { departmentCode: 'KS02', departmentName: 'Khoa B' },
        { departmentCode: ' ks02', departmentName: 'Khoa B2' },
      ]),
    ).toEqual([
      { code: 'KS01', name: 'Khoa A' },
      { code: 'KS02', name: 'Khoa B' },
    ]);
  });

  it('mã số hữu hạn kể cả 0 giữ, tên trắng vẫn lùi mã', () => {
    const rows = [
      { departmentCode: 0, departmentName: '' },
      { departmentCode: '  ', departmentName: 'Trắng' },
    ] as never[];
    expect(deptOptionsFromRows(rows)).toEqual([{ code: '0', name: '0' }]);
  });
});

describe('dot-1951 race/applied source-lock', () => {
  it('DrugUsage cả hai nhánh rejected đều guard isLatest', () => {
    const s = src('components/DrugUsageDictionary.tsx');
    expect(s).toContain('} else if (isLatest()) {');
    expect(s.match(/\} else if \(isLatest\(\)\) \{/g)).toHaveLength(2);
    // dot-1958 fix-forward (verify dot-1951 CONDITIONAL): needle âm
    // cũ khớp cả parent lẫn tip (comment nằm trước setFormError) nên
    // đỏ tại tip; needle phân biệt thật là nhánh else không guard.
    expect(s).not.toContain('} else {\n      setFormError');
    expect(s).not.toContain('} else {\n      setUsageError');
  });

  it('applied trùng ở trang 1 tải thẳng, Users trim khi áp', () => {
    const dict = src('components/DictionaryLookup.tsx');
    expect(dict).toContain('if (q === appliedQ && page === 1)');
    expect(dict).toContain('void load(q, 1);');
    const lis = src('components/LisPacsBrowser.tsx');
    expect(lis).toContain('if (q === appliedQ && page === 1 && tab)');
    expect(lis).toContain('void load(tab.endpoint, q, 1);');
    // LisPacs yjbz boolean thật không chạm.
    expect(lis).toContain("{ key: 'yjbz', header: 'Có yêu cầu' }");
    const users = src('app/nguoi-dung/UsersClient.tsx');
    expect(users).toContain('const q = keyword.trim();');
    expect(users).toContain('if (q === appliedKeyword.trim() && page === 1)');
    expect(users).toContain('setAppliedKeyword(q);');
    expect(users).not.toContain('setAppliedKeyword(keyword);');
  });
});

describe('dot-1951 không nới allowlist74/slug-map', () => {
  it('allowlist đúng 74, không xb/zt/gender/code', () => {
    const s = src('lib/text-normalize.ts');
    const block = s.slice(
      s.indexOf('const WORKSPACE_SCALAR_COLUMNS'),
      s.indexOf(']);', s.indexOf('const WORKSPACE_SCALAR_COLUMNS')),
    );
    const cols = [...block.matchAll(/'([a-z0-9]+)'/g)].map((m) => m[1]);
    expect(new Set(cols).size).toBe(74);
    for (const banned of ['xb', 'zt', 'gender', 'code']) {
      expect(cols).not.toContain(banned);
    }
  });

  it('xb đúng slug null, Gender/Code/thiếu slug giữ nguyên', () => {
    expect(workspaceCellArg(true, 'xb', 'hang-doi')).toBeNull();
    expect(workspaceCellArg(true, 'Gender', 'he-thong')).toBe(true);
    expect(workspaceCellArg(true, 'Code', 'tu-dien-phu')).toBe(true);
    expect(workspaceCellArg(true, 'xb')).toBe(true);
    expect(workspaceCellArg(' KS01 ', 'xm', 'hang-doi')).toBe('KS01');
    expect(workspaceCellArg(0, 'xm', 'hang-doi')).toBe(0);
  });
});
