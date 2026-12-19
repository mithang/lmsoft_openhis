import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { callSettParity } from '@/lib/sett-parity';

/**
 * dot-1479 (xếp chồng dot-1478 <- dot-1471) Sett — commercial
 * FilingList bổ sung nlshow/zjh/csny đúng gốc
 * CommercialInsuranceFiling/Index.cshtml:65-69: nlshow 'Tuổi'
 * formatter getAgeFromBirthTime({begin: b.csny}).text, zjh 'Số giấy
 * tờ' đọc thẳng. Backend ParityService.FilingList nhánh commercial
 * select thêm br.csny/br.zjh (xt_brjbxx, join br sẵn có) và dùng lại
 * AgeTextFromBirthTime dot-1478 cho cả hai nhánh (bỏ guard medical).
 * Chỉ select đọc — không ghi tiền/BHYT, FilingSubmit không đổi.
 * FE list thương mại đồng bộ cột hiện gốc Index:62-90: thêm
 * nlshow/zjh, bxName 'Công ty bảo hiểm' (70), ksrq 'Ngày bắt đầu'
 * (74), jsrq 'Ngày kết thúc' (82); bxCode (71) + patId (72) gốc
 * hidden nên bỏ cột hiện (payload/keyword/rowAction giữ nguyên),
 * sycs giữ chuẩn hóa 'Số lần còn lại' (dot-1438).
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '..', '..', '..', rel), 'utf8');

function sectionOf(page: string, action: string): string {
  const start = page.indexOf(`action: '${action}'`);
  const next = page.indexOf('{ title:', start + 10);
  return page.slice(start, next === -1 ? undefined : next);
}

describe('dot-1479 Sett commercial FilingList nlshow/zjh/csny đúng gốc Index:65-69', () => {
  it('gốc: blh/xm/nlshow(Tuổi từ csny)/zjh/bxName/ksrq/jsrq/zcs/sycs hiện, bxCode+patId hidden', () => {
    const index = readRepo(
      'Newtouch.Sett.Web/Areas/InsuranceManage/Views/CommercialInsuranceFiling/Index.cshtml',
    );
    const order = [
      '{ label: "Số hồ sơ bệnh án", name: "blh"',
      '{ label: "Họ tên", name: "xm"',
      'label: "Tuổi", name: "nlshow"',
      '{ label: "Số giấy tờ", name: "zjh"',
      '{ label: "Công ty bảo hiểm", name: "bxName"',
      '{ label: "Công ty bảo hiểm", name: "bxCode", width: 130, align: "center", hidden: true }',
      '{ label: "mã nội bộ bệnh nhân", name: "patId", width: 100, align: "center", hidden: true }',
      'label: "Ngày bắt đầu",',
      'label: "Ngày kết thúc",',
      '{ label: "Số lần", name: "zcs"',
      '{ label: "còn lại Số lần", name: "sycs"',
    ].map((s) => index.indexOf(s));
    expect(order.every((at) => at >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    // Tuổi gốc tính từ csny, không đọc thẳng cell nlshow.
    expect(index).toContain('getAgeFromBirthTime({ begin: b.csny })');
  });

  it('FE list thương mại: đúng 9 cột hiện gốc, không patId/bxCode, nhãn cũ biến mất, keyword/rowAction nguyên', () => {
    const section = sectionOf(
      read('src/app/bao-hiem/page.tsx'),
      'CommercialInsuranceFiling_SelectList',
    );
    const colsStart = section.indexOf('columns:');
    const cols = section.slice(colsStart, section.indexOf('rowAction', colsStart));
    const expected = [
      "{ key: 'blh', label: 'Số hồ sơ bệnh án' }",
      "{ key: 'xm', label: 'Họ tên' }",
      "{ key: 'nlshow', label: 'Tuổi' }",
      "{ key: 'zjh', label: 'Số giấy tờ' }",
      "{ key: 'bxName', label: 'Công ty bảo hiểm' }",
      "{ key: 'ksrq', label: 'Ngày bắt đầu' }",
      "{ key: 'jsrq', label: 'Ngày kết thúc' }",
      "{ key: 'zcs', label: 'Số lần' }",
      "{ key: 'sycs', label: 'Số lần còn lại' }",
    ];
    const order = expected.map((s) => cols.indexOf(s));
    expect(order.every((at) => at >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(cols.split("key: '")).toHaveLength(expected.length + 1);
    expect(cols).not.toContain("key: 'patId'");
    expect(cols).not.toContain("key: 'bxCode'");
    for (const old of ["label: 'Mã bệnh nhân'", "label: 'Mã BH'", "label: 'Tên BH'", "label: 'Từ ngày'", "label: 'Đến ngày'"]) {
      expect(cols).not.toContain(old);
    }
    expect(section).toContain("{ name: 'keyword'");
    expect(section).toContain(
      "rowAction: { label: 'Xóa hồ sơ', action: 'CommercialInsuranceFiling_DeleteForm', paramKey: 'id', rowKey: 'id'",
    );
  });

  it('payload submit không đổi: giữ patId/bxCode/ksrq/jsrq/zcs/sycs, không field blh/nlshow/zjh/csny', () => {
    const submit = sectionOf(
      read('src/app/bao-hiem/page.tsx'),
      'CommercialInsuranceFiling_SubmitForm',
    );
    const fields = submit.slice(submit.indexOf('fields:'), submit.indexOf('columns:'));
    const names = [...fields.matchAll(/name: '(\w+)'/g)].map((m) => m[1]);
    expect(names).toEqual(['patId', 'bxCode', 'ksrq', 'jsrq', 'zcs', 'sycs']);
    expect(fields).toContain("derivedFrom: 'zcs'");
  });

  it('backend: commercial select br.csny/br.zjh, nlshow gán cả hai nhánh dùng lại AgeTextFromBirthTime dot-1478', () => {
    const cs = readRepo('Newtouch.HIS.Sett/Newtouch.Sett.API/Services/ParityService.cs');
    expect(cs).toContain(
      'select top 100 f.sbbabId id,f.patId,br.xm,br.blh,br.csny,br.zjh,f.bxCode,sb.Name bxName,f.ksrq,f.jsrq,f.zcs,f.sycs,f.CreatorCode,f.CreateTime',
    );
    // Medical dot-1478 giữ nguyên.
    expect(cs).toContain(
      'select top 100 f.ybbabId id,f.patId,br.xm,br.blh,br.csny,br.zjh,f.ksrq,f.jsrq,f.zcs,f.sycs,f.CreatorCode,f.CreateTime',
    );
    expect(cs).not.toContain(
      'select top 100 f.sbbabId id,f.patId,br.xm,br.blh,f.bxCode',
    );
    // Vòng gán nlshow không còn guard medical; chỉ một định nghĩa
    // AgeTextFromBirthTime (dùng lại, không sao chép thuật toán).
    const filing = cs.slice(
      cs.indexOf('private ResponseBaseOld FilingList'),
      cs.indexOf('private static string AgeTextFromBirthTime'),
    );
    expect(filing).toContain('foreach (var row in list)');
    expect(filing).not.toContain('if (medical)\n                foreach');
    expect(filing).toContain('row["nlshow"] = AgeTextFromBirthTime(');
    expect(filing).toContain('row.TryGetValue("csny", out csny) ? csny : null, DateTime.Now)');
    expect(cs.split('private static string AgeTextFromBirthTime')).toHaveLength(2);
    // Chỉ đọc: FilingSubmit không nhận/ghi csny/zjh/nlshow.
    const submit = cs.slice(
      cs.indexOf('private ResponseBaseOld FilingSubmit'),
      cs.indexOf('private ResponseBaseOld SoftDelete'),
    );
    expect(submit).toContain('insert into xt_sbbab (sbbabId,OrganizeId,patId,bxCode,ksrq,jsrq,zcs,sycs,px,CreatorCode,CreateTime,zt)');
    for (const k of ['csny', 'zjh', 'nlshow']) {
      expect(submit).not.toContain(k);
    }
  });

  it('payload list thương mại: csny/nlshow/zjh + patId/bxCode hidden phân biệt giữ nguyên qua BFF', async () => {
    const orig = globalThis.fetch;
    const row = {
      id: 'S1', patId: 'P1', blh: 'BA-1479', xm: 'Nguyen Van A',
      csny: '1990-06-15T00:00:00', nlshow: '36 tuổi', zjh: '001234567890',
      bxCode: 'BX1', bxName: 'Cong ty BH', ksrq: '2026-01-01',
      jsrq: '2026-12-31', zcs: 12, sycs: 5,
    };
    globalThis.fetch = (async () => ({
      ok: true,
      json: async () => ({ code: 10000, msg: '', data: [row], sub_code: '', sub_msg: '' }),
    })) as unknown as typeof fetch;
    try {
      const result = await callSettParity('org', '000000', 'CommercialInsuranceFiling_SelectList', {
        keyword: '',
      });
      expect(result.data).toEqual([row]);
    } finally {
      globalThis.fetch = orig;
    }
  });
});
