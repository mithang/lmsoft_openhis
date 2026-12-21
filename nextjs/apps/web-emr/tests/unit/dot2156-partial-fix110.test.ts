import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { normalizeEmrRecordResp } from '@/lib/emr-record-payload';

/**
 * dot-2156 partial-fix110 (verify150): EmrRecordViews set trần
 * Array.isArray(res?.data) nuốt payload lạ thành rỗng/trắng giả
 * (PatientDetail báo không-tìm-thấy giả, trang bìa mảng/chuỗi trắng).
 * Spec: .NET MedicalBlController List<...> / MedicalHomeVO object;
 * BFF benh-an list data luôn mảng row, trang-bia object|null thật.
 * Nay normalizeEmrRecordResp fail-closed; []/null thật giữ nguyên.
 */
describe('dot-2156 EmrRecordViews payload fail-closed', () => {
  it('list: [] thật và mảng row thật giữ nguyên', () => {
    expect(normalizeEmrRecordResp({ ok: true, data: [], count: 0 }, 'list'))
      .toEqual({ ok: true, data: [], count: 0 });
    const rows = [{ Zyh: '01000' }, { Zyh: '01001' }];
    expect(normalizeEmrRecordResp({ ok: true, data: rows, count: 2, total: 5 }, 'list'))
      .toEqual({ ok: true, data: rows, count: 2, total: 5 });
  });

  it('list: data lạ (null/object/chuỗi/số/row rác) -> lỗi tường minh, không rỗng giả', () => {
    for (const data of [null, undefined, {}, { Zyh: '01000' }, '01000', 1, true, [null], ['x'], [[{ Zyh: '1' }]]]) {
      const r = normalizeEmrRecordResp({ ok: true, data }, 'list');
      expect(r.ok, JSON.stringify(data)).toBe(false);
      expect(r.error).toContain('không đúng định dạng');
    }
  });

  it('record trang bìa: null thật + object thật giữ nguyên, mảng/chuỗi/số/{} -> lỗi', () => {
    expect(normalizeEmrRecordResp({ ok: true, data: null, count: 0 }, 'record'))
      .toEqual({ ok: true, data: null, count: 0 });
    expect(normalizeEmrRecordResp({ ok: true, data: { Zyh: '01000' }, count: 1 }, 'record'))
      .toEqual({ ok: true, data: { Zyh: '01000' }, count: 1 });
    for (const data of [[], [{ Zyh: '01000' }], 'x', 1, true, {}, undefined]) {
      const r = normalizeEmrRecordResp({ ok: true, data }, 'record');
      expect(r.ok, JSON.stringify(data)).toBe(false);
      expect(r.error).toContain('không đúng định dạng');
    }
  });

  it('envelope lạ / ok không phải boolean / count-total rác -> lỗi; ok:false giữ error gốc', () => {
    for (const json of [null, [], 'x', 1, { ok: 'true', data: [] }, { ok: 1, data: [] }, { data: [] }]) {
      expect(normalizeEmrRecordResp(json, 'list').ok).toBe(false);
    }
    for (const extra of [{ count: '2' }, { count: -1 }, { total: {} }, { total: NaN }]) {
      expect(normalizeEmrRecordResp({ ok: true, data: [], ...extra }, 'list').ok).toBe(false);
    }
    expect(normalizeEmrRecordResp({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, 'list'))
      .toEqual({ ok: false, error: 'Phiên đăng nhập không hợp lệ' });
    expect(normalizeEmrRecordResp({ ok: false }, 'record')).toEqual({ ok: false });
  });

  it('component nối normalize đúng kind: 5 list + 1 record, không cast trần Resp', () => {
    const src = readFileSync(join(process.cwd(), 'src/components/EmrRecordViews.tsx'), 'utf8');
    expect(src).toContain('setRes(normalizeEmrRecordResp(json, kind))');
    expect(src.match(/useBff\([^)]*'list'\)/g)).toHaveLength(5);
    expect(src.match(/useBff\([^)]*'record'\)/g)).toHaveLength(1);
    expect(src).not.toContain('as Resp');
  });
});
