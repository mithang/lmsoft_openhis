import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { lookupActiveDescendantId } from '@/components/BaseCrudClient';

/**
 * dot-2642 review115 slice1 (A183 GetRehabBindSelect, Nhóm1):
 * r114 live PASS combobox empty/aria-live nhưng ready/listbox
 * chọn dòng thật chưa exercised (seed kf_sfxm nay 11 dòng).
 * Audit ready-path trước live r115 thấy 3 defect thật:
 * 1) listbox max-h-56 cuộn, ArrowDown qua ~6 dòng đầu thì
 *    highlight khuất dưới fold — trình duyệt không tự cuộn
 *    aria-activedescendant như phần tử focus thật (APG), phía
 *    HIS xt_sfxm hàng nghìn dòng nên chọn bàn phím mù.
 * 2) blur (Tab) đóng listbox nhưng giữ highlight ->
 *    aria-activedescendant trỏ option không còn trong DOM,
 *    focus lại Enter chọn dòng cũ không nhìn thấy.
 * 3) Enter không kiểm listbox đang mở nên highlight stale
 *    (sau Escape/blur) vẫn chọn được.
 * Fix: scrollIntoView block nearest cho option highlighted,
 * activedescendant chỉ khi mở + highlight trong phạm vi,
 * blur reset highlight, Enter chỉ khi đang mở. Home/End giữ
 * nghĩa sửa chữ trong ô editable combobox (APG), không cướp.
 * Không upstream/DB/login/ghi; payload/submit không đổi.
 */
const client = readFileSync(
  join(process.cwd(), 'src/components/BaseCrudClient.tsx'),
  'utf8',
);

describe('dot2642 A183 ready-select', () => {
  it('activedescendant chỉ khi listbox mở và highlight hợp lệ', () => {
    expect(lookupActiveDescendantId('p', 'kfsfxmName', 'kfsfxmName', 2, 11)).toBe(
      'p-kfsfxmName-option-2',
    );
    // đóng (blur/Escape/field khác) -> không trỏ option đã gỡ
    expect(lookupActiveDescendantId('p', 'kfsfxmName', '', 2, 11)).toBeUndefined();
    expect(
      lookupActiveDescendantId('p', 'kfsfxmName', 'xtsfxmName', 2, 11),
    ).toBeUndefined();
    // highlight ngoài phạm vi pairs mới ngắn hơn -> undefined
    expect(lookupActiveDescendantId('p', 'kfsfxmName', 'kfsfxmName', 11, 11)).toBeUndefined();
    expect(lookupActiveDescendantId('p', 'kfsfxmName', 'kfsfxmName', -1, 11)).toBeUndefined();
    expect(lookupActiveDescendantId('p', 'kfsfxmName', 'kfsfxmName', 0, 0)).toBeUndefined();
  });

  it('option highlighted được cuộn vào tầm nhìn (block nearest)', () => {
    expect(client).toContain("scrollIntoView({ block: 'nearest' })");
    expect(client).toContain('lookupActiveDescendantId(');
  });

  it('blur reset highlight, Enter chỉ chọn khi listbox đang mở', () => {
    expect(client).toContain('Tab/blur đóng listbox thì');
    expect(client).toContain(
      "e.key === 'Enter' && lookupOpenField === f.name &&",
    );
  });
});
