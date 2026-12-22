/**
 * dot-2090 partial-fix45 — RegistrationListSchema.pagination từng là
 * z.number() trần: page/rows/records/total vô cực (JSON 1e999), âm hay
 * thập phân lọt thành phân trang giả. Backend PatientQueryService
 * clamp page/rows >= 1 và records/total là int >= 0, nên guard
 * int/min(1)/nonnegative không đổi payload hợp lệ (mẫu
 * parseSchedulePagination dot-1593, total dot-2082).
 */
import { RegistrationListSchema } from '../sett-api';

describe('dot-2090 mobile pagination guard', () => {
  it('pagination đủ spec giữ nguyên; null/thiếu/thiếu field fail-closed (dot-2384)', () => {
    // dot-2384: PatientQueryService luôn dựng pagination đủ 6 field —
    // lock cũ "thiếu/null giữ nguyên" của dot-2090 lệch spec, nay siết.
    const full = { page: 1, rows: 50, sidx: 'operatingTime', sord: '', records: 3, total: 1 };
    const ok = RegistrationListSchema.parse({ list: [], pagination: full });
    expect(ok.pagination).toEqual(full);
    expect(RegistrationListSchema.safeParse({ list: [], pagination: null }).success).toBe(false);
    expect(RegistrationListSchema.safeParse({ list: [] }).success).toBe(false);
    expect(
      RegistrationListSchema.safeParse({ list: [], pagination: { records: 0, total: 0 } }).success,
    ).toBe(false);
  });

  it('page/rows/records/total vô cực/âm/thập phân/0-sai-ngưỡng fail-closed', () => {
    for (const pagination of [
      { page: Infinity },
      { page: 0 },
      { page: 1.5 },
      { rows: -20 },
      { rows: 2.5 },
      { records: -1 },
      { records: Infinity },
      { total: -1 },
      { total: 0.5 },
      { total: Infinity },
    ]) {
      expect(RegistrationListSchema.safeParse({ list: [], pagination }).success).toBe(false);
    }
  });
});
