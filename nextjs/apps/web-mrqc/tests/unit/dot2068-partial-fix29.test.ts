import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { compareSentNoticeCreateTimeDesc, isZkNoticeGroupTag } from '@/lib/notice-group';

/**
 * dot-2068 partial-fix29 (residual verify63): route da-gui
 * String(n.GroupTag ?? '').includes('ZKNoticeBl') — mảng
 * ['ZKNoticeBl...'] khớp nhóm giả; manage-api String(CreateTime)
 * sort — mảng/object/bool/Infinity thành khóa sắp giả, chuỗi
 * 'Infinity' đứng đầu danh sách giảm dần như tin mới nhất.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-2068 MRQC GroupTag/CreateTime guard', () => {
  it('chỉ GroupTag chuỗi thật mới khớp ZKNoticeBl', () => {
    expect(isZkNoticeGroupTag('ZKNoticeBl000000')).toBe(true);
    expect(isZkNoticeGroupTag(' ZKNoticeBl000000 ')).toBe(true);
    expect(isZkNoticeGroupTag(['ZKNoticeBl000000'])).toBe(false);
    expect(isZkNoticeGroupTag({ toString: () => 'ZKNoticeBl' })).toBe(false);
    expect(isZkNoticeGroupTag(true)).toBe(false);
    expect(isZkNoticeGroupTag('Infinity')).toBe(false);
    expect(isZkNoticeGroupTag(null)).toBe(false);
    expect(isZkNoticeGroupTag(undefined)).toBe(false);
  });

  it('CreateTime rác/Infinity coi như vắng khi sắp giảm dần, đệm giữ tie-break', () => {
    const rows: unknown[] = [
      'Infinity',
      ' 2026-01-02 00:00:00',
      ['2026-01-03 00:00:00'],
      '2026-01-03 00:00:00',
      { t: '2026-01-04' },
      true,
      'NaN',
      null,
      '2026-01-01 00:00:00   ',
    ];
    const sorted = [...rows].sort(compareSentNoticeCreateTimeDesc);
    expect(sorted.slice(0, 3)).toEqual([
      '2026-01-03 00:00:00',
      ' 2026-01-02 00:00:00',
      '2026-01-01 00:00:00   ',
    ]);
    // Phần còn lại đều khóa vắng, giữ thứ tự gốc (sort ổn định).
    expect(sorted.slice(3)).toEqual(['Infinity', ['2026-01-03 00:00:00'], { t: '2026-01-04' }, true, 'NaN', null]);
  });

  it('route + manage-api dùng helper, hết String(GroupTag/CreateTime)', () => {
    const route = read('src/app/api/qc/thong-bao/da-gui/route.ts');
    expect(route).toContain('isZkNoticeGroupTag(n.GroupTag)');
    expect(route).not.toContain('String(n.GroupTag');
    expect(route).not.toContain('JSON.parse(String(n.ContentData))');
    const api = read('src/lib/manage-api.ts');
    expect(api).toContain('compareSentNoticeCreateTimeDesc(a.CreateTime, b.CreateTime)');
    expect(api).not.toContain('String(a.CreateTime');
    expect(api).not.toContain('String(b.CreateTime');
  });
});
