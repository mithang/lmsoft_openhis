import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { callSettParity } from '@/lib/sett-parity';

/**
 * dot-1468 (xếp chồng dot-1447 <- dot-1438) Sett — residual dot-1438:
 * cột blh danh sách BHYT còn nhãn 'Mã hồ sơ', trong khi gốc
 * MedicalInsurance/Index.cshtml:61 là { label: "Số hồ sơ bệnh án",
 * name: "blh" } và Form.cshtml:16 cùng nhãn 'Số hồ sơ bệnh án:' cho ô
 * blh tra cứu. dot-1438 đã sửa cột blh thương mại sang đúng nhãn gốc
 * đó; vòng này sửa nốt BHYT. Chỉ đổi nhãn hiển thị: key blh, thứ tự
 * cột, payload/field submit (không có field blh, dot-1412) giữ nguyên.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '..', '..', '..', rel), 'utf8');

function sectionOf(page: string, action: string): string {
  const start = page.indexOf(`action: '${action}'`);
  const next = page.indexOf('{ title:', start + 10);
  return page.slice(start, next === -1 ? undefined : next);
}

describe('dot-1468 Sett nhãn blh BHYT Số hồ sơ bệnh án', () => {
  it('gốc: Index.cshtml blh Số hồ sơ bệnh án (cột hiện trước xm), Form.cshtml cùng nhãn', () => {
    const index = readRepo(
      'Newtouch.Sett.Web/Areas/KnowledgeBaseManage/Views/MedicalInsurance/Index.cshtml',
    );
    const blhAt = index.indexOf('{ label: "Số hồ sơ bệnh án", name: "blh"');
    expect(blhAt).toBeGreaterThanOrEqual(0);
    expect(blhAt).toBeLessThan(index.indexOf('name: "xm"'));
    // Gốc không có nhãn 'Mã hồ sơ' cho blh.
    expect(index).not.toContain('label: "Mã hồ sơ"');

    const form = readRepo(
      'Newtouch.Sett.Web/Areas/KnowledgeBaseManage/Views/MedicalInsurance/Form.cshtml',
    );
    expect(form).toContain('Số hồ sơ bệnh án:</th>');
    expect(form).toContain('id="blh"');
  });

  it('FE BHYT: cột blh đúng nhãn gốc, không còn Mã hồ sơ, không nhân đôi cột', () => {
    const page = read('src/app/bao-hiem-y-te/page.tsx');
    const section = sectionOf(page, 'MedicalInsurance_SelectFilingList');
    const cols = section.slice(section.indexOf('columns:'), section.indexOf('rowAction'));
    expect(cols).toContain("{ key: 'blh', label: 'Số hồ sơ bệnh án' }");
    expect(cols).not.toContain("{ key: 'blh', label: 'Mã hồ sơ' }");
    expect(cols.split("key: 'blh'")).toHaveLength(2);
    // dot-1471 supersede thứ tự cũ: cột hiện đúng gốc Index:61-79
    // (blh đầu, thêm nlshow/zjh, bỏ patId hidden, nhãn ksrq/jsrq/zcs gốc).
    const order = ['blh', 'xm', 'nlshow', 'zjh', 'ksrq', 'jsrq', 'zcs', 'sycs'].map((k) =>
      cols.indexOf(`key: '${k}'`),
    );
    expect(order.every((at) => at >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  it('payload/field blh không đổi: submit BHYT vẫn không field blh; thương mại giữ nhãn dot-1438', () => {
    const bhyt = read('src/app/bao-hiem-y-te/page.tsx');
    const submit = sectionOf(bhyt, 'MedicalInsurance_SubmitForm');
    expect(submit).not.toContain("name: 'blh'");
    for (const f of ['patId', 'ksrq', 'jsrq', 'zcs', 'sycs']) {
      expect(submit).toContain(`name: '${f}'`);
    }
    const commercial = sectionOf(
      read('src/app/bao-hiem/page.tsx'),
      'CommercialInsuranceFiling_SelectList',
    );
    expect(commercial).toContain("{ key: 'blh', label: 'Số hồ sơ bệnh án' }");
  });

  it('payload list BHYT: blh phân biệt giữ nguyên qua BFF, không strip/đổi tên', async () => {
    const orig = globalThis.fetch;
    const row = {
      id: 'Y1', patId: 'P1', xm: 'Nguyen Van A', blh: 'BA-1468',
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
