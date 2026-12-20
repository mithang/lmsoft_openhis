import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { callSettParity } from '@/lib/sett-parity';

/**
 * dot-1432 (xếp chồng dot-1420): đóng residual dot-1398/1408 — zdinfo/
 * dic_jx (HospiterRes_CatalogueData, ParityService.YbCatalogue
 * `select top 50 *` từ yb_zdinfo/yb_upload_dic_jx, schema không có trong
 * repo, chỉ biết yb_zdinfo.label) trước đây chỉ ẩn hiển thị qua denylist
 * chung + cấm phụ prm_aac001/prm_aac002/jyyzm (dot-1398), payload BFF
 * vẫn mang nguyên về browser.
 * Không bịa denylist mới: strip đúng tập key đã ẩn hiển thị và không có
 * consumer FE (cả hai section CatalogueData không rowAction/hideWhen/
 * rowKey), đệ quy, không phân biệt hoa/thường, không mutate. Key nghiệp
 * vụ ngoài denylist giữ nguyên (hiển thị cột động cần chúng); cột lạ
 * nhạy cảm ngoài denylist là residual cần schema thật.
 * Gate đúng action + loại zdinfo/dic_jx, chuẩn hóa Trim + U+0085 + hạ
 * thường như backend/dot-1420. rybl21 giữ strip hẹp 3 key (không lan
 * denylist), loại lạ/lookup jyyzm/action ghi giữ nguyên. (dot-1438:
 * dic_sfdl nay strip như zdinfo/dic_jx — test riêng dot1438.)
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

const ROW = {
  label: 'Chan doan',
  code: 'ZD01',
  cot_nghiep_vu: 'GIU-NGHIEP-VU',
  OrganizeId: 'ORG-SECRET',
  Id: 7,
  CreatorCode: 'admin',
  sfzh: 'SFZH-SECRET',
  CardNo: 'CARD-SECRET',
  AccessToken: 'TOKEN-SECRET',
  phone: '0900-SECRET',
  prm_aac001: 'AAC001-SECRET',
  prm_aac002: 'AAC002-SECRET',
  jyyzm: 'JYYZM-SECRET',
};
const STRIPPED = { label: 'Chan doan', code: 'ZD01', cot_nghiep_vu: 'GIU-NGHIEP-VU' };

describe('dot-1432 Sett zdinfo/dic_jx strip payload denylist + cấm phụ', () => {
  it('zdinfo/dic_jx: strip denylist + aac001/aac002/jyyzm mọi case/nested, giữ key nghiệp vụ, không mutate', async () => {
    for (const catalog of ['zdinfo', 'dic_jx']) {
      const data = [
        ROW,
        {
          LABEL: 'Khac', Jxmc: 'Dang bao che',
          ORGANIZEID: 'ORG-2', id: 8, CREATORCODE: 'x', SFZH: 'SFZH-2',
          JYYZM: 'JYYZM-2', Prm_Aac001: 'AAC001-2',
          nested: { jyyzm: 'JYYZM-3', lastModifierCode: 'y', keep: 1 },
        },
      ];
      const restore = mockSettFetch(data);
      try {
        const result = await callSettParity('org', '000000', 'HospiterRes_CatalogueData', {
          catalog,
        });
        expect(result.data, catalog).toEqual([
          STRIPPED,
          { LABEL: 'Khac', Jxmc: 'Dang bao che', nested: { keep: 1 } },
        ]);
        const payload = JSON.stringify(result.data);
        for (const leaked of ['SECRET', 'ORG-2', 'SFZH-2', 'JYYZM-2', 'AAC001-2']) {
          expect(payload, catalog).not.toContain(leaked);
        }
        expect(data[0].sfzh).toBe('SFZH-SECRET');
        expect(data[0].jyyzm).toBe('JYYZM-SECRET');
      } finally {
        restore();
      }
    }
  });

  it('chuẩn hóa catalog như backend: space/hoa/key hoa/NEL đều là zdinfo/dic_jx', async () => {
    for (const params of [
      { catalog: ' ZDINFO ' },
      { Catalog: 'Dic_Jx' },
      { catalog: '\u0085zdinfo\u0085' },
      { catalog: '\u0085 DIC_JX \u0085' },
    ] as Record<string, unknown>[]) {
      const restore = mockSettFetch([ROW]);
      try {
        const result = await callSettParity('org', '000000', 'HospiterRes_CatalogueData', params);
        expect(result.data, JSON.stringify(params)).toEqual([STRIPPED]);
      } finally {
        restore();
      }
    }
  });

  it('không lan: loại lạ giữ nguyên, rybl21 chỉ strip hẹp 3 key', async () => {
    for (const catalog of ['loai_la', 'zd\u0085info']) {
      const data = [{ dlmc: 'Phi', ybmc: 'BHYT', Id: 1, jyyzm: 'GIU', prm_aac001: 'GIU2' }];
      const restore = mockSettFetch(data);
      try {
        const result = await callSettParity('org', '000000', 'HospiterRes_CatalogueData', {
          catalog,
        });
        expect(result.data, catalog).toEqual(data);
      } finally {
        restore();
      }
    }
    // rybl21: denylist chung KHÔNG áp (Id/OrganizeId fixture giữ), chỉ 3 key
    const rybl = [{ prm_ykc010: 'DK1', Id: 1, OrganizeId: 'ORG', jyyzm: 'X', prm_aac002: 'Y' }];
    const restore = mockSettFetch(rybl);
    try {
      const result = await callSettParity('org', '000000', 'HospiterRes_CatalogueData', {
        catalog: 'rybl21',
      });
      expect(result.data).toEqual([{ prm_ykc010: 'DK1', Id: 1, OrganizeId: 'ORG' }]);
    } finally {
      restore();
    }
  });

  it('không lan: lookup jyyzm + action ghi + action khác mang catalog=zdinfo giữ nguyên', async () => {
    const cases = [
      ['DealGuiAnNotConfirm_GetJyyzmByJylsh', { jylsh: 'GD1' }],
      ['HospiterRes_S03submit', { catalog: 'zdinfo' }],
      ['HospiterRes_S04submit', { catalog: 'dic_jx' }],
      ['HospiterRes_XnhCancelRybl', { catalog: 'zdinfo' }],
      ['HospiterRes_GetBrxzbyxzlx', { catalog: 'zdinfo' }],
    ] as const;
    for (const [action, params] of cases) {
      const data = [{ jyyzm: 'GIU', Id: 1, OrganizeId: 'ORG', prm_aac001: 'GIU2' }];
      const restore = mockSettFetch(data);
      try {
        const result = await callSettParity('org', '000000', action, { ...params });
        expect(result.data, action).toEqual(data);
      } finally {
        restore();
      }
    }
  });

  it('consumer FE: 2 section CatalogueData không rowAction, gate đúng action+loại', () => {
    for (const page of ['src/app/bao-hiem-y-te/page.tsx', 'src/app/dang-ky-giu-cho/page.tsx']) {
      const src = read(page);
      const section = src.slice(src.indexOf("action: 'HospiterRes_CatalogueData'"));
      expect(section, page).toContain("catalogColumns: 'yb'");
      expect(section.slice(0, section.indexOf('},')), page).not.toContain('rowAction');
    }
    const parity = read('src/lib/sett-parity.ts');
    expect(parity).toContain("v === 'zdinfo' || v === 'dic_jx' || v === 'dic_sfdl'");
    expect(parity).toContain("action !== 'HospiterRes_CatalogueData'");
    // không thêm jyyzm/prm_aac* vào denylist chung (sẽ vỡ lookup jyyzm)
    const dyn = read('src/lib/dynamic-columns.ts');
    expect(dyn).not.toContain("'jyyzm'");
    expect(dyn).not.toContain("'prm_aac001'");
  });
});
