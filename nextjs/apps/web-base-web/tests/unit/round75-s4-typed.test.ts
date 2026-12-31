import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import {
  SysModuleRowSchema,
  resolveMustChangePasswordFlagWith,
} from '@/lib/baseapi';
import { BaseAckSchema, baseAckError, parseBaseEnvelope } from '@/lib/base-api';
import { ChargeCategorySchema } from '@/lib/manage-api';
import { NationSchema, catalogOk, filterByOrg } from '@/lib/catalog';

/**
 * Vòng 75 S4 web-base-web — biến thể khóa điều khiển còn bị
 * bỏ qua sau vòng 74:
 * - Quét response bốn client miễn trừ trùng chỉ khác
 *   hoa-thường (userId/UserId operator thật) mà không xét giá
 *   trị, nên {message:'', Message:'Trùng mã'} qua BaseAckSchema
 *   thành ack thành công giả, {organizeId:org1, OrganizeId:org2}
 *   và {total:1, Total:999} mơ hồ vẫn tới trình duyệt.
 * - parseBaseEnvelope nhận diện khóa envelope bằng hạ thường
 *   exact nên khóa lỗi ngụy trang (cоde=40004 với о Cyrillic
 *   cạnh code=10000, http_status=500 cạnh busData thành công,
 *   bus_data lỗi cạnh code thành công) bị bỏ qua lặng, nhận
 *   thành công giả.
 * - catalogOk chỉ lọc khóa dự trữ exact nên extra
 *   Total/OK/Data/Source/tоtal đi kèm tổng/ok thật thành
 *   response mơ hồ hai tổng.
 * - filterByOrg chỉ đọc organizeId/topOrganizeId exact không
 *   trim nên dòng OrganizeId của cơ sở khác bị giữ (không đủ
 *   thông tin), dòng organize_id đệm trắng của đúng cơ sở bị
 *   lọc thành rỗng giả, hai biến thể cùng trường lệch nhau
 *   không bị chốt.
 * - resolveMustChangePasswordFlagWith chỉ gom khóa hạ thường
 *   exact nên cờ must_change_password=true bị bỏ qua, phiên
 *   không bị hạn chế dù DB bật cờ.
 * Nay trùng hoa-thường chỉ qua khi giá trị bằng nhau thật,
 * khóa envelope/dự trữ/org/cờ nhận diện theo chuẩn hóa vòng
 * 74, biến thể cùng trường lệch giá trị fail-closed.
 * []/0/null thật, userId/UserId cùng giá trị, busData thành
 * công, org rỗng và ack message rỗng giữ nguyên.
 */

const nationRow = {
  mzId: 0,
  mzCode: 'BOY',
  mzmc: null,
  py: null,
  zt: null,
  createTime: '2026-01-01 00:00:00',
  creatorCode: null,
  lastModifyTime: null,
  lastModifierCode: null,
};

describe('vòng 75 S4 trùng hoa-thường lệch giá trị fail-closed', () => {
  it('bốn client chốt message/Message, total/Total, null/0 lệch nhau', () => {
    const differing: Array<Record<string, unknown>> = [
      { message: '', Message: 'Trùng mã' },
      { total: 1, Total: 999 },
      { keep: null, Keep: 0 },
      { nested: { a: 0 }, Nested: { a: 1 } },
      { list: [] as unknown[], List: [0] },
    ];
    for (const dupe of differing) {
      expect(
        SysModuleRowSchema.safeParse({ id: '1', name: 'Menu', zt: '1', ...dupe })
          .success,
        JSON.stringify(Object.keys(dupe)),
      ).toBe(false);
      expect(ChargeCategorySchema.safeParse({ ...dupe }).success).toBe(false);
      expect(NationSchema.safeParse({ ...nationRow, ...dupe }).success).toBe(
        false,
      );
      expect(() =>
        parseBaseEnvelope(
          { code: 10000, data: { ...dupe } },
          z.object({}).passthrough(),
        ),
      ).toThrow();
    }
    // Ack ReportManagement: message rỗng che Message lỗi là
    // thành công giả, phải fail ngay tại schema.
    expect(
      BaseAckSchema.safeParse({ message: '', Message: 'Trùng mã' }).success,
    ).toBe(false);
  });

  it('trùng hoa-thường cùng giá trị và []/0/null thật giữ nguyên', () => {
    const same = {
      userId: '1',
      UserId: '1',
      keep: 0,
      Keep: 0,
      none: null,
      None: null,
      empty: [] as unknown[],
      Empty: [] as unknown[],
      nested: { a: 0 },
      Nested: { a: 0 },
    };
    expect(ChargeCategorySchema.safeParse({ ...same }).success).toBe(true);
    expect(
      SysModuleRowSchema.safeParse({ id: '1', name: 'Menu', zt: '1', ...same })
        .success,
    ).toBe(true);
    expect(NationSchema.safeParse({ ...nationRow, ...same }).success).toBe(true);
    expect(BaseAckSchema.safeParse({ message: '' }).success).toBe(true);
  });
});

describe('vòng 75 S4 khóa envelope ngụy trang không che lỗi', () => {
  const rowsSchema = z.array(z.unknown());

  it('cоde/http_status/bus_data lỗi cạnh thành công đều ném', () => {
    expect(() =>
      parseBaseEnvelope(
        { code: 10000, 'c\u043ede': 40004, data: [] },
        rowsSchema,
      ),
    ).toThrow();
    expect(() =>
      parseBaseEnvelope(
        { http_status: 500, busData: { code: 10000, data: [] } },
        rowsSchema,
      ),
    ).toThrow();
    expect(() =>
      parseBaseEnvelope(
        { bus_data: { code: 40004, data: null }, code: 10000, data: [] },
        rowsSchema,
      ),
    ).toThrow();
    expect(() =>
      parseBaseEnvelope(
        { code: 10000, data: [], Data: [{ id: 1 }] },
        rowsSchema,
      ),
    ).toThrow();
  });

  it('busData thành công [] và lỗi nghiệp vụ thật giữ nguyên', () => {
    expect(
      parseBaseEnvelope({ busData: { code: 10000, data: [] } }, rowsSchema),
    ).toEqual([]);
    expect(parseBaseEnvelope({ code: 10000, data: [0, null] }, rowsSchema)).toEqual([
      0,
      null,
    ]);
    expect(() =>
      parseBaseEnvelope(
        { code: 40004, sub_msg: 'Lỗi nghiệp vụ thật', data: null },
        rowsSchema,
      ),
    ).toThrow('Lỗi nghiệp vụ thật');
  });
});

describe('vòng 75 S4 catalogOk/filterByOrg biến thể khóa dự trữ/org', () => {
  it('extra Total/OK/Data/Source/tоtal bị cắt, tổng thật giữ', async () => {
    const res = catalogOk([{ id: 1 }], 'GetsysNationList', {
      Total: 999,
      OK: false,
      Data: [{ id: 2 }],
      Source: { endpoint: 'gia' },
      't\u043etal': 888,
      note: 'giu',
    });
    const body = (await res.json()) as Record<string, unknown>;
    expect(body.ok).toBe(true);
    expect(body.total).toBe(1);
    expect(body.data).toEqual([{ id: 1 }]);
    expect(body.note).toBe('giu');
    expect('Total' in body).toBe(false);
    expect('OK' in body).toBe(false);
    expect('Data' in body).toBe(false);
    expect('Source' in body).toBe(false);
    const empty = (await catalogOk([], 'X').json()) as Record<string, unknown>;
    expect(empty.total).toBe(0);
    expect(empty.data).toEqual([]);
  });

  it('filterByOrg đọc biến thể/đệm trắng, lệch biến thể cùng trường ném', () => {
    const rows = [
      { OrganizeId: 'org2' },
      { organize_id: ' org1 ' },
      { top_organize_id: 'ORG1' },
      {},
    ];
    expect(filterByOrg(rows, ' org1 ')).toEqual([rows[1], rows[2], rows[3]]);
    expect(filterByOrg(rows, '   ')).toEqual(rows);
    expect(filterByOrg([], 'org1')).toEqual([]);
    expect(() =>
      filterByOrg([{ organizeId: 'org1', OrganizeId: 'org2' }], 'org1'),
    ).toThrow(TypeError);
    expect(() =>
      filterByOrg([{ organizeId: 0 } as unknown as Record<string, unknown>], 'org1'),
    ).toThrow(TypeError);
  });
});

describe('vòng 75 S4 cờ must-change và ack message biến thể', () => {
  it('must_change_password/user_id biến thể được gom, lệch nhau undefined', async () => {
    const operator = { userId: 'u1' };
    await expect(
      resolveMustChangePasswordFlagWith(operator, async () => ({
        user_id: 'u1',
        must_change_password: true,
      })),
    ).resolves.toBe(true);
    await expect(
      resolveMustChangePasswordFlagWith(operator, async () => ({
        userId: 'u1',
        mustChangePassword: false,
        must_change_password: true,
      })),
    ).resolves.toBeUndefined();
    await expect(
      resolveMustChangePasswordFlagWith(operator, async () => ({
        userId: 'u1',
        MustChangePassword: 0,
      })),
    ).resolves.toBe(false);
  });

  it('baseAckError không để message rỗng che Message lỗi', () => {
    expect(
      baseAckError('ReportManagement_SubmitForm', {
        result: { message: '', Message: 'Trùng mã' },
      }),
    ).toBe('Trùng mã');
    expect(
      baseAckError('ReportManagement_SubmitForm', { result: { message: '' } }),
    ).toBeNull();
    expect(baseAckError('ReportManagement_SubmitForm', { result: null })).not.toBeNull();
  });
});
