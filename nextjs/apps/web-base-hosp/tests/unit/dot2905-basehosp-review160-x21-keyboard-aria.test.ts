import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  flattenItemsTypeTree,
  itemsTypeTreeMeta,
} from '@/components/ItemsDataByType';

/**
 * dot-2905 (review160 slice6, X-21 keyboard/aria-tree):
 * senior tự approve (quy trình 6 bước, APG dialog/tree + GOV.UK):
 * 1. UserSelectorDialog (dialog dùng chung duy nhất): id ô tìm/
 *    vùng cây/lỗi xác nhận còn cứng (trùng khi hai hộp cùng mount,
 *    khác title/description đã useId dot-2680); lọc theo từ khóa
 *    không có announcer đếm khớp (aria-tree chỉ thấy danh sách
 *    ngắn lại, không biết còn bao nhiêu/không khớp); nút
 *    Đóng/Hủy/Xác nhận disabled={confirming} làm focus rơi BODY
 *    đúng lúc trang gọi bắt đầu ghi (họ disabled/unmount dot-2811).
 *    Vá: useId mọi id + search aria-controls/aria-describedby
 *    status đếm khớp thường trực + aria-disabled/guard thay
 *    disabled khi confirming (focus giữ nguyên, vẫn khóa đóng/ghi
 *    lại như cũ) + lỗi externalError có id để nút Xác nhận
 *    aria-describedby tới.
 * 2. ItemsDataByType (tree widget duy nhất): ArrowRight/Left
 *    không làm gì (APG tree: Right tới con đầu, Left về cha),
 *    treeitem có con thiếu aria-expanded, thiếu
 *    aria-posinset/setsize cho aria-tree. Vá cả ba, meta tính
 *    trên danh sách đang hiện (sau lọc) qua itemsTypeTreeMeta.
 * 3. Tiêu chí keyboard/aria-tree đo được cho web-checker thay
 *    phần screen-reader BLOCKED trong VM khóa ở
 *    docs/a11y-responsive-matrix.md (tránh docs/x21-live-coverage
 *    slice2 44px đang sửa) — không ghi PASS screen-reader thật,
 *    parent quyết promote. X-21 giữ PARTIAL.
 */
const root = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(root, rel), 'utf8');
const dialog = read('src/app/to-chuc/nguoi-dung/UserSelectorDialog.tsx');
const items = read('src/components/ItemsDataByType.tsx');
const matrix = read('docs/a11y-responsive-matrix.md');

describe('dot2905 X-21 UserSelectorDialog id duy nhất + announcer lọc', () => {
  it('mọi id trong hộp qua useId, không còn id cứng trùng instance', () => {
    for (const needle of [
      'const searchId = useId();',
      'const treeRegionId = useId();',
      'const searchStatusId = useId();',
      'const confirmErrorId = useId();',
      'htmlFor={searchId}',
      'id={searchId}',
      'id={treeRegionId}',
      'id={searchStatusId}',
    ]) {
      expect(dialog).toContain(needle);
    }
    expect(dialog).not.toContain('id="user-selector-search"');
    expect(dialog).not.toContain("'user-selector-confirm-error'");
  });

  it('ô tìm aria-controls vùng cây + aria-describedby status đếm khớp', () => {
    expect(dialog).toContain('aria-controls={treeRegionId}');
    expect(dialog).toContain('aria-describedby={searchStatusId}');
    expect(dialog).toContain('role="status"');
    expect(dialog).toContain('người dùng khớp từ khóa');
    expect(dialog).toContain('Không có người dùng nào khớp từ khóa');
  });

  it('lỗi xác nhận/external gắn checkbox + nút Xác nhận qua confirmErrorId', () => {
    expect(dialog).toContain(
      'aria-describedby={confirmError && checked.has(key) ? confirmErrorId : undefined}',
    );
    expect(dialog).toContain(
      'id={confirmError || externalError ? confirmErrorId : undefined}',
    );
    expect(dialog).toContain(
      'aria-describedby={externalError ? confirmErrorId : undefined}',
    );
  });
});

describe('dot2905 X-21 confirming giữ focus (aria-disabled + guard)', () => {
  it('không còn disabled={confirming} làm focus rơi BODY', () => {
    expect(dialog).not.toContain('disabled={confirming}');
    expect(dialog).not.toContain('disabled={loading || Boolean(error) || confirming}');
    expect(dialog).toContain('aria-disabled={confirming || undefined}');
  });

  it('vẫn khóa đóng/ghi lại khi confirming bằng guard handler', () => {
    expect(dialog).toContain('if (!confirming) onClose();');
    expect(dialog).toContain('if (confirming) return;');
    expect(dialog).toContain("e.key === 'Escape' && !confirming");
    expect(dialog).toContain('e.target === e.currentTarget && !confirming');
  });
});

describe('dot2905 X-21 tree ItemsDataByType keyboard + aria-tree meta', () => {
  it('ArrowRight tới con đầu, ArrowLeft về cha (APG tree)', () => {
    expect(items).toContain("'ArrowRight'");
    expect(items).toContain("'ArrowLeft'");
    expect(items).toContain('visible[idx + 1].depth > visible[idx].depth');
    expect(items).toContain('visible[j].depth < visible[idx].depth');
  });

  it('treeitem khai aria-expanded/posinset/setsize từ meta đang hiện', () => {
    expect(items).toContain(
      'aria-expanded={treeMeta.get(node.id)?.hasChildren ? true : undefined}',
    );
    expect(items).toContain('aria-posinset={treeMeta.get(node.id)?.posInSet}');
    expect(items).toContain('aria-setsize={treeMeta.get(node.id)?.setSize}');
  });

  it('itemsTypeTreeMeta: pos/set theo nhóm anh em, hasChildren theo DFS', () => {
    const flat = flattenItemsTypeTree([
      { id: 'a', text: 'A', code: '', parentId: '' },
      { id: 'a1', text: 'A1', code: '', parentId: 'a' },
      { id: 'a2', text: 'A2', code: '', parentId: 'a' },
      { id: 'b', text: 'B', code: '', parentId: '' },
    ]);
    const meta = itemsTypeTreeMeta(flat);
    expect(meta.get('a')).toEqual({ posInSet: 1, setSize: 2, hasChildren: true });
    expect(meta.get('a1')).toEqual({ posInSet: 1, setSize: 2, hasChildren: false });
    expect(meta.get('a2')).toEqual({ posInSet: 2, setSize: 2, hasChildren: false });
    expect(meta.get('b')).toEqual({ posInSet: 2, setSize: 2, hasChildren: false });
  });
});

describe('dot2905 X-21 tiêu chí keyboard/aria-tree thay BLOCKED trong VM', () => {
  it('tiêu chí đo được khóa trong a11y matrix, không giả PASS screen-reader', () => {
    expect(matrix).toContain('dot-2905 (review160 slice6');
    expect(matrix).toContain('ariaSnapshot()');
    expect(matrix).toContain('ArrowRight');
    expect(matrix).toContain('aria-posinset');
    expect(matrix).toContain('không ghi PASS screen-reader thật');
    expect(matrix).toContain('post_delta=0');
    expect(matrix).toContain('X-21 giữ PARTIAL');
  });
});
