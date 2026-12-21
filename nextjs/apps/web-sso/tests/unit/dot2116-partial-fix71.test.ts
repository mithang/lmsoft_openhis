import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BaseApiRowsSchema } from '@/lib/baseapi';

// dot-2116 (partial-fix71) lọc dòng rác lặng; dot-2287
// (partial-fix239) đảo sang strict-record fail-closed theo spec:
// phần tử List<SysModuleVO>/List<AuthAppVO> luôn object VO, dòng
// rác kèm SUCCESS là lệch spec, không lọc lặng thành danh sách
// thiếu giả. GetSysUserPage nay dùng SysUserSvcPageSchema riêng.
describe('dot-2116 web-sso baseapi rows guard (partial-fix71)', () => {
  it('strict-record: dòng thật giữ nguyên, 1 dòng rác fail toàn bộ', () => {
    expect(BaseApiRowsSchema.parse([{ id: '1' }, { id: '2' }]))
      .toEqual([{ id: '1' }, { id: '2' }]);
    for (const junk of [null, 5, 'x', [1], true]) {
      expect(BaseApiRowsSchema.safeParse([{ id: '1' }, junk]).success).toBe(false);
    }
    expect(BaseApiRowsSchema.parse([])).toEqual([]);
    for (const bad of [null, undefined, {}, 'x', 5]) {
      expect(BaseApiRowsSchema.safeParse(bad).success, String(bad)).toBe(false);
    }
  });
  it('bản nullable (menu rỗng thật) giữ nguyên, dòng rác vẫn fail', () => {
    expect(BaseApiRowsSchema.nullable().parse(null)).toBeNull();
    expect(BaseApiRowsSchema.nullable().parse([{ a: 1 }])).toEqual([{ a: 1 }]);
    expect(BaseApiRowsSchema.nullable().safeParse([null, { a: 1 }]).success).toBe(false);
  });
  it('baseapi không còn mảng object-rỗng passthrough trần', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/baseapi.ts'), 'utf8');
    expect(src).not.toContain('z.array(z.object({}).passthrough())');
  });
});
