import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { deptOptionsFromRows } from '@/app/nguoi-dung/UsersClient';
import { normalizeYplxCode } from '@/lib/drug-usage-dict';
import { displayText } from '@/lib/text-normalize';

/**
 * dot-1892 CIS residual (stacked dot-1889 e8c147da3, base V2.2
 * 544f734ca): verify dot-1881 PASS (không fix-forward), verify
 * dot-1889 chưa xuất hiện khi mở vòng.
 * RoundingList zyh/xm/nl/bqmc/cw/zyts + WardBedClient
 * bqmc/ksmc/ks/bq còn displayText thô cùng họ normalizeYplxCode:
 * boolean/mảng sai kiểu hiện 'Có'/'k, n' như tên/mã thật. Xét từng
 * ô: không ô boolean thật; nl (tuổi)/cw (mã)/zyts (số ngày) là
 * chuỗi-số, số thật kể cả 0 phải giữ nguyên.
 * UsersClient departmentName KHÔNG đổi: nhánh mảng là chủ đích
 * dot-1756 (tên khoa mảng nối 'Khoa, A', boolean đã lùi mã ở
 * deptOptionsFromRows) — verify dot-1881 mục 6 cũng ghi không
 * phải residual; ép normalizeYplxCode sẽ hồi quy hành vi đã khóa.
 * Không tự đổi tab DRG scalar/zdList.join/messages, RealMenu
 * name/chon-co-so session; không chạm sett-query/F-API-01/
 * KcApply/menu numeric/Shell/HO71; không revert nới kiểu
 * outpRegTotalFee dot-1795.
 */
const src = (rel: string) =>
  readFileSync(join(process.cwd(), 'src', rel), 'utf8');

const cell = (v: unknown) => displayText(normalizeYplxCode(v));
const oldCell = (v: unknown) => displayText(v);

describe('dot-1892 RoundingList + WardBedClient chuẩn hoá', () => {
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

  it('giá trị thật giữ nguyên: tên/mã đệm, nl/cw/zyts số kể cả 0', () => {
    for (const [v, expected] of [
      ['Nguyen Van A', 'Nguyen Van A'],
      ['  Khu 1  ', 'Khu 1'],
      ['01000', '01000'],
      ['01', '01'],
      [0, '0'],
      [45, '45'],
      [7, '7'],
      ['45', '45'],
    ] as const) {
      expect(cell(v)).toBe(expected);
    }
  });

  it('source-lock: Rounding 6 field + Ward 4 field qua helper, không còn thô', () => {
    const r = src('components/RoundingList.tsx');
    expect(r).toContain("import { normalizeYplxCode } from '@/lib/drug-usage-dict';");
    for (const f of ['zyh', 'xm', 'nl', 'bqmc', 'cw', 'zyts']) {
      expect(r, f).toContain(`displayText(normalizeYplxCode(row.${f}))`);
      expect(r, f).not.toContain(`displayText(row.${f})`);
    }
    const w = src('components/WardBedClient.tsx');
    expect(w).toContain("import { normalizeYplxCode } from '@/lib/drug-usage-dict';");
    expect(w).toContain('displayText(normalizeYplxCode(area.bqmc))');
    expect(w).not.toContain('displayText(area.bqmc)');
    for (const f of ['ksmc', 'ks', 'bq', 'bqmc']) {
      expect(w, f).toContain(`displayText(normalizeYplxCode(r.${f}))`);
      expect(w, f).not.toContain(`displayText(r.${f})`);
    }
  });

  it('Users departmentName mảng chủ đích dot-1756 giữ nguyên, boolean lùi mã', () => {
    expect(
      deptOptionsFromRows([
        { departmentCode: 'A', departmentName: ['Khoa', 'A'] as never },
        { departmentCode: 'B', departmentName: true as never },
        { departmentCode: 'C', departmentName: 0 as never },
      ]),
    ).toEqual([
      { code: 'C', name: '0' },
      { code: 'B', name: 'B' },
      { code: 'A', name: 'Khoa, A' },
    ]);
  });

  it('outpRegTotalFee widen dot-1795 + tab DRG + RealMenu/session giữ nguyên', () => {
    const s = src('lib/outp-reg.ts');
    for (const f of ['ghf', 'zlf', 'ckf', 'gbf']) {
      expect(s, f).toContain(`${f}?: unknown`);
    }
    const p360 = src('components/PatientRecord360Search.tsx');
    expect(p360).toContain('drg.data.input.zdList.join');
    expect(p360).not.toContain('normalizeYplxCode(drg.data');
    expect(src('components/RealMenu.tsx')).not.toContain('normalizeYplxCode');
    expect(src('app/chon-co-so/page.tsx')).not.toContain('normalizeYplxCode');
  });
});
