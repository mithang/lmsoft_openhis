import { describe, expect, it } from 'vitest';
import { asArray, normalizeGrid } from '@/lib/mrms-api';
import { normalizeReportData } from '@/components/MrmsParity';

// dot-2111 (partial-fix66): total/page/records typeof number trần ở
// normalizeGrid (lib) + cast trần ReportData ở ParityReport —
// âm/lẻ/Infinity/1e21 thành tổng giả, groups object/group null/
// name object crash render. Backend: Pagination.cs int +
// ReportStatsController Count()/chuỗi/avgDays double.
// dot-2215 (partial-fix167): normalizeReportData đổi fail-closed
// theo ReportStatsController.Query — chi tiết ở
// dot2215-partial-fix167.test.ts.
// dot-2178 (partial-fix131): normalizeGrid/asArray đổi fail-closed
// theo ParityPaging/Pagination.cs — hỏng/lọc lặng thành lỗi tường
// minh, không fallback/Math.max. Chi tiết ở
// dot2178-partial-fix131.test.ts.
describe('dot-2111 web-mrms grid/report guard (partial-fix66)', () => {
  it('normalizeGrid: hợp lệ giữ nguyên, hỏng -> lỗi (dot-2178 fail-closed)', () => {
    expect(normalizeGrid({ rows: [{ a: 1 }], total: 5, page: 2, records: 9 })).toEqual({
      rows: [{ a: 1 }], total: 5, page: 2, records: 9,
    });
    expect(() => normalizeGrid({ rows: [{}, {}], total: -5, page: 0, records: Number.POSITIVE_INFINITY }))
      .toThrow('không đúng định dạng');
    expect(() => normalizeGrid({ rows: [{}], total: 3.9, page: 2.5, records: 1e21 }))
      .toThrow('không đúng định dạng');
    expect(() => normalizeGrid({ rows: [{}, {}, {}], total: 1, page: 1, records: 2 }))
      .toThrow('không đúng định dạng');
    expect(normalizeGrid({ rows: [], total: 0, page: 1, records: 0 }))
      .toEqual({ rows: [], total: 0, page: 1, records: 0 });
    expect(() => normalizeGrid(null)).toThrow('không đúng định dạng');
  });

  it('normalizeGrid/asArray: dòng null/chuỗi/số/mảng lồng -> lỗi, không lọc lặng', () => {
    const rows = [{ a: 1 }, null, 'x', 5, [1], { b: 2 }];
    expect(() => normalizeGrid({ rows, total: 2, page: 1, records: 2 }))
      .toThrow('không đúng định dạng');
    expect(() => asArray(rows)).toThrow('không đúng định dạng');
    expect(asArray([{ a: 1 }, { b: 2 }])).toEqual([{ a: 1 }, { b: 2 }]);
    expect(asArray([])).toEqual([]);
    expect(() => asArray(null)).toThrow('không đúng định dạng');
  });

  it('normalizeReportData: hợp lệ giữ nguyên, hỏng -> lỗi (dot-2215 fail-closed)', () => {
    expect(normalizeReportData({
      report: 'ward', total: 10, totalAll: 12, archived: 3, deaths: 1,
      groups: [
        { name: ' Khoa Nội ', count: 4, avgDays: 5.25 },
        { name: 'Khoa Ngoại', count: 6, avgDays: 0 },
      ],
      note: ' ghi chú ',
    })).toEqual({
      total: 10, totalAll: 12, archived: 3, deaths: 1,
      groups: [
        { name: 'Khoa Nội', code: undefined, count: 4, avgDays: 5.25 },
        { name: 'Khoa Ngoại', code: undefined, count: 6, avgDays: 0 },
      ],
      note: 'ghi chú',
    });
    // dot-2215: rác không còn thành rỗng/undefined (UI hiện 0 giả).
    // Chi tiết invariant theo nhánh ở dot2215-partial-fix167.test.ts.
    expect(() => normalizeReportData({
      report: 'ward', total: -1, totalAll: 1.5, archived: Number.POSITIVE_INFINITY,
      deaths: '2', groups: { name: 'x' }, note: { x: 1 },
    })).toThrow('không đúng định dạng');
    expect(() => normalizeReportData(null)).toThrow('không đúng định dạng');
    expect(() => normalizeReportData([{ total: 5 }])).toThrow('không đúng định dạng');
  });
});
