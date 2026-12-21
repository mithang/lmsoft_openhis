import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { formatSegments } from '@/lib/emr-ui-helpers';
import { isSrlSclData, parseSrlSclResp } from '@/lib/srl-scl-payload';

/**
 * dot-2204 (partial-fix157): GetSrlScl fail-closed.
 * Spec .NET: EMR.API GetSrlScl data LUÔN {srl:IList<entity>,scl:IList<entity>}
 * (FindList->ToList, rỗng thật []); mc/ml/dw/tj/ysxz là string nullable.
 * Trước đây BFF EmrRowSchema.nullable() + client (data ?? {}) / nhánh ?? []
 * nuốt payload lạ thành "Đã nạp 0 đoạn" + xoá textarea, nhánh chuỗi crash.
 */
const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');
const MALFORMED = 'Dữ liệu lượng vào/ra trả về không đúng định dạng';

describe('dot-2204 parseSrlSclResp', () => {
  it('rỗng thật cả 2 nhánh và 1 nhánh rỗng giữ nguyên', () => {
    expect(parseSrlSclResp({ ok: true, data: { srl: [], scl: [] } }, 'srl'))
      .toEqual({ ok: true, rows: [] });
    expect(parseSrlSclResp({ ok: true, data: { srl: [], scl: [{ mc: 'Nước tiểu' }] } }, 'srl'))
      .toEqual({ ok: true, rows: [] });
  });

  it('lấy đúng nhánh kind, field nullable/thiếu giữ hợp lệ', () => {
    const data = {
      srl: [{ mc: 'Dịch truyền', ml: '500', dw: 'ml', tj: 'truyền tĩnh mạch', ysxz: null }],
      scl: [{ mc: 'Nước tiểu', ml: null, dw: 'ml', ysxz: 'vàng' }],
    };
    const srl = parseSrlSclResp({ ok: true, data }, 'srl');
    expect(srl.ok).toBe(true);
    if (srl.ok) expect(formatSegments(srl.rows)).toBe('Dịch truyền|500|ml|truyền tĩnh mạch');
    const scl = parseSrlSclResp({ ok: true, data }, 'scl');
    expect(scl.ok).toBe(true);
    if (scl.ok) expect(formatSegments(scl.rows)).toBe('Nước tiểu||ml|vàng');
    // Khóa hoa/thường khác + trường phụ entity (Id/CreateTime) vẫn qua.
    expect(parseSrlSclResp(
      { ok: true, data: { srl: [{ Id: 'x', Mc: 'A', ML: '1', Dw: 'ml', Tj: 'uống' }], scl: [] } },
      'srl',
    ).ok).toBe(true);
  });

  it('payload lạ -> lỗi tường minh, không thành 0 đoạn giả', () => {
    const bad: unknown[] = [
      null, 'x', 1, [], {},
      { ok: true },
      { ok: true, data: null },
      { ok: true, data: {} },
      { ok: true, data: [] },
      { ok: true, data: { srl: [] } },
      { ok: true, data: { scl: [] } },
      { ok: true, data: { srl: null, scl: [] } },
      { ok: true, data: { srl: 'abc', scl: [] } },
      { ok: true, data: { srl: [], scl: {} } },
      // Nhánh không chọn hỏng cũng fail: cả payload không đáng tin.
      { ok: true, data: { srl: [{ mc: 'A' }], scl: 'abc' } },
      { ok: true, data: { srl: [null], scl: [] } },
      { ok: true, data: { srl: ['A|1|ml|uống'], scl: [] } },
      { ok: true, data: { srl: [[{ mc: 'A' }]], scl: [] } },
      // Trường đoạn không phải string|null (entity string) -> lạ.
      { ok: true, data: { srl: [{ mc: 1 }], scl: [] } },
      { ok: true, data: { srl: [{ ml: true }], scl: [] } },
      { ok: true, data: { srl: [{ tj: { x: 1 } }], scl: [] } },
      { ok: true, data: { srl: [], scl: [{ ysxz: ['vàng'] }] } },
      { ok: 'true', data: { srl: [], scl: [] } },
    ];
    for (const json of bad) {
      expect(parseSrlSclResp(json, 'srl')).toEqual({ ok: false, error: MALFORMED });
    }
  });

  it('ok:false giữ lỗi BFF, thiếu error -> không rõ', () => {
    expect(parseSrlSclResp({ ok: false, error: ' Phiên hết hạn ' }, 'scl'))
      .toEqual({ ok: false, error: 'Phiên hết hạn' });
    expect(parseSrlSclResp({ ok: false }, 'scl')).toEqual({ ok: false, error: 'không rõ' });
    expect(parseSrlSclResp({ ok: false, error: 500 }, 'scl'))
      .toEqual({ ok: false, error: 'không rõ' });
  });

  it('isSrlSclData dùng chung cho schema BFF', () => {
    expect(isSrlSclData({ srl: [], scl: [] })).toBe(true);
    expect(isSrlSclData({ srl: [], scl: [], extra: 1 })).toBe(true);
    expect(isSrlSclData(null)).toBe(false);
    expect(isSrlSclData({ srl: [] })).toBe(false);
  });

  it('BFF schema riêng + panel không còn ?? [] / xoá text khi lỗi', () => {
    const api = read('src/lib/emr-api.ts');
    expect(api).toContain('EmrSrlSclSchema = z.custom<SrlSclData>(isSrlSclData');
    expect(api).toContain("callEmr('GetSrlScl', { zyh, rq, sj, bllx }, ctx, EmrSrlSclSchema)");
    expect(api).not.toContain("row('GetSrlScl'");
    const panel = read('src/components/EmrNursingViews145.tsx');
    expect(panel).toContain('parseSrlSclResp(j, kind)');
    expect(panel).not.toContain('j.data ?? {}');
    expect(panel).not.toContain('?? []');
    // setText chỉ trong nhánh parsed.ok.
    expect(panel.indexOf('if (parsed.ok)')).toBeLessThan(panel.indexOf('setText(formatSegments'));
  });
});
