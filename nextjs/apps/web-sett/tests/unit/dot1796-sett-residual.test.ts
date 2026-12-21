import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { bffCount, bffErrorText, bffNoteText, bffObject, bffObjectRows } from '@/lib/bff-envelope';

/**
 * dot-1796 Sett residual (stacked dot-1786 74babbacf, base V2.2 544f734ca;
 * verify dot-1786 CONDITIONAL PASS — fix mjzbz/ghzt đóng FAIL dot-1770/1778,
 * không fix-forward mới).
 * Envelope unknown lớp cuối dot-1786 ghi residual: fetchJson helper 6 file
 * (InHosSummary/KioskLookup/PatientLookup/RecordSummary/
 * UpcomingAppointments/VisitTimeline) + SettParityPanel + ChangePasswordForm
 * hết cast ok:boolean/note|error|data:string; QueueBoard data/pagination
 * qua bffObject + rows bffObjectRows thay filter tay cùng predicate.
 * Lỗi thật kèm theo: UpcomingAppointments bookRows cast thẳng
 * `bookJson.data as BookingRow[]` — entry null/số/chuỗi/mảng lọt vào
 * bookRecords.length/CSV/bảng đếm dòng giả (partitionBookRecords tự lọc
 * nhưng count/CSV/table rows thì không) -> bffObjectRows<BookingRow>.
 * Consumer giữ nguyên: guard Array.isArray + bffErrorText/bffNoteText
 * (nhận unknown), ok truthy lạ vẫn qua như trước, payload/endpoint không đổi.
 * Residual ghi vòng sau/parent: catalogue select-* denylist, svcOrganizeId,
 * formatCellValue package, AdminOpsDashboard fetchJson<T> generic cast.
 */

const src = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const count = (s: string, needle: string) => s.split(needle).length - 1;

const FETCH_JSON_FILES = [
  'InHosSummary',
  'KioskLookup',
  'PatientLookup',
  'RecordSummary',
  'UpcomingAppointments',
  'VisitTimeline',
];

describe('dot-1796 fetchJson helper envelope unknown (6 file)', () => {
  it.each(FETCH_JSON_FILES)('%s: đúng 2 type unknown, hết ok: boolean/note|error string', (f) => {
    const s = src(`src/components/${f}.tsx`);
    expect(count(s, '{ ok?: unknown; data?: unknown; note?: unknown; error?: unknown }')).toBe(2);
    expect(s).not.toContain('ok: boolean');
    expect(s).not.toContain('note?: string; error?: string');
    expect(s).toContain('bffObject(await res.json().catch(() => null)) ?? { ok: false }');
  });
});

describe('dot-1796 SettParityPanel/ChangePasswordForm/QueueBoard envelope unknown', () => {
  it('SettParityPanel ok unknown, msg/sub_msg/error/data unknown giữ, guard res.ok giữ', () => {
    const s = src('src/components/SettParityPanel.tsx');
    expect(s).toContain('ok?: unknown;');
    expect(s).not.toContain('ok?: boolean');
    expect(s).toContain('if (!res.ok || json.ok !== true)');
    expect(s).toContain('bffMsgText(json.msg, json.sub_msg)');
  });

  it('ChangePasswordForm ok/data/error unknown, bff text + payload giữ nguyên', () => {
    const s = src('src/components/ChangePasswordForm.tsx');
    expect(s).toContain('as { ok?: unknown; data?: unknown; error?: unknown } | null;');
    expect(s).not.toContain('ok?: boolean');
    expect(s).not.toContain('data?: string');
    expect(s).toContain("body: JSON.stringify({ newpwd, renewpwd })");
    expect(s).toContain("setNotice(bffNoteText(json.data) ?? 'Đặt lại mật khẩu thành công.')");
  });

  it('QueueBoard data unknown qua bffObject, rows bffObjectRows, hết filter tay/nested cast', () => {
    const s = src('src/components/QueueBoard.tsx');
    expect(s).toContain('data?: unknown;');
    expect(s).not.toContain('data?: { list?: unknown; pagination?:');
    expect(s).toContain('const data = bffObject(json?.data);');
    expect(s).toContain('if (json?.ok !== true || !data || !Array.isArray(data.list))');
    expect(s).toContain('const list = bffObjectRows<QueueRow>(data.list);');
    expect(s).toContain('bffCount(bffObject(data.pagination)?.records, list.length)');
    expect(s).not.toContain('json.data.list.filter(');
    expect(s).toContain('setTotal(null); // dot-1754: header không ghi tổng cũ cạnh panel lỗi');
  });

  it('UpcomingAppointments bookRows qua bffObjectRows, hết cast thẳng BookingRow[]', () => {
    const s = src('src/components/UpcomingAppointments.tsx');
    expect(s).toContain('bookRows = bffObjectRows<BookingRow>(bookJson.data);');
    expect(s).not.toContain('bookJson.data as BookingRow[]');
  });
});

describe('dot-1796 behavior helper trên envelope lạ', () => {
  it('bookRows: entry null/số/chuỗi/mảng bỏ, dòng thật giữ nguyên thứ tự', () => {
    const rows = bffObjectRows<Record<string, unknown>>([
      { BookId: 'B1' }, null, 5, 'x', ['B2'], { BookId: 'B3' }, undefined, true,
    ]);
    expect(rows).toEqual([{ BookId: 'B1' }, { BookId: 'B3' }]);
    expect(rows.length).toBe(2);
    expect(bffObjectRows(null)).toEqual([]);
    expect(bffObjectRows('khong-phai-mang')).toEqual([]);
  });

  it('QueueBoard data/pagination: mảng/chuỗi/số/null -> null (nhánh lỗi/fallback như guard cũ)', () => {
    expect(bffObject([{ list: [] }])).toBeNull();
    expect(bffObject('list')).toBeNull();
    expect(bffObject(5)).toBeNull();
    expect(bffObject(null)).toBeNull();
    expect(bffObject({ list: [1], pagination: { records: 9 } })?.list).toEqual([1]);
    expect(bffObject('records')?.records).toBeUndefined();
    expect(bffCount(bffObject({ records: 9 })?.records, 2)).toBe(9);
    expect(bffCount(bffObject([9])?.records, 2)).toBe(2);
    expect(bffCount(bffObject({ records: '9' })?.records, 2)).toBe(2);
  });

  it('note/error lạ (object/số/blank) không lọt state chuỗi', () => {
    expect(bffNoteText({ hong: true })).toBeNull();
    expect(bffNoteText(5)).toBeNull();
    expect(bffNoteText('   ')).toBeNull();
    expect(bffNoteText('ghi chu that')).toBe('ghi chu that');
    expect(bffErrorText(['loi'], 'fallback')).toBe('fallback');
    expect(bffErrorText('loi that', 'fallback')).toBe('loi that');
  });
});
