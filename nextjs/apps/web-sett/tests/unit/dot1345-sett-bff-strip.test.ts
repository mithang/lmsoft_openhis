import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { contactIdentityFromRow } from '@/lib/contact-identity';
import { stripDeniedDynamicColumns } from '@/lib/dynamic-columns';
import {
  getInHosBillUnpaid,
  getOrderDetailQuery,
  getOrderQuery,
  getOutPatientRegistration,
  getPatientLisReport,
  getPatientLisReportDetail,
} from '@/lib/settapi';

/**
 * dot-1345 (residual dot-1338): denylist dot-1338 chỉ chặn hiển thị bảng
 * động + CSV/print; payload BFF vẫn mang OrganizeId/CardNo/sfzh/zjh/token.
 * Nay strip ở tầng BFF (settapi getter) cho đúng 5 endpoint nuôi bảng động
 * đã rà consumer: in-hos-bill-unpaid, orders, order-detail, lis-report,
 * lis-report-detail. KHÔNG strip mù: registration giữ zjh cho khối danh
 * tính tường minh (contact-identity.ts đọc sections.registration), và
 * orders giữ riêng CardNo vì OrderSearch khai báo cột 'Số thẻ' tường minh
 * từ chính endpoint đó — CardNo ở endpoint động khác vẫn bị strip.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

/** Mock fetch Sett.API: envelope {code,msg,data} HTTP 200 như thật. */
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

const DIRTY_ROW = {
  OrganizeId: 'org-1',
  CardNo: 'KH001',
  sfzh: '001122',
  zjh: '001122',
  accessToken: 'tok-1',
  UserPwd: 'pwd-1',
  patid: 42,
  CreatorCode: 'app',
  kh: '10000',
  zyh: '01000',
  mzh: 'MZ1',
  sqdh: 'SQ1',
  birth: '2000-01-01',
  OrderNo: 'DD1',
  je: 50000,
};
const CLEAN_KEYS = ['kh', 'zyh', 'mzh', 'sqdh', 'birth', 'OrderNo', 'je'];

describe('dot-1345 Sett strip payload BFF bảng động', () => {
  it('lis-report + lis-detail + in-hos-bill-unpaid + order-detail: strip hết denied kể cả CardNo, giữ nghiệp vụ', async () => {
    const restore = mockSettFetch([DIRTY_ROW]);
    try {
      const calls = [
        () => getPatientLisReport('org', { ywlx: '1', mzh: 'MZ1' }),
        () => getPatientLisReportDetail('org', 'SQ1', '1'),
        () => getInHosBillUnpaid('org', { zyh: '01000' }),
        () => getOrderDetailQuery('org', 'DD1'),
      ];
      for (const call of calls) {
        const rows = (await call()) as Record<string, unknown>[];
        expect(Object.keys(rows[0] ?? {})).toEqual(CLEAN_KEYS);
        const payload = JSON.stringify(rows);
        for (const leaked of ['org-1', 'KH001', '001122', 'tok-1', 'pwd-1']) {
          expect(payload).not.toContain(leaked);
        }
      }
    } finally {
      restore();
    }
  });

  it('orders: strip OrganizeId/sfzh/zjh/token/patid nhưng GIỮ CardNo tường minh của OrderSearch', async () => {
    const restore = mockSettFetch([DIRTY_ROW]);
    try {
      const rows = (await getOrderQuery('org', { VisitNo: 'MZ1' })) as Record<string, unknown>[];
      expect(Object.keys(rows[0] ?? {})).toEqual(['CardNo', ...CLEAN_KEYS]);
      const payload = JSON.stringify(rows);
      for (const leaked of ['org-1', '001122', 'tok-1', 'pwd-1']) {
        expect(payload).not.toContain(leaked);
      }
      // Chứng minh consumer tường minh thật: cột 'Số thẻ' đọc CardNo.
      expect(read('src/components/OrderSearch.tsx')).toContain(
        "{ key: 'CardNo', header: 'Số thẻ', render: (r) => val(r, 'CardNo') }",
      );
    } finally {
      restore();
    }
  });

  it('khối danh tính tường minh không vỡ: registration KHÔNG strip, zjh còn cho contact-identity', async () => {
    const restore = mockSettFetch({
      list: [{ mzh: 'MZ1', brxm: 'A Binh', zjh: '001122', birth: '2000-01-01', kh: '10000' }],
      pagination: { page: 1, rows: 10, records: 1, total: 1 },
    });
    try {
      const data = await getOutPatientRegistration('MZ1', 1, 10);
      const row = data.list[0] as Record<string, unknown>;
      expect(row.zjh).toBe('001122');
      // Đường riêng: PatientLookup lấy identity từ sections.registration.
      expect(contactIdentityFromRow(row).zjh).toBe('001122');
      expect(read('src/components/PatientLookup.tsx')).toContain(
        'contactIdentityFromRow(sections.registration.rows[0])',
      );
    } finally {
      restore();
    }
  });

  it('helper đệ quy nested/array, không mutate input, keep không phân biệt hoa/thường', () => {
    const input = {
      kh: '10000',
      nested: { OrganizeId: 'org-1', sqdh: 'SQ1', deep: [{ sfzh: '001', je: 1 }] },
      list: [{ CardNo: 'KH001', mzh: 'MZ1' }, { token: 't', zyh: '01000' }],
      plain: 7,
      nil: null,
    };
    const snapshot = JSON.stringify(input);
    expect(stripDeniedDynamicColumns(input)).toEqual({
      kh: '10000',
      nested: { sqdh: 'SQ1', deep: [{ je: 1 }] },
      list: [{ mzh: 'MZ1' }, { zyh: '01000' }],
      plain: 7,
      nil: null,
    });
    expect(JSON.stringify(input)).toBe(snapshot);
    expect(stripDeniedDynamicColumns([{ cardno: 'KH001', OrganizeId: 'o' }], ['CardNo'])).toEqual([
      { cardno: 'KH001' },
    ]);
    expect(stripDeniedDynamicColumns([])).toEqual([]);
  });
});
