import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { getOrderQuery } from '@/lib/settapi';

/**
 * dot-1353 (đóng residual dot-1345, quyết định controller): số thẻ là định
 * danh nhạy cảm — bảng động/CSV đã ẩn CardNo theo denylist dot-1338, nay bỏ
 * nốt cột tường minh 'Số thẻ' ở OrderSearch và ngoại lệ keep CardNo trong
 * getOrderQuery để payload /api/sett/orders strip hết denied.
 * Consumer orders đã rà độc lập: ItemizedStatement + PatientLookup chỉ
 * render cột động (columnsOf, denylist ẩn CardNo) và đọc OrderNo cho chi
 * tiết; cardNo ở cả 3 nơi chỉ còn là khóa tra cứu đầu vào do người dùng gõ.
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

describe('dot-1353 Sett orders bỏ CardNo', () => {
  it('OrderSearch không còn cột CardNo/Số thẻ, các cột còn lại nguyên', () => {
    const t = read('src/components/OrderSearch.tsx');
    expect(t).not.toContain("{ key: 'CardNo'");
    expect(t).not.toContain("header: 'Số thẻ'");
    expect(t).not.toContain("val(r, 'CardNo')");
    for (const col of [
      "{ key: 'OrderNo', header: 'Số đơn', render: (r) => val(r, 'OrderNo') }",
      "{ key: 'VisitNo', header: 'Số khám', render: (r) => val(r, 'VisitNo') }",
      "{ key: 'OrderStu', header: 'Trạng thái', render: (r) => val(r, 'OrderStu') }",
      "{ key: 'OrderAmt', header: 'Tổng tiền', render: (r) => val(r, 'OrderAmt') }",
    ]) {
      expect(t).toContain(col);
    }
    // Khóa tra cứu đầu vào giữ nguyên (người dùng tự gõ số thẻ của mình).
    expect(t).toContain("['cardNo', 'Số thẻ']");
  });

  it('payload orders không chứa CardNo (mọi case, kể cả nested), giữ nghiệp vụ', async () => {
    const restore = mockSettFetch([
      {
        OrderNo: 'DD1',
        CardNo: 'KH001',
        cardno: 'KH002',
        VisitNo: 'MZ1',
        OrderAmt: 150000,
        OrganizeId: 'org-1',
        nested: { CARDNO: 'KH003', je: 1 },
      },
    ]);
    try {
      const rows = (await getOrderQuery('org', { CardNo: 'KH001' })) as Record<string, unknown>[];
      expect(rows).toEqual([
        { OrderNo: 'DD1', VisitNo: 'MZ1', OrderAmt: 150000, nested: { je: 1 } },
      ]);
      const payload = JSON.stringify(rows);
      for (const leaked of ['KH001', 'KH002', 'KH003', 'org-1']) {
        expect(payload).not.toContain(leaked);
      }
      expect(payload.toLowerCase()).not.toContain('cardno');
    } finally {
      restore();
    }
  });

  it('getOrderQuery không còn ngoại lệ keep CardNo trong source', () => {
    const t = read('src/lib/settapi.ts');
    expect(t).not.toContain("['CardNo']");
  });
});
