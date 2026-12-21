import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { EmrSysConfigSchema } from '@/lib/emr-api';
import { isSysConfigRows, parseSysConfigResp } from '@/lib/sys-config-payload';

/**
 * dot-2206 (partial-fix159): SysConfigList fail-closed.
 * Spec .NET: EMR.API DefaultController.SysConfigList data LUÔN
 * List<SysConfigEntity> từ ToList() (rỗng thật []); entity string
 * nullable + CreateTime DateTime + LastModifyTime DateTime? + px int?.
 * BFF GET /api/cau-hinh luôn {ok:true,data,count:data.length}.
 * Trước đây BFF rows()/pagedRows lọc lặng dòng rác + client
 * `json.data ?? []` và catch setRows([]) nuốt payload lạ thành
 * "Tổng số dòng: 0 / không có dòng nào khớp" giả.
 */
const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');
const MALFORMED = 'Dữ liệu cấu hình hệ thống trả về không đúng định dạng';
const ROW = {
  Id: '1', OrganizeId: 'org', Code: 'EMR_X', Name: 'Cấu hình X',
  Value: 'true', Memo: null, CreateTime: '2026-01-01T00:00:00',
  CreatorCode: '000000', LastModifyTime: null, LastModifierCode: null,
  zt: '1', px: 3,
};

describe('dot-2206 parseSysConfigResp', () => {
  it('rỗng thật [] + count 0 giữ nguyên', () => {
    expect(parseSysConfigResp({ ok: true, data: [], count: 0 }))
      .toEqual({ ok: true, rows: [] });
  });

  it('dòng entity thật, nullable/thiếu/camelCase giữ hợp lệ', () => {
    expect(parseSysConfigResp({ ok: true, data: [ROW], count: 1 }))
      .toEqual({ ok: true, rows: [ROW] });
    // camelCase + trường nullable thiếu + px null + trường phụ legacy.
    const camel = {
      code: 'A', name: 'a', value: '1', memo: 'm',
      createTime: '2026-01-01T00:00:00', lastModifyTime: '2026-01-02T00:00:00',
      zt: '1', px: null, legacyExtra: { x: 1 },
    };
    expect(parseSysConfigResp({ ok: true, data: [camel, {}], count: 2 }).ok).toBe(true);
  });

  it('payload lạ -> lỗi tường minh, không thành 0 dòng giả', () => {
    const bad: unknown[] = [
      null, 'x', 1, [], {},
      { ok: true },
      { ok: true, data: null, count: 0 },
      { ok: true, data: {}, count: 0 },
      { ok: true, data: 'EMR_X', count: 1 },
      { ok: true, data: [null], count: 1 },
      { ok: true, data: ['EMR_X'], count: 1 },
      { ok: true, data: [[ROW]], count: 1 },
      // Trường entity sai kiểu (string/DateTime/int? theo SysConfigEntity).
      { ok: true, data: [{ ...ROW, Value: true }], count: 1 },
      { ok: true, data: [{ ...ROW, Code: 42 }], count: 1 },
      { ok: true, data: [{ ...ROW, Name: { x: 1 } }], count: 1 },
      { ok: true, data: [{ ...ROW, CreateTime: null }], count: 1 },
      { ok: true, data: [{ ...ROW, LastModifyTime: 123 }], count: 1 },
      { ok: true, data: [{ ...ROW, px: 1.5 }], count: 1 },
      { ok: true, data: [{ ...ROW, px: '3' }], count: 1 },
      { ok: true, data: [{ ...ROW, zt: 1 }], count: 1 },
      // count route luôn gửi = data.length: thiếu/lệch/sai kiểu = lạ.
      { ok: true, data: [] },
      { ok: true, data: [ROW], count: 0 },
      { ok: true, data: [], count: 1 },
      { ok: true, data: [], count: '0' },
      { ok: true, data: [], count: -0.5 },
      { ok: 'true', data: [], count: 0 },
    ];
    for (const json of bad) {
      expect(parseSysConfigResp(json), JSON.stringify(json))
        .toEqual({ ok: false, error: MALFORMED });
    }
  });

  it('ok:false giữ lỗi BFF, thiếu error -> không rõ', () => {
    expect(parseSysConfigResp({ ok: false, error: ' Phiên hết hạn ' }))
      .toEqual({ ok: false, error: 'Phiên hết hạn' });
    expect(parseSysConfigResp({ ok: false })).toEqual({ ok: false, error: 'không rõ' });
    expect(parseSysConfigResp({ ok: false, error: 502 }))
      .toEqual({ ok: false, error: 'không rõ' });
  });

  it('isSysConfigRows + schema BFF dùng chung, không lọc lặng dòng rác', () => {
    expect(isSysConfigRows([])).toBe(true);
    expect(isSysConfigRows([ROW])).toBe(true);
    expect(isSysConfigRows(null)).toBe(false);
    expect(isSysConfigRows([ROW, null])).toBe(false);
    expect(EmrSysConfigSchema.parse([])).toEqual([]);
    expect(EmrSysConfigSchema.parse([ROW])).toEqual([ROW]);
    // rows()/pagedRows cũ lọc [ROW,null] thành [ROW]; schema mới fail.
    expect(EmrSysConfigSchema.safeParse([ROW, null]).success).toBe(false);
    expect(EmrSysConfigSchema.safeParse(null).success).toBe(false);
    expect(EmrSysConfigSchema.safeParse({}).success).toBe(false);
  });

  it('BFF schema riêng + client không còn ?? [] / rỗng giả khi lỗi', () => {
    const api = read('src/lib/emr-api.ts');
    expect(api).toContain('EmrSysConfigSchema = z.custom<SysConfigRow[]>(isSysConfigRows');
    expect(api).toContain(
      "callEmr('/api/Default/SysConfigList', { keyword }, ctx, EmrSysConfigSchema)",
    );
    expect(api).not.toContain("rows('/api/Default/SysConfigList'");
    const client = read('src/components/SysConfigClient.tsx');
    expect(client).toContain('parseSysConfigResp(json)');
    expect(client).not.toContain('json.data ?? []');
    expect(client).not.toContain('setRows([])');
    expect(client).toContain('setRows(null)');
    // Guard ok chặt dot-2138 giữ nguyên cả load lẫn POST.
    expect(client.match(/json\?\.ok !== true/g)).toHaveLength(2);
  });
});
