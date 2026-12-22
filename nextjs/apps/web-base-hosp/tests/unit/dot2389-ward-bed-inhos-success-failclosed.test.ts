import { afterEach, describe, expect, it, vi } from 'vitest';
import { getInHosPatients, SettApiError } from '@/lib/ward-bed';

// dot-2389 (Worker C2, nhom to-chuc/nguoi-dung/khu-giuong) — Partial
// khu-giuong/BN noi tru: getInHosPatients nuot SUCCESS+data null/
// thieu/[] thanh rong gia.
// Spec .NET doi chieu truc tiep:
// - Sett.API PatientAnonService.InHosPatientQuery (cs:73-102):
//   rows = SettDb.Read(cmd); rows.Count == 0 ->
//   ResponseBaseOld.Fail("Khong tim thay ban ghi lien quan")
//   (code FAIL=40004, BookingModels.cs:12,45-48, data=null);
//   chi rows.Count > 0 moi ResponseBaseOld.Ok(rows)
//   (code SUCCESS=10000, cs:33-36).
// => code 10000 luon kem data la mang KHONG rong; SUCCESS +
// data null/thieu/[]/khong-mang la payload lech spec (upstream
// hong), khong phai "khong co BN noi tru".
// Truoc dot-2389: `z.array(...).parse(env.data ?? [])` nuot
// null/thieu thanh [] -> BFF /api/noi-tru/benh-nhan tra 200
// found:false/total:0 gia, che loi upstream; [] cung vay.
// Ranh gioi giu nguyen: FAIL 40004 that (0 dong) van nem
// SettApiError code 40004 de route tra rong trung thuc
// found:false; SUCCESS + >=1 dong hop le tra nguyen rows.
describe('dot-2389 web-base-hosp InHosPatientQuery SUCCESS fail-closed', () => {
  const row = { zyh: '01000', xm: 'Benh Nhan A', cw: '01', bqmc: 'Khu 1' };

  function mockEnvelope(env: unknown) {
    // settApiUrl() doc env truoc fetch; fetch da mock nen URL gia.
    process.env.SETT_API_URL = 'http://127.0.0.1:7002';
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: true, status: 200, json: async () => env })),
    );
  }

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('SUCCESS + data null/thieu/[]/khong-mang -> throw, khong rong gia, khong phai 40004', async () => {
    for (const data of [null, undefined, [], {}, 'x', 0]) {
      mockEnvelope({ code: 10000, msg: '', data, sub_code: '', sub_msg: '' });
      const err = await getInHosPatients('org-1').catch((e: unknown) => e);
      expect(err, JSON.stringify(data)).toBeInstanceOf(Error);
      expect(
        err instanceof SettApiError ? err.code : null,
        JSON.stringify(data),
      ).not.toBe(40004);
    }
  });

  it('SUCCESS + >=1 dong hop le -> tra nguyen rows', async () => {
    mockEnvelope({ code: 10000, msg: '', data: [row], sub_code: '', sub_msg: '' });
    const rows = await getInHosPatients('org-1');
    expect(rows).toHaveLength(1);
    expect(rows[0]?.zyh).toBe('01000');
  });

  it('FAIL 40004 that (0 dong) -> SettApiError 40004 de route tra rong trung thuc', async () => {
    mockEnvelope({
      code: 40004,
      msg: 'Không tìm thấy bản ghi liên quan',
      data: null,
      sub_code: 'SETT_FAIL',
      sub_msg: '',
    });
    const err = await getInHosPatients('org-1').catch((e: unknown) => e);
    expect(err).toBeInstanceOf(SettApiError);
    expect((err as SettApiError).code).toBe(40004);
  });
});
