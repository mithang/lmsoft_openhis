import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { callSettParity } from '@/lib/sett-parity';
import { settCatalogColumns } from '@/lib/sett-catalog-columns';

/**
 * dot-1408 (xếp chồng dot-1398): đóng residual dot-1398 — rybl21
 * (HospiterRes_CatalogueData) chỉ ẩn hiển thị prm_aac001/prm_aac002
 * (định danh cá nhân BHYT) + jyyzm (mã xác thực), payload BFF vẫn lọt.
 * Grep toàn web-sett: prm_aac001/prm_aac002 không consumer FE; jyyzm chỉ
 * consumer ở DealGuiAnNotConfirm_GetJyyzmByJylsh (giữ nguyên, dot-1378).
 * Strip hẹp đúng action + loại rybl21 (rỗng/thiếu = mặc định backend,
 * Trim + hạ thường, key catalog không phân biệt hoa/thường), đệ quy,
 * giữ prm_ykc010/prm_aac003/jylsh + field còn lại của SQL rybl21.
 * Loại catalog khác + action ghi/lookup không strip (không lan).
 * dot-1420: U+0085 (NEL) — .NET Trim coi là whitespace, JS trim() không;
 * catalog bọc NEL vẫn phải strip + cột hiển thị vẫn là rybl21, còn NEL
 * bọc loại khác/NEL giữa chuỗi thì không lan.
 * dot-1514: đóng residual akc* — prm_akc190 = số hiệu khám (zyh/mzh/jzbh,
 * gốc DischargeSettle/Index.cshtml:1231), prm_akc021/prm_akc023 chỉ có ở
 * GuianRybl21OutInfoEntity (VOs_PatientManage.cs:119-120) không
 * nhãn/consumer; cả ba không hiển thị, FE không gửi đi -> strip payload
 * catalogue + cấm fallback cột động, lookup/write giữ nguyên.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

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

const RYBL_ROW = {
  prm_ykc010: 'DK1',
  prm_akc190: 'AKC190',
  prm_aac001: 'AAC001-SECRET',
  prm_aac003: 'Nguyen Van A',
  prm_aac002: 'AAC002-SECRET',
  prm_akc021: 'AKC021',
  prm_akc023: 'AKC023',
  jylsh: 'GD1',
  jyyzm: 'JYYZM-SECRET',
};
const RYBL_STRIPPED = {
  prm_ykc010: 'DK1',
  prm_aac003: 'Nguyen Van A',
  jylsh: 'GD1',
};

describe('dot-1408 Sett rybl21 strip payload aac001/aac002/jyyzm', () => {
  it('rybl21: strip 3 key mọi case/nested, giữ cột hiện + field còn lại, không mutate gốc', async () => {
    const data = {
      rows: [
        RYBL_ROW,
        {
          PRM_YKC010: 'DK2', PRM_AAC001: 'AAC001-2', Prm_Aac002: 'AAC002-2',
          JYYZM: 'JYYZM-2', PRM_AKC190: 'AKC190-2', Prm_Akc021: 'AKC021-2',
          prm_AKC023: 'AKC023-2', prm_aac003: 'B', jylsh: 'GD2',
          nested: { jyyzm: 'JYYZM-3', prm_aac001: 'AAC001-3', prm_akc190: 'AKC190-3', keep: 1 },
        },
      ],
      records: 2,
    };
    const restore = mockSettFetch(data);
    try {
      const result = await callSettParity('org', '000000', 'HospiterRes_CatalogueData', {
        catalog: 'rybl21',
      });
      expect(result.data).toEqual({
        rows: [
          RYBL_STRIPPED,
          { PRM_YKC010: 'DK2', prm_aac003: 'B', jylsh: 'GD2', nested: { keep: 1 } },
        ],
        records: 2,
      });
      const payload = JSON.stringify(result.data);
      for (const leaked of ['AAC001', 'AAC002', 'JYYZM', 'AKC190', 'AKC021', 'AKC023']) {
        expect(payload).not.toContain(leaked);
      }
      // input gốc không bị mutate
      expect(data.rows[0].prm_aac001).toBe('AAC001-SECRET');
      expect(data.rows[0].jyyzm).toBe('JYYZM-SECRET');
      expect(data.rows[0].prm_akc190).toBe('AKC190');
    } finally {
      restore();
    }
  });

  it('chuẩn hóa catalog như backend: rỗng/thiếu/space/hoa/key hoa/NEL đều là rybl21', async () => {
    for (const params of [
      {},
      { catalog: '' },
      { catalog: '   ' },
      { catalog: ' RYBL21 ' },
      { Catalog: 'RyBl21' },
      { catalog: null },
      // dot-1420: NEL U+0085 hai đầu — backend Trim bỏ, JS trim() không
      { catalog: '\u0085rybl21\u0085' },
      { catalog: '\u0085' },
      { catalog: '\u0085 RYBL21 \u0085' },
    ] as Record<string, unknown>[]) {
      const restore = mockSettFetch({ rows: [RYBL_ROW] });
      try {
        const result = await callSettParity('org', '000000', 'HospiterRes_CatalogueData', params);
        expect(result.data, JSON.stringify(params)).toEqual({ rows: [RYBL_STRIPPED] });
      } finally {
        restore();
      }
    }
  });

  it('không lan: loại catalog khác giữ nguyên payload', async () => {
    // dot-1420: NEL bọc loại khác / NEL giữa chuỗi không thành rybl21.
    // dot-1432: zdinfo/dic_jx nay strip denylist + cấm phụ (test riêng
    // dot1432) nên không còn thuộc ca giữ-nguyên này; dot-1438 dic_sfdl
    // cũng strip (test riêng dot1438).
    for (const catalog of ['ry\u0085bl21']) {
      const data = { rows: [{ dlmc: 'Phi', ybmc: 'BHYT', jyyzm: 'GIU', prm_aac001: 'GIU2' }] };
      const restore = mockSettFetch(data);
      try {
        const result = await callSettParity('org', '000000', 'HospiterRes_CatalogueData', { catalog });
        expect(result.data, catalog).toEqual(data);
      } finally {
        restore();
      }
    }
  });

  it('không lan: lookup jyyzm + action ghi giữ nguyên (consumer/mục đích thật)', async () => {
    const lookup = { rows: [{ prm_ykc010: 'DK1', jylsh: 'GD1', jyyzm: 'XYZ' }] };
    let restore = mockSettFetch(lookup);
    try {
      const result = await callSettParity(
        'org', '000000', 'DealGuiAnNotConfirm_GetJyyzmByJylsh', { jylsh: 'GD1' },
      );
      expect(result.data).toEqual(lookup);
    } finally {
      restore();
    }
    const write = { rows: [{ zyh: '00001', jyyzm: 'XYZ', prm_aac002: 'ID1', prm_akc190: '00001', prm_akc021: 'K', prm_akc023: 1 }] };
    restore = mockSettFetch(write);
    try {
      const result = await callSettParity('org', '000000', 'HospiterRes_S04submit', { zyh: '00001' });
      expect(result.data).toEqual(write);
    } finally {
      restore();
    }
  });

  it('dot-1420 cột hiển thị: catalog bọc NEL vẫn cột rybl21, không rơi cột động', () => {
    const keys = settCatalogColumns('yb', '\u0085rybl21\u0085', [RYBL_ROW]).map((c) => c.key);
    expect(keys).toEqual(['prm_ykc010', 'prm_aac003', 'jylsh']);
    const empty = settCatalogColumns('yb', '\u0085', [RYBL_ROW]).map((c) => c.key);
    expect(empty).toEqual(['prm_ykc010', 'prm_aac003', 'jylsh']);
  });

  it('consumer FE: cột rybl21 chỉ ykc010/aac003/jylsh, jyyzm chỉ ở section tra mã', () => {
    const page = read('src/app/dang-ky-giu-cho/page.tsx');
    expect(page).toContain("{ key: 'prm_ykc010', label: 'Mã đăng ký' }, { key: 'prm_aac003', label: 'Họ tên' }, { key: 'jylsh', label: 'Số giao dịch' }");
    expect(page).toContain("{ key: 'jyyzm', label: 'Mã xác thực' }");
    expect(page).not.toContain("key: 'prm_aac001'");
    expect(page).not.toContain("key: 'prm_aac002'");
    const parity = read('src/lib/sett-parity.ts');
    expect(parity).toContain("const RYBL21_STRIP_KEYS = ['prm_aac001', 'prm_aac002', 'jyyzm', 'prm_akc190', 'prm_akc021', 'prm_akc023']");
    expect(parity).toContain("action !== 'HospiterRes_CatalogueData'");
    // không thêm jyyzm/prm_aac* vào denylist chung (sẽ vỡ lookup jyyzm)
    const dyn = read('src/lib/dynamic-columns.ts');
    expect(dyn).not.toContain("'jyyzm'");
    expect(dyn).not.toContain("'prm_aac001'");
    expect(dyn).not.toContain("'prm_aac002'");
  });

  it('dot-1514 akc*: select* catalogue strip + fallback cột động cấm akc, giữ key nghiệp vụ', async () => {
    for (const catalog of ['zdinfo', 'dic_jx', 'dic_sfdl']) {
      const data = { rows: [{ label: 'Chan doan', dlmc: 'Phi', prm_akc190: 'AKC190-S', PRM_AKC021: 'AKC021-S', prm_akc023: 7 }] };
      const restore = mockSettFetch(data);
      try {
        const result = await callSettParity('org', '000000', 'HospiterRes_CatalogueData', { catalog });
        expect(result.data, catalog).toEqual({ rows: [{ label: 'Chan doan', dlmc: 'Phi' }] });
      } finally {
        restore();
      }
    }
    // fallback động (cột tường minh vắng hết / zdinfo): akc* không hiện nhãn thô
    expect(settCatalogColumns('yb', 'rybl21', [{ prm_akc190: 'x', prm_akc021: 'h', prm_akc023: 1, khac: 'v' }]).map((c) => c.key)).toEqual(['khac']);
    expect(settCatalogColumns('yb', 'zdinfo', [{ label: 'A', prm_akc190: 'x' }]).map((c) => c.key)).toEqual(['label']);
    // cột rybl21 hiển thị không đổi
    expect(settCatalogColumns('yb', 'rybl21', [RYBL_ROW]).map((c) => c.key)).toEqual(['prm_ykc010', 'prm_aac003', 'jylsh']);
  });
});
