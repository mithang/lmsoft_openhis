import { describe, expect, it } from 'vitest';
import { callSettParity } from '@/lib/sett-parity';

/**
 * dot-2071: catalogueValues String(v) — bằng chứng backend
 * ParityService.YbCatalogue + ParaData.Get (BookingModels.cs):
 * catalog chuỗi -> S() Trim + ToLowerInvariant, rỗng/thiếu ->
 * mặc định rybl21; catalog mảng/object/bool/số -> Get() trả JSON
 * nén ('["zdinfo"]'/'{"x":1}'/'true'/'123') -> switch default Fail
 * data=null; catalog NaN/Infinity -> JSON.stringify thành null ->
 * S() null -> backend chạy rybl21 THẬT. Trước đây BFF
 * String(Infinity)='infinity'/String(NaN)='nan' không khớp nhánh
 * strip nào nên payload rybl21 (prm_aac001/aac002/jyyzm/akc*)
 * lọt nguyên về browser. Nay catalog không phải chuỗi (kể cả
 * null/NaN/Infinity/mảng/object/bool/số) fail-closed strip rộng
 * nhất (denylist chung + key rybl21) như select*; catalog chuỗi
 * thật giữ nguyên semantics cũ (rybl21 hẹp, zdinfo rộng, lạ
 * không strip vì backend Fail data=null).
 */

function mockSettFetch(data: unknown) {
  const orig = globalThis.fetch;
  globalThis.fetch = (async () => ({
    ok: true,
    json: async () => ({ code: 10000, msg: '', data, sub_code: '', sub_msg: '' }),
  })) as unknown as typeof fetch;
  return () => {
    globalThis.fetch = orig;
  };
}

const ROW = {
  Id: 'ID1',
  CreatorCode: 'NV01',
  prm_ykc010: 'DK1',
  prm_akc190: 'AKC190',
  prm_aac001: 'AAC001-SECRET',
  prm_aac003: 'Nguyen Van A',
  prm_aac002: 'AAC002-SECRET',
  prm_akc021: 'AKC021',
  prm_akc023: 'AKC023',
  jylsh: 'GD1',
  jyyzm: 'JYYZM-SECRET',
  label: 'Chan doan',
};
const BROAD_STRIPPED = {
  prm_ykc010: 'DK1',
  prm_aac003: 'Nguyen Van A',
  jylsh: 'GD1',
  label: 'Chan doan',
};
const NARROW_STRIPPED = { Id: 'ID1', CreatorCode: 'NV01', ...BROAD_STRIPPED };

async function catalogue(params: Record<string, unknown>) {
  const restore = mockSettFetch({ rows: [{ ...ROW }] });
  try {
    const result = await callSettParity('org', '000000', 'HospiterRes_CatalogueData', params);
    return result.data;
  } finally {
    restore();
  }
}

describe('dot-2071 Sett catalogue không phải chuỗi fail-closed strip rộng', () => {
  it('NaN/Infinity (backend mặc định rybl21 thật) không lọt aac/jyyzm/akc', async () => {
    for (const params of [
      { catalog: Infinity },
      { catalog: -Infinity },
      { catalog: NaN },
      { Catalog: Infinity, catalog: 'rybl21' },
    ] as Record<string, unknown>[]) {
      expect(await catalogue(params), JSON.stringify(params)).toEqual({
        rows: [BROAD_STRIPPED],
      });
    }
  });

  it('mảng/object/bool/số/null strip rộng, không String(v) thành loại giả/hẹp', async () => {
    for (const params of [
      { catalog: ['zdinfo'] },
      { catalog: ['rybl21'] },
      { catalog: ['a', 'b'] },
      { catalog: { x: 1 } },
      { catalog: true },
      { catalog: 123 },
      { catalog: null },
    ] as Record<string, unknown>[]) {
      expect(await catalogue(params), JSON.stringify(params)).toEqual({
        rows: [BROAD_STRIPPED],
      });
    }
  });

  it('catalog chuỗi thật giữ semantics cũ: rybl21 hẹp, zdinfo rộng, lạ không lan', async () => {
    expect(await catalogue({ catalog: 'rybl21' })).toEqual({ rows: [NARROW_STRIPPED] });
    expect(await catalogue({})).toEqual({ rows: [NARROW_STRIPPED] });
    expect(await catalogue({ catalog: ' RYBL21 ' })).toEqual({ rows: [NARROW_STRIPPED] });
    expect(await catalogue({ catalog: 'zdinfo' })).toEqual({ rows: [BROAD_STRIPPED] });
    // Chuỗi lạ/chuỗi 'Infinity': backend switch default Fail data=null,
    // BFF không strip lan (giữ nguyên payload như dot-1408).
    expect(await catalogue({ catalog: 'xxx' })).toEqual({ rows: [ROW] });
    expect(await catalogue({ catalog: 'Infinity' })).toEqual({ rows: [ROW] });
  });
});
