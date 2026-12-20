import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { normalizeYplxCode } from '@/lib/drug-usage-dict';
import { displayText } from '@/lib/text-normalize';

/**
 * dot-1889 CIS residual (stacked dot-1881 0b548943f, base V2.2
 * 544f734ca): verify dot-1881 chưa xuất hiện khi mở vòng nên không
 * fix-forward bắt buộc.
 * 1) Trang chủ cột yfmc còn displayText thô trong khi yfCode/py
 * cùng bảng đã normalizeYplxCode — boolean/mảng sai kiểu hiện
 * 'Có'/'k, n' như tên cách dùng thật.
 * 2) Quét displayText thô cùng lớp: bảng OutpRegSearch 6 ô chuỗi-số
 * mzh/xm/kh/ks/ys/brxz còn thô; chuẩn hoá cùng helper như họ
 * dot-1855..1881, giá trị thật (kể cả số 0, đệm) giữ nguyên, kh sai
 * kiểu thành '—' nên dòng Số thẻ tự ẩn. Không field boolean thật.
 * Không tự đổi tab DRG scalar/zdList.join/messages; không chạm
 * sett-query/F-API-01/KcApply/menu numeric/Shell/HO71; không revert
 * nới kiểu outpRegTotalFee dot-1795.
 */
const src = (rel: string) =>
  readFileSync(join(process.cwd(), 'src', rel), 'utf8');

const cell = (v: unknown) => displayText(normalizeYplxCode(v));
const oldCell = (v: unknown) => displayText(v);

describe('dot-1889 yfmc trang chủ + OutpRegSearch chuẩn hoá', () => {
  it('sai kiểu/thiếu: ô mới —, ô cũ Có/Không/k, n (discriminating)', () => {
    for (const bad of [true, false, ['k', 'n'], [1, 2], {}, null, undefined, NaN, Infinity, '   ']) {
      expect(cell(bad), String(bad)).toBe('—');
      expect(normalizeYplxCode(bad), String(bad)).toBe('');
    }
    expect(oldCell(true)).toBe('Có');
    expect(oldCell(false)).toBe('Không');
    expect(oldCell(['k', 'n'])).toBe('k, n');
    expect(oldCell([1, 2])).toBe('1, 2');
    // kh sai kiểu: điều kiện hiện Số thẻ tắt như kh thiếu.
    expect(cell(true) !== '—').toBe(false);
    expect(oldCell(true) !== '—').toBe(true);
  });

  it('giá trị thật giữ nguyên: tên/mã đệm, số 0', () => {
    for (const [v, expected] of [
      ['Uong sau an', 'Uong sau an'],
      ['  Sac truoc  ', 'Sac truoc'],
      ['MZH001', 'MZH001'],
      [0, '0'],
      [27, '27'],
      ['13', '13'],
    ] as const) {
      expect(cell(v)).toBe(expected);
    }
  });

  it('source-lock: page yfmc + OutpReg 6 ô qua helper, không còn thô', () => {
    const page = src('app/page.tsx');
    expect(page).toContain('displayText(normalizeYplxCode(r.yfmc))');
    expect(page).not.toContain('displayText(r.yfmc)');
    const s = src('components/OutpRegSearch.tsx');
    expect(s).toContain("import { normalizeYplxCode } from '@/lib/drug-usage-dict';");
    for (const f of ['mzh', 'xm', 'kh', 'ks', 'ys', 'brxz']) {
      expect(s, f).toContain(`displayText(normalizeYplxCode(r.${f}))`);
      expect(s, f).not.toContain(`displayText(r.${f})`);
    }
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
