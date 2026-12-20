import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { normalizeNoticeGroups } from '@/lib/notice-group';

/**
 * dot-1884 MRQC residual (stacked dot-1876 tip 9a5137fc0; base V2.2
 * 544f734ca) — dot-1876-verify-report.md chưa có đầu vòng nên không
 * fix-forward bắt buộc. Hai ứng viên từ report dot-1876, đối chiếu gốc:
 * 1) notice-group zt filter exact: gốc MsgQueueDmnService.NoticeGroupQuery
 *    không lọc zt, AddNotice chặn group.zt != "1"; Next.js normalize chỉ
 *    giữ zt='1'/thiếu zt nên zt đệm '1   '/' 1 ' (cột char) bị loại oan
 *    khỏi danh sách nhóm đang dùng. Nay trim trước khi so; '0' đệm/mã
 *    lạ/trắng/rỗng vẫn loại, thiếu zt vẫn giữ, bản ghi gốc nguyên văn.
 *    Không đụng map zt trong NoticeGroups/ManageBrowse (wording carry).
 * 2) SysConfigClient ô trắng `?? ''`: 5 ô Code/Name/Value/Memo/
 *    LastModifierCode toàn khoảng trắng/rỗng/vắng hiện ô trắng, khác
 *    text() các grid khác (dot-1860/1865). Nay text() hiện '—', giá trị
 *    thật kể cả đệm hai đầu giữ nguyên văn; chỉ hiển thị, bấm dòng vẫn
 *    điền Code/Value gốc, LastModifyTime/formatCellValue không đụng.
 * Không đụng ManageBrowse rawFmt/wording, page.tsx py/yplx/zt,
 * chon-co-so, formatCellValue i18n, Sfzh/HealthCardNo, yzlx, Shell/HO71.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-1884 normalizeNoticeGroups zt đệm', () => {
  it('giữ zt=1 đệm hai đầu + thiếu zt, loại 0 đệm/mã lạ/trắng/rỗng, gốc nguyên văn, sắp GroupTag', () => {
    const rows = [
      { GroupTag: 'B', zt: '1   ' },
      { GroupTag: 'A', zt: ' 1 ' },
      { GroupTag: 'C', zt: null },
      { GroupTag: 'D' },
      { GroupTag: 'E', zt: ' 0 ' },
      { GroupTag: 'F', zt: '2' },
      { GroupTag: 'G', zt: '   ' },
      { GroupTag: 'H', zt: '' },
      { GroupTag: 'I', zt: '10' },
    ];
    const out = normalizeNoticeGroups(rows);
    expect(out.map((r) => r.GroupTag)).toEqual(['A', 'B', 'C', 'D']);
    expect(out[0].zt).toBe(' 1 ');
    expect(out[1].zt).toBe('1   ');
  });

  it('khóa literal trim, hết so exact zt === 1 ở notice-group', () => {
    const src = read('src/lib/notice-group.ts');
    expect(src).toContain("groupCodeText(r.zt) === '1'"); // dot-2064
    expect(src).not.toContain("r.zt === '1'");
  });
});

describe('dot-1884 SysConfigClient ô trắng', () => {
  // Mô phỏng đúng biểu thức text() đã sửa.
  const text = (v: string | null | undefined): string =>
    v === null || v === undefined || v.trim() === '' ? '—' : v;

  it('trắng/rỗng/vắng → —, giá trị thật kể cả đệm giữ nguyên văn, 0 giữ 0', () => {
    expect(text('   ')).toBe('—');
    expect(text('')).toBe('—');
    expect(text(null)).toBe('—');
    expect(text(undefined)).toBe('—');
    expect(text('  CFG01  ')).toBe('  CFG01  ');
    expect(text('0')).toBe('0');
  });

  it('khóa literal: 5 ô dùng text(), hết ?? rỗng ở ô hiển thị, bấm dòng vẫn điền gốc', () => {
    const src = read('src/components/SysConfigClient.tsx');
    for (const f of ['Code', 'Name', 'Value', 'Memo', 'LastModifierCode']) {
      expect(src).toContain(`{text(row.${f})}`);
      expect(src).not.toContain(`{row.${f} ?? ''}`);
    }
    expect(src).toContain("v.trim() === '' ? '—' : v");
    expect(src).toContain("setCode(row.Code ?? ''); setValue(row.Value ?? '')");
    // Cột thời gian giữ nguyên đường formatCellValue (carry i18n).
    expect(src).toContain("formatCellValue(row.LastModifyTime ?? '', 'lastModifyTime')");
  });
});
