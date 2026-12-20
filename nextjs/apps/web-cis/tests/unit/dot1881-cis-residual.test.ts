import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { normalizeYplxCode } from '@/lib/drug-usage-dict';
import { displayText, foundFlagConsistent, objectRows } from '@/lib/text-normalize';

/**
 * dot-1881 CIS residual (stacked dot-1874 a9c69a3d3): verify dot-1874
 * chưa xuất hiện khi mở vòng nên không fix-forward bắt buộc.
 * 1) DrugUsageDictionary còn 2 ô thô: yfmc (tên cách dùng) và
 * usageCount (số cách dùng) qua displayText trực tiếp, trong khi
 * yfCode/py/jxCode cùng bảng đã chuẩn hoá dot-1834/1841 — boolean/
 * mảng sai kiểu từ JSON cast hiện 'Có'/'k, n'/'1, 2' như giá trị
 * thật. Chuẩn hoá normalizeYplxCode như họ dot-1855..1874; tên/số
 * thật giữ nguyên, không field nào boolean thật.
 * 2) WardBedClient bỏ qua cờ found của route quan-ly-giuong
 * (found = có khu hoặc có quan hệ) — họ dot-1811/1816: found:false/
 * 'false'/thiếu kèm dòng vẫn hiện như tìm thấy, found:true rỗng lại
 * báo chưa có khu thay vì sai shape. Áp foundFlagConsistent
 * fail-closed, xét theo dòng object thật như dot-1816.
 * Không tự đổi tab DRG; không chạm sett-query/F-API-01/KcApply/menu
 * numeric/Shell; không revert nới kiểu outpRegTotalFee dot-1795.
 */
const src = (rel: string) =>
  readFileSync(join(process.cwd(), 'src', rel), 'utf8');

const cell = (v: unknown) => displayText(normalizeYplxCode(v));
const oldCell = (v: unknown) => displayText(v);

describe('dot-1881 DrugUsageDictionary yfmc/usageCount chuẩn hoá', () => {
  it('sai kiểu/thiếu: ô mới —, ô cũ Có/Không/k, n (discriminating)', () => {
    for (const bad of [true, false, ['k', 'n'], [1, 2], {}, null, undefined, NaN, Infinity, '   ']) {
      expect(cell(bad), String(bad)).toBe('—');
      expect(normalizeYplxCode(bad), String(bad)).toBe('');
    }
    expect(oldCell(true)).toBe('Có');
    expect(oldCell(false)).toBe('Không');
    expect(oldCell(['k', 'n'])).toBe('k, n');
    expect(oldCell([1, 2])).toBe('1, 2');
  });

  it('giá trị thật giữ nguyên: tên đệm, usageCount 0/số thật', () => {
    for (const [v, expected] of [
      ['Uong sau an', 'Uong sau an'],
      ['  Sac truoc  ', 'Sac truoc'],
      [0, '0'],
      [27, '27'],
      ['13', '13'],
    ] as const) {
      expect(cell(v)).toBe(expected);
    }
  });

  it('source-lock: yfmc/usageCount qua helper, không còn thô', () => {
    const s = src('components/DrugUsageDictionary.tsx');
    expect(s).toContain('normalizeYplxCode,');
    expect(s).toContain('displayText(normalizeYplxCode(r.yfmc))');
    expect(s).toContain('displayText(normalizeYplxCode(r.usageCount))');
    expect(s).not.toContain('displayText(r.yfmc)');
    expect(s).not.toContain('displayText(r.usageCount)');
  });
});

describe('dot-1881 WardBedClient xét cờ found quan-ly-giuong', () => {
  // Mô phỏng đúng biểu thức client: hasData theo dòng object thật.
  const hasData = (areas: unknown[], relations: unknown[]) =>
    objectRows(areas).length > 0 || objectRows(relations).length > 0;
  const area = { bqCode: 'K1' };
  const rel = { ks: 'K01' };

  it('contract route: found true khi có khu HOẶC quan hệ, false khi cả hai rỗng', () => {
    expect(foundFlagConsistent(true, hasData([area], []))).toBe(true);
    expect(foundFlagConsistent(true, hasData([], [rel]))).toBe(true);
    expect(foundFlagConsistent(true, hasData([area], [rel]))).toBe(true);
    expect(foundFlagConsistent(false, hasData([], []))).toBe(true);
  });

  it('mâu thuẫn/sai kiểu/thiếu fail-closed; [null] không phải dữ liệu thật', () => {
    expect(foundFlagConsistent(false, hasData([area], []))).toBe(false);
    expect(foundFlagConsistent(false, hasData([], [rel]))).toBe(false);
    expect(foundFlagConsistent(true, hasData([], []))).toBe(false);
    expect(foundFlagConsistent(true, hasData([null], [null]))).toBe(false);
    expect(foundFlagConsistent(false, hasData([null], []))).toBe(true);
    for (const bad of ['false', 'true', 1, 0, undefined, null, {}, []]) {
      expect(foundFlagConsistent(bad, hasData([area], []))).toBe(false);
      expect(foundFlagConsistent(bad, hasData([], []))).toBe(false);
    }
  });

  it('source-lock: client import + xét found, route giữ contract found', () => {
    const s = src('components/WardBedClient.tsx');
    expect(s).toContain('foundFlagConsistent');
    expect(s).toContain('found?: boolean;');
    expect(s).toContain('const areas = objectRows<PatiArea>(json.data.areas);');
    expect(s).toContain('const relations = objectRows<WardDeptRelation>(json.data.relations);');
    expect(s).toContain(
      '!foundFlagConsistent(json.found, areas.length > 0 || relations.length > 0)',
    );
    expect(s).toContain('return { areas, relations };');
    expect(s).not.toContain('return json.data;');
    const route = src('app/api/quan-ly-giuong/route.ts');
    expect(route).toContain('found: ownAreas.length > 0 || relations.length > 0,');
  });

  it('outpRegTotalFee widen dot-1795 + tab DRG giữ nguyên', () => {
    const s = src('lib/outp-reg.ts');
    for (const f of ['ghf', 'zlf', 'ckf', 'gbf']) {
      expect(s, f).toContain(`${f}?: unknown`);
    }
    const p360 = src('components/PatientRecord360Search.tsx');
    expect(p360).toContain('drg.data.input.zdList.join');
    expect(p360).not.toContain('normalizeYplxCode(drg.data');
  });
});
