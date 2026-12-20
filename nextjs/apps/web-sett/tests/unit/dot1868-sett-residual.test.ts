import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  dedupeFormulationsByJxCode,
  filterDrugUsage,
  filterJoinedFormulations,
  joinFormulationUsage,
  yplxLabel,
} from '@/lib/drug-usage-dict';
import { getOutPatientRegistration } from '@/lib/settapi';
import type { DrugUsage } from '@his-next/shared-types';

/**
 * dot-1868 Sett residual (stacked dot-1857 c4ed83e2d, base V2.2
 * 544f734ca). Verify dot-1857 CONDITIONAL PASS: fix-forward
 * comment route danh-muc/phi + header test dot1857 ghi dung
 * buildChargeItemPageQuery da trim/omit blank tu truoc, BFF trim
 * chi la lop phong thu thu ba — khong doi hanh vi/assert.
 * Hai viec that con sot:
 * 1) drug-usage-dict textOrEmpty la helper duy nhat tra chuoi chua
 *    trim (nonEmpty anh em deu trim) — yplx " 1 " bi filter so
 *    !== '1' loai dong tay y that, yplxLabel render tho thanh
 *    "Chua ro loai" gia, jxCode " 34 " khong dedupe voi "34".
 * 2) getOutPatientRegistration gui keyword tho (keyword || '') —
 *    route da trim va goc .NET PatientQueryService cung Trim nen
 *    trim o lib la lop phong thu nhat quan baseapi/manage-api;
 *    gia tri that la keyword runtime khong phai chuoi khong con
 *    gui JSON hong xuong model keyword:string cua goc.
 * Khong dung svcOrganizeId fallback, money/BHYT, select-* schema,
 * formatCellValue package, hosp-api.
 */

const src = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

function usageRow(yfCode: string, yfmc: string, yplx: string): DrugUsage {
  return { yfId: `id-${yfCode}`, yfCode, yfmc, py: '', px: 1, yplx, zt: '1' };
}

describe('dot-1868 drug-usage trim + keyword settapi + fix-forward 1857', () => {
  it('fix-forward 1857: comment route phi + header test ghi dung lib da trim tu truoc', () => {
    const route = src('src/app/api/danh-muc/phi/route.ts');
    expect(route).toContain('buildChargeItemPageQuery');
    expect(route).toContain('lop chuan hoa phong thu');
    expect(route).not.toContain('rong gia. Trim tai BFF');
    // hanh vi giu nguyen
    expect(route).toContain("keyword: (req.nextUrl.searchParams.get('keyword') ?? '').trim(),");
    const header = src('tests/unit/dot1857-sett-residual.test.ts');
    expect(header).toContain('CONDITIONAL PASS');
    expect(header).toContain('sett-catalog-128:121');
    expect(header).not.toContain('keyword quanh khoang trang gui thang GetChargeItemPage');
  });

  it('filterDrugUsage: yplx quanh khoang trang khong bi loai khoi loai that', () => {
    const rows = [usageRow('1', 'Uong', ' 1 '), usageRow('00001', 'Sac truoc', ' 2 ')];
    expect(filterDrugUsage(rows, '', '1').map((r) => r.yfCode)).toEqual(['1']);
    expect(filterDrugUsage(rows, '', '2').map((r) => r.yfCode)).toEqual(['00001']);
    expect(filterDrugUsage(rows, '', '')).toHaveLength(2);
  });

  it('yplxLabel trim truoc khi so, gia tri la van chua ro', () => {
    expect(yplxLabel(' 1 ')).toBe('Thuốc tây');
    expect(yplxLabel(' 2 ')).toBe('Thuốc đông y');
    expect(yplxLabel(' 9 ')).toBe('Chưa rõ loại');
    expect(yplxLabel(1 as never)).toBe('Thuốc tây');
    expect(yplxLabel(null)).toBe('Chưa rõ loại');
  });

  it('join: jxCode/yplxDominant da trim, filter joined giu dong tay y', () => {
    const joined = joinFormulationUsage(
      [{ jxCode: ' 34 ', yfCode: ' 5,1 ', zt: ' 1 ' }],
      [usageRow('5', 'Dung thuoc hit', ' 1 '), usageRow('1', 'Uong', ' 1 ')],
    );
    expect(joined).toHaveLength(1);
    expect(joined[0]?.jxCode).toBe('34');
    expect(joined[0]?.yplxDominant).toBe('1');
    expect(joined[0]?.yplxValues).toEqual(['1']);
    expect(filterJoinedFormulations(joined, '', '1')).toHaveLength(1);
    expect(filterJoinedFormulations(joined, '', '2')).toHaveLength(0);
  });

  it('dedupeFormulationsByJxCode: " 34 " va "34" la cung 1 dang bao che', () => {
    const base = joinFormulationUsage(
      [{ jxCode: '34', yfCode: '5,1', zt: '1' }],
      [usageRow('5', 'Dung thuoc hit', '1'), usageRow('1', 'Uong', '1')],
    )[0];
    expect(base).toBeDefined();
    const rows = [{ ...base!, jxCode: ' 34 ' }, { ...base!, jxCode: '34' }];
    expect(dedupeFormulationsByJxCode(rows)).toHaveLength(1);
  });

  it('getOutPatientRegistration: keyword trim, khong phai chuoi thanh rong', async () => {
    const bodies: unknown[] = [];
    const orig = globalThis.fetch;
    globalThis.fetch = (async (_url: unknown, init?: { body?: string }) => {
      bodies.push(JSON.parse(init?.body ?? '{}'));
      return {
        ok: true,
        json: async () => ({
          code: 10000,
          msg: '',
          data: { list: [], pagination: { page: 1, rows: 10, records: 0, total: 0 } },
          sub_code: '',
          sub_msg: '',
        }),
      };
    }) as unknown as typeof fetch;
    try {
      await getOutPatientRegistration(' 10000 ', 1, 10);
      await getOutPatientRegistration('10000', 1, 10);
      await getOutPatientRegistration({} as never, 1, 10);
      await getOutPatientRegistration(10000 as never, 1, 10);
    } finally {
      globalThis.fetch = orig;
    }
    expect(bodies.map((b) => (b as { keyword: unknown }).keyword)).toEqual([
      '10000',
      '10000',
      '',
      '',
    ]);
  });
});
