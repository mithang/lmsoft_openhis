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
  it('pagination hợp lệ + thiếu/null giữ nguyên', () => {
    const ok = RegistrationListSchema.parse({
      list: [],
      pagination: { page: 1, rows: 50, records: 3, total: 1 },
    });
    expect(ok.pagination).toEqual({ page: 1, rows: 50, records: 3, total: 1 });
    expect(RegistrationListSchema.parse({ list: [], pagination: null }).pagination).toBeNull();
    expect(RegistrationListSchema.parse({ list: [] }).pagination).toBeUndefined();
    expect(
      RegistrationListSchema.parse({ list: [], pagination: { records: 0, total: 0 } }).pagination,
    ).toEqual({ records: 0, total: 0 });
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
