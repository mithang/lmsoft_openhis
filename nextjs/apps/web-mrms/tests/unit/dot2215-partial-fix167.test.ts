import { describe, expect, it } from 'vitest';
import { normalizeReportData } from '@/components/MrmsParity';

// dot-2215 (partial-fix167, verify207): normalizeReportData fail-closed
// theo ReportStatsController.Query (MRMS.API) — BFF /api/mrms/parity
// passthrough data sau stripSensitive. Trước dot-2215 payload lệch spec
// bị lọc lặng thành groups=[]/undefined rồi UI hiện 0/"Không có dữ
// liệu" giả. Spec: {report,total=rows.Count,totalAll=all.Count,
// archived/deaths=rows.Count(...)<=total,groups=List GroupBy
// (name key fallback không rỗng, count>=1, code disease nullable,
// avgDays ward/inpatient/hospital),note cố định}.
const NOTE = 'Thống kê từ dữ liệu gốc mr_basy của MRMS';
const base = {
  report: 'ward', total: 10, totalAll: 12, archived: 3, deaths: 1,
  groups: [
    { name: ' Khoa Nội ', count: 4, avgDays: 5.25 },
    { name: 'Khoa Ngoại', count: 6, avgDays: 0 },
  ],
  note: ` ${NOTE} `,
};

describe('dot-2215 web-mrms normalizeReportData fail-closed (partial-fix167)', () => {
  it('hợp lệ giữ nguyên: trim name/note, avgDays lẻ/0, sum==total', () => {
    expect(normalizeReportData(base)).toEqual({
      total: 10, totalAll: 12, archived: 3, deaths: 1,
      groups: [
        { name: 'Khoa Nội', code: undefined, count: 4, avgDays: 5.25 },
        { name: 'Khoa Ngoại', code: undefined, count: 6, avgDays: 0 },
      ],
      note: NOTE,
    });
  });

  it('rỗng thật giữ nguyên: total=0/groups=[] mọi nhánh ràng buộc total', () => {
    for (const report of ['summary', 'homepage', 'ward', 'disease', 'death']) {
      expect(normalizeReportData({
        report, total: 0, totalAll: 5, archived: 0, deaths: 0, groups: [], note: NOTE,
      }).groups).toEqual([]);
    }
  });

  it('disease: code null/rỗng hợp lệ; death tập con sum<total hợp lệ', () => {
    expect(normalizeReportData({
      report: 'disease', total: 3, totalAll: 3, archived: 0, deaths: 0,
      groups: [
        { name: 'Viêm phổi', code: 'J18', count: 2 },
        { name: '(chưa ghi chẩn đoán)', code: null, count: 1 },
      ],
      note: NOTE,
    }).groups).toEqual([
      { name: 'Viêm phổi', code: 'J18', count: 2, avgDays: undefined },
      { name: '(chưa ghi chẩn đoán)', code: undefined, count: 1, avgDays: undefined },
    ]);
    expect(normalizeReportData({
      report: 'death', total: 10, totalAll: 10, archived: 0, deaths: 2,
      groups: [{ name: 'Suy hô hấp', count: 2 }], note: NOTE,
    }).total).toBe(10);
  });

  it('operation/opregister: groups từ mr_basy_ss, không ràng buộc total', () => {
    expect(normalizeReportData({
      report: 'opregister', total: 0, totalAll: 0, archived: 0, deaths: 0,
      groups: [{ name: 'Cắt ruột thừa', count: 7 }], note: NOTE,
    }).groups).toHaveLength(1);
  });

  it('payload không phải object/thiếu field -> lỗi, không rỗng/0 giả', () => {
    for (const bad of [null, undefined, [], [{ total: 5 }], 'x', 5,
      { ...base, report: undefined }, { ...base, note: undefined },
      { ...base, note: '  ' }, { ...base, note: { x: 1 } },
      { ...base, groups: undefined }, { ...base, groups: { name: 'x' } },
      { ...base, total: undefined }]) {
      expect(() => normalizeReportData(bad)).toThrow('không đúng định dạng');
    }
  });

  it('count tổng âm/lẻ/chuỗi/Infinity + invariant total/archived/deaths -> lỗi', () => {
    for (const bad of [
      { ...base, total: -1 }, { ...base, totalAll: 1.5 },
      { ...base, archived: Number.POSITIVE_INFINITY }, { ...base, deaths: '2' },
      { ...base, total: 13 }, // total > totalAll
      { ...base, archived: 11 }, // archived > total
      { ...base, deaths: 11 }, // deaths > total
    ]) {
      expect(() => normalizeReportData(bad)).toThrow('không đúng định dạng');
    }
  });

  it('group rác/name rỗng/count<1/code object/avgDays hỏng -> lỗi, không lọc lặng', () => {
    const withGroups = (groups: unknown) => ({ ...base, groups });
    for (const bad of [
      withGroups([null, ...base.groups]),
      withGroups(['x', ...base.groups]),
      withGroups([[{ name: 'x' }], ...base.groups]),
      withGroups([{ name: { x: 1 }, count: 10, avgDays: 1 }]),
      withGroups([{ name: '  ', count: 10, avgDays: 1 }]),
      withGroups([{ name: 'Khoa Nội', count: 0, avgDays: 1 }]),
      withGroups([{ name: 'Khoa Nội', count: -3, avgDays: 1 }]),
      withGroups([{ name: 'Khoa Nội', count: 10.5, avgDays: 1 }]),
      withGroups([{ name: 'Khoa Nội', code: { x: 1 }, count: 10, avgDays: 1 }]),
      withGroups([{ name: 'Khoa Nội', count: 10, avgDays: -2 }]),
      withGroups([{ name: 'Khoa Nội', count: 10, avgDays: Number.NaN }]),
      withGroups([{ name: 'Khoa Nội', count: 10 }]), // ward thiếu avgDays
      withGroups([{ name: 'Khoa Nội', count: 10, avgDays: null }]),
    ]) {
      expect(() => normalizeReportData(bad)).toThrow('không đúng định dạng');
    }
  });

  it('invariant sum groups theo nhánh -> lỗi khi lệch', () => {
    // ward/summary: sum != total (thiếu/thừa) đều lệch GroupBy toàn bộ rows
    expect(() => normalizeReportData({ ...base, total: 9, archived: 3 }))
      .toThrow('không đúng định dạng');
    expect(() => normalizeReportData({
      report: 'summary', total: 0, totalAll: 0, archived: 0, deaths: 0,
      groups: [{ name: 'Tốt', count: 1 }], note: NOTE,
    })).toThrow('không đúng định dạng');
    // death: sum > total
    expect(() => normalizeReportData({
      report: 'death', total: 1, totalAll: 1, archived: 0, deaths: 1,
      groups: [{ name: 'x', count: 2 }], note: NOTE,
    })).toThrow('không đúng định dạng');
    // disease <100 group mà sum != total; >100 group vượt Take(100)
    expect(() => normalizeReportData({
      report: 'disease', total: 10, totalAll: 10, archived: 0, deaths: 0,
      groups: [{ name: 'J18', code: 'J18', count: 4 }], note: NOTE,
    })).toThrow('không đúng định dạng');
    const many = Array.from({ length: 101 }, (_, i) => ({ name: `g${i}`, count: 1 }));
    expect(() => normalizeReportData({
      report: 'disease', total: 101, totalAll: 101, archived: 0, deaths: 0,
      groups: many, note: NOTE,
    })).toThrow('không đúng định dạng');
    expect(() => normalizeReportData({
      report: 'operation', total: 0, totalAll: 0, archived: 0, deaths: 0,
      groups: many, note: NOTE,
    })).toThrow('không đúng định dạng');
    // disease đúng 100 group bị Take cắt: sum<total hợp lệ
    expect(normalizeReportData({
      report: 'disease', total: 500, totalAll: 500, archived: 0, deaths: 0,
      groups: many.slice(0, 100), note: NOTE,
    }).groups).toHaveLength(100);
  });
});
