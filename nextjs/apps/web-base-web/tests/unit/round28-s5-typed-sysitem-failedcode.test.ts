import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ApiError } from '@his-next/api-client';
import {
  FailedCodeMessageRowsSchema,
  FailedCodeMessageSchema,
  SysItemRowsSchema,
  SysItemSchema,
  catalogError,
} from '@/lib/catalog';

/**
 * Vòng 28 S5 — typed guards fail-closed cho hai họ catalog còn
 * lỏng cuối cùng (catalog.ts SysItemSchema + FailedCodeMessageSchema),
 * sau vòng 18–27 đã siết các họ còn lại.
 *
 * Spec gốc đối chiếu trực tiếp:
 * - SystemController.cs:99-106 GetItemDetailsList chặn OrganizeId
 *   trắng (FAIL), còn lại SUCCESS vô điều kiện
 *   List<SysItemExtendVO>; SysConfigDmnService.GetItemDetailsList
 *   (cs:256-274) lọc Sys_Items zt == "1", Type = Code của
 *   SysItemsEntity (Code [Required], Nullable:False), Items dựng
 *   bằng ToList() từ Sys_ItemsDetail lọc zt == "1" &&
 *   OrganizeId thuộc {"*", orgId} — Items luôn là mảng (rỗng là
 *   []), không bao giờ null/thiếu dù VO khai List<...>?; mục con
 *   {Name, Code, zt} với zt luôn "1" do lọc (SQL Server bỏ qua
 *   khoảng trắng cuối nên '1 ' vẫn thật). VO SysItemDetailVO
 *   Name/Code string? nên null thật giữ nguyên, chỉ chặn thiếu
 *   field/sai kiểu; mã type/code chữ Infinity/NaN chặn như vòng
 *   trước, tên Infinity giữ nguyên văn. Trùng type KHÔNG chặn:
 *   service nhóm theo từng dòng Sys_Items (PK là Id, Code không
 *   chứng minh duy nhất); trùng code mục con cũng không chặn
 *   (mục dùng chung "*" + mục riêng org có thể trùng mã).
 * - OrgServiceController.cs:171-178 GetSysFailedCodeMessageMapList
 *   chặn OrganizeId trắng (FAIL), còn lại SUCCESS vô điều kiện
 *   List<SysFailedCodeMessageMappEntity> (bảng trống là [] thật);
 *   SysFailedCodeMessageMappDmnService.GetList FindAllWithAttr
 *   toàn bộ bảng, KHÔNG lọc zt/OrganizeId nên organizeId không
 *   chứng minh bằng org gọi. Entity 7 field: Id [Key]/
 *   OrganizeId/TopOrganizeId/code/msg string, px int?,
 *   CreateTime DateTime?; Newtonsoft serialize mọi property kể
 *   cả null nên thiếu field là lệch hợp đồng. Nullability cột
 *   chuỗi chưa chứng minh nên giữ null thật, chỉ chặn thiếu
 *   field/sai kiểu (tiền lệ vòng 21/23/24/25/26/27); mã danh
 *   tính id/organizeId/topOrganizeId/code chữ Infinity/NaN
 *   chặn, msg Infinity giữ nguyên văn. Trùng id (PK) ở tầng
 *   mảng và mảng thưa có lỗ là payload lệch spec.
 *
 * Trước sửa SysItem type chỉ z.string() (trắng/Infinity qua),
 * items nullable/optional, mục con qua optStr (số/bool ép thành
 * chuỗi, zt '0'/null qua); FailedCodeMessage mọi field qua
 * optStr/optNum (dòng {}/thiếu danh tính/sai kiểu thành null
 * lặng, px số thập phân/chuỗi qua). Nay fail-closed: ApiClient
 * ném BAD_SCHEMA -> route catalogError 502 tiếng Việt có dấu.
 */

const sysItemReal = {
  type: 'OrganizeType',
  items: [
    { name: 'Bệnh viện', code: '1', zt: '1' },
    { name: 'Phòng khám', code: '2', zt: '1' },
  ],
};

const failedReal = {
  id: 'fixture-id',
  organizeId: 'fixture-org',
  topOrganizeId: 'fixture-top-org',
  code: 'E001',
  msg: 'Thông báo lỗi mẫu',
  px: 1,
  createTime: '2026-12-20T00:00:00',
};

describe('vòng 28 S5 — SysItemSchema giữ dữ liệu thật', () => {
  it('dòng thật qua nguyên vẹn; nhóm rỗng [] thật; [] tầng mảng qua', () => {
    expect(SysItemSchema.parse(sysItemReal)).toEqual(sysItemReal);
    expect(SysItemSchema.parse({ type: 'XT_YP_TSSX', items: [] }).items).toEqual([]);
    expect(SysItemRowsSchema.parse([sysItemReal])).toEqual([sysItemReal]);
    expect(SysItemRowsSchema.parse([])).toEqual([]);
  });

  it('null thật ở name/code mục con giữ nguyên; zt "1 " (khoảng trắng cuối SQL) là thật', () => {
    const row = { type: 'X', items: [{ name: null, code: null, zt: '1 ' }] };
    expect(SysItemSchema.parse(row)).toEqual(row);
  });

  it('tên Infinity/NaN giữ nguyên văn; field lạ vendor thêm passthrough cả hai cấp', () => {
    const row = {
      type: 'X',
      items: [{ name: 'Infinity', code: 'A', zt: '1', cotLa: 1 }],
      cotLaDong: 'y',
    };
    const parsed = SysItemSchema.parse(row);
    expect(parsed.items[0]?.name).toBe('Infinity');
    expect((parsed as Record<string, unknown>)['cotLaDong']).toBe('y');
    expect((parsed.items[0] as Record<string, unknown>)['cotLa']).toBe(1);
  });

  it('trùng type / trùng code mục con không chặn (không chứng minh duy nhất theo spec)', () => {
    expect(SysItemRowsSchema.parse([sysItemReal, sysItemReal])).toHaveLength(2);
    const dupChild = {
      type: 'X',
      items: [
        { name: 'Chung', code: '1', zt: '1' },
        { name: 'Riêng cơ sở', code: '1', zt: '1' },
      ],
    };
    expect(SysItemSchema.parse(dupChild).items).toHaveLength(2);
  });
});

describe('vòng 28 S5 — SysItem payload lệch spec fail-closed', () => {
  it('dòng {} / thiếu type / thiếu items đều bị chặn (Items luôn ToList, không null/thiếu)', () => {
    expect(SysItemSchema.safeParse({}).success).toBe(false);
    expect(SysItemSchema.safeParse({ items: [] }).success).toBe(false);
    expect(SysItemSchema.safeParse({ type: 'X' }).success).toBe(false);
    expect(SysItemSchema.safeParse({ type: 'X', items: null }).success).toBe(false);
    expect(SysItemSchema.safeParse({ type: 'X', items: { key: 'value' } }).success).toBe(false);
  });

  it('type trắng/null/sai kiểu/Infinity/NaN bị chặn (Type = Code [Required] của Sys_Items)', () => {
    for (const bad of ['', '   ', null, 1, true, {}, [], Infinity, NaN, 'Infinity', ' NaN ']) {
      expect(SysItemSchema.safeParse({ type: bad, items: [] }).success).toBe(false);
    }
  });

  it('mục con thiếu field / zt lệch lọc zt="1" / sai kiểu bị chặn, không ép chuỗi/null lặng', () => {
    expect(SysItemSchema.safeParse({ type: 'X', items: [{}] }).success).toBe(false);
    expect(SysItemSchema.safeParse({ type: 'X', items: [{ name: 'A', code: '1' }] }).success).toBe(false);
    for (const badZt of [null, '0', '', '01', 1, true, {}, []]) {
      expect(
        SysItemSchema.safeParse({ type: 'X', items: [{ name: 'A', code: '1', zt: badZt }] }).success,
      ).toBe(false);
    }
    for (const bad of [1, 0, true, false, {}, [], Infinity, NaN]) {
      expect(
        SysItemSchema.safeParse({ type: 'X', items: [{ name: bad, code: '1', zt: '1' }] }).success,
      ).toBe(false);
      expect(
        SysItemSchema.safeParse({ type: 'X', items: [{ name: 'A', code: bad, zt: '1' }] }).success,
      ).toBe(false);
    }
    expect(
      SysItemSchema.safeParse({ type: 'X', items: [{ name: 'A', code: 'Infinity', zt: '1' }] }).success,
    ).toBe(false);
  });

  it('mảng thưa có lỗ (ngoài + items lồng) và dòng rác bị chặn ở tầng mảng', () => {
    const sparse: unknown[] = [sysItemReal];
    sparse.length = 2;
    expect(SysItemRowsSchema.safeParse(sparse).success).toBe(false);
    const sparseItems: unknown[] = [{ name: 'A', code: '1', zt: '1' }];
    sparseItems.length = 2;
    expect(SysItemSchema.safeParse({ type: 'X', items: sparseItems }).success).toBe(false);
    expect(SysItemRowsSchema.safeParse([sysItemReal, null]).success).toBe(false);
    expect(SysItemRowsSchema.safeParse(null).success).toBe(false);
    expect(SysItemRowsSchema.safeParse(undefined).success).toBe(false);
  });
});

describe('vòng 28 S5 — FailedCodeMessageSchema giữ dữ liệu thật', () => {
  it('dòng đúng shape entity qua nguyên vẹn; [] thật (bảng trống) qua tầng mảng', () => {
    expect(FailedCodeMessageSchema.parse(failedReal)).toEqual(failedReal);
    expect(FailedCodeMessageRowsSchema.parse([])).toEqual([]);
    expect(FailedCodeMessageRowsSchema.parse([failedReal])).toEqual([failedReal]);
  });

  it('null thật mọi field giữ nguyên (px int?, CreateTime DateTime?, cột chuỗi chưa chứng minh)', () => {
    const row = {
      id: null,
      organizeId: null,
      topOrganizeId: null,
      code: null,
      msg: null,
      px: null,
      createTime: null,
    };
    expect(FailedCodeMessageSchema.parse(row)).toEqual(row);
    // Trùng id null không xét danh tính (không bịa khóa).
    expect(FailedCodeMessageRowsSchema.parse([row, row])).toHaveLength(2);
  });

  it('msg Infinity giữ nguyên văn; field lạ vendor thêm passthrough', () => {
    const parsed = FailedCodeMessageSchema.parse({ ...failedReal, msg: 'Infinity', cotLa: 'x' });
    expect(parsed.msg).toBe('Infinity');
    expect((parsed as Record<string, unknown>)['cotLa']).toBe('x');
  });
});

describe('vòng 28 S5 — FailedCodeMessage payload lệch spec fail-closed', () => {
  it('dòng {} / thiếu bất kỳ field nào đều bị chặn', () => {
    expect(FailedCodeMessageSchema.safeParse({}).success).toBe(false);
    for (const key of Object.keys(failedReal)) {
      const row: Record<string, unknown> = { ...failedReal };
      delete row[key];
      expect(FailedCodeMessageSchema.safeParse(row).success, `thiếu ${key}`).toBe(false);
    }
  });

  it('chuỗi sai kiểu bị chặn; mã danh tính Infinity/NaN bị chặn', () => {
    for (const bad of [1, 0, true, false, {}, [], Infinity, NaN]) {
      expect(FailedCodeMessageSchema.safeParse({ ...failedReal, id: bad }).success).toBe(false);
      expect(FailedCodeMessageSchema.safeParse({ ...failedReal, code: bad }).success).toBe(false);
      expect(FailedCodeMessageSchema.safeParse({ ...failedReal, msg: bad }).success).toBe(false);
      expect(FailedCodeMessageSchema.safeParse({ ...failedReal, createTime: bad }).success).toBe(false);
    }
    for (const bad of ['Infinity', '-Infinity', ' NaN ', '+infinity']) {
      expect(FailedCodeMessageSchema.safeParse({ ...failedReal, id: bad }).success).toBe(false);
      expect(FailedCodeMessageSchema.safeParse({ ...failedReal, organizeId: bad }).success).toBe(false);
      expect(FailedCodeMessageSchema.safeParse({ ...failedReal, topOrganizeId: bad }).success).toBe(false);
      expect(FailedCodeMessageSchema.safeParse({ ...failedReal, code: bad }).success).toBe(false);
    }
  });

  it('px phải int32 nullable: thập phân/chuỗi/bool/vượt int32 bị chặn, không ép số/null lặng', () => {
    for (const bad of [1.5, '1', true, {}, [], Infinity, NaN, 2147483648, -2147483649]) {
      expect(FailedCodeMessageSchema.safeParse({ ...failedReal, px: bad }).success).toBe(false);
    }
    expect(FailedCodeMessageSchema.parse({ ...failedReal, px: 2147483647 }).px).toBe(2147483647);
    expect(FailedCodeMessageSchema.parse({ ...failedReal, px: -2147483648 }).px).toBe(-2147483648);
  });

  it('trùng id (PK, kể cả khác hoa/thường + khoảng trắng cuối SQL) / mảng thưa bị chặn', () => {
    expect(FailedCodeMessageRowsSchema.safeParse([failedReal, failedReal]).success).toBe(false);
    expect(
      FailedCodeMessageRowsSchema.safeParse([
        failedReal,
        { ...failedReal, id: 'FIXTURE-ID ', code: 'E002' },
      ]).success,
    ).toBe(false);
    const sparse: unknown[] = [failedReal];
    sparse.length = 2;
    expect(FailedCodeMessageRowsSchema.safeParse(sparse).success).toBe(false);
    expect(FailedCodeMessageRowsSchema.safeParse([failedReal, null]).success).toBe(false);
    expect(FailedCodeMessageRowsSchema.safeParse(null).success).toBe(false);
  });
});

describe('vòng 28 S5 — nối route + lỗi tiếng Việt có dấu', () => {
  it('route sys-items / ma-loi nối schema mảng (chốt thưa/trùng ở đường thật)', () => {
    const sysItems = readFileSync(
      join(process.cwd(), 'src/app/api/danh-muc/sys-items/route.ts'),
      'utf8',
    );
    expect(sysItems).toContain('SysItemRowsSchema');
    expect(sysItems).toContain('GetItemDetailsList');
    const maLoi = readFileSync(join(process.cwd(), 'src/app/api/danh-muc/ma-loi/route.ts'), 'utf8');
    expect(maLoi).toContain('FailedCodeMessageRowsSchema');
    expect(maLoi).toContain('GetSysFailedCodeMessageMapList');
  });

  it('lỗi BAD_SCHEMA hiện 502 tiếng Việt có dấu qua catalogError, không rỗng giả', async () => {
    const res = catalogError(
      new ApiError('Dữ liệu trả về không đúng định dạng', { code: 'BAD_SCHEMA', status: 502 }),
      'danh sách từ điển hệ thống',
    );
    expect(res.status).toBe(502);
    const body = (await res.json()) as { ok: boolean; error: string; kind: string };
    expect(body.ok).toBe(false);
    expect(body.error).toBe('Không tải được danh sách từ điển hệ thống');
    expect(body.kind).toBe('UPSTREAM');
  });
});
