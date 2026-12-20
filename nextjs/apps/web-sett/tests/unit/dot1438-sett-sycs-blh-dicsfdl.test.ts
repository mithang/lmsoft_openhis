import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { callSettParity } from '@/lib/sett-parity';
import { settCatalogColumns } from '@/lib/sett-catalog-columns';

/**
 * dot-1438 (xếp chồng dot-1432) Sett:
 * (1) sycs filing ngược gốc: FE nhãn 'Đã dùng' + nhập tay, trong khi gốc
 *     CommercialInsuranceFiling/Form.cshtml + MedicalInsurance/Form.cshtml
 *     đều 'còn lại Số lần', class newtouch_Readonly, zcs đổi -> sycs = zcs;
 *     Index gốc cột sycs cũng 'còn lại Số lần'. Backend FilingSubmit insert
 *     sycs từ payload (Dec para "sycs") nên payload giữ tên sycs, giá trị
 *     =zcs qua derivedFrom + readOnly ở SettParityPanel.
 * (2) List thương mại thiếu cột blh: backend FilingList (commercial) select
 *     br.blh join xt_brjbxx; gốc Index.cshtml blh 'Số hồ sơ bệnh án' là cột
 *     hiện đầu tiên trước xm. Thêm đúng vị trí/nhãn gốc đó.
 * (3) dic_sfdl select * payload audit như dot-1432: YbCatalogue
 *     `select top 50 * from yb_upload_dic_sfdl`; cột tường minh dlmc/ybmc
 *     ngoài denylist, fallback cột động qua denylist chung + cấm phụ
 *     prm_aac001/prm_aac002/jyyzm, 2 section CatalogueData không
 *     rowAction/hideWhen — strip đúng tập đó khỏi payload, giữ key nghiệp
 *     vụ ngoài denylist, không bịa denylist. Gate đúng action + loại
 *     dic_sfdl chuẩn hóa Trim/U+0085/hạ thường, key catalog CI.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '..', '..', '..', rel), 'utf8');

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
  dlmc: 'Phi giuong',
  ybmc: 'Giuong BHYT',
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
const STRIPPED = {
  dlmc: 'Phi giuong',
  ybmc: 'Giuong BHYT',
  cot_nghiep_vu: 'GIU-NGHIEP-VU',
};

describe('dot-1438 Sett sycs/blh/dic_sfdl', () => {
  it('dic_sfdl: strip denylist + cấm phụ mọi case/nested, giữ dlmc/ybmc/nghiệp vụ, không mutate', async () => {
    const data = [
      ROW,
      {
        DLMC: 'Khac', YBMC: 'BHYT khac',
        ORGANIZEID: 'ORG-2', id: 8, CREATORCODE: 'x', SFZH: 'SFZH-2',
        JYYZM: 'JYYZM-2', Prm_Aac002: 'AAC002-2',
        nested: { jyyzm: 'JYYZM-3', lastModifierCode: 'y', keep: 1 },
      },
    ];
    const restore = mockSettFetch(data);
    try {
      const result = await callSettParity('org', '000000', 'HospiterRes_CatalogueData', {
        catalog: 'dic_sfdl',
      });
      expect(result.data).toEqual([
        STRIPPED,
        { DLMC: 'Khac', YBMC: 'BHYT khac', nested: { keep: 1 } },
      ]);
      const payload = JSON.stringify(result.data);
      for (const leaked of ['SECRET', 'ORG-2', 'SFZH-2', 'JYYZM-2', 'AAC002-2']) {
        expect(payload).not.toContain(leaked);
      }
      expect(ROW.sfzh).toBe('SFZH-SECRET');
      expect(ROW.jyyzm).toBe('JYYZM-SECRET');
      // Hiển thị không đổi: cột tường minh dlmc/ybmc còn nguyên sau strip.
      expect(
        settCatalogColumns('yb', 'dic_sfdl', result.data as Record<string, unknown>[]),
      ).toEqual([
        { key: 'dlmc', label: 'Loại phí' },
        { key: 'ybmc', label: 'Tên BHYT' },
      ]);
    } finally {
      restore();
    }
  });

  it('dic_sfdl chuẩn hóa như backend: space/hoa/key hoa/NEL đều strip', async () => {
    for (const params of [
      { catalog: ' DIC_SFDL ' },
      { Catalog: 'Dic_Sfdl' },
      { catalog: '\u0085dic_sfdl\u0085' },
      { catalog: '\u0085 DIC_SFDL \u0085' },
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

  it('không lan: loại lạ/NEL giữa chuỗi giữ nguyên, rybl21 chỉ strip hẹp 3 key', async () => {
    for (const catalog of ['loai_la', 'dic\u0085sfdl', 'dic_sfdl2']) {
      const data = [{ dlmc: 'Phi', Id: 1, jyyzm: 'GIU', prm_aac001: 'GIU2' }];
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
    const rybl = [{ prm_ykc010: 'DK1', Id: 1, OrganizeId: 'ORG', jyyzm: 'X' }];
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

  it('không lan: lookup jyyzm + action ghi/khác mang catalog=dic_sfdl giữ nguyên', async () => {
    const cases = [
      ['DealGuiAnNotConfirm_GetJyyzmByJylsh', { jylsh: 'GD1' }],
      ['HospiterRes_S03submit', { catalog: 'dic_sfdl' }],
      ['HospiterRes_S06submit', { catalog: 'dic_sfdl' }],
      ['HospiterRes_XnhCancelRybl', { catalog: 'dic_sfdl' }],
      ['HospiterRes_GetBrxzbyxzlx', { catalog: 'dic_sfdl' }],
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

  it('sycs: gốc còn lại/readonly/=zcs; FE 2 form + cột BHYT đổi nhãn, derivedFrom zcs', () => {
    const commercialForm = readRepo(
      'Newtouch.Sett.Web/Areas/InsuranceManage/Views/CommercialInsuranceFiling/Form.cshtml',
    );
    const medicalForm = readRepo(
      'Newtouch.Sett.Web/Areas/KnowledgeBaseManage/Views/MedicalInsurance/Form.cshtml',
    );
    for (const form of [commercialForm, medicalForm]) {
      expect(form).toContain('còn lại Số lần');
      expect(form).toContain('newtouch_Readonly" id="sycs"');
      expect(form).toContain("$('#sycs').val($('#zcs').val())");
    }
    const medicalIndex = readRepo(
      'Newtouch.Sett.Web/Areas/KnowledgeBaseManage/Views/MedicalInsurance/Index.cshtml',
    );
    expect(medicalIndex).toContain('{ label: "còn lại Số lần", name: "sycs"');
    // Backend vẫn insert sycs từ payload — FE giữ tên field, chỉ khóa giá trị =zcs.
    const cs = readRepo('Newtouch.HIS.Sett/Newtouch.Sett.API/Services/ParityService.cs');
    expect(cs).toContain('SettDb.P("@sycs", Dec(para, "sycs", 0))');

    for (const page of ['src/app/bao-hiem/page.tsx', 'src/app/bao-hiem-y-te/page.tsx']) {
      const src = read(page);
      expect(src, page).toContain(
        "{ name: 'sycs', label: 'Số lần còn lại', type: 'number', step: '1', required: true, derivedFrom: 'zcs' }",
      );
      expect(src, page).not.toContain("label: 'Đã dùng'");
    }
    expect(read('src/app/bao-hiem-y-te/page.tsx')).toContain(
      "{ key: 'sycs', label: 'Số lần còn lại' }",
    );
    // Panel: derivedFrom readonly + mirror khi nguồn đổi + khởi tạo theo nguồn.
    const panel = read('src/components/SettParityPanel.tsx');
    expect(panel).toContain('derivedFrom?: string');
    // dot-1754: readonly mạnh hơn (derivedFrom HOẶC khóa đích selector).
    expect(panel).toContain('readOnly={!!f.derivedFrom || selectorTargets.has(f.name)}');
    expect(panel).toContain('if (f.derivedFrom === name) next[f.name] = value;');
    expect(panel).toContain('if (f.derivedFrom) init[f.name] = init[f.derivedFrom]');
  });

  it('blh thương mại: backend trả br.blh, gốc cột hiện đầu tiên, FE hiện đúng nhãn/thứ tự', () => {
    const cs = readRepo('Newtouch.HIS.Sett/Newtouch.Sett.API/Services/ParityService.cs');
    // dot-1479: select thương mại thêm br.csny,br.zjh sau br.blh.
    expect(cs).toContain('f.sbbabId id,f.patId,br.xm,br.blh,br.csny,br.zjh,f.bxCode');
    const index = readRepo(
      'Newtouch.Sett.Web/Areas/InsuranceManage/Views/CommercialInsuranceFiling/Index.cshtml',
    );
    const blhAt = index.indexOf('{ label: "Số hồ sơ bệnh án", name: "blh"');
    expect(blhAt).toBeGreaterThanOrEqual(0);
    expect(blhAt).toBeLessThan(index.indexOf('name: "xm"'));

    const page = read('src/app/bao-hiem/page.tsx');
    const section = page.slice(page.indexOf("action: 'CommercialInsuranceFiling_SelectList'"));
    const cols = section.slice(section.indexOf('columns:'), section.indexOf('rowAction'));
    expect(cols).toContain("{ key: 'blh', label: 'Số hồ sơ bệnh án' }");
    expect(cols.indexOf("key: 'blh'")).toBeLessThan(cols.indexOf("key: 'xm'"));
    // dot-1479: patId gốc hidden (Index:72) nên không còn cột hiện.
    expect(cols).not.toContain("key: 'patId'");
    // Submit form vẫn không field blh (dot-1412): blh chỉ cột danh sách.
    const submit = page.slice(page.indexOf("action: 'CommercialInsuranceFiling_SubmitForm'"));
    expect(submit.slice(0, submit.indexOf('columns:'))).not.toContain("name: 'blh'");
  });
});
