import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { callSettParity } from '@/lib/sett-parity';

/**
 * dot-1447 (xếp chồng dot-1438) Sett — residual dot-1438: list thương mại
 * CommercialInsuranceFiling_SelectList còn thiếu cột zcs/sycs.
 * Gốc CommercialInsuranceFiling/Index.cshtml:89-90: zcs 'Số lần',
 * sycs 'còn lại Số lần' là 2 cột hiện cuối, sau jsrq. Backend FilingList
 * (ParityService.cs, nhánh commercial) đã select f.zcs,f.sycs nên chỉ thêm
 * cột FE, không đụng backend. Nhãn sycs chuẩn hóa 'Số lần còn lại' như cột
 * BHYT + form đăng ký (dot-1438); zcs giữ nguyên nhãn gốc 'Số lần'
 * (khác BHYT gốc 'Tổng số lần'; FE BHYT 'Tổng lần' cũ đã sửa đúng gốc
 * ở dot-1471).
 * BHYT: list đã có zcs/sycs sau jsrq từ trước, không thiếu tương tự;
 * nhãn blh BHYT lúc đó 'Mã hồ sơ' (dot-1468 sau này sửa thành
 * 'Số hồ sơ bệnh án' đúng gốc MedicalInsurance/Index.cshtml:61).
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '..', '..', '..', rel), 'utf8');

function columnsOf(page: string, action: string): string {
  const section = page.slice(page.indexOf(`action: '${action}'`));
  return section.slice(section.indexOf('columns:'), section.indexOf('rowAction'));
}

describe('dot-1447 Sett list thương mại cột zcs/sycs', () => {
  it('gốc: zcs Số lần + sycs còn lại Số lần là 2 cột cuối sau jsrq; backend đã trả f.zcs,f.sycs', () => {
    const index = readRepo(
      'Newtouch.Sett.Web/Areas/InsuranceManage/Views/CommercialInsuranceFiling/Index.cshtml',
    );
    const jsrqAt = index.indexOf('name: "jsrq"');
    const zcsAt = index.indexOf('{ label: "Số lần", name: "zcs"');
    const sycsAt = index.indexOf('{ label: "còn lại Số lần", name: "sycs"');
    expect(jsrqAt).toBeGreaterThanOrEqual(0);
    expect(zcsAt).toBeGreaterThan(jsrqAt);
    expect(sycsAt).toBeGreaterThan(zcsAt);
    // sycs là cột cuối colModel gốc: sau nó không còn label cột nào.
    expect(index.slice(index.indexOf('\n', sycsAt))).not.toContain('label:');

    const cs = readRepo('Newtouch.HIS.Sett/Newtouch.Sett.API/Services/ParityService.cs');
    // Nhánh commercial (xt_sbbab) và medical (xt_ybbab) đều select zcs/sycs.
    // dot-1478/1479: cả hai thêm br.csny,br.zjh sau br.blh (khóa cũ
    // 'br.blh,f.ksrq' đã hết đúng từ dot-1478).
    expect(cs).toContain('br.blh,br.csny,br.zjh,f.bxCode,sb.Name bxName,f.ksrq,f.jsrq,f.zcs,f.sycs');
    expect(cs).toContain('br.blh,br.csny,br.zjh,f.ksrq,f.jsrq,f.zcs,f.sycs');
  });

  it('FE thương mại: thêm zcs/sycs đúng nhãn, sau jsrq, sycs cuối; blh dot-1438 còn đầu', () => {
    const cols = columnsOf(read('src/app/bao-hiem/page.tsx'), 'CommercialInsuranceFiling_SelectList');
    expect(cols).toContain("{ key: 'zcs', label: 'Số lần' }");
    expect(cols).toContain("{ key: 'sycs', label: 'Số lần còn lại' }");
    const order = ['blh', 'xm', 'ksrq', 'jsrq', 'zcs', 'sycs'].map((k) =>
      cols.indexOf(`key: '${k}'`),
    );
    expect(order.every((at) => at >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    // sycs là cột cuối của section list.
    expect(cols.trimEnd().endsWith("{ key: 'sycs', label: 'Số lần còn lại' }],")).toBe(true);
    // Không nhân đôi cột.
    expect(cols.split("key: 'zcs'")).toHaveLength(2);
    expect(cols.split("key: 'sycs'")).toHaveLength(2);
  });

  it('BHYT không thiếu tương tự: đã có zcs/sycs sau jsrq, nhãn blh đúng gốc dot-1468', () => {
    const cols = columnsOf(read('src/app/bao-hiem-y-te/page.tsx'), 'MedicalInsurance_SelectFilingList');
    expect(cols).toContain("{ key: 'blh', label: 'Số hồ sơ bệnh án' }");
    // dot-1471: nhãn zcs BHYT sửa 'Tổng lần' -> 'Tổng số lần' đúng gốc.
    expect(cols).toContain("{ key: 'zcs', label: 'Tổng số lần' }");
    expect(cols).toContain("{ key: 'sycs', label: 'Số lần còn lại' }");
    expect(cols.indexOf("key: 'jsrq'")).toBeLessThan(cols.indexOf("key: 'zcs'"));
    expect(cols.indexOf("key: 'zcs'")).toBeLessThan(cols.indexOf("key: 'sycs'"));
  });

  it('payload list thương mại: zcs/sycs phân biệt giữ nguyên qua BFF, không strip/derive', async () => {
    const orig = globalThis.fetch;
    const row = { id: 'S1', blh: 'BA1', xm: 'Nguyen Van A', ksrq: '2026-01-01', jsrq: '2026-12-31', zcs: 12, sycs: 5 };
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
