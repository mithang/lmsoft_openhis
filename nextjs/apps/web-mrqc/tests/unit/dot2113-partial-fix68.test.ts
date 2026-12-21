import { describe, expect, it } from 'vitest';
import { ApplyListSchema } from '@/lib/mrqc-api';
import { normalizeGrid, normalizeSysLog } from '@/lib/sso-admin';

// dot-2113 (partial-fix68): ApplyList total/page/records nullableNum
// trần (lẻ/âm/1e21 qua, records<dòng thật, dòng rác ném vỡ) +
// sso-admin normalizeGrid floor finite (1e21/lẻ qua, records<dòng,
// dòng rác thành dòng trắng) — mẫu dot-2108/2111/2112, spec
// Pagination.cs int? records/total/page.
// dot-2248: đảo lọc lặng dòng rác ApplyList (dot-2113) sang
// fail-closed — spec QcController.cs:53-72 + ApplyAndCommon.cs:
// 26/68-73 ToPageList<MedicalApplyVo>, xem test dot2248.
describe('dot-2113 web-mrqc grid guard (partial-fix68)', () => {
  it('ApplyList: hợp lệ giữ nguyên', () => {
    const v = ApplyListSchema.parse({
      rows: [{ Id: '1', PatName: 'A' }],
      total: 5,
      page: 2,
      records: 41,
    });
    expect(v).toMatchObject({ total: 5, page: 2, records: 41 });
    expect(v.rows[0]?.PatName).toBe('A');
  });

  it('ApplyList: lẻ/âm/1e21/chuỗi lùi dòng thật/trang 1, records chốt >= dòng', () => {
    expect(
      ApplyListSchema.parse({ rows: [{}, {}], total: 3.9, page: 0, records: 1 }),
    ).toMatchObject({ total: 2, page: 1, records: 2 });
    expect(
      ApplyListSchema.parse({ rows: [{}], total: 0, page: 1e21, records: 0 }),
    ).toMatchObject({ total: 1, page: 1, records: 1 });
    expect(ApplyListSchema.parse({ rows: [], total: -1, records: 'x' })).toMatchObject({
      total: 0,
      page: 1,
      records: 0,
    });
  });

  it('ApplyList: dòng null/số/chuỗi/mảng lồng fail-closed (dot-2248, không lọc lặng)', () => {
    for (const junk of [null, 'x', 5, [1], true]) {
      expect(ApplyListSchema.safeParse({
        rows: [{ Id: '1' }, junk, { Id: '2' }],
        total: 1,
        page: 1,
        records: 2,
      }).success, String(junk)).toBe(false);
    }
    const v = ApplyListSchema.parse({
      rows: [{ Id: '1' }, { Id: '2' }],
      total: 1,
      page: 1,
      records: 2,
    });
    expect(v.rows.map((r) => r.Id)).toEqual(['1', '2']);
  });

  it('normalizeGrid: hợp lệ giữ, 1e21/lẻ/âm/dòng rác -> lỗi (dot-2164 fail-closed)', () => {
    expect(
      normalizeGrid({ rows: [{ Id: '1', Account: 'a' }], total: 3, page: 2, records: 41 }, normalizeSysLog),
    ).toMatchObject({ total: 3, page: 2, records: 41 });
    expect(() => normalizeGrid(
      { rows: [{ Id: '1' }, null, 'x', [1]], total: 1e21, page: 2.5, records: 0 },
      normalizeSysLog,
    )).toThrow('không đúng định dạng');
    expect(() => normalizeGrid(null, normalizeSysLog)).toThrow('không đúng định dạng');
    expect(normalizeGrid({ rows: [], total: 0, page: 1, records: 0 }, normalizeSysLog))
      .toEqual({ rows: [], total: 0, page: 1, records: 0 });
  });
});
