import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { herpFallbackColumnKeys } from '@/lib/herp-grid-fallback';

/**
 * dot-1798 (xếp chồng dot-1789): residual nạp đầu select chưa có
 * seq theo field — cờ cancelled chỉ chặn khi đổi action/unmount,
 * nên đổi cha (dependent)/nạp lại (reload-all)/refresh kiểm kê
 * cùng trang lúc nạp đầu chưa về thì kết quả nạp đầu về muộn ghi
 * đè option tươi (ô con nạp không kèm param cha), lỗi nạp đầu
 * hiện optionsError ma sau khi lần nạp mới đã thành công, và
 * auto-select lấy option đầu của danh sách stale. Nay nạp đầu
 * gán seq theo optionsKey ngay khi dispatch, vòng áp kết quả bỏ
 * qua field đã có lần nạp mới hơn ở cả nhánh fulfilled lẫn
 * rejected; tải lưới hoãn vẫn chạy với searchRef tươi nhất.
 * Câu lỗi nạp hỏng thật giữ nguyên văn pin dot-1431/1777, pin đếm
 * dot-1789 (helper 3, seqs 2) không đổi, không sửa assert cũ.
 * Không đụng productCode dot-1310, kho/tra-ve DeliveryOfReturn,
 * Shell, HO71; payload/id exact không case-fold.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const views = read('src/components/HerpViews.tsx');

describe('dot-1798 Herp residual nạp đầu stale không ghi đè lần nạp mới', () => {
  it('mô hình guard seq: stale bỏ qua cả hai nhánh, mới nhất vẫn áp', () => {
    // Cùng predicate vòng áp kết quả nạp đầu: chỉ seq còn khớp
    // lần nạp mới nhất của field mới được áp.
    const applies = (seq: number | undefined, current: number | undefined) =>
      seq !== undefined && seq === current;
    // Nạp đầu seq 1, đổi cha nạp lại seq 2 thành công: nạp đầu
    // về muộn (thành công hay lỗi) đều không áp nữa.
    expect(applies(1, 2)).toBe(false);
    // Không có lần nạp nào chen vào: nạp đầu vẫn áp như cũ,
    // kể cả nhánh lỗi báo optionsError thật.
    expect(applies(1, 1)).toBe(true);
    expect(applies(2, 2)).toBe(true);
    // Chưa gán seq thì không áp.
    expect(applies(undefined, 1)).toBe(false);
    expect(applies(1, undefined)).toBe(false);
  });

  it('wiring nạp đầu gán seq khi dispatch + guard trước áp kết quả', () => {
    // Gán seq theo optionsKey ngay đầu map (đồng bộ khi dispatch,
    // trước mọi await nạp option) và ghi theo vị trí cho cả
    // nhánh rejected không mang seq.
    const dispatch = views.indexOf('const initialSeqs: number[] = [];');
    expect(dispatch).toBeGreaterThan(-1);
    expect(views.match(/const initialSeqs: number\[\] = \[\];/g)).toHaveLength(1);
    expect(views.match(/initialSeqs\[idx\] = seq;/g)).toHaveLength(1);
    const assign = views.indexOf('initialSeqs[idx] = seq;', dispatch);
    const firstAwait = views.indexOf('await bffGet', dispatch);
    expect(assign).toBeGreaterThan(dispatch);
    expect(firstAwait).toBeGreaterThan(assign);
    // Guard stale đứng trước cả loaded/succeededLabels lẫn
    // failedLabels của nạp đầu; cờ cancelled đổi action giữ nguyên.
    const guard = views.indexOf(
      'if (initialSeqs[i] !== optionsSeq.current[fields[i].optionsKey]) continue;',
    );
    expect(guard).toBeGreaterThan(dispatch);
    expect(views.indexOf('loaded[r.value.field.optionsKey] = r.value.options;', guard))
      .toBeGreaterThan(guard);
    expect(views.indexOf('succeededLabels.push(fields[i].label);', guard))
      .toBeGreaterThan(guard);
    expect(views.indexOf('} else failedLabels.push(fields[i].label);', guard))
      .toBeGreaterThan(guard);
    expect(views).toContain('if (cancelled) return;');
    // Auto-select chỉ xét loaded còn hiệu lực; tải lưới hoãn vẫn
    // chạy với searchRef tươi nhất kể cả field auto-select stale.
    expect(views).toContain('const first = loaded[f.optionsKey]?.[0];');
    expect(views).toContain('const merged = { ...searchRef.current, ...updates };');
  });

  it('pin cũ dot-1431/1777/1789 + payload/id exact + exact13 nguyên', () => {
    // Pin đếm dot-1789 không đổi: helper 3 đường lỗi nạp lại,
    // seqs theo vị trí 2 đường allSettled nạp lại.
    expect(views.match(/herpOptionsSeqIsCurrent\(/g)).toHaveLength(3);
    expect(views.match(/const seqs: number\[\] = \[\];/g)).toHaveLength(2);
    expect(views.match(/seqs\[idx\] = seq;/g)).toHaveLength(2);
    // Câu lỗi nạp hỏng thật giữ nguyên văn: 3 đường failedLabels
    // + refresh một nhãn (pin dot-1431/1769/1777).
    expect(views.match(
      /Không tải được danh sách \$\{failedLabels\.join\(', '\)\} từ hệ thống gốc, vui lòng thử lại sau/g,
    )).toHaveLength(3);
    expect(views).toContain('refreshField.label} từ hệ thống gốc, vui lòng thử lại sau`');
    expect(views.match(/herpClearOptionsError\(prev, succeededLabels\)/g)).toHaveLength(3);
    // Payload/id gửi đi giữ exact, không case-fold.
    expect(views).toContain("row ? fmt(row[src] ?? '') : ''");
    expect(views).toContain("setEditingId(String(r[idField] ?? ''));");
    // dot-1311 literal khóa + dot-1686 exact 13 nguyên.
    expect(views).toContain('visibleWhenEmptyField?: string');
    expect(views).toContain("crkmxId: 'ID chi tiết', fph: 'Số hóa đơn'");
    expect(herpFallbackColumnKeys([{
      name: 'n', a: 1, b: 1, c: 1, d: 1, e: 1, f: 1, g: 1, h: 1,
      i: 1, j: 1, fph: 'HD', parentId: 'p',
      OrganizeId: 'o', entityJson: '{}', isLeaf: true,
    }])).toEqual([
      'name', 'a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j',
      'fph', 'parentId',
    ]);
  });
});
