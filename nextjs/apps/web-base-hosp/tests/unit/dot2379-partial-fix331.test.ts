import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { baseRowSchemaForAction } from '@/lib/base-api';

// dot-2379 (partial-fix331, verify376): sau dot-2373, 52/52 action
// 'row' đã typed và action ngoài bảng fail-closed z.never() qua
// baseRowSchemaForAction, nên export record lỏng BaseRowSchema +
// type BaseRow không còn caller production nào (grep src/packages
// chỉ còn định nghĩa + comment lịch sử; caller duy nhất là test
// dot-2125/dot-2373). Giữ export chết là đường lùi lặng: caller mới
// import lại record lỏng cho {} qua như bản ghi thật. Gỡ hẳn export
// + type, khóa bằng source-scan; hành vi typed/fail-closed giữ nguyên.
const src = readFileSync(join(process.cwd(), 'src/lib/base-api.ts'), 'utf8');

describe('dot-2379 gỡ export chết BaseRowSchema/BaseRow (partial-fix331)', () => {
  it('không còn export record lỏng BaseRowSchema / type BaseRow', () => {
    expect(src).not.toContain('export const BaseRowSchema');
    expect(src).not.toContain('export type BaseRow');
  });

  it('action row typed vẫn chặn {}, action ngoài bảng fail-closed', () => {
    expect(baseRowSchemaForAction('Staff_CheckEamil').parse({ valid: 1 })).toEqual({
      valid: 1,
    });
    expect(baseRowSchemaForAction('Staff_CheckEamil').safeParse({}).success).toBe(false);
    expect(baseRowSchemaForAction('Future_GetFormJson').safeParse({}).success).toBe(false);
    expect(
      baseRowSchemaForAction('Future_GetFormJson').safeParse({ Id: 'x-1' }).success,
    ).toBe(false);
  });
});
