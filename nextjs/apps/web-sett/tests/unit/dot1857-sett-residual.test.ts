import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseRecentLookups } from '@/lib/recent-lookups';

/**
 * dot-1857 Sett residual (stacked dot-1849 084a43f4b, base V2.2
 * 544f734ca; dot-1849-verify-report PASS tinh xuat hien truoc
 * commit, khong fix-forward bat buoc).
 * Hai viec that con sot:
 * 1) BFF /api/danh-muc/phi la route duy nhat chua trim keyword
 *    (client ChargeItemCatalog + moi route anh em deu trim) —
 *    keyword quanh khoang trang gui thang GetChargeItemPage: goc
 *    .NET ChargeItemService chi IsNullOrWhiteSpace roi
 *    sfxmCode == keyword / sfxmmc.Contains(keyword tho -> rong gia.
 *    Parity keyword khong dung: ParityService.S() goc da Trim.
 * 2) parseRecentLookups khong dedupe theo code nhu addRecentLookup
 *    — entry trung code trong localStorage hien trung dong, trung
 *    React key code-at o RecentLookups, an slot 10 truoc slice.
 *    Dedupe code da trim giu entry dau truoc slice + key kem index.
 * Khong dung svcOrganizeId fallback (parent quyet), money/BHYT,
 * select-* schema, formatCellValue package, hosp-api.
 */

const src = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const at = '2026-12-12T03:00:00.000Z';

describe('dot-1857 keyword trim BFF phi + dedupe recent lookups', () => {
  it('BFF phi trim keyword, khong con gui tho', () => {
    const s = src('src/app/api/danh-muc/phi/route.ts');
    expect(s).toContain("keyword: (req.nextUrl.searchParams.get('keyword') ?? '').trim(),");
    expect(s).not.toContain("keyword: req.nextUrl.searchParams.get('keyword') ?? '',");
    // client van trim + searchedKeyword giu nguyen
    const c = src('src/components/ChargeItemCatalog.tsx');
    expect(c).toContain('const kw = keyword.trim();');
    expect(c).toContain('setSearchedKeyword(kw);');
  });
  it('parseRecentLookups dedupe trung code (ke ca khac khoang trang) giu entry dau', () => {
    const raw = JSON.stringify([
      { code: '10000', name: 'A Binh', at, field: 'kh', ywlx: '2' },
      { code: ' 10000 ', name: 'Trung', at },
      { code: '10000', name: 'Trung 2', at },
      { code: '10001', name: null, at },
    ]);
    expect(parseRecentLookups(raw)).toEqual([
      { code: '10000', name: 'A Binh', at, field: 'kh', ywlx: '2' },
      { code: '10001', name: null, at },
    ]);
  });
  it('dedupe truoc slice: trung khong an slot 10', () => {
    const raw = JSON.stringify([
      ...Array.from({ length: 5 }, () => ({ code: '10000', name: 'A Binh', at })),
      ...Array.from({ length: 10 }, (_, i) => ({ code: `2000${i}`, name: null, at })),
    ]);
    const out = parseRecentLookups(raw);
    expect(out).toHaveLength(10);
    expect(out[0].code).toBe('10000');
    expect(new Set(out.map((e) => e.code)).size).toBe(10);
  });
  it('RecentLookups key kem index, onSelect/data-code giu', () => {
    const s = src('src/components/RecentLookups.tsx');
    expect(s).toContain('{lookups.map((e, i) => (');
    expect(s).toContain('key={`${e.code}-${e.at}-${i}`}');
    expect(s).not.toContain('key={`${e.code}-${e.at}`}');
    expect(s).toContain('onClick={() => onSelect(e)}');
    expect(s).toContain('data-code={e.code}');
  });
});
