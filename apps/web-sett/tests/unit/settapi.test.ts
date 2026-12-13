import { describe, expect, it } from 'vitest';
import {
  getPatientLisReport,
  getPatientLisReportDetail,
  LisReportRowSchema,
  RegistrationListSchema,
  RegRecordRowSchema,
  SettApiCode,
  SettApiError,
} from '@/lib/settapi';

const ORG = '6d5752a7-234a-403e-aa1c-df8b45d3469f';

/** Mock fetch Sett.API: trả envelope {code,msg,data} với HTTP 200 như thật. */
function mockSettFetch(envelope: unknown) {
  const orig = globalThis.fetch;
  globalThis.fetch = (async () => ({ ok: true, json: async () => envelope })) as unknown as typeof fetch;
  return () => {
    globalThis.fetch = orig;
  };
}

describe('settapi.ts — envelope Sett.API + dữ liệu thật đã probe live', () => {
  it('mã code Sett.API: 10000 OK, 40004 không tìm thấy, 20000 lỗi', () => {
    expect(SettApiCode.OK).toBe(10000);
    expect(SettApiCode.NOT_FOUND).toBe(40004);
    expect(SettApiCode.ERROR).toBe(20000);
  });

  it('parse đúng payload thật của OutPatientRegistrationQuery (probe 2026-12-11)', () => {
    // 1 dòng thật từ Sett.API 7002 (mzh 2410120860003, "A Binh", Khoa Noi).
    const data = {
      list: [
        {
          mzh: '2410120860003',
          blh: '11000',
          jiuzhenbz: '1',
          ks: 'KS01',
          ksmc: 'Khoa Noi',
          brxm: 'A Binh',
          brxzmc: 'Tu chi tra',
          ghsj: '2024-10-12 17:08:11',
          mjzbz: '1',
          mjzbzValue: '普通门诊',
          queno: 3,
        },
      ],
      pagination: { page: 1, rows: 5, records: 1, total: 1 },
    };
    const parsed = RegistrationListSchema.parse(data);
    expect(parsed.list).toHaveLength(1);
    expect(parsed.list[0]?.mzh).toBe('2410120860003');
    expect(parsed.pagination?.records).toBe(1);
  });

  it('parse đúng payload thật của OutpatRegRecord (kh=10000, tiền ghf/zlf thật)', () => {
    const row = {
      mzh: '2410221740001',
      kh: '10000',
      xm: 'A Binh',
      blh: '11000',
      ghf: 0.0,
      zlf: 5.0,
      ghrq: '2024-10-22 17:33:16',
      brxz: '0',
    };
    const parsed = RegRecordRowSchema.parse(row);
    expect(parsed.zlf).toBe(5);
    expect(parsed.ghf).toBe(0);
  });

  it('danh sách rỗng vẫn parse được (0 ca chờ khám là kết quả đúng)', () => {
    const parsed = RegistrationListSchema.parse({ list: [], pagination: { page: 1, rows: 10, records: 0, total: 0 } });
    expect(parsed.list).toHaveLength(0);
    expect(parsed.pagination?.records).toBe(0);
  });

  it('LisReportRowSchema passthrough: không đoán field (cột thật chỉ biết khi có dòng)', () => {
    // Dòng giả định đúng dạng `select *` từ Lis_Report_MZ — schema giữ nguyên mọi key.
    const parsed = LisReportRowSchema.parse({ sqdh: 'SQ001', xh: 1, ghnm: 'GH001', kq: 5.2 });
    expect(parsed).toEqual({ sqdh: 'SQ001', xh: 1, ghnm: 'GH001', kq: 5.2 });
  });

  it('getPatientLisReport: code 10000 trả đúng mảng dòng (mock fetch Sett.API)', async () => {
    const restore = mockSettFetch({
      code: 10000,
      msg: '',
      data: [{ sqdh: 'SQ001', xh: 1 }],
      sub_code: '',
      sub_msg: '',
    });
    try {
      const rows = await getPatientLisReport(ORG, { ywlx: '1', mzh: '2410120860003' });
      expect(rows).toHaveLength(1);
      expect(rows[0]?.sqdh).toBe('SQ001');
    } finally {
      restore();
    }
  });

  it('getPatientLisReport: code 40004 ném SettApiError (BFF chuyển thành danh sách rỗng)', async () => {
    const restore = mockSettFetch({
      code: 40004,
      msg: 'Không tìm thấy báo cáo xét nghiệm',
      data: null,
      sub_code: 'SETT_FAIL',
      sub_msg: '',
    });
    try {
      await expect(getPatientLisReport(ORG, { ywlx: '1', mzh: '2410120860003' })).rejects.toBeInstanceOf(SettApiError);
      await expect(getPatientLisReport(ORG, { ywlx: '1', mzh: '2410120860003' })).rejects.toMatchObject({
        code: 40004,
      });
    } finally {
      restore();
    }
  });

  it('getPatientLisReportDetail: code 10000 trả đúng mảng chi tiết (mock fetch)', async () => {
    const restore = mockSettFetch({
      code: 10000,
      msg: '',
      data: [{ sqdh: 'SQ001', xh: 1, xmmc: 'Huyết học' }],
      sub_code: '',
      sub_msg: '',
    });
    try {
      const rows = await getPatientLisReportDetail(ORG, 'SQ001', '1');
      expect(rows).toHaveLength(1);
      expect(rows[0]?.sqdh).toBe('SQ001');
    } finally {
      restore();
    }
  });

  it('getPatientLisReportDetail: code 40004 ném SettApiError 40004 (không có chi tiết)', async () => {
    const restore = mockSettFetch({
      code: 40004,
      msg: 'Không tìm thấy chi tiết báo cáo xét nghiệm',
      data: null,
      sub_code: 'SETT_FAIL',
      sub_msg: '',
    });
    try {
      await expect(getPatientLisReportDetail(ORG, 'NOPE', '1')).rejects.toMatchObject({ code: 40004 });
    } finally {
      restore();
    }
  });
});
