import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { callSettParity } from '@/lib/sett-parity';

/**
 * dot-1359 (xếp chồng dot-1353, quyết định controller): nhất quán chính
 * sách số thẻ — bỏ cột 'Thẻ' (CardNo) khỏi SettParityPanel Order_GetList ở
 * /don-hang và strip denylist khỏi payload parity của riêng action đó.
 * Consumer đã rà: Order_GetList chỉ xuất hiện ở don-hang (section không
 * rowAction/hideWhen, thao tác theo OrderNo hiển thị), allowlist
 * sett-parity.ts và test allowlist. KHÔNG strip diện rộng:
 * HospiterRes_GetCardNoInfo cần CardNo cho rowAction 'Hủy thẻ'.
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

describe('dot-1359 Sett parity Order_GetList bỏ CardNo', () => {
  it('don-hang không còn cột CardNo/Thẻ, các cột còn lại + keyword nguyên', () => {
    const t = read('src/app/don-hang/page.tsx');
    expect(t).not.toContain("{ key: 'CardNo', label: 'Thẻ' }");
    expect(t).not.toContain("{ key: 'CardNo'");
    for (const col of [
      "{ key: 'OrderNo', label: 'Số đơn' }",
      "{ key: 'OrderType', label: 'Loại' }",
      "{ key: 'VisitNo', label: 'Lượt khám' }",
      "{ key: 'OrderStu', label: 'Trạng thái' }",
      "{ key: 'OrderAmt', label: 'Số tiền' }",
      "{ key: 'PayFee', label: 'Đã trả' }",
    ]) {
      expect(t).toContain(col);
    }
    // Section Order_GetList không có rowAction cần CardNo để thao tác;
    // keyword vẫn tra theo số thẻ do người dùng tự gõ (khóa đầu vào).
    expect(t).not.toContain('rowAction:');
    expect(t).toContain("{ name: 'keyword', label: 'Số đơn/thẻ/lượt khám' }");
  });

  it('payload Order_GetList không chứa CardNo/denied (mọi case, nested, rows/records), giữ nghiệp vụ', async () => {
    const restore = mockSettFetch({
      rows: [
        {
          Id: 1,
          OrderNo: 'DD1',
          OrderType: '1',
          CardNo: 'KH001',
          cardno: 'KH002',
          VisitNo: 'MZ1',
          OrderStu: '1',
          OrderAmt: 150000,
          PayFee: 150000,
          PayWay: '1',
          patid: '100000',
          CreatorCode: '000000',
          nested: { CARDNO: 'KH003', OrganizeId: 'org-1', je: 1 },
        },
      ],
      records: 1,
    });
    try {
      const result = await callSettParity('org', '000000', 'Order_GetList', {
        keyword: 'DD1',
      });
      expect(result.data).toEqual({
        rows: [
          {
            OrderNo: 'DD1',
            OrderType: '1',
            VisitNo: 'MZ1',
            OrderStu: '1',
            OrderAmt: 150000,
            PayFee: 150000,
            PayWay: '1',
            nested: { je: 1 },
          },
        ],
        records: 1,
      });
      const payload = JSON.stringify(result.data);
      for (const leaked of ['KH001', 'KH002', 'KH003', 'org-1', '100000']) {
        expect(payload).not.toContain(leaked);
      }
      expect(payload.toLowerCase()).not.toContain('cardno');
    } finally {
      restore();
    }
  });

  it('không strip diện rộng: HospiterRes_GetCardNoInfo giữ CardNo/patid cho Hủy thẻ', async () => {
    const rows = [{ CardNo: 'KH001', CardTypeName: 'The kham', hzxm: 'A', patid: '100000' }];
    const restore = mockSettFetch(rows);
    try {
      const result = await callSettParity('org', '000000', 'HospiterRes_GetCardNoInfo', {});
      expect(result.data).toEqual(rows);
    } finally {
      restore();
    }
    // Consumer nghiệp vụ thật giữ nguyên: cột + rowAction Hủy thẻ theo CardNo.
    const t = read('src/app/ho-so-benh-nhan/page.tsx');
    expect(t).toContain("{ key: 'CardNo', label: 'Số thẻ' }");
    expect(t).toContain("rowAction: { label: 'Hủy thẻ', action: 'HospiterRes_CardVoids', paramKey: 'CardNo', rowKey: 'CardNo'");
  });
});
