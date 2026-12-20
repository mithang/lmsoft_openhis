import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { callSettParity } from '@/lib/sett-parity';

/**
 * dot-1471 (xếp chồng dot-1468 <- dot-1447 <- dot-1438) Sett — residual
 * dot-1468: list BHYT MedicalInsurance_SelectFilingList còn khác gốc
 * MedicalInsurance/Index.cshtml:60-79:
 * - patId đang hiện cột đầu, gốc hidden:true (Index:69).
 * - Thiếu nlshow 'Tuổi' (Index:64, formatter getAgeFromBirthTime từ
 *   csny) + zjh 'Số giấy tờ' (Index:68); blh gốc hiện đầu trước xm.
 * - Nhãn ksrq/jsrq 'Từ/Đến ngày' vs gốc 'Ngày bắt đầu/Ngày kết thúc'
 *   (Index:71/75, Form.cshtml:38/42 cùng nhãn), zcs 'Tổng lần' vs gốc
 *   'Tổng số lần' (Index:78, Form:48). sycs giữ chuẩn hóa 'Số lần còn
 *   lại' (gốc 'còn lại Số lần', dot-1438).
 * Chỉ sửa cột hiển thị FE, không đổi payload/field submit/rowAction.
 * Residual backend lúc dot-1471: FilingList medical chưa select
 * nlshow/zjh/csny nên 2 cột mới trống — dot-1478 đã bổ sung br.csny/
 * br.zjh + nlshow tính từ csny theo getAgeFromBirthTime gốc
 * (AgeTextFromBirthTime), khóa ở test backend dưới; không giả lập
 * dữ liệu ở FE/BFF.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '..', '..', '..', rel), 'utf8');

function sectionOf(page: string, action: string): string {
  const start = page.indexOf(`action: '${action}'`);
  const next = page.indexOf('{ title:', start + 10);
  return page.slice(start, next === -1 ? undefined : next);
}

describe('dot-1471 Sett list BHYT cột đúng gốc Index:61-79', () => {
  it('gốc: patId hidden, blh/xm/nlshow(Tuổi từ csny)/zjh/ksrq/jsrq/zcs/sycs đúng nhãn+thứ tự', () => {
    const index = readRepo(
      'Newtouch.Sett.Web/Areas/KnowledgeBaseManage/Views/MedicalInsurance/Index.cshtml',
    );
    expect(index).toContain(
      '{ label: "mã nội bộ bệnh nhân", name: "patId", width: 120, align: "left", hidden: true }',
    );
    const order = [
      '{ label: "Số hồ sơ bệnh án", name: "blh"',
      '{ label: "Họ tên", name: "xm"',
      'label: "Tuổi", name: "nlshow"',
      '{ label: "Số giấy tờ", name: "zjh"',
      'label: "Ngày bắt đầu", name: "ksrq"',
      'label: "Ngày kết thúc", name: "jsrq"',
      '{ label: "Tổng số lần", name: "zcs"',
      '{ label: "còn lại Số lần", name: "sycs"',
    ].map((s) => index.indexOf(s));
    expect(order.every((at) => at >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    // Tuổi gốc tính từ csny, không đọc thẳng cell nlshow.
    expect(index).toContain('getAgeFromBirthTime({ begin: b.csny })');

    const form = readRepo(
      'Newtouch.Sett.Web/Areas/KnowledgeBaseManage/Views/MedicalInsurance/Form.cshtml',
    );
    expect(form).toContain('Ngày bắt đầu:</th>');
    expect(form).toContain('Ngày kết thúc:</th>');
    expect(form).toContain('Tổng số lần:</th>');
  });

  it('FE list BHYT: đúng 8 cột gốc, không patId, nhãn cũ biến mất, rowAction/keyword nguyên', () => {
    const section = sectionOf(
      read('src/app/bao-hiem-y-te/page.tsx'),
      'MedicalInsurance_SelectFilingList',
    );
    const cols = section.slice(section.indexOf('columns:'), section.indexOf('rowAction'));
    const expected = [
      "{ key: 'blh', label: 'Số hồ sơ bệnh án' }",
      "{ key: 'xm', label: 'Họ tên' }",
      "{ key: 'nlshow', label: 'Tuổi' }",
      "{ key: 'zjh', label: 'Số giấy tờ' }",
      "{ key: 'ksrq', label: 'Ngày bắt đầu' }",
      "{ key: 'jsrq', label: 'Ngày kết thúc' }",
      "{ key: 'zcs', label: 'Tổng số lần' }",
      "{ key: 'sycs', label: 'Số lần còn lại' }",
    ];
    const order = expected.map((s) => cols.indexOf(s));
    expect(order.every((at) => at >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(cols.split("key: '")).toHaveLength(expected.length + 1);
    expect(cols).not.toContain("key: 'patId'");
    for (const old of ["label: 'Từ ngày'", "label: 'Đến ngày'", "label: 'Tổng lần'"]) {
      expect(cols).not.toContain(old);
    }
    expect(section).toContain("{ name: 'keyword'");
    expect(section).toContain(
      "rowAction: { label: 'Xóa hồ sơ', action: 'MedicalInsurance_DeleteForm', paramKey: 'id', rowKey: 'id'",
    );
  });

  it('payload không đổi: submit BHYT giữ patId/ksrq/jsrq/zcs/sycs, không field blh/nlshow/zjh', () => {
    const submit = sectionOf(
      read('src/app/bao-hiem-y-te/page.tsx'),
      'MedicalInsurance_SubmitForm',
    );
    const fields = submit.slice(submit.indexOf('fields:'), submit.indexOf('columns:'));
    const names = [...fields.matchAll(/name: '(\w+)'/g)].map((m) => m[1]);
    expect(names).toEqual(['patId', 'ksrq', 'jsrq', 'zcs', 'sycs']);
    expect(fields).toContain("derivedFrom: 'zcs'");
  });

  it('backend dot-1478: FilingList medical select br.csny/br.zjh + nlshow từ csny đúng getAgeFromBirthTime', () => {
    const cs = readRepo('Newtouch.HIS.Sett/Newtouch.Sett.API/Services/ParityService.cs');
    // Select medical mới: giữ nguyên key cũ, thêm csny/zjh từ xt_brjbxx
    // (join br sẵn có); commercial lúc dot-1478 chưa đổi, dot-1479 đã
    // bổ sung tương tự (khóa chi tiết ở dot1479 test).
    expect(cs).toContain(
      'select top 100 f.ybbabId id,f.patId,br.xm,br.blh,br.csny,br.zjh,f.ksrq,f.jsrq,f.zcs,f.sycs,f.CreatorCode,f.CreateTime',
    );
    expect(cs).toContain(
      'select top 100 f.sbbabId id,f.patId,br.xm,br.blh,br.csny,br.zjh,f.bxCode,sb.Name bxName,f.ksrq,f.jsrq,f.zcs,f.sycs,f.CreatorCode,f.CreateTime',
    );
    expect(cs).not.toContain(
      'select top 100 f.ybbabId id,f.patId,br.xm,br.blh,f.ksrq',
    );
    // Cột nguồn có thật ở xt_brjbxx (PatSearch/HospForm cùng ParityService).
    expect(cs).toContain('select top 50 patid,blh,xm,xb,csny,zjlx,zjh,phone,dh');
    expect(cs).toContain('select patid,blh,xm,xb,csny,zjlx,zjh,phone,dh,email,brly,bz');
    // nlshow gán từ csny (medical dot-1478, commercial dot-1479 dùng
    // chung vòng gán); thuật toán sao gốc
    // getAgeFromBirthTime: mượn 30 ngày/12 tháng, tháng dư >=6 tròn lên
    // tuổi, thang tuổi/tháng/ngày(>=3)/giờ(tối thiểu 1), csny
    // trống/tương lai -> ''.
    expect(cs).toContain('row["nlshow"] = AgeTextFromBirthTime(');
    expect(cs).toContain('row.TryGetValue("csny", out csny) ? csny : null, DateTime.Now)');
    const age = cs.slice(
      cs.indexOf('private static string AgeTextFromBirthTime'),
      cs.indexOf('private ResponseBaseOld FilingSubmit'),
    );
    for (const token of [
      'if (begin >= end) return "";',
      'days = 30 + days',
      'month = 12 + month',
      'if (year >= 1) return (year + (month >= 6 ? 1 : 0)) + " tuổi";',
      'if (month >= 1) return month + " tháng";',
      'if (days >= 3) return days + " ngày";',
      'if (nl == 0) nl = 1;',
      'return nl + " giờ";',
    ]) {
      expect(age).toContain(token);
    }
    // Gốc JS cùng thuật toán (đối chiếu nguồn formatter).
    const ui = readRepo('docker/static/js/Newtouch-ui.source.js');
    const fn = ui.slice(ui.indexOf('function getAgeFromBirthTime'));
    for (const token of [
      'days = 30 + days',
      'month = 12 + month',
      'if (month >= 6)',
      "nlStr = nl + ' tuổi'",
      "nlStr = nl + ' tháng'",
      "nlStr = nl + ' ngày'",
      "nlStr = nl + ' giờ'",
    ]) {
      expect(fn).toContain(token);
    }
  });

  it('payload list BHYT: nlshow/zjh/csny phân biệt giữ nguyên qua BFF, không strip/đổi tên', async () => {
    const orig = globalThis.fetch;
    const row = {
      id: 'Y1', patId: 'P1', blh: 'BA-1471', xm: 'Nguyen Van A',
      csny: '1990-06-15T00:00:00', nlshow: '36 tuổi', zjh: '001234567890',
      ksrq: '2026-01-01', jsrq: '2026-12-31', zcs: 12, sycs: 5,
    };
    globalThis.fetch = (async () => ({
      ok: true,
      json: async () => ({ code: 10000, msg: '', data: [row], sub_code: '', sub_msg: '' }),
    })) as unknown as typeof fetch;
    try {
      const result = await callSettParity('org', '000000', 'MedicalInsurance_SelectFilingList', {
        keyword: '',
      });
      expect(result.data).toEqual([row]);
    } finally {
      globalThis.fetch = orig;
    }
  });
});
