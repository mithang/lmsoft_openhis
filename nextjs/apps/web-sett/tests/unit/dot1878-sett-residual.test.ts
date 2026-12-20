import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { drugCodeText, filterDrugUsage, parseYplxFilter } from '@/lib/drug-usage-dict';
import type { DrugUsage } from '@his-next/shared-types';

/**
 * dot-1878 Sett residual (stacked dot-1868 58c016a0f, base V2.2
 * 544f734ca). Verify dot-1868 PASS, khong fix-forward bat buoc.
 * Viec that con sot cung lop yplx dot-1868 nhung o bien URL/render:
 * 1) Tham so yplx o 2 BFF drug-usage/drug-formulations + dashboard
 *    ?yplx= so tho === '1'/'2' trong khi q o cung route/page da trim
 *    tu truoc — ?yplx=%201%20 (deep-link/copy URL) roi ve loc rong
 *    = hien tat ca loai, tuong dang xem rieng tay y. Client noi bo
 *    gui dung '1'/'2' nen day la bien URL, khong khang dinh client
 *    dang gui tho. parseYplxFilter trim truoc khi so, la -> '' nhu cu.
 * 2) Dashboard render yplx/zt inline so tho (chua qua yplxLabel da
 *    trim dot-1868) — dong API yplx " 1 "/zt " 1 " thanh nhan la
 *    "Loai 1"/"Hieu luc 1" thay vi Thuoc tay/Hieu luc. drugCodeText
 *    chuan hoa truoc khi so, fallback giu ma da trim/— khi rong.
 * Khong dung svcOrganizeId, money/BHYT, select-*, formatCellValue,
 * hosp-api.
 */
const src = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-1878 parseYplxFilter trim tham so URL', () => {
  it('yplx quanh khoang trang loc dung loai, gia tri la ve rong', () => {
    expect(parseYplxFilter(' 1 ')).toBe('1');
    expect(parseYplxFilter(' 2')).toBe('2');
    expect(parseYplxFilter('1')).toBe('1');
    expect(parseYplxFilter('')).toBe('');
    expect(parseYplxFilter('   ')).toBe('');
    expect(parseYplxFilter(' 9 ')).toBe('');
    expect(parseYplxFilter(null)).toBe('');
    expect(parseYplxFilter(undefined)).toBe('');
    expect(parseYplxFilter(['1'] as never)).toBe('');
    expect(parseYplxFilter({} as never)).toBe('');
  });

  it('loc that: parse tu URL roi filterDrugUsage chi con tay y', () => {
    const rows = [
      { yfCode: '5', yfmc: 'Uong', py: 'U', yplx: '1' },
      { yfCode: '9', yfmc: 'Sac', py: 'S', yplx: '2' },
    ] as DrugUsage[];
    expect(filterDrugUsage(rows, '', parseYplxFilter(' 1 '))).toHaveLength(1);
    expect(filterDrugUsage(rows, '', parseYplxFilter(' 1 '))[0].yfCode).toBe('5');
  });

  it('2 route + dashboard dung parseYplxFilter, khong so tho nua', () => {
    for (const f of ['src/app/api/drug-usage/route.ts', 'src/app/api/drug-formulations/route.ts']) {
      const s = src(f);
      expect(s).toContain("parseYplxFilter(sp.get('yplx'))");
      expect(s).not.toContain('rawYplx');
    }
    const page = src('src/app/page.tsx');
    expect(page).toContain('parseYplxFilter(sp.yplx)');
    expect(page).not.toContain("sp.yplx === '1'");
  });
});

describe('dot-1878 drugCodeText cho render dashboard yplx/zt', () => {
  it('trim ma, so huu han thanh chuoi, rong/hong thanh rong', () => {
    expect(drugCodeText(' 1 ')).toBe('1');
    expect(drugCodeText(' 0')).toBe('0');
    expect(drugCodeText(1)).toBe('1');
    expect(drugCodeText(0)).toBe('0');
    expect(drugCodeText('   ')).toBe('');
    expect(drugCodeText(null)).toBe('');
    expect(drugCodeText({} as never)).toBe('');
    expect(drugCodeText(Number.POSITIVE_INFINITY as never)).toBe('');
  });

  it('dashboard render qua drugCodeText, khong so tho r.yplx/r.zt', () => {
    const page = src('src/app/page.tsx');
    expect(page).toContain("drugCodeText(r.yplx) === '1'");
    expect(page).toContain("drugCodeText(r.zt) === '1'");
    expect(page).not.toContain("r.yplx === '1'");
    expect(page).not.toContain("r.zt === '1'");
  });
});
