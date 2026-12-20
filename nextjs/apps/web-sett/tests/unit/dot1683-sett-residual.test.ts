import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { intParamOf } from '@/lib/money';

/**
 * dot-1683 Sett residual (stacked dot-1675 57a7911a9, base V2.2 544f734ca):
 * 1) Steer verify dot-1675 CONDITIONAL: SelectorBlock.onSearch tăng seq
 *    trước nhánh requireKeyword-rỗng rồi return không tắt loading — tra
 *    đang chạy + xoá keyword + Enter thì nút Tra cứu kẹt disabled.
 * 2) BFF nguoi-dung offset/limit qua z.coerce.number nhận 0x10/1e2/rỗng
 *    thành phân trang giả (lớp dot-1675 còn sót ở route này).
 * 3) Race còn sót: Lis/Record/Visit bấm recent khi tra cũ đang chạy,
 *    BillUnpaid/Itemized tra mới khi chi tiết cũ đang chạy (chi tiết
 *    BN/đơn cũ hiện dưới kết quả mới), UsersClient đổi trang/lọc nhanh,
 *    Kiosk quét camera khi tra tay đang chạy + Dừng/unmount khi
 *    getUserMedia đang chờ (stream về sau vẫn bật camera).
 * Không đổi payload tiền/ghi BHYT/wallet. Residual chỉ ghi: schema
 * allowlist, manual selector existence/readonly, formatCellValue
 * package, svcOrganizeId fallback org demo.
 */

const src = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-1683 steer verify dot-1675: selector loading hết kẹt', () => {
  it('nhánh requireKeyword-rỗng tự tắt loading, seq vẫn tăng trước validate', () => {
    const panel = src('src/components/SettParityPanel.tsx');
    const onSearch = panel.slice(panel.indexOf('async function onSearch()'));
    const seqAt = onSearch.indexOf('const seq = ++seqRef.current;');
    const branchAt = onSearch.indexOf("if (selector.requireKeyword && kw === '')");
    const resetAt = onSearch.indexOf('setLoading(false);', branchAt);
    const returnAt = onSearch.indexOf('return;', branchAt);
    expect(seqAt).toBeGreaterThanOrEqual(0);
    expect(branchAt).toBeGreaterThan(seqAt);
    expect(resetAt).toBeGreaterThan(branchAt);
    expect(resetAt).toBeLessThan(returnAt);
    // finally bản cũ vẫn bị guard nên không tắt loading của bản mới.
    expect(onSearch).toContain('if (seq === seqRef.current) setLoading(false);');
  });
});

describe('dot-1683 nguoi-dung offset/limit chỉ nguyên thập phân thuần', () => {
  it('intParamOf: dạng coerce cũ nhận thì nay về NaN (schema 400), thật giữ', () => {
    for (const bad of ['0x10', '1e2', '', '5.0', '+5', 'abc']) {
      expect(Number.isNaN(intParamOf(bad, NaN))).toBe(true);
    }
    expect(intParamOf('0', NaN)).toBe(0);
    expect(intParamOf('007', NaN)).toBe(7);
    expect(intParamOf('100', NaN)).toBe(100);
    expect(intParamOf('-1', NaN)).toBe(-1); // schema min(0) vẫn chặn 400 như cũ
  });
  it('route chuẩn hoá offset/limit qua intParamOf trước QuerySchema', () => {
    const route = src('src/app/api/nguoi-dung/route.ts');
    expect(route).toContain("import { intParamOf } from '@/lib/money';");
    expect(route).toContain("for (const k of ['offset', 'limit'] as const)");
    expect(route).toContain('rawQuery[k] = intParamOf(rawQuery[k] as string, NaN);');
    expect(route.indexOf('intParamOf(rawQuery[k]')).toBeLessThan(route.indexOf('QuerySchema.safeParse(rawQuery)'));
    // min/max/default cũ giữ nguyên trong schema.
    expect(route).toContain('offset: z.coerce.number().int().min(0).default(0)');
    expect(route).toContain('limit: z.coerce.number().int().min(1).max(100).default(20)');
  });
});

describe('dot-1683 race seq còn sót', () => {
  it('Lis/Record/Visit: seq đầu runLookup, guard sau await + catch/finally', () => {
    for (const f of [
      'src/components/LisReportSearch.tsx',
      'src/components/RecordSummary.tsx',
      'src/components/VisitTimeline.tsx',
    ]) {
      const s = src(f);
      expect(s).toContain('const seqRef = useRef(0);');
      expect(s).toContain('const seq = ++seqRef.current;');
      expect(s).toContain('if (seq !== seqRef.current) return;');
      expect(s).toContain('if (seq === seqRef.current) setLoading(false);');
    }
    // Lis: runLookup tắt detailLoading của chi tiết cũ, sqdh dùng chung seq.
    const lis = src('src/components/LisReportSearch.tsx');
    expect(lis).toContain('await fetchDetail(f.sqdh.trim(), f.ywlx, seq);');
    expect(lis).toContain('if (seq === seqRef.current) setDetailLoading(false);');
  });
  it('BillUnpaid/Itemized: một seq chung cho tra + chi tiết', () => {
    const bill = src('src/components/BillUnpaidLookup.tsx');
    expect(bill.match(/const seq = \+\+seqRef\.current;/g)).toHaveLength(2);
    expect(bill).toContain('if (seq === seqRef.current) setDetailLoading(false);');
    expect(bill).toContain('if (seq === seqRef.current) setLoading(false);');
    const item = src('src/components/ItemizedStatement.tsx');
    expect(item.match(/const seq = \+\+seqRef\.current;/g)).toHaveLength(3);
    expect(item).toContain('await fetchUnpaid(visitNo.trim(), seq);');
    for (const setter of ['setLoading', 'setDetailLoading', 'setUnpaidLoading', 'setUnpaidDetailLoading']) {
      expect(item).toContain(`if (seq === seqRef.current) ${setter}(false);`);
    }
  });
  it('UsersClient + Kiosk: load/lookup cũ không ghi đè, camera chờ bị huỷ', () => {
    const users = src('src/app/nguoi-dung/UsersClient.tsx');
    expect(users).toContain('const seq = ++seqRef.current;');
    expect(users.match(/if \(seq !== seqRef\.current\) return;/g)?.length).toBeGreaterThanOrEqual(2);
    const kiosk = src('src/components/KioskLookup.tsx');
    expect(kiosk).toContain('const cameraSeqRef = useRef(0);');
    expect(kiosk).toContain('const cameraSeq = ++cameraSeqRef.current;');
    // stopCamera (Dừng/unmount/submit) huỷ lần mở camera đang chờ.
    const stop = kiosk.slice(kiosk.indexOf('function stopCamera()'));
    expect(stop.indexOf('cameraSeqRef.current++;')).toBeLessThan(stop.indexOf('streamRef.current?.getTracks()'));
    expect(kiosk).toContain('stream.getTracks().forEach((t) => t.stop());');
    expect(kiosk).toContain('if (seq === seqRef.current) setLoading(false);');
  });
});
