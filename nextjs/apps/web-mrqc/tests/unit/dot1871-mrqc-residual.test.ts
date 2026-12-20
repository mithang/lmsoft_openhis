import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { distinctFilterOptions, filterRows } from '@/lib/browse-filter';
import { normalizeRole, normalizeSysLog } from '@/lib/sso-admin';

/**
 * dot-1871 MRQC residual (stacked dot-1865 tip 244f6e630; base V2.2
 * 544f734ca) — 2 việc thật ngoài carry:
 * 1) filterRows so khớp đúng bằng không trim giá trị dòng, trong khi
 *    distinctFilterOptions trim giá trị option: cột char đệm ('1   ')
 *    sinh option '1' nhưng chọn option đó lọc ra 0 dòng. Nay so khớp
 *    trim cả hai phía (filterValue đã trim từ trước).
 * 2) sso-admin asStr chỉ nhận '' là vắng: giá trị toàn khoảng trắng
 *    qua nguyên văn, date '   ' truthy lọt qua kiểm tra ở
 *    SsoAdminGrids vào formatCellValue thay vì '—'. Nay trim rỗng →
 *    null như '' trước đây; giá trị thật kể cả đệm hai đầu giữ nguyên
 *    văn, số 0 giữ '0'.
 * Không đụng Sfzh, ManageBrowse wording, yzlx default,
 * health/sso-adopt/drug-usage, page.tsx/chon-co-so carry, polling
 * badge, Shell/HO71.
 */
const SRC = join(process.cwd(), 'src');
const read = (p: string) => readFileSync(join(SRC, p), 'utf8');

describe('dot-1871 filterRows — giá trị dòng đệm khoảng trắng vẫn khớp option đã trim', () => {
  const rows = [
    { Mbbm: 'a', Bllx: '1   ', Bllxmc: 'Vao/ra vien' },
    { Mbbm: 'b', Bllx: ' 2', Bllxmc: 'Dien bien' },
    { Mbbm: 'c', Bllx: '1', Bllxmc: 'Vao/ra vien' },
    { Mbbm: 'd', Bllx: '   ', Bllxmc: '' },
    { Mbbm: 'e', Bllx: 1, Bllxmc: 'Vao/ra vien' },
  ];

  it('option suy ra từ dòng đệm chọn lại được chính các dòng đó', () => {
    const options = distinctFilterOptions(rows, 'Bllx', 'Bllxmc');
    expect(options.map((o) => o.value)).toEqual(['1', '2']);
    expect(
      filterRows(rows, { filterField: 'Bllx', filterValue: '1' }).map((r) => r.Mbbm),
    ).toEqual(['a', 'c', 'e']);
    expect(
      filterRows(rows, { filterField: 'Bllx', filterValue: '2' }).map((r) => r.Mbbm),
    ).toEqual(['b']);
  });

  it('filterValue toàn khoảng trắng = không lọc (giữ nguyên hành vi cũ)', () => {
    expect(filterRows(rows, { filterField: 'Bllx', filterValue: '   ' })).toEqual(rows);
    expect(filterRows(rows, { filterField: 'Bllx', filterValue: '' })).toEqual(rows);
  });

  it('giá trị khác thật vẫn bị loại, không khớp lỏng', () => {
    expect(filterRows(rows, { filterField: 'Bllx', filterValue: '12' })).toEqual([]);
    expect(filterRows(rows, { filterField: 'Bllx', filterValue: 'yzd' })).toEqual([]);
  });

  it('khóa literal: so khớp có trim giá trị dòng', () => {
    const src = read('lib/browse-filter.ts');
    expect(src).toContain('asText(row[opts.filterField]).trim() !== filterValue');
    expect(src).not.toContain('asText(row[opts.filterField]) !== filterValue');
  });
});

describe('dot-1871 sso-admin asStr — toàn khoảng trắng coi như vắng', () => {
  it('normalizeSysLog: date/account/toàn khoảng trắng → null (hiển thị —)', () => {
    const row = normalizeSysLog({
      Date: '   ',
      Account: '\t\n',
      NickName: '',
      ModuleName: null,
      Type: ' ABC ',
      IPAddress: 0,
      Description: '   ',
    });
    expect(row.date).toBeNull();
    expect(row.account).toBeNull();
    expect(row.nickName).toBeNull();
    expect(row.moduleName).toBeNull();
    expect(row.description).toBeNull();
    // Giá trị thật giữ nguyên văn kể cả đệm hai đầu; số 0 giữ '0'.
    expect(row.type).toBe(' ABC ');
    expect(row.ipAddress).toBe('0');
  });

  it('normalizeRole: code/zt toàn khoảng trắng → null, mã thật giữ nguyên', () => {
    const blank = normalizeRole({ Code: '  ', Zt: ' ', Description: '\t' });
    expect(blank.code).toBeNull();
    expect(blank.zt).toBeNull();
    expect(blank.description).toBeNull();
    const real = normalizeRole({ Code: ' QT ', Zt: '1' });
    expect(real.code).toBe(' QT ');
    expect(real.zt).toBe('1');
  });

  it('khóa literal: asStr kiểm trim rỗng, hết pattern v === \'\'', () => {
    const src = read('lib/sso-admin.ts');
    // dot-2056 supersede: asStr nay scalar guard (chuỗi trim rỗng -> null,
    // số hữu hạn giữ, bool/object/mảng/Infinity -> null) thay String(v) thô.
    expect(src).toContain("if (typeof v === 'string') return v.trim() === '' ? null : v;");
    expect(src).not.toContain("String(v).trim() === '' ? null : String(v)");
  });
});
