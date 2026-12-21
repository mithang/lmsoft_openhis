import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { stockPageState } from '@/components/StockSearch';

/**
 * dot-2154 partial-fix108 (verify148): StockSearch kho/counts từng
 * nuốt payload lạ thành rỗng/0 giả sau dot-2127/2152 — kho lệch
 * kiểu thành {code:'',name:''} ("Kho ()", select không đồng bộ),
 * counts lệch kiểu/thiếu field thành 0 ("0 thuốc danh mục · 0 sắp
 * hết" giả trong khi bảng có tồn thật).
 * Spec: BFF /api/pds/stock ok:true luôn trả kho = {code: yfbm,
 * name} — yfbm chuỗi không rỗng (regex query hoặc kho đầu danh
 * sách user; chưa gán kho thì 422), name luôn chuỗi ('' thật khi
 * kho gửi tường minh không trong danh sách + chưa có dòng tồn) —
 * và counts = 5 số nguyên không âm từ medicines/stockRows/
 * joined.length + filter. Lệch shape đó -> null (lỗi tường minh);
 * name ''/counts 0 thật giữ nguyên.
 */
const page = (over: Record<string, unknown> = {}) => ({
  ok: true,
  rows: [],
  total: 0,
  page: 1,
  pageSize: 15,
  totalPages: 1,
  kho: { code: '18', name: 'Kho 18' },
  pharmacies: [{ code: '18', name: 'Kho 18' }],
  counts: { medicinesTotal: 300, stockRows: 216, low: 3, zero: 1, frozen: 2 },
  lowThreshold: 10,
  notes: ['Tồn theo đơn vị nhỏ.'],
  ...over,
});

describe('dot-2154 StockSearch kho/counts fail-closed, không rỗng/0 giả', () => {
  it('payload đúng-spec giữ nguyên; name rỗng thật + counts 0 thật giữ nguyên', () => {
    const st = stockPageState(page(), 1, 10);
    expect(st?.kho).toEqual({ code: '18', name: 'Kho 18' });
    expect(st?.counts).toEqual({ medicinesTotal: 300, stockRows: 216, low: 3, zero: 1, frozen: 2 });
    const empty = stockPageState(
      page({
        kho: { code: '99', name: '' },
        counts: { medicinesTotal: 0, stockRows: 0, low: 0, zero: 0, frozen: 0 },
      }),
      1,
      10,
    );
    expect(empty?.kho).toEqual({ code: '99', name: '' });
    expect(empty?.counts).toEqual({ medicinesTotal: 0, stockRows: 0, low: 0, zero: 0, frozen: 0 });
  });

  it('kho không phải object / code không phải chuỗi không rỗng / name không phải chuỗi -> null', () => {
    for (const bad of [
      undefined,
      null,
      {},
      '18',
      18,
      [{ code: '18', name: 'Kho 18' }],
      { name: 'Thiếu mã' },
      { code: '', name: 'Kho trắng' },
      { code: '  ', name: 'Kho trắng' },
      { code: 18, name: 'Kho 18' },
      { code: { x: 1 }, name: 'Kho rác' },
      { code: ['18'], name: 'Kho rác' },
      { code: 'Infinity', name: 'Kho rác' },
      { code: '18' },
      { code: '18', name: null },
      { code: '18', name: 18 },
      { code: '18', name: { x: 1 } },
    ]) {
      expect(stockPageState(page({ kho: bad }), 1, 10), JSON.stringify(bad)).toBeNull();
    }
  });

  it('counts không phải object / thiếu field / field không phải int không âm -> null', () => {
    const good = { medicinesTotal: 300, stockRows: 216, low: 3, zero: 1, frozen: 2 };
    for (const bad of [
      undefined,
      null,
      {},
      'counts',
      0,
      [300, 216, 3, 1, 2],
      { ...good, medicinesTotal: '300' },
      { ...good, stockRows: -1 },
      { ...good, low: 1.5 },
      { ...good, zero: Number.POSITIVE_INFINITY },
      { ...good, frozen: Number.NaN },
      { medicinesTotal: 300, stockRows: 216, low: 3, zero: 1 },
    ]) {
      expect(stockPageState(page({ counts: bad }), 1, 10), JSON.stringify(bad)).toBeNull();
    }
  });

  it('spec lock: BFF stock kho/counts luôn đúng shape trên ok:true', () => {
    const route = readFileSync(join(process.cwd(), 'src/app/api/pds/stock/route.ts'), 'utf8');
    expect(route).toContain("kho: { code: yfbm, name: kho?.name ?? joined[0]?.lyyfmc ?? '' },");
    expect(route).toContain('medicinesTotal: medicines.length,');
    expect(route).toContain('stockRows: stockRows.length,');
    expect(route).toContain('low: joined.filter((r) => r.kysl <= lowThreshold).length,');
    expect(route).toContain('zero: joined.filter((r) => r.kysl === 0).length,');
    expect(route).toContain('frozen: joined.filter((r) => r.djsl > 0).length,');
    expect(route).toContain("'Tài khoản chưa được gán kho/nhà thuốc nào'");
  });

  it('không còn kho rỗng/counts 0 giả trong StockSearch (source lock)', () => {
    const src = readFileSync(join(process.cwd(), 'src/components/StockSearch.tsx'), 'utf8');
    expect(src).not.toContain(": { code: '', name: '' }");
    expect(src).not.toContain('safeInt(v, 0) ?? 0');
    expect(src).toContain("if (!isRecord(raw.kho) || typeof raw.kho.code !== 'string'");
    expect(src).toContain('if (!isRecord(raw.counts)) return null;');
  });
});
