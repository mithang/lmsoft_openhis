import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  applyLookupSelection,
  lookupPairsFromRows,
  lookupStatusText,
  nextLookupHighlight,
} from '@/components/BaseCrudClient';

/**
 * dot-2638 review113 slice3 (A183 GetRehabBindSelect, Nhóm1):
 * lookup phục hồi/HIS ở form đối chiếu dùng <datalist> thuần —
 * mobile (nhất là Safari iOS) không hiện/chọn được gợi ý đáng
 * tin, lỗi tải/0 kết quả bị nuốt lặng (catch chỉ xóa pairs) nên
 * web-check mobile + seed kf_sfxm rỗng luôn inconclusive, người
 * dùng không phân biệt được "chưa chạy/đang tải/0 dòng/lỗi".
 * Fix: combobox/listbox APG (aria-expanded/controls/
 * activedescendant, ArrowUp/Down/Enter/Escape, chạm chọn dòng
 * >=40px) + dòng trạng thái aria-live loading/empty/error/
 * ready; vẫn gõ tay tên+mã như form gốc, minlength 2/debounce/
 * chống kết quả cũ giữ nguyên. Không upstream/DB/login/ghi.
 */
const client = readFileSync(
  join(process.cwd(), 'src/components/BaseCrudClient.tsx'),
  'utf8',
);

describe('dot2638 A183 lookup combobox trạng thái', () => {
  it('status text phân biệt loading/empty/error/ready/idle', () => {
    expect(lookupStatusText('idle', 0)).toBe('');
    expect(lookupStatusText('loading', 0)).toContain('Đang tìm gợi ý');
    expect(lookupStatusText('empty', 0)).toContain('Không có gợi ý phù hợp');
    expect(lookupStatusText('empty', 0)).toContain('nhập tên và mã thủ công');
    expect(lookupStatusText('error', 0)).toContain('Không tải được gợi ý');
    expect(lookupStatusText('ready', 3)).toContain('3 gợi ý');
    expect(lookupStatusText('ready', 1)).toContain('1 gợi ý');
  });

  it('highlight ArrowDown/Up vòng, rỗng giữ -1', () => {
    expect(nextLookupHighlight(-1, 3, 'ArrowDown')).toBe(0);
    expect(nextLookupHighlight(0, 3, 'ArrowDown')).toBe(1);
    expect(nextLookupHighlight(2, 3, 'ArrowDown')).toBe(0);
    expect(nextLookupHighlight(-1, 3, 'ArrowUp')).toBe(2);
    expect(nextLookupHighlight(0, 3, 'ArrowUp')).toBe(2);
    expect(nextLookupHighlight(-1, 0, 'ArrowDown')).toBe(-1);
    expect(nextLookupHighlight(1, 3, 'Enter')).toBe(1);
  });

  it('chọn dòng listbox điền đúng mã kể cả trùng tên', () => {
    const pairs = lookupPairsFromRows(
      [
        { Code: 'KF01', Name: 'Điện trị liệu', py: 'dtl' },
        { Code: 'KF02', Name: 'Điện trị liệu', py: 'dtl2' },
      ],
      'Name',
      'Code',
      ['py'],
    );
    expect(pairs).toHaveLength(2);
    const next = applyLookupSelection(
      { kfsfxmName: 'Điện', kfsfxmCode: '' },
      'kfsfxmName',
      'kfsfxmCode',
      [pairs[1]],
      pairs[1].value,
    );
    expect(next).toEqual({ kfsfxmName: 'Điện trị liệu', kfsfxmCode: 'KF02' });
  });

  it('UI lookup là combobox/listbox + aria-live, không datalist', () => {
    expect(client).toContain('role={f.lookupAction ? \'combobox\' : undefined}');
    expect(client).toContain('aria-expanded=');
    expect(client).toContain('aria-activedescendant=');
    expect(client).toContain('role="listbox"');
    expect(client).toContain('role="option"');
    expect(client).toContain('aria-live="polite"');
    expect(client).toContain('data-testid={`lookup-status-${f.name}`}');
    expect(client).toContain('data-testid={`lookup-option-${f.name}-${o.code}`}');
    // datalist chỉ còn cho suggestionsAction, lookup không dùng list=
    expect(client).toContain(
      'list={f.suggestionsAction ? `${datalistIdPrefix}-${f.name}` : undefined}',
    );
    expect(client).not.toContain('f.suggestionsAction || f.lookupAction');
  });

  it('lỗi/0 kết quả không còn nuốt lặng, chọn xong đóng list', () => {
    expect(client).toContain("setLookupStatus((prev) => ({ ...prev, [f.name]: 'error' }))");
    expect(client).toContain("pairs.length ? 'ready' : 'empty'");
    expect(client).toContain('function selectLookupPair');
    expect(client).toContain('onMouseDown={(e) => {');
  });
});
