import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { dedupeFormulationsByJxCode, joinFormulationUsage } from '@/lib/drug-usage-dict';
import { sortDepartments } from '@/lib/catalog';
import { groupDeptWaiting } from '@/lib/dept-waiting';
import { buildQueueTicket } from '@/lib/kiosk';
import { isDischarged } from '@/lib/ops-dashboard';

/**
 * dot-1943 Sett residual (stacked dot-1935 3f2548e5e, base V2.2
 * 544f734ca). Verify dot-1935 PASS tinh, khong fix-forward (xuat
 * hien truoc commit, da doc).
 * Ra residual sort/dedupe/race/render tho con lai sau dot-1935.
 * Chi 2 noi chung minh duoc upstream chua trim/guard:
 * 1) OpsDashboard load pha 1: seq-check TRUOC await regRes.json()
 *    roi setOpdRows/setOpdError/setFeeGroups khong recheck — load
 *    moi (interval 60s/manual) bat dau trong luc parse json thi
 *    ban cu ghi de opd/error cua ban moi, chi dung o check sau
 *    inhJson; anh em CashierDesk/DeptWaiting/DrugUsage deu check
 *    SAU await json. Pha phi cung khong guard trong vong fan-out
 *    toi 50 reg-record. Sua: parse ca hai envelope -> seq-check ->
 *    setState; guard dau moi vong pha phi. Khong doi feeGroups/
 *    tong tien cua ban moi nhat.
 * 2) dedupeFormulationsByJxCode (drug-usage-dict): dedupe theo
 *    jxCode trim (dot-1868, dong BFF " 34 ") nhung tra dong giu
 *    nguyen jxCode dem — option key/value dem, selectedJx "34"
 *    lan tai truoc khong khop rows.some(r.jxCode === prev) o
 *    DrugUsageDictionary nen lua chon reset ve dong dau khi
 *    padding doi giua 2 lan tai. Sua: tra copy jxCode da trim,
 *    khong mutate dong goc, blank/object van loai, giu dong dau.
 * Khong sua: dedupeRows JSON tho (cham dem — quyet rieng),
 * dynamicColumnKeys dedupe case/padding (gop cot mat o variant
 * neu khong doi accessor render + CSV/formatCellValue), sort/
 * dedupe anh em upstream da trim, bffErrorText/bffNoteText
 * (quyet rieng), CSV tho Excel, formatCellValue i18n,
 * svcOrganizeId, money/BHYT/select-*, feeGroups tong tien.
 * Giu yplx loc local dot-1895, isDischarged dot-1888/1901,
 * phieu dot-1930, sort/earliest dot-1935.
 */
const src = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-1943 OpsDashboard race + dedupe jxCode dem', () => {
  it('dedupeFormulationsByJxCode: dong giu jxCode da trim, goc khong doi, sentinel nhu cu', () => {
    const base = joinFormulationUsage(
      [{ jxCode: '34', yfCode: '5,1', zt: '1' }],
      [
        { yfCode: '5', yfmc: 'Dung thuoc hit', py: '', yplx: '1' },
        { yfCode: '1', yfmc: 'Uong', py: '', yplx: '1' },
      ] as never[],
    )[0];
    expect(base).toBeDefined();
    const padded = { ...base!, jxCode: ' 34 ' };
    const rows = [padded, { ...base!, jxCode: '34' }, { ...base!, jxCode: ' 33' }] as never[];
    const out = dedupeFormulationsByJxCode(rows);
    // Truoc sua: [' 34 ', ' 33'] — selectedJx '34' khong khop dong nao.
    expect(out.map((r) => r.jxCode)).toEqual(['34', '33']);
    expect(out.some((r) => r.jxCode === '34')).toBe(true);
    expect(padded.jxCode).toBe(' 34 ');
    expect(out[0]?.yfCode).toBe(base!.yfCode);
    // Blank/object van loai nhu dot-1868; khong dem thi giu nguyen dong.
    expect(
      dedupeFormulationsByJxCode([
        { ...base!, jxCode: '   ' },
        { ...base!, jxCode: {} },
        base!,
      ] as never[]).map((r) => r.jxCode),
    ).toEqual(['34']);
  });

  it('OpsDashboard: parse ca hai envelope -> seq-check -> setState; guard vong pha phi', () => {
    const s = src('src/components/OpsDashboard.tsx');
    const load = s.slice(s.indexOf('const load = useCallback'));
    const regParse = load.indexOf('const regJson = (await regRes.json()');
    const inhParse = load.indexOf('const inhJson = (await inhRes.json()');
    const guard = load.indexOf('if (seq !== seqRef.current) return;', inhParse);
    const setOpd = load.indexOf('setOpdRows(loadedOpd);');
    expect(regParse).toBeGreaterThan(-1);
    expect(inhParse).toBeGreaterThan(regParse);
    expect(guard).toBeGreaterThan(inhParse);
    expect(setOpd).toBeGreaterThan(guard);
    // Khong con seq-check truoc await regRes.json() trong pha 1.
    expect(load.slice(0, regParse)).not.toContain('if (seq !== seqRef.current) return;');
    // Guard dau vong fan-out pha phi, truoc fetch tung call.
    const feeLoop = load.slice(load.indexOf('for (const call of calls)'));
    expect(feeLoop.indexOf('if (seq !== seqRef.current) return;')).toBeLessThan(
      feeLoop.indexOf('const res = await fetch(call.url);'),
    );
  });

  it('giu dot-1895/1901/1930/1935', () => {
    expect(src('src/app/page.tsx')).toContain('filterDrugUsage(drugs, q, yplxFilter)');
    expect(isDischarged(3)).toBe(true);
    expect(isDischarged(' 3 ')).toBe(true);
    expect(buildQueueTicket({ queno: 3, ksmc: '  Khoa Noi  ', code: '10000' }).ksmc).toBe(
      'Khoa Noi',
    );
    expect(
      sortDepartments([
        { code: ' KS02 ', name: 'Khoa Ngoai' },
        { code: 'KS01', name: 'Khoa Noi' },
      ] as never[]).map((r) => r.name),
    ).toEqual(['Khoa Noi', 'Khoa Ngoai']);
    expect(
      groupDeptWaiting([{ ksmc: 'Khoa Noi', ghsj: ' 2024-10-12 17:08:11 ' }] as never[])[0]
        ?.earliestGhsj,
    ).toBe('2024-10-12 17:08:11');
  });
});
