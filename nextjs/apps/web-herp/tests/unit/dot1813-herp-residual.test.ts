import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { herpFallbackColumnKeys } from '@/lib/herp-grid-fallback';

/**
 * dot-1813 (xếp chồng dot-1809): panel chi tiết showDetail chưa
 * có seq — bấm Chi tiết dòng A chậm rồi dòng B nhanh thì A về
 * muộn ghi đè panel B kèm xóa trắng ô form chi tiết đang nhập
 * (setDetailForm({})), lỗi A cũ hiện ma sau khi B đã mở, đóng
 * panel rồi response đang chờ tự mở lại. Nay detailSeq tăng
 * đồng bộ khi dispatch, guard cả fulfilled lẫn rejected trước
 * setDetail/setError, nút Đóng tăng seq để response cũ bỏ qua.
 * Tải lại panel sau ghi (runDetailRowAction/submitDetailForm)
 * là lần dispatch mới nhất nên vẫn áp như cũ. Không sửa mục 3
 * verify dot-1789 (refresh stale load(1, search cũ) — chỉ
 * probe), không đụng productCode dot-1310, DeliveryOfReturn,
 * Shell, HO71; payload/id exact không case-fold.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const views = read('src/components/HerpViews.tsx');

describe('dot-1813 Herp residual race panel chi tiết', () => {
  it('mô hình seq: stale fulfilled/rejected/đóng panel bị bỏ, mới nhất vẫn áp', () => {
    // Mô hình đúng cơ chế detailSeq khóa bằng assert wiring dưới.
    const make = () => {
      let seq = 0;
      let panel: string | null = null;
      let err = '';
      let form = 'đang nhập B';
      return {
        open(id: string, ok = true) {
          const my = ++seq;
          return () => {
            if (my !== seq) return;
            if (ok) { panel = id; form = ''; } else err = `lỗi ${id}`;
          };
        },
        close() { seq += 1; panel = null; },
        state: () => ({ panel, err, form }),
      };
    };
    // A chậm, B xong trước: A về muộn không ghi đè/xóa form B.
    const s1 = make();
    const a1 = s1.open('A'); const b1 = s1.open('B');
    b1(); a1();
    expect(s1.state()).toEqual({ panel: 'B', err: '', form: '' });
    // Lỗi A cũ về sau khi B mở: không hiện lỗi ma.
    const s2 = make();
    const a2 = s2.open('A', false); const b2 = s2.open('B');
    b2(); a2();
    expect(s2.state().panel).toBe('B');
    expect(s2.state().err).toBe('');
    // Đóng panel khi response đang chờ: không tự mở lại.
    const s3 = make();
    const a3 = s3.open('A');
    s3.close(); a3();
    expect(s3.state().panel).toBeNull();
    // Không lần nào chen vào: chi tiết mới nhất hiện như cũ,
    // lỗi mới nhất vẫn báo như cũ.
    const s4 = make();
    s4.open('A')();
    expect(s4.state().panel).toBe('A');
    const s5 = make();
    s5.open('A', false)();
    expect(s5.state().err).toBe('lỗi A');
  });

  it('wiring detailSeq dispatch đồng bộ + guard hai nhánh + Đóng tăng seq', () => {
    expect(views.match(/const detailSeq = useRef\(0\);/g)).toHaveLength(1);
    const showDetail = views.indexOf('async function showDetail(row: Row) {');
    const dispatch = views.indexOf(
      'const seq = detailSeq.current + 1;\n    detailSeq.current = seq;',
      showDetail,
    );
    const awaitDetail = views.indexOf(
      'const data = await bffGet(config.detailAction, detailParams);',
      showDetail,
    );
    const guardOk = views.indexOf('if (seq !== detailSeq.current) return;', awaitDetail);
    const setDetail = views.indexOf('setDetail({', showDetail);
    expect(showDetail).toBeGreaterThan(-1);
    expect(dispatch).toBeGreaterThan(showDetail);
    expect(dispatch).toBeLessThan(awaitDetail);
    expect(guardOk).toBeGreaterThan(awaitDetail);
    expect(guardOk).toBeLessThan(setDetail);
    // Guard rejected đúng 1 chỗ nữa, ngay trước câu lỗi cũ nguyên văn.
    expect(views.match(/if \(seq !== detailSeq\.current\) return;/g)).toHaveLength(2);
    expect(views).toContain(
      "if (seq !== detailSeq.current) return;\n      setError(friendlyErrorMessage(e, 'Không tải được chi tiết'));",
    );
    // Đóng panel tăng seq đúng 1 chỗ, trước setDetail(null).
    expect(views.match(/detailSeq\.current \+= 1; setDetail\(null\);/g)).toHaveLength(1);
    // Param/id chi tiết giữ exact như cũ, không case-fold.
    expect(views).toContain(
      'const detailParams: Record<string, string> = { [param]: fmt(row[idField] ?? row[param] ?? \'\') };',
    );
    // Mục 3 verify dot-1789 không sửa vòng này (chỉ probe).
    expect(views).toContain('await load(1, nextSearch);');
  });

  it('pin cũ dot-1431/1777/1789/1798/1809 + dot1311 + exact13 nguyên', () => {
    expect(views.match(/herpOptionsSeqIsCurrent\(/g)).toHaveLength(3);
    expect(views.match(/const seqs: number\[\] = \[\];/g)).toHaveLength(2);
    expect(views.match(/seqs\[idx\] = seq;/g)).toHaveLength(2);
    expect(views.match(
      /Không tải được danh sách \$\{failedLabels\.join\(', '\)\} từ hệ thống gốc, vui lòng thử lại sau/g,
    )).toHaveLength(3);
    expect(views).toContain('refreshField.label} từ hệ thống gốc, vui lòng thử lại sau`');
    expect(views.match(/herpClearOptionsError\(prev, succeededLabels\)/g)).toHaveLength(3);
    // initialSeqs dot-1798 + entry nhãn seq dot-1809 không revert.
    expect(views.match(/const initialSeqs: number\[\] = \[\];/g)).toHaveLength(1);
    expect(views).toContain(
      'const failedLabels = herpCurrentOptionsLabels(failedLabelEntries, optionsSeq.current);',
    );
    expect(views).toContain(
      'const succeededLabels = herpCurrentOptionsLabels(succeededLabelEntries, optionsSeq.current);',
    );
    // Payload/id exact + dot-1311 literal + dot-1686 exact 13.
    expect(views).toContain("row ? fmt(row[src] ?? '') : ''");
    expect(views).toContain("setEditingId(identityText(r[idField]));");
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
