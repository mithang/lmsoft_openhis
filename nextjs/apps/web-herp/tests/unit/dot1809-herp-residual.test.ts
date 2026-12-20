import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { herpCurrentOptionsLabels } from '@/lib/herp-actions';
import { herpFallbackColumnKeys } from '@/lib/herp-grid-fallback';

/**
 * dot-1809 (xếp chồng dot-1798, fix-forward bắt buộc verify
 * dot-1789 mục 1): reload-all ghi nhãn lỗi/thành công ở batch
 * independent nhưng setOptionsError cuối chỉ chạy sau await
 * batch dependent — đợt B nạp lại cùng field và kết thúc xen
 * giữa thì đợt A vẫn ghi đè nhãn già (lỗi ma, hoặc gỡ oan lỗi
 * tươi của B). Nay nhãn lưu kèm {label, optionsKey, seq} và
 * re-check seq còn mới nhất ngay trước ghi cuối ở cả nhánh lỗi
 * lẫn xóa lỗi. Câu lỗi pin dot-1431 x3 + refresh, pin đếm
 * dot-1789 (helper 3, seqs 2), initialSeqs dot-1798 (mục 2
 * verify dot-1789) giữ nguyên; mục 3 (refresh stale load(1,
 * search cũ)) KHÔNG sửa vòng này, chỉ probe xác nhận — residual.
 * Không đụng productCode dot-1310, kho/tra-ve DeliveryOfReturn,
 * Shell, HO71; payload/id exact không case-fold.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const views = read('src/components/HerpViews.tsx');

describe('dot-1809 Herp residual reload-all nhãn già giữa 2 batch', () => {
  it('đợt A chậm, B xong trước: A không ghi đè, mới nhất vẫn hiện/xóa', () => {
    // A independent lỗi seq 1, chờ dependent; B nạp lại seq 2
    // thành công và kết thúc trước -> nhãn lỗi già của A bị lọc,
    // không hiện optionsError ma.
    expect(herpCurrentOptionsLabels(
      [{ label: 'Kho', optionsKey: 'kho', seq: 1 }],
      { kho: 2 },
    )).toEqual([]);
    // A independent thành công seq 1; B lỗi seq 2 kết thúc trước
    // -> nhãn thành công già của A bị lọc, không gỡ oan lỗi tươi.
    expect(herpCurrentOptionsLabels(
      [{ label: 'Kho', optionsKey: 'kho', seq: 1 }],
      { kho: 2 },
    )).toEqual([]);
    // Không đợt nào chen vào: lỗi/thành công mới nhất vẫn qua
    // nguyên (hiện câu lỗi / gỡ lỗi cũ như trước).
    expect(herpCurrentOptionsLabels(
      [{ label: 'Kho', optionsKey: 'kho', seq: 2 }],
      { kho: 2 },
    )).toEqual(['Kho']);
    // Hỗn hợp 2 batch: chỉ field còn seq mới nhất được ghi cuối;
    // seq thiếu không bao giờ qua.
    expect(herpCurrentOptionsLabels(
      [
        { label: 'Kho', optionsKey: 'kho', seq: 1 },
        { label: 'Loại', optionsKey: 'loai', seq: 3 },
        { label: 'Mốc', optionsKey: 'moc', seq: undefined },
      ],
      { kho: 2, loai: 3, moc: 1 },
    )).toEqual(['Loại']);
    // Nhãn trùng search/form: lọc theo optionsKey từng entry,
    // entry già bị bỏ, entry tươi cùng nhãn vẫn còn đúng 1.
    expect(herpCurrentOptionsLabels(
      [
        { label: 'Kho', optionsKey: 'kho', seq: 1 },
        { label: 'Kho', optionsKey: 'form:kho', seq: 4 },
      ],
      { kho: 2, 'form:kho': 4 },
    )).toEqual(['Kho']);
  });

  it('wiring nhãn kèm seq + re-check trước ghi cuối cả hai nhánh', () => {
    // Khai báo entry đúng 1 cặp ở reload-all; push kèm seq thật
    // của lần nạp (rejected theo vị trí, fulfilled theo r.value).
    expect(views.match(/const failedLabelEntries: HerpOptionsLabelEntry\[\] = \[\];/g))
      .toHaveLength(1);
    expect(views.match(/const succeededLabelEntries: HerpOptionsLabelEntry\[\] = \[\];/g))
      .toHaveLength(1);
    expect(views).toContain(
      'label: batch[i].label, optionsKey: batch[i].optionsKey, seq: seqs[i],',
    );
    expect(views).toContain(
      'label: f.label, optionsKey: f.optionsKey, seq: r.value.seq,',
    );
    // Re-check đứng sau await batch dependent và ngay trước ghi
    // cuối; cả nhánh lỗi lẫn xóa lỗi dùng nhãn đã lọc.
    const depAwait = views.indexOf('await loadFields(dependent,');
    const recheckFailed = views.indexOf(
      'const failedLabels = herpCurrentOptionsLabels(failedLabelEntries, optionsSeq.current);',
    );
    const recheckSucceeded = views.indexOf(
      'const succeededLabels = herpCurrentOptionsLabels(succeededLabelEntries, optionsSeq.current);',
    );
    const finalWrite = views.indexOf('if (failedLabels.length) {', depAwait);
    expect(depAwait).toBeGreaterThan(-1);
    expect(recheckFailed).toBeGreaterThan(depAwait);
    expect(recheckSucceeded).toBeGreaterThan(recheckFailed);
    expect(finalWrite).toBeGreaterThan(recheckSucceeded);
    expect(views.indexOf('herpClearOptionsError(prev, succeededLabels)', finalWrite))
      .toBeGreaterThan(finalWrite);
    // Mục 2 verify dot-1789 đã đóng ở dot-1798: initialSeqs giữ
    // nguyên, không revert. Mục 3 không sửa vòng này (residual
    // probe xác nhận): refresh vẫn load(1, nextSearch) như cũ.
    expect(views.match(/const initialSeqs: number\[\] = \[\];/g)).toHaveLength(1);
    expect(views).toContain('await load(1, nextSearch);');
  });

  it('pin cũ dot-1431/1777/1789/1798 + payload/id exact + exact13 nguyên', () => {
    // Pin đếm dot-1789 không đổi: helper seq 3 đường lỗi nạp lại,
    // seqs theo vị trí 2 đường allSettled (re-check dot-1809 đi
    // qua helper lọc nhãn trong lib, không thêm chỗ gọi trực tiếp).
    expect(views.match(/herpOptionsSeqIsCurrent\(/g)).toHaveLength(3);
    expect(views.match(/const seqs: number\[\] = \[\];/g)).toHaveLength(2);
    expect(views.match(/seqs\[idx\] = seq;/g)).toHaveLength(2);
    // Câu lỗi nạp hỏng thật giữ nguyên văn: 3 đường failedLabels
    // + refresh một nhãn (pin dot-1431/1769/1777); clear-error 3.
    expect(views.match(
      /Không tải được danh sách \$\{failedLabels\.join\(', '\)\} từ hệ thống gốc, vui lòng thử lại sau/g,
    )).toHaveLength(3);
    expect(views).toContain('refreshField.label} từ hệ thống gốc, vui lòng thử lại sau`');
    expect(views.match(/herpClearOptionsError\(prev, succeededLabels\)/g)).toHaveLength(3);
    // Payload/id gửi đi giữ exact, không case-fold.
    expect(views).toContain("row ? fmt(row[src] ?? '') : ''");
    expect(views).toContain("setEditingId(identityText(r[idField]));");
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
