import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { NationSchema } from '@/lib/base-catalog';
import { DepartSchema } from '@/lib/catalog';
import {
  InpatientBaseInfoSchema,
  TreatmentInfoSchema,
} from '@/lib/cis-api';
import { pickInvokeArgs } from '@/lib/cis-workspaces';
import { parsePaginationParam } from '@/lib/drug-usage-dict';
import { DrgGroupResultSchema } from '@/lib/manage-api';
import { formatFee, outpRegTotalFee } from '@/lib/outp-reg';
import { SysUserRowSchema } from '@/lib/users';
import { PatiAreaSchema } from '@/lib/ward-bed';

/**
 * dot-1767 CIS residual (stacked dot-1756 4e08f9f83):
 * - looseStr catalog/base/users/ward + nullableStr cis-api còn union
 *   string/number/boolean: field object/mảng ném vỡ cả danh sách.
 * - total baseapi/users Number(trim) nhận hex/khoa học, boolean vỡ.
 * - DRG result boolean/object/messages đơn vỡ parse.
 * - phí/page/invoke '+5'/'.5'/'5.' lùi thiếu/mặc định.
 * - cache app/CIS token hết hạn không prune khi vào; key trùng cột/
 *   khoa/nhóm; form thiếu name/aria-label.
 * Source-lock dot-1548/1597/1631/1690 giữ nguyên văn.
 */
const src = (rel: string) =>
  readFileSync(join(process.cwd(), 'src', rel), 'utf8');

describe('dot-1767 looseStr/nullableStr object không vỡ danh sách', () => {
  it('catalog/base/users/ward: object/mảng thành null, vô hướng giữ nguyên', () => {
    // dot-2316: DepartSchema catalog strict theo spec .NET
    // (zt String NOT NULL, px Int32? nullable) — sai kiểu
    // fail-closed thay vì looseStr nuốt thành null/giữ vô hướng.
    expect(DepartSchema.safeParse({ zt: {}, px: [], zxks: { a: 1 } }).success).toBe(false);
    expect(DepartSchema.safeParse({ zt: 1 }).success).toBe(false);
    expect(DepartSchema.safeParse({ zt: true }).success).toBe(false);
    expect(DepartSchema.safeParse({ zt: NaN }).success).toBe(false);
    expect(NationSchema.parse({ zt: [] }).zt).toBeNull();
    expect(SysUserRowSchema.parse({ zt: {} }).zt).toBeNull();
    expect(PatiAreaSchema.parse({ zt: ['1'] }).zt).toBeNull();
    expect(PatiAreaSchema.parse({ zt: 1 }).zt).toBe(1);
  });

  it('cis-api E4/E5: object/mảng thành null, số thành chuỗi như cũ', () => {
    expect(TreatmentInfoSchema.parse({ xm: {}, mjzbz: [] }).xm).toBeNull();
    expect(TreatmentInfoSchema.parse({ mjzbz: 1 }).mjzbz).toBe('1');
    expect(InpatientBaseInfoSchema.parse({ zyh: {}, sex: true }).zyh).toBeNull();
    expect(InpatientBaseInfoSchema.parse({ sex: true }).sex).toBeNull();
  });
});

describe('dot-1767 total/DRG schema', () => {
  it('total qua safeCount, không Number(trim) hex/khoa học', () => {
    // dot-2208: baseapi getSysUserPage bỏ nốt safeCount total,
    // schema int chặt + sysUserPageResult fail-closed như users.ts.
    expect(src('lib/baseapi.ts')).toContain(
      'total: z.number().refine((v) => Number.isSafeInteger(v) && v >= 0),',
    );
    expect(src('lib/baseapi.ts')).not.toContain('safeCount(');
    // dot-2197/2255: users.ts bỏ safeCount total, schema int chặt
    // + SysUserPageDataSchema(offset,limit) fail-closed.
    expect(src('lib/users.ts')).toContain('SysUserPageDataSchema(offset, limit)');
    expect(src('lib/users.ts')).not.toContain('safeCount(');
    expect(src('lib/baseapi.ts')).not.toContain('Number(v.trim())');
    expect(src('lib/users.ts')).not.toContain('Number(v.trim())');
  });

  it('DRG boolean/object/null thành rỗng, messages đơn thành mảng', () => {
    const r = DrgGroupResultSchema.parse({
      Index: true,
      status: {},
      messages: 'lỗi đơn',
      mdc: null,
      adrg: ['A'],
      drg: 12,
    });
    expect(r).toMatchObject({
      Index: '',
      status: '',
      messages: ['lỗi đơn'],
      mdc: '',
      adrg: '',
      drg: '12',
    });
    expect(
      DrgGroupResultSchema.parse({
        Index: '1',
        status: 'ok',
        messages: ['a', true, {}, 2, ''],
        mdc: 'M',
        adrg: 'A',
        drg: 'D',
      }).messages,
    ).toEqual(['a', '2']);
    expect(
      DrgGroupResultSchema.parse({
        Index: '1',
        status: 'ok',
        messages: {},
        mdc: 'M',
        adrg: 'A',
        drg: 'D',
      }).messages,
    ).toEqual([]);
  });
});

describe('dot-1767 phí/page/invoke dạng thập phân khác', () => {
  it("phí '+5'/'.5'/'5.' đọc được, hex/khoa học/boolean là thiếu", () => {
    expect(formatFee('+5')).toBe('5');
    expect(formatFee('.5')).toBe('0,5');
    expect(formatFee('5.')).toBe('5');
    expect(formatFee('0x10')).toBe('—');
    expect(formatFee('1e2')).toBe('—');
    expect(
      outpRegTotalFee({ ghf: '+5', zlf: '.5', ckf: '5.', gbf: '0x10' }),
    ).toBe(10.5);
  });

  it("page '+2'/'2.' đọc được, hex/khoa học lùi fallback", () => {
    expect(parsePaginationParam('+2', 1)).toBe(2);
    expect(parsePaginationParam('2.', 1)).toBe(2);
    expect(parsePaginationParam('0x2', 1)).toBe(1);
    expect(parsePaginationParam('1e2', 1)).toBe(1);
    expect(parsePaginationParam('-3', 1)).toBe(1);
  });

  it("invoke rows/page '+20'/'2.0' đọc được, phân số/hex fallback", () => {
    expect(
      pickInvokeArgs('IReportDmnService', 'ReportList', {
        rows: '+20',
        page: '2.0',
      }),
    ).toEqual({ ok: true, args: { rows: 20, page: 2 } });
    expect(
      pickInvokeArgs('IReportDmnService', 'ReportList', {
        rows: '2.5',
        page: '0x2',
      }),
    ).toEqual({ ok: true, args: { rows: 20, page: 1 } });
  });
});

describe('dot-1767 cache/key/label khóa tĩnh', () => {
  it('cache app/CIS token prune hết hạn khi vào', () => {
    expect(src('lib/catalog.ts')).toContain(
      'if (cachedAppToken && cachedAppToken.expiresAtMs <= Date.now()) cachedAppToken = null;',
    );
    expect(src('lib/manage-api.ts')).toContain(
      'if (cachedAppToken && cachedAppToken.expiresAtMs <= Date.now()) cachedAppToken = null;',
    );
    expect(src('lib/cis-api.ts')).toContain(
      'if (cachedCisToken && cachedCisToken.expiresAtMs <= Date.now()) cachedCisToken = null;',
    );
  });

  it('key cột/khoa/nhóm/giới hạn theo chỉ số', () => {
    expect(src('components/CisWorkspace.tsx')).toContain('key={`${c}-${ci}`}');
    expect(src('app/nguoi-dung/UsersClient.tsx')).toContain(
      'key={`${d.code}-${di}`}',
    );
    expect(src('components/RealMenu.tsx')).toContain(
      'key={`${g.workspace}-${gi}`}',
    );
    expect(src('components/PatientRecord360Search.tsx')).toContain(
      'key={`${l}-${li}`}',
    );
    expect(src('components/RoundingList.tsx')).toContain(
      'key={`${item}-${ii}`}',
    );
  });

  it('form chính có name + aria-label', () => {
    expect(src('app/nguoi-dung/UsersClient.tsx')).toContain(
      'aria-label="Tìm kiếm theo tên nhân viên / mã tài khoản"',
    );
    expect(src('components/CatalogClient.tsx')).toContain(
      'aria-label={searchPlaceholder}',
    );
    expect(src('components/LoginForm.tsx')).toContain('name="username"');
    expect(src('components/LoginForm.tsx')).toContain('name="password"');
    expect(src('components/BlockedActionForm.tsx')).toContain(
      'aria-label={f.label}',
    );
    expect(src('components/CisWriteForm.tsx')).toContain('name="action"');
    expect(src('components/CisWriteForm.tsx')).toContain('name="confirm"');
    expect(src('components/WardBedClient.tsx')).toContain(
      'aria-label="Khu bệnh"',
    );
    expect(src('app/page.tsx')).toContain(
      'aria-label="Tìm kiếm cách dùng thuốc"',
    );
    // Verify dot-1756 §4: select testid theo vị trí dòng, khóa cột
    // select không trùng cột dữ liệu '__select'.
    expect(src('components/CatalogClient.tsx')).toContain(
      'catalogUniqueRowKeys(pageRows, rowKeyFields)',
    );
    expect(src('components/CatalogClient.tsx')).toContain(
      "key: '__select-action'",
    );
  });
});
