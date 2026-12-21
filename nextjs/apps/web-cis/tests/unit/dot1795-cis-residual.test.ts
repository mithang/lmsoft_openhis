import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { catalogUniqueRowKeys } from '@/components/CatalogClient';
import { DrgGroupResultSchema } from '@/lib/manage-api';
import { outpRegTotalFee } from '@/lib/outp-reg';

/**
 * dot-1795 CIS residual (stacked dot-1792 c06feb3a5):
 * - Fix-forward BẮT BUỘC verify dot-1775 FAIL: outpRegTotalFee
 *   Pick<OutpReg> (ghf: number|null) làm typecheck đỏ ở test
 *   dot-126:94/dot1662:83/dot1767:111 (phí chuỗi/undefined) dù
 *   runtime đúng — nới kiểu tham số thành unknown từng field,
 *   không đổi runtime. Không merge/heavy trên 2b0a51621/c06feb3a5
 *   thiếu fix này.
 * - Verify dot-1767 §4 / dot-1792-verify §4: total/drgStr/
 *   drgMessages z.unknown() trần cho field thiếu hẳn qua parse
 *   thành 0/''/[] che lỗi contract; refine undefined để thiếu
 *   field ném tường minh, field có mặt sai kiểu vẫn chuẩn hoá cũ.
 * - Select testid CatalogClient indexOf trùng khi cùng tham chiếu
 *   2 lần / trùng mã khóa — khóa duy nhất theo trang.
 * Source-lock dot-1548/1597/1619/1631/1690 giữ nguyên văn.
 */
const src = (rel: string) =>
  readFileSync(join(process.cwd(), 'src', rel), 'utf8');

describe('dot-1795 fix-forward verify dot-1775: outpRegTotalFee unknown', () => {
  it('kiểu tham số unknown từng field, không còn Pick<OutpReg>', () => {
    const code = src('lib/outp-reg.ts');
    expect(code).toContain('ghf?: unknown;');
    expect(code).toContain('zlf?: unknown;');
    expect(code).toContain('ckf?: unknown;');
    expect(code).toContain('gbf?: unknown;');
    expect(code).not.toContain(
      "outpRegTotalFee(row: Pick<OutpReg, 'ghf' | 'zlf' | 'ckf' | 'gbf'>)",
    );
  });

  it('runtime giữ nguyên: chuỗi thập phân/thiếu/sai kiểu', () => {
    // 3 literal từng đỏ type (dot-126/1662/1767) nay hợp lệ cả type.
    expect(outpRegTotalFee({ ghf: 1.5, zlf: null, ckf: 2, gbf: undefined })).toBe(3.5);
    expect(outpRegTotalFee({ ghf: '100', zlf: 50, ckf: null, gbf: undefined })).toBe(150);
    expect(outpRegTotalFee({ ghf: '+5', zlf: '.5', ckf: '5.', gbf: '0x10' })).toBe(10.5);
    expect(outpRegTotalFee({})).toBe(0);
    expect(outpRegTotalFee({ ghf: true, zlf: {}, ckf: [], gbf: '1e2' })).toBe(0);
    expect(outpRegTotalFee({ ghf: 100, zlf: NaN, ckf: Infinity, gbf: null })).toBe(100);
  });
});

describe('dot-1795 total/DRG field thiếu hẳn ném tường minh', () => {
  it('total baseapi/users refine undefined trước safeCount', () => {
    // dot-2197/2255: users.ts total int chặt trong
    // SysUserPageDataSchema(offset,limit) (thiếu/sai kiểu ném như
    // refine undefined cũ, chặt hơn); dot-2208: baseapi
    // getSysUserPage cũng int chặt, hết safeCount residual.
    expect(src('lib/baseapi.ts')).toContain(
      'total: z.number().refine((v) => Number.isSafeInteger(v) && v >= 0),',
    );
    expect(src('lib/baseapi.ts')).not.toContain('safeCount(');
    expect(src('lib/users.ts')).toContain(
      'total: z\n        .number()\n        .refine((v) => Number.isSafeInteger(v) && v >= 0),',
    );
  });

  it('DRG thiếu bất kỳ field nào (trừ record) đều ném', () => {
    const full = {
      Index: '1',
      status: 'ok',
      messages: ['a'],
      mdc: 'M',
      adrg: 'A',
      drg: 'D',
    };
    expect(DrgGroupResultSchema.parse(full).status).toBe('ok');
    for (const key of Object.keys(full)) {
      const missing: Record<string, unknown> = { ...full };
      delete missing[key];
      expect(() => DrgGroupResultSchema.parse(missing), key).toThrow();
    }
    expect(() =>
      DrgGroupResultSchema.parse({ ...full, status: undefined }),
    ).toThrow();
  });

  it('DRG field có mặt sai kiểu vẫn rỗng như dot-1767, record thiếu vẫn null', () => {
    const r = DrgGroupResultSchema.parse({
      Index: true,
      status: null,
      messages: {},
      mdc: ['M'],
      adrg: 0,
      drg: '0000',
    });
    expect(r).toMatchObject({
      Index: '',
      status: '',
      messages: [],
      mdc: '',
      adrg: '0',
      drg: '0000',
      record: null,
    });
  });
});

describe('dot-1795 CatalogClient khóa dòng duy nhất theo trang', () => {
  it('cùng tham chiếu 2 lần / trùng mã / va hậu tố đều duy nhất', () => {
    const row = { code: 'KS01' };
    expect(catalogUniqueRowKeys([row, row], ['code'])).toEqual([
      'KS01-0',
      'KS01-1',
    ]);
    expect(
      catalogUniqueRowKeys(
        [{ code: 'KS01' }, { code: 'KS01' }, { code: 'KS01-0' }],
        ['code'],
      ),
    ).toEqual(['KS01-0', 'KS01-1', 'KS01-0-2']);
    expect(
      catalogUniqueRowKeys([{ code: 'KS01' }, { code: 'KS02' }, {}], ['code']),
    ).toEqual(['KS01', 'KS02', '2']);
  });

  it('render dùng khóa theo chỉ số bọc, không còn indexOf', () => {
    const code = src('components/CatalogClient.tsx');
    expect(code).not.toContain('pageRows.indexOf(r)');
    expect(code).toContain('catalogUniqueRowKeys(pageRows, rowKeyFields)');
    expect(code).toContain('pageKeys[r.index]');
    expect(code).toContain('rows={indexedRows}');
    expect(code).toContain('onSelectRow(r.row)');
  });
});
