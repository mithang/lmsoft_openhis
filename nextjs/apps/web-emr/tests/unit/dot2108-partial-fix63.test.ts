import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { catalogListState } from '@/components/CommonCatalog';
import { EmrPagedSchema } from '@/lib/emr-api';

// dot-2108 (partial-fix63): catalog + paged schema total/page/rows/error.
describe('dot-2108 emr catalog/paged guard (partial-fix63)', () => {
  it('catalog: dòng rác/total thiếu/số phụ hỏng fail-closed (dot-2162)', () => {
    // dot-2162 supersede kỳ vọng cũ "lọc dòng rác, total nâng, số phụ
    // hỏng bỏ": payload lệch spec BFF là lỗi tường minh, không rỗng giả.
    const st = catalogListState({
      ok: true, data: [{ id: 1 }, null, 5, [{ id: 2 }], { id: 3 }],
      total: 1, upstreamTotal: 1e21, treeTotal: {},
    });
    expect(st.rows).toEqual([]);
    expect(st.total).toBe(0);
    expect(st.error).toBe('Không tải được danh mục');
    expect(catalogListState({ ok: true, data: [{ id: 1 }, { id: 3 }], total: 2 }).error).toBeNull();
  });
  it('catalog: total hỏng fail-closed; error trắng/object lùi fallback', () => {
    for (const bad of [Number.POSITIVE_INFINITY, 1e21, 2.5, -1, '9', {}]) {
      const st = catalogListState({ ok: true, data: [{ id: 1 }], total: bad });
      expect(st.error).toBe('Không tải được danh mục');
      expect(st.rows).toEqual([]);
    }
    expect(catalogListState({ ok: false, error: '   ' }).error).toBe('Không tải được danh mục');
    expect(catalogListState({ ok: false, error: {} }).error).toBe('Không tải được danh mục');
    expect(catalogListState(null).error).toBe('Không tải được danh mục');
    expect(catalogListState({ ok: false, error: ' Lỗi thật ' }).error).toBe('Lỗi thật');
  });
  it('paged schema: dòng rác lọc, records/total/page chốt an toàn', () => {
    const p = EmrPagedSchema.parse({
      rows: [{ a: 1 }, null, 'x', { a: 2 }], total: 0, page: 1e21, records: 1,
    });
    expect(p.rows).toHaveLength(2);
    expect(p.records).toBe(2);
    expect(p.total).toBe(1);
    expect(p.page).toBe(1);
    const q = EmrPagedSchema.parse({ rows: [{ a: 1 }], total: 1e21, page: 2, records: 1e21 });
    expect(q).toMatchObject({ total: 1, page: 2, records: 1 });
    expect(EmrPagedSchema.parse([{ a: 1 }, null]).records).toBe(1);
  });
  it('UserDetail detail/roles error guard, không còn ?? trần', () => {
    const s = readFileSync(
      join(process.cwd(), 'src/app/nguoi-dung/[account]/UserDetailClient.tsx'), 'utf8');
    expect(s).not.toContain('body?.error ??');
    expect(s).toContain("typeof body?.error === 'string' && body.error.trim()");
  });
});
