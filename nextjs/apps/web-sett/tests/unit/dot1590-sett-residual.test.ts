import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { formatTextValue } from '@/lib/money';
import {
  dedupeFormulationsByJxCode,
  filterDrugUsage,
  filterJoinedFormulations,
  joinFormulationUsage,
  paginate,
  splitYfCodes,
  usagesForFormulation,
  yplxLabel,
} from '@/lib/drug-usage-dict';
import {
  buildQueueTicket,
  maskLookupCode as maskKioskCode,
  maskPatientName,
  normalizeScannedCode,
  parseIdleSeconds,
} from '@/lib/kiosk';
import {
  addRecentLookup,
  maskLookupCode,
  nameFromRows,
  parseRecentLookups,
} from '@/lib/recent-lookups';
import {
  formatSnapshotTimeVi,
  isOpsSnapshotData,
  isQueueSnapshotData,
} from '@/lib/offline-snapshot';
import {
  filterByOrg,
  foldVi,
  resolveOrganizeId,
  searchDepartments,
  sortDepartments,
} from '@/lib/catalog';
import { filterQueueRows, queueRowKey } from '@/lib/queue-board';
import { filterQueueRowsByDept } from '@/lib/dept-waiting';
import { filterQueueRowsByDoctor } from '@/lib/doctor-queue';

/**
 * dot-1590 Sett residual (stacked dot-1575 da7900215): residual còn lại
 * trong report dot-1575 — render typed `r.xxx ?? '—'` nhận JSON cast
 * thẳng (object crash React, toàn khoảng trắng ô trống), dashboard
 * searchParams lặp cho string[] crash .trim, và lib kiosk/recent/
 * offline/drug-usage/catalog/queue-filter .trim/.split/template trên
 * field typed string. Fail-closed, giữ chuỗi thật/số hữu hạn/0 thật.
 * Chỉ hiển thị + localStorage, không money-write.
 */

const src = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const bad = [null, undefined, '', '   ', true, false, {}, [], ['A'], Number.NaN, Number.POSITIVE_INFINITY];

describe('dot-1590 formatTextValue gốc', () => {
  it('chuỗi thật/số hữu hạn/0 thật giữ, còn lại —', () => {
    expect(formatTextValue('A Binh')).toBe('A Binh');
    expect(formatTextValue(' 01000 ')).toBe('01000'); // dot-1909: trim dem trang (verify-1901)
    expect(formatTextValue(0)).toBe('0');
    expect(formatTextValue(3)).toBe('3');
    for (const v of bad) expect(formatTextValue(v)).toBe('—');
  });
});

describe('dot-1590 drug-usage-dict fail-closed', () => {
  it('yplx số 1/2 đúng nhãn, object không bịa nhãn', () => {
    expect(yplxLabel(1 as never)).toBe('Thuốc tây');
    expect(yplxLabel(2 as never)).toBe('Thuốc đông y');
    expect(yplxLabel({} as never)).toBe('Chưa rõ loại');
  });
  it('splitYfCodes không crash, mã số đơn giữ', () => {
    expect(splitYfCodes('5,402')).toEqual(['5', '402']);
    expect(splitYfCodes(402 as never)).toEqual(['402']);
    for (const v of bad) expect(splitYfCodes(v as never)).toEqual([]);
  });
  it('filterDrugUsage object không khớp "object", yplx số khớp lọc', () => {
    const rows = [
      { yfCode: '1', yfmc: { x: 1 }, py: 'U', yplx: 1 },
      { yfCode: '2', yfmc: 'Sac truoc', py: 'ST', yplx: '2' },
      null,
    ] as never[];
    expect(filterDrugUsage(rows, 'object', '').map((r) => r.yfCode)).toEqual([]);
    expect(filterDrugUsage(rows, '', '1').map((r) => r.yfCode)).toEqual(['1']);
    expect(filterDrugUsage(rows, {} as never, '')).toHaveLength(2);
  });
  it('joinFormulationUsage chuẩn hóa mã/tên/zt, bỏ dòng hỏng', () => {
    const joined = joinFormulationUsage(
      [{ jxCode: { x: 1 }, yfCode: '1,2', zt: true }, null, { jxCode: 33, yfCode: 1, zt: '1' }] as never[],
      [
        { yfCode: '1', yfmc: 'Uong', yplx: 1 },
        { yfCode: '2', yfmc: {}, yplx: {} },
        { yfCode: {}, yfmc: 'Gia', yplx: '1' },
      ] as never[],
    );
    expect(joined).toHaveLength(2);
    expect(joined[0]).toMatchObject({ jxCode: '', yfNames: ['Uong', null], yfYplx: ['1', null], zt: null });
    expect(joined[1]).toMatchObject({ jxCode: '33', yfCode: '1', yfNames: ['Uong'], zt: '1' });
  });
  it('filterJoined/usagesFor/dedupe runtime lạ không crash/không mã giả', () => {
    const rows = [
      { jxCode: '33', yfCode: '1', yfCodes: ['1', {}], yfNames: [{}, 'Uong'], yfYplx: [1, null], yplxDominant: 2 },
      { jxCode: {}, yfCode: '2', yfCodes: [], yfNames: [], yfYplx: [], yplxDominant: '1' },
      { jxCode: '33', yfCode: '1', yfCodes: [], yfNames: [], yfYplx: [], yplxDominant: '2' },
    ] as never[];
    expect(filterJoinedFormulations(rows, 'object', '')).toEqual([]);
    expect(filterJoinedFormulations(rows, {} as never, '2')).toHaveLength(2);
    expect(usagesForFormulation(rows[0] as never, '')).toEqual([{ yfCode: '1', yfmc: null, yplx: '1' }]);
    expect(dedupeFormulationsByJxCode(rows)).toHaveLength(1);
  });
  it('paginate page/rowsPerPage lạ về mặc định, trang thật giữ', () => {
    expect(paginate([1, 2, 3], 2, 2)).toEqual({ pageRows: [3], total: 3, page: 2, totalPages: 2 });
    expect(paginate([1, 2, 3], Number.NaN, 0)).toEqual({ pageRows: [1, 2, 3], total: 3, page: 1, totalPages: 1 });
    expect(paginate([1, 2, 3], Number.POSITIVE_INFINITY, Number.NaN).page).toBe(1);
    expect(paginate(null as never, 1, 10).total).toBe(0);
  });
});

describe('dot-1590 kiosk fail-closed', () => {
  it('parseIdleSeconds chỉ số nguyên thật trong khoảng', () => {
    expect(parseIdleSeconds('120')).toBe(120);
    expect(parseIdleSeconds(' 10 ')).toBe(10);
    for (const v of ['60abc', '10.9', '', '   ', 120, {}, [], null]) {
      expect(parseIdleSeconds(v as never)).toBe(60);
    }
  });
  it('mask/normalize runtime lạ không crash, mã số thật giữ che', () => {
    expect(maskPatientName('Nguyễn Văn An')).toBe('N*** V*** An');
    for (const v of bad) expect(maskPatientName(v as never)).toBe('—');
    expect(maskKioskCode(10000 as never)).toBe('10**0');
    expect(maskKioskCode({} as never)).toBe('—');
    expect(normalizeScannedCode(10000 as never)).toBe('10000');
    expect(normalizeScannedCode({} as never)).toBe('');
  });
  it('buildQueueTicket bỏ field object/khoảng trắng/Infinity, giữ thật/0', () => {
    expect(
      buildQueueTicket({ queno: 0, ksmc: 'Khoa Noi', ysxm: '  ', ghsj: {}, code: '10000' } as never),
    ).toEqual({ queno: 0, ksmc: 'Khoa Noi', ysxm: null, ghsj: null, maskedCode: '10**0' });
    expect(buildQueueTicket({ queno: Number.POSITIVE_INFINITY } as never).queno).toBeNull();
    expect(buildQueueTicket(null as never).maskedCode).toBe('—');
  });
});

describe('dot-1590 recent-lookups fail-closed', () => {
  const at = '2026-12-12T03:00:00.000Z';
  it('parse chuẩn hóa khoảng trắng, tên toàn khoảng trắng bị lọc', () => {
    const raw = JSON.stringify([
      { code: ' 10000 ', name: ' A Binh ', at: ` ${at} ` },
      { code: '10001', name: '   ', at },
    ]);
    expect(parseRecentLookups(raw)).toEqual([{ code: '10000', name: 'A Binh', at }]);
    expect(parseRecentLookups({} as never)).toEqual([]);
  });
  it('add entry hỏng giữ danh sách cũ, tên object thành null', () => {
    const list = [{ code: '10000', name: 'A Binh', at }];
    expect(addRecentLookup(list, { code: {}, name: null, at } as never)).toEqual(list);
    expect(addRecentLookup(list, { code: '10001', name: null, at: 'khong-phai-ngay' })).toEqual(list);
    expect(addRecentLookup([], { code: ' 10001 ', name: {}, at } as never)).toEqual([
      { code: '10001', name: null, at },
    ]);
  });
  it('mask/nameFromRows runtime lạ không crash', () => {
    expect(maskLookupCode(10000 as never)).toBe('•0000');
    expect(maskLookupCode({} as never)).toBe('');
    expect(nameFromRows([null, { brxm: {} }, { xm: ' A Binh ' }] as never[])).toBe('A Binh');
    expect(nameFromRows(null as never, null as never)).toBeNull();
  });
});

describe('dot-1590 offline-snapshot validator sâu', () => {
  it('queue: field object/queno lạ/total giả bị từ chối, thật giữ', () => {
    expect(isQueueSnapshotData({ rows: [{ mzh: '1', brxm: 'A Binh', queno: 3 }], total: 1 })).toBe(true);
    expect(isQueueSnapshotData({ rows: [{ brxm: {} }], total: 1 })).toBe(false);
    expect(isQueueSnapshotData({ rows: [{ queno: '3' }], total: 1 })).toBe(false);
    for (const total of [-1, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(isQueueSnapshotData({ rows: [], total })).toBe(false);
    }
  });
  it('ops: feeGroups số giả/nhãn trống bị từ chối, thật + null giữ', () => {
    const base = { opdRows: [], inHosRows: [{ zyh: '01000', zyts: 8 }] };
    expect(isOpsSnapshotData({ ...base, feeGroups: null })).toBe(true);
    expect(
      isOpsSnapshotData({ ...base, feeGroups: [{ label: 'Tu chi tra', count: 1, totalFee: 15, feeCases: 1, avgFee: 15 }] }),
    ).toBe(true);
    expect(
      isOpsSnapshotData({ ...base, feeGroups: [{ label: '  ', count: 1, totalFee: 15, feeCases: 1, avgFee: null }] }),
    ).toBe(false);
    expect(
      isOpsSnapshotData({ ...base, feeGroups: [{ label: 'X', count: -1, totalFee: 15, feeCases: 1, avgFee: null }] }),
    ).toBe(false);
    expect(isOpsSnapshotData({ opdRows: [{ ksmc: [] }], inHosRows: [], feeGroups: null })).toBe(false);
  });
  it('formatSnapshotTimeVi runtime lạ/toàn khoảng trắng -> —, chuỗi lỗi giữ thô', () => {
    expect(formatSnapshotTimeVi('2026-12-12T04:30:00.000Z')).toBe('11:30 ngày 12/12/2026');
    expect(formatSnapshotTimeVi('khong-phai-ngay')).toBe('khong-phai-ngay');
    for (const v of bad) expect(formatSnapshotTimeVi(v as never)).toBe('—');
  });
});

describe('dot-1590 catalog/queue filter fail-closed', () => {
  it('resolveOrganizeId/filterByOrg/foldVi/search/sort runtime lạ', () => {
    expect(resolveOrganizeId({ organizeId: '  ', topOrganizeId: ' TOP ' } as never)).toBe('TOP');
    expect(resolveOrganizeId({ organizeId: {} } as never)).toBe('');
    const rows = [{ code: 'KS01', organizeId: 'ORG1' }, { code: 'KS02' }, null] as never[];
    expect(filterByOrg(rows, ' org1 ')).toHaveLength(2);
    expect(filterByOrg(rows, {} as never)).toHaveLength(3);
    expect(foldVi({} as never)).toBe('');
    const depts = [
      { code: 'KS01', name: 'Khoa Nội', py: 'KN', ybksbm: null },
      { code: {}, name: {}, py: null, ybksbm: null },
    ] as never[];
    expect(searchDepartments(depts, 'noi').map((r) => r.code)).toEqual(['KS01']);
    expect(searchDepartments(depts, 'object')).toEqual([]);
    expect(sortDepartments(depts).map((r) => String(r.code))).toEqual(['[object Object]', 'KS01']); // khóa object -> '' xếp trước
    expect(sortDepartments([{ code: 'B' }, { code: 'A' }] as never[]).map((r) => r.code)).toEqual(['A', 'B']);
  });
  it('filterQueueRows/queueRowKey/dept/doctor runtime lạ', () => {
    const rows = [
      { mzh: '1', brxm: 'A Binh', ksmc: 'Khoa Noi', ysxm: 'BS A', queno: 3 },
      { mzh: {}, brxm: {}, ksmc: {}, ysxm: {}, queno: Number.POSITIVE_INFINITY },
    ] as never[];
    expect(filterQueueRows(rows, 'binh')).toHaveLength(1);
    expect(filterQueueRows(rows, 'object')).toEqual([]);
    expect(filterQueueRows(rows, {} as never)).toHaveLength(2);
    expect(queueRowKey(rows[0] as never)).toBe('1');
    expect(queueRowKey(rows[1] as never)).toBe('|||||'); // dot-1839: fallback 6 truong
    expect(filterQueueRowsByDept(rows, {} as never)).toHaveLength(2);
    expect(filterQueueRowsByDoctor(rows, [] as never)).toHaveLength(2);
  });
});

describe('dot-1590 source component/dashboard', () => {
  it('dashboard guard searchParams + formatTextValue + clamp trang', () => {
    const s = src('src/app/page.tsx');
    expect(s).toContain("typeof sp.q === 'string'");
    expect(s).toContain('Number.isFinite(rawPage)');
    expect(s).toContain('safePage');
    expect(s).toContain('formatTextValue(r.brxm)');
    expect(s).toContain('formatTextValue(r.yfmc)');
    expect(s).not.toContain('r.mzh ??');
  });
  it('typed search + drug dictionary qua formatTextValue, data mảng mới nhận', () => {
    for (const f of ['InHosPatientSearch', 'RegRecordSearch', 'RegistrationSearch', 'DrugUsageDictionary']) {
      const s = src(`src/components/${f}.tsx`);
      expect(s, f).toContain('formatTextValue');
      // dot-1985: RegistrationSearch envelope {list} (dot-1770) nên guard
      // Array.isArray(data.list); 3 file còn lại data mảng như cũ.
      expect(s, f).toContain(f === 'RegistrationSearch' ? 'Array.isArray(data.list)' : 'Array.isArray(json.data');
    }
    expect(src('src/components/DrugUsageDictionary.tsx')).toContain('formatCountValue(r.usageCount)');
    expect(src('src/components/QueueTicketButton.tsx')).toContain('formatTextValue(ticketToPrint.ksmc)');
  });
});
