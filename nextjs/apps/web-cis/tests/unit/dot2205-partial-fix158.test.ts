import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CIS_WORKSPACES } from '@/lib/cis-workspaces';
import {
  CIS_WORKSPACE_PAGE_SIZE,
  cisWorkspacePageKind,
  cisWorkspacePageState,
} from '@/lib/cis-workspace-page';

// dot-2205 partial-fix158 (verify198): CisWorkspace safeCount(records)
// lọc/lùi/nâng tổng lặng -> fail-closed theo spec từng method.
// CisController.Invoke: Pagination -> {rows,total,page,records},
// không Pagination -> result ?? {ok:true}; QueryWithPage trang 1
// rows=min(20,records); ReportList/GetPaginationList sinh-hieu
// FindList không đặt records (0/0, rows toàn bộ); list/string-list/
// dto như lib/cis-workspace-page.ts.
const read = (f: string) => readFileSync(join(process.cwd(), f), 'utf-8');
const row = (i: number) => ({ xm: `BN${i}`, kh: null });
const counted = (n: number, records: number) => ({
  rows: Array.from({ length: n }, (_, i) => row(i)),
  total: records === 0 ? 0 : Math.ceil(records / CIS_WORKSPACE_PAGE_SIZE),
  page: 1,
  records,
});

describe('dot-2205 CisWorkspace fail-closed', () => {
  it('phân loại đủ 38 slug CIS_WORKSPACES, không slug lạ', () => {
    const slugs = Object.keys(CIS_WORKSPACES);
    expect(slugs).toHaveLength(38);
    const kinds = slugs.map((s) => cisWorkspacePageKind(s));
    expect(kinds.every((k) => k !== null)).toBe(true);
    expect(kinds.filter((k) => k === 'counted-pagination')).toHaveLength(20);
    expect(kinds.filter((k) => k === 'uncounted-pagination')).toHaveLength(2);
    expect(kinds.filter((k) => k === 'list')).toHaveLength(14);
    expect(cisWorkspacePageKind('don-thuoc')).toBe('string-list');
    expect(cisWorkspacePageKind('chi-dinh-xet-nghiem')).toBe('dto');
    expect(cisWorkspacePageKind('khong-co')).toBeNull();
    expect(cisWorkspacePageState('khong-co', [])).toBeNull();
  });

  it('counted-pagination hợp lệ: rỗng thật, trang đầy, trang cuối ngắn', () => {
    expect(cisWorkspacePageState('kham-benh', counted(0, 0))).toEqual({ rows: [], total: 0 });
    expect(cisWorkspacePageState('hang-doi', counted(20, 41))?.total).toBe(41);
    expect(cisWorkspacePageState('danh-muc', counted(3, 3))?.rows).toHaveLength(3);
    // Field nullable trong dòng giữ nguyên.
    expect(cisWorkspacePageState('di-ung', counted(1, 1))?.rows[0]).toEqual({ xm: 'BN0', kh: null });
  });

  it('counted-pagination lệch spec -> null, không lùi/nâng tổng', () => {
    const s = 'kham-benh';
    expect(cisWorkspacePageState(s, null)).toBeNull();
    expect(cisWorkspacePageState(s, undefined)).toBeNull();
    expect(cisWorkspacePageState(s, false)).toBeNull();
    expect(cisWorkspacePageState(s, [row(0)])).toBeNull(); // mảng trần
    expect(cisWorkspacePageState(s, { ok: true })).toBeNull(); // sentinel không thuộc Pagination
    expect(cisWorkspacePageState(s, { rows: [row(0)] })).toBeNull(); // thiếu total/page/records
    expect(cisWorkspacePageState(s, { ...counted(1, 1), records: '1' })).toBeNull();
    expect(cisWorkspacePageState(s, { ...counted(1, 1), records: 1.5 })).toBeNull();
    expect(cisWorkspacePageState(s, { ...counted(1, 1), records: -1 })).toBeNull();
    expect(cisWorkspacePageState(s, { ...counted(1, 1), records: null })).toBeNull();
    expect(cisWorkspacePageState(s, counted(1, 0))).toBeNull(); // records nhỏ hơn dòng (trước nâng thành 1)
    expect(cisWorkspacePageState(s, counted(19, 41))).toBeNull(); // mất dòng trang 1
    expect(cisWorkspacePageState(s, counted(0, 5))).toBeNull(); // rỗng giả khi records>0
    expect(cisWorkspacePageState(s, { ...counted(20, 21), total: 1 })).toBeNull(); // total != ceil
    expect(cisWorkspacePageState(s, { ...counted(1, 1), page: 2 })).toBeNull();
    expect(cisWorkspacePageState(s, { ...counted(1, 1), rows: [null] })).toBeNull();
    expect(cisWorkspacePageState(s, { ...counted(1, 1), rows: ['x'] })).toBeNull();
    expect(cisWorkspacePageState(s, { ...counted(1, 1), rows: null })).toBeNull();
  });

  it('uncounted-pagination bao-cao/sinh-hieu: records=0, rows toàn bộ >20 giữ nguyên', () => {
    const full = { rows: Array.from({ length: 35 }, (_, i) => row(i)), total: 0, page: 1, records: 0 };
    expect(cisWorkspacePageState('bao-cao', full)?.total).toBe(35);
    expect(cisWorkspacePageState('sinh-hieu', { rows: [], total: 0, page: 1, records: 0 }))
      .toEqual({ rows: [], total: 0 });
    expect(cisWorkspacePageState('bao-cao', { ...full, records: 35, total: 2 })).toBeNull();
    expect(cisWorkspacePageState('sinh-hieu', { ...full, records: '0' })).toBeNull();
    expect(cisWorkspacePageState('bao-cao', [row(0)])).toBeNull();
  });

  it('list: mảng object + sentinel rỗng thật; còn lại null', () => {
    expect(cisWorkspacePageState('he-thong', [row(0), row(1)])?.total).toBe(2);
    expect(cisWorkspacePageState('duyet-y-lenh', [])).toEqual({ rows: [], total: 0 });
    expect(cisWorkspacePageState('mau-benh-an', { ok: true })).toEqual({ rows: [], total: 0 });
    expect(cisWorkspacePageState('he-thong', { rows: [row(0)], records: 1 })).toBeNull();
    expect(cisWorkspacePageState('he-thong', [row(0), null])).toBeNull();
    expect(cisWorkspacePageState('he-thong', ['x'])).toBeNull();
    expect(cisWorkspacePageState('he-thong', null)).toBeNull();
    expect(cisWorkspacePageState('he-thong', { ok: true, xm: 'A' })).toBeNull();
  });

  it('string-list don-thuoc + dto chi-dinh-xet-nghiem', () => {
    expect(cisWorkspacePageState('don-thuoc', ['2410221410001']))
      .toEqual({ rows: [{ value: '2410221410001' }], total: 1 });
    expect(cisWorkspacePageState('don-thuoc', [null])).toEqual({ rows: [{ value: null }], total: 1 });
    expect(cisWorkspacePageState('don-thuoc', { ok: true })).toEqual({ rows: [], total: 0 });
    expect(cisWorkspacePageState('don-thuoc', [123])).toBeNull();
    expect(cisWorkspacePageState('don-thuoc', [{ value: 'x' }])).toBeNull();

    const dto = { PatientID: '1', PlaceerOrderNo: null, CheckNumber: 'SQ1' };
    expect(cisWorkspacePageState('chi-dinh-xet-nghiem', dto)).toEqual({ rows: [dto], total: 1 });
    // FirstOrDefault null -> sentinel là rỗng thật, hết 1 dòng {ok:true} giả.
    expect(cisWorkspacePageState('chi-dinh-xet-nghiem', { ok: true })).toEqual({ rows: [], total: 0 });
    expect(cisWorkspacePageState('chi-dinh-xet-nghiem', [dto])).toBeNull();
    expect(cisWorkspacePageState('chi-dinh-xet-nghiem', 'x')).toBeNull();
    expect(cisWorkspacePageState('chi-dinh-xet-nghiem', null)).toBeNull();
  });

  it('source-lock: CisWorkspace qua cisWorkspacePageState, hết safeCount', () => {
    const src = read('src/components/CisWorkspace.tsx');
    expect(src).toContain('cisWorkspacePageState(slug, json.data)');
    expect(src).not.toContain('safeCount(');
  });
});
