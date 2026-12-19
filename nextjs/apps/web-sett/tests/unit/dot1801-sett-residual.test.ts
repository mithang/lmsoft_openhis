import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { bffCount, bffObject, bffObjectRows } from '@/lib/bff-envelope';

/**
 * dot-1801 Sett residual (stacked dot-1796 b8095a812, base V2.2 544f734ca;
 * verify dot-1796 CONDITIONAL PASS xuat hien truoc commit: fix-forward
 * test-only 4 assert stale QueueBoard + 2 anchor slice da ap o vong nay).
 * Residual dot-1796 ghi: AdminOpsDashboard fetchJson<T> generic cast —
 * chứng minh được consumer guard đầy đủ (calls là Promise<unknown>[],
 * registration obj?.list Array.isArray + bffObjectRows, 5 nguồn mảng
 * Array.isArray + bffObjectRows, 2 total Number.isInteger >= 0) nên
 * generic chỉ là type nói dối -> fetchJson(url): Promise<unknown>.
 * Cùng lớp nested-list cast còn sót: (json.data as { list }) ở
 * Kiosk/Patient/Record/Upcoming/Visit + data?: { list; pagination } ở
 * DeptWaiting/Registration/OpsDashboard -> data unknown + bffObject.
 * Data mảng/chuỗi/số/bool/null vào cùng nhánh lỗi/rỗng như guard cũ;
 * pagination lạ fallback số dòng thật như cũ; payload/endpoint không đổi.
 * Fix-forward test stale dot-1796 làm đỏ: dot1602/dot1747/dot1754 khóa
 * literal QueueBoard cũ (json.data.pagination/const list = json.data.list/
 * filter tay) + lock dot1611/1734/1770/1778 theo shape mới, không nới lỏng.
 * Residual ghi vòng sau/parent: catalogue select-* denylist, svcOrganizeId,
 * formatCellValue package, hosp-api token/code/msg type (file credential,
 * không đụng vòng này).
 */

const src = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const count = (s: string, needle: string) => s.split(needle).length - 1;

const LIST_CAST_FILES = [
  'KioskLookup',
  'PatientLookup',
  'RecordSummary',
  'UpcomingAppointments',
  'VisitTimeline',
];

describe('dot-1801 AdminOpsDashboard fetchJson hết generic cast', () => {
  const s = src('src/components/AdminOpsDashboard.tsx');

  it('fetchJson trả unknown, 8 call site không generic, URL giữ nguyên', () => {
    expect(s).toContain('async function fetchJson(url: string): Promise<unknown> {');
    expect(s).toContain('return json.data;');
    expect(s).not.toContain('fetchJson<');
    expect(s).not.toContain('json.data as T');
    expect(count(s, "fetchJson('/api/")).toBe(8);
    expect(s).toContain("fetchJson('/api/sett/registration?rows=50&page=1')");
    expect(s).toContain("fetchJson('/api/sett/reg-record?kh=10000')");
    expect(s).toContain("fetchJson('/api/danh-muc/khu-theo-khoa')");
  });

  it('consumer guard giữ nguyên: list/mảng/total nguyên không âm', () => {
    expect(s).toContain('const calls: [SourceKey, Promise<unknown>][]');
    expect(s).toContain('Array.isArray(obj?.list) ? bffObjectRows<OpdRow>(obj.list) : null');
    expect(count(s, 'Array.isArray(v) ? bffObjectRows<')).toBe(5);
    expect(count(s, 'Number.isInteger(obj.total)')).toBe(2);
    expect(s).toContain('if (nextErrors.length === 0) setLastUpdated(new Date());');
  });
});

describe('dot-1801 nested list cast -> bffObject (5 file)', () => {
  it.each(LIST_CAST_FILES)('%s: hết json.data as { list }, guard bffObject', (f) => {
    const s = src(`src/components/${f}.tsx`);
    expect(s).not.toContain('json.data as { list');
    expect(s).toContain('Array.isArray(bffObject(json.data)?.list)');
    expect(s).toContain('bffObjectRows<Row>(bffObject(json.data)?.list)');
  });
});

describe('dot-1801 DeptWaiting/Registration/OpsDashboard data unknown', () => {
  it('DeptWaiting + Registration: data/pagination qua bffObject, literal tổng giữ', () => {
    for (const [f, row] of [
      ['DeptWaitingBoard', 'QueueRow'],
      ['RegistrationSearch', 'RegRow'],
    ] as const) {
      const s = src(`src/components/${f}.tsx`);
      expect(s, f).toContain('data?: unknown; // dot-1801: data/pagination qua bffObject duoi');
      expect(s, f).not.toContain('data?: { list?: unknown; pagination?:');
      expect(s, f).toContain('const data = bffObject(json?.data);');
      expect(s, f).toContain('if (!json?.ok || !data || !Array.isArray(data.list)) {');
      expect(s, f).toContain(`bffObjectRows<${row}>(data.list)`);
      expect(s, f).toContain('bffCount(bffObject(data.pagination)?.records, list.length)');
    }
    expect(src('src/components/DeptWaitingBoard.tsx')).toContain('setFetchedCount(list.length);');
  });

  it('OpsDashboard: regData bffObject, guard/rows giữ', () => {
    const s = src('src/components/OpsDashboard.tsx');
    expect(s).toContain('data?: unknown; // dot-1801: qua bffObject duoi');
    expect(s).not.toContain('data?: { list?: unknown } | null;');
    expect(s).toContain('const regData = bffObject(regJson?.data);');
    expect(s).toContain('!regJson.ok || !regData || !Array.isArray(regData.list)');
    expect(s).toContain('loadedOpd = bffObjectRows<OpdRow>(regData.list);');
  });
});

describe('dot-1801 behavior bffObject/bffObjectRows/bffCount data lạ', () => {
  it('data không phải object thường -> null (cùng nhánh lỗi/rỗng cũ)', () => {
    expect(bffObject([{ list: [] }])).toBeNull();
    expect(bffObject('list')).toBeNull();
    expect(bffObject(42)).toBeNull();
    expect(bffObject(true)).toBeNull();
    expect(bffObject(null)).toBeNull();
    expect(bffObject(undefined)).toBeNull();
    expect(bffObject({ list: [{ a: 1 }] })?.list).toEqual([{ a: 1 }]);
  });

  it('list entry hỏng bỏ, dòng thật giữ; pagination lạ fallback dòng thật', () => {
    expect(bffObjectRows(bffObject({ list: [null, 1, 'x', [], { a: 1 }] })?.list)).toEqual([{ a: 1 }]);
    expect(bffObjectRows(bffObject({ list: 'x' })?.list)).toEqual([]);
    expect(bffCount(bffObject('x')?.records, 3)).toBe(3);
    expect(bffCount(bffObject([{ records: 9 }])?.records, 3)).toBe(3);
    expect(bffCount(bffObject({ records: 9 })?.records, 3)).toBe(9);
    expect(bffCount(bffObject({ records: -1 })?.records, 3)).toBe(3);
  });
});
