import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  deptOptionsFromRows,
  userCellText,
  userRowKey,
} from '@/app/nguoi-dung/UsersClient';
import { NationSchema } from '@/lib/base-catalog';
import { DepartSchema } from '@/lib/catalog';
import {
  buildDrgRecordFromData,
  calcInHospitalDays,
  parseRyrqCalendarDate,
} from '@/lib/drg-group';
import {
  CenterDiagSchema,
  CenterPatientSchema,
  PacsDeptSchema,
} from '@/lib/manage-api';
import { normalizeMenuNode } from '@/lib/menu';
import { normalizeOperator } from '@/lib/sso-adopt';
import {
  normalizeOptBool,
  normalizeTestId,
  parseDecimalIntParam,
  parseDecimalNumber,
  safeCount,
} from '@/lib/text-normalize';
import { SysUserRowSchema } from '@/lib/users';
import { PatiAreaSchema } from '@/lib/ward-bed';

/**
 * dot-1756 CIS residual (stacked dot-1743 d4594eb4d):
 * - menu numeric/boolean/object: px boolean từng ném vỡ toàn menu,
 *   px '+5'/'.5'/'5.' thành null, menuOptStr boolean thành ''/object
 *   ném vỡ; id/name thiếu vẫn throw như cũ.
 * - catalog testid đệm/khoảng trắng, select testid theo khóa dòng
 *   thay cell text trùng '—', cột trùng key.
 * - Users text mảng hiện '—'; optBool đệm/'01'/'+1'/'1.0'/'-0' ở
 *   catalog/users/PACS/SSO thành thiếu cờ.
 * - DRG boolean: Sex/ZdOrder/Zddm/Ryrq boolean/object vỡ parse/trim
 *   hoặc ZdOrder true xếp đầu; total nhóm nghìn khoảng trắng lùi min.
 * - cache prune khi vào (không chỉ khi ghi thành công), form
 *   key/label/name, BFF coerce hex/khoa học.
 * Source-lock dot-1548/1597/1631 fix-forward theo helper/guard mới
 * (dot-1743/1696/1640), dot-1690 giữ nguyên.
 */
const src = (rel: string) =>
  readFileSync(join(process.cwd(), 'src', rel), 'utf8');

describe('dot-1756 parseDecimalNumber/normalizeOptBool/safeCount total', () => {
  it('số thập phân dạng khác đọc được, hex/khoa học/boolean là thiếu', () => {
    expect(parseDecimalNumber('+5')).toBe(5);
    expect(parseDecimalNumber('.5')).toBe(0.5);
    expect(parseDecimalNumber('5.')).toBe(5);
    expect(parseDecimalNumber(' -2.50 ')).toBe(-2.5);
    expect(parseDecimalNumber('0x10')).toBeNull();
    expect(parseDecimalNumber('1e3')).toBeNull();
    expect(parseDecimalNumber(true)).toBeNull();
    expect(parseDecimalNumber({})).toBeNull();
    expect(parseDecimalNumber('')).toBeNull();
  });

  it('optBool đệm/mã số nguyên dạng khác là cờ thật', () => {
    expect(normalizeOptBool(' 01 ')).toBe(true);
    expect(normalizeOptBool('+1')).toBe(true);
    expect(normalizeOptBool('1.0')).toBe(true);
    expect(normalizeOptBool('-0')).toBe(false);
    expect(normalizeOptBool('00')).toBe(false);
    expect(normalizeOptBool(' TRUE ')).toBe(true);
    expect(normalizeOptBool('yes')).toBeNull();
    expect(normalizeOptBool(null)).toBeNull();
    expect(normalizeOptBool(undefined)).toBeUndefined();
  });

  it('total nhóm nghìn khoảng trắng/+12/12. đọc được, nhóm sai lùi min', () => {
    expect(safeCount('1 000', 5)).toBe(1000);
    expect(safeCount('1\u00a0000', 5)).toBe(1000);
    expect(safeCount('+12', 5)).toBe(12);
    expect(safeCount('12.', 5)).toBe(12);
    expect(safeCount('1 00', 5)).toBe(5);
    expect(safeCount('0x10', 5)).toBe(5);
    expect(safeCount('1e3', 5)).toBe(5);
  });

  it('parseDecimalIntParam chặn hex/khoa học/phân số, nhận +05/5.', () => {
    expect(parseDecimalIntParam('+05')).toBe(5);
    expect(parseDecimalIntParam('5.')).toBe(5);
    expect(parseDecimalIntParam('5.0')).toBe(5);
    expect(parseDecimalIntParam('0x10')).toBeNull();
    expect(parseDecimalIntParam('1e2')).toBeNull();
    expect(parseDecimalIntParam('2.5')).toBeNull();
  });

  it('normalizeTestId gộp khoảng trắng, trắng lùi fallback', () => {
    expect(normalizeTestId(' khoa  noi ', 'catalog')).toBe('khoa-noi');
    expect(normalizeTestId('   ', 'catalog')).toBe('catalog');
    expect(normalizeTestId(undefined, 'row')).toBe('row');
  });
});

describe('dot-1756 menu numeric fields + menuOptStr boolean/object', () => {
  it('px boolean/object không vỡ menu, px dạng khác đọc được', () => {
    const base = { id: 'a', name: 'Noi tru' };
    expect(normalizeMenuNode({ ...base, px: true }).px).toBeNull();
    expect(normalizeMenuNode({ ...base, px: { x: 1 } }).px).toBeNull();
    expect(normalizeMenuNode({ ...base, px: '+5' }).px).toBe(5);
    expect(normalizeMenuNode({ ...base, px: '.5' }).px).toBe(0.5);
    expect(normalizeMenuNode({ ...base, px: '5.' }).px).toBe(5);
    expect(normalizeMenuNode({ ...base, px: '0x10' }).px).toBeNull();
  });

  it('menuOptStr boolean/object thành null, số vẫn thành chuỗi', () => {
    const node = normalizeMenuNode({
      id: 'a',
      name: 'Noi tru',
      parentId: true,
      code: { x: 1 },
      zt: 1,
      urlAddress: ['/x'],
    });
    expect(node.parentId).toBeNull();
    expect(node.code).toBeNull();
    expect(node.zt).toBe('1');
    expect(node.urlAddress).toBeNull();
  });

  it('id/name object thành rỗng tường minh, thiếu vẫn throw', () => {
    expect(normalizeMenuNode({ id: { x: 1 }, name: ['Khoa'] }).id).toBe('');
    expect(() => normalizeMenuNode({ name: 'Khong co id' })).toThrow();
    expect(() => normalizeMenuNode({ id: 'x' })).toThrow();
  });
});

describe('dot-1756 schema optStr/optNum/optBool sai kiểu không vỡ danh sách', () => {
  it('catalog/users/base/ward/manage cùng helper', () => {
    // dot-2316: DepartSchema catalog strict theo spec .NET —
    // code object/mzzybz chuỗi/yjbz chuỗi fail-closed thay vì
    // nuốt thành null/ép kiểu như dot-1756.
    expect(
      DepartSchema.safeParse({ code: { x: 1 }, mzzybz: '+2', yjbz: ' 01 ' }).success,
    ).toBe(false);
    expect(SysUserRowSchema.parse({ account: ['a'], locked: '-0' }).locked).toBe(false);
    expect(SysUserRowSchema.parse({ account: ['a'] }).account).toBeNull();
    expect(NationSchema.parse({ mzId: '.5' }).mzId).toBe(0.5);
    expect(PatiAreaSchema.parse({ bqId: '5.' }).bqId).toBe(5);
    expect(PacsDeptSchema.parse({ yjbz: '+1' }).yjbz).toBe(true);
    expect(PacsDeptSchema.parse({ yjbz: {} }).yjbz).toBeNull();
  });

  it('SSO cờ admin dạng mã số là boolean thật', () => {
    const op = normalizeOperator({
      UserId: '1',
      UserCode: '000000',
      IsAdministrator: ' 01 ',
      IsRoot: '-0',
    });
    expect(op?.isAdministrator).toBe(true);
    expect(op?.isRoot).toBe(false);
  });
});

describe('dot-1756 Users text mảng + khóa dòng + dept name mảng', () => {
  it('ô mảng vô hướng nối như displayText, object vẫn —', () => {
    expect(userCellText(['Khoa', 'A'])).toBe('Khoa, A');
    expect(userCellText([true, NaN, ' x '])).toBe('x'); // dot-1900: boolean sai kiểu bị bỏ
    expect(userCellText({ x: 1 })).toBe('—');
    expect(userCellText(true)).toBe('—'); // dot-1900: không ô boolean thật qua text()
  });

  it('dept name mảng vào option, boolean lùi mã; khóa NaN lùi chỉ số', () => {
    const opts = deptOptionsFromRows([
      { departmentCode: 'A', departmentName: ['Khoa', 'A'] as never },
      { departmentCode: 'B', departmentName: true as never },
    ]);
    // Dropdown sắp theo tên hiển thị (vi): 'B' trước 'Khoa, A'.
    expect(opts).toEqual([
      { code: 'B', name: 'B' },
      { code: 'A', name: 'Khoa, A' },
    ]);
    expect(userRowKey({ account: NaN as never, id: null }, 7)).toBe('7');
  });
});

describe('dot-1756 DRG boolean/object', () => {
  it('Sex/ZdOrder boolean ở schema thành null, không vỡ parse', () => {
    expect(CenterPatientSchema.parse({ Sex: true }).Sex).toBeNull();
    expect(CenterPatientSchema.parse({ Sex: 1 }).Sex).toBe(1);
    expect(CenterDiagSchema.parse({ ZdOrder: true, Zddm: 'A' }).ZdOrder).toBeNull();
  });

  it('Zddm boolean/diag null bị bỏ, ZdOrder true/hex xuống cuối', () => {
    const patient = {
      Sex: '1',
      Age: '25 tuoi',
      DeptCode: 'KS01',
      Ryrq: '2024-10-16',
    } as never;
    const diags = [
      { Zddm: true, ZdOrder: 0 },
      null,
      { Zddm: 'B', ZdOrder: true },
      { Zddm: 'A', ZdOrder: '+1' },
      { Zddm: 'C', ZdOrder: '0x2' },
    ] as never[];
    const rec = buildDrgRecordFromData(
      '01000',
      patient,
      diags,
      new Date(2024, 9, 17),
    );
    expect(rec.zdList).toEqual(['A', 'B', 'C']);
  });

  it('Ryrq boolean/object -> null như thiếu, ngày chuẩn giữ', () => {
    expect(parseRyrqCalendarDate(true)).toBeNull();
    expect(parseRyrqCalendarDate({})).toBeNull();
    expect(parseRyrqCalendarDate('2024-10-16')).toEqual({
      year: 2024,
      month: 10,
      day: 16,
    });
    expect(calcInHospitalDays(true as never, new Date(2024, 9, 17))).toBeNull();
  });
});

describe('dot-1756 catalog testid/cache prune/form-key-label/BFF (khóa tĩnh)', () => {
  it('CatalogClient testid chuẩn hoá + select theo khóa dòng + cột trùng key', () => {
    const code = src('components/CatalogClient.tsx');
    expect(code).toContain("normalizeTestId(testId, 'catalog')");
    expect(code).toContain('pageKeys[r.index]'); // dot-1795 verify dot-1767 §4: khóa duy nhất theo vị trí, indexOf trùng tham chiếu đã bỏ
    expect(code).toContain('key: `${c.key}-${ci}`');
    expect(code).not.toContain('${testId}-');
  });

  it('cache prune khi vào ở user/service/full-list', () => {
    const token = src('lib/user-token.ts');
    expect(token).toContain('dot-1756: dọn token hết hạn ngay khi vào');
    expect(token).toContain('dot-1756: prune khi vào như cache user');
    expect(src('lib/manage-api.ts')).toContain(
      'dot-1756: prune full-list hết TTL khi vào',
    );
  });

  it('form field/option key theo chỉ số, input có name + aria-label', () => {
    for (const rel of [
      'components/CisWorkspace.tsx',
      'components/CisWriteForm.tsx',
      'components/BlockedActionForm.tsx',
    ]) {
      expect(src(rel), rel).toContain('key={`${f.name}-${fi}`}');
    }
    expect(src('components/CisWorkspace.tsx')).toContain('name={f.name}');
    expect(src('components/CisWriteForm.tsx')).toContain('aria-label={f.label}');
    expect(src('components/CisWorkspace.tsx')).toContain(
      'key={`${o.value}-${oi}`}',
    );
  });

  it('BFF không còn z.coerce.number (hex/khoa học thành trang giả)', () => {
    const apiDir = join(process.cwd(), 'src/app/api');
    const walk = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
        e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
      );
    for (const f of walk(apiDir).filter((x) => x.endsWith('route.ts'))) {
      expect(readFileSync(f, 'utf8'), f).not.toContain('z.coerce.number');
    }
    expect(src('app/api/nguoi-dung/route.ts')).toContain(
      ".toLowerCase().pipe(z.enum(['asc', 'desc']))",
    );
  });
});
