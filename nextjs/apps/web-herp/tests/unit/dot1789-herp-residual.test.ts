import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { herpOptionsSeqIsCurrent } from '@/lib/herp-actions';
import { herpDateInputValue } from '@/lib/herp-date';
import { herpFallbackColumnKeys } from '@/lib/herp-grid-fallback';

/**
 * dot-1789 (xếp chồng dot-1777): residual race nạp select —
 * Promise.allSettled rejected không mang seq nên chỉ nhánh
 * fulfilled được chống race; nạp cũ về muộn mà lỗi vẫn ghi đè
 * optionsError ở reload-all/dependent/refresh kiểm kê, và ở
 * dependent còn xóa trắng giá trị con + derivedTextField vừa
 * nạp tươi của lần đổi cha sau (đổi kho nhanh: lần đầu lỗi
 * chậm, lần sau thành công chọn mốc mới, rồi lỗi cũ về xóa
 * mốc + hiện câu lỗi ma). Nay cả 3 đường lỗi chỉ áp khi seq
 * còn là lần nạp mới nhất của field qua herpOptionsSeqIsCurrent
 * (seq ghi theo vị trí ở 2 đường allSettled, seq ngoài try ở
 * refresh) — đúng giới hạn verify dot-1777 đã ghi. Fix-forward
 * residual 1 verify dot-1777: năm 0100-0999 đệm đủ 4 chữ số
 * cho ô date, sentinel 0001 vẫn ''. Câu lỗi khi nạp hỏng thật
 * giữ nguyên văn pin
 * dot-1431/1769/1777. Không đụng productCode dot-1310,
 * kho/tra-ve DeliveryOfReturn, Shell, HO71; payload/id exact
 * không case-fold.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const views = read('src/components/HerpViews.tsx');

describe('dot-1789 Herp residual lỗi nạp select stale không ghi đè lần nạp mới', () => {
  it('chỉ seq khớp lần nạp mới nhất mới còn hiệu lực', () => {
    expect(herpOptionsSeqIsCurrent(3, 3)).toBe(true);
    expect(herpOptionsSeqIsCurrent(1, 1)).toBe(true);
    // Lần nạp cũ (seq nhỏ hơn) đã bị lần sau vượt qua: bỏ qua.
    expect(herpOptionsSeqIsCurrent(2, 3)).toBe(false);
    expect(herpOptionsSeqIsCurrent(1, 2)).toBe(false);
    // Chưa gán seq / field chưa từng nạp: không báo lỗi.
    expect(herpOptionsSeqIsCurrent(undefined, 3)).toBe(false);
    expect(herpOptionsSeqIsCurrent(3, undefined)).toBe(false);
    expect(herpOptionsSeqIsCurrent(undefined, undefined)).toBe(false);
    // Refresh chưa gán seq (-1) không khớp seq thật (>= 1).
    expect(herpOptionsSeqIsCurrent(-1, 1)).toBe(false);
  });

  it('fix-forward verify dot-1777: năm 0100-0999 đệm 4 chữ số, sentinel 0001 vẫn rỗng', () => {
    expect(herpDateInputValue('0999-01-01')).toBe('0999-01-01');
    expect(herpDateInputValue('0999-01-01 00:00:00')).toBe('0999-01-01');
    expect(herpDateInputValue('0100-02-28')).toBe('0100-02-28');
    expect(herpDateInputValue('01/01/0999')).toBe('0999-01-01');
    // Sentinel DateTime.MinValue pin dot-1777 giữ nguyên.
    expect(herpDateInputValue('0001-01-01 00:00:00')).toBe('');
    expect(herpDateInputValue('0001-01-01')).toBe('');
    // Ngày thật hiện tại không đổi.
    expect(herpDateInputValue('2026-12-20 00:00:00')).toBe('2026-12-20');
  });

  it('wiring 3 đường lỗi stale + pin cũ dot-1431/1777 + exact13', () => {
    // Helper dùng đúng 3 chỗ: reload-all, dependent, refresh.
    expect(views.match(/herpOptionsSeqIsCurrent\(/g)).toHaveLength(3);
    // 2 đường allSettled ghi seq theo vị trí cho nhánh rejected.
    expect(views.match(/const seqs: number\[\] = \[\];/g)).toHaveLength(2);
    expect(views.match(/seqs\[idx\] = seq;/g)).toHaveLength(2);
    // Reload-all: chỉ field còn seq mới nhất mới vào failedLabels.
    expect(views).toContain(
      'herpOptionsSeqIsCurrent(seqs[i], optionsSeq.current[batch[i].optionsKey])',
    );
    // dot-1809: nhãn lỗi reload-all là entry kèm seq, re-check
    // trước ghi cuối (fix-forward verify dot-1789 mục 1).
    expect(views).toContain('label: batch[i].label, optionsKey: batch[i].optionsKey, seq: seqs[i],');
    // Dependent: stale thì continue trước failedLabels/xóa giá trị.
    const depGuard = views.indexOf('optionsSeq.current[scope === \'form\' ? `form:${fields[i].name}` : fields[i].name]');
    const depFailed = views.indexOf('failedLabels.push(fields[i].label);', depGuard);
    expect(depGuard).toBeGreaterThan(-1);
    expect(depFailed).toBeGreaterThan(depGuard);
    expect(views).toContain(')) continue;');
    // Refresh kiểm kê: seq ngoài try, catch chỉ báo lỗi khi còn mới nhất.
    expect(views).toContain('let seq = -1;');
    expect(views).toContain(
      'herpOptionsSeqIsCurrent(seq, optionsSeq.current[refreshField.name])',
    );
    // Câu lỗi nạp hỏng thật giữ nguyên văn (pin dot-1431/1777):
    // 3 đường failedLabels + refresh một nhãn.
    expect(views.match(
      /Không tải được danh sách \$\{failedLabels\.join\(', '\)\} từ hệ thống gốc, vui lòng thử lại sau/g,
    )).toHaveLength(3);
    expect(views).toContain('refreshField.label} từ hệ thống gốc, vui lòng thử lại sau`');
    // Nhánh fulfilled chống race cũ nguyên (dot-1540/1639/1761).
    expect(views).toContain(
      'if (r.value.seq !== optionsSeq.current[r.value.field.optionsKey]) continue;',
    );
    expect(views).toContain('if (seq === optionsSeq.current[refreshField.name]) {');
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
