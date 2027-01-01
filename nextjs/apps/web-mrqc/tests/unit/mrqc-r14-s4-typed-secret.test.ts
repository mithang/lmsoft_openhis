import { describe, expect, it } from 'vitest';
import { AppTokenSchema } from '@/lib/manage-api';
import { QcItemSchema } from '@/lib/mrqc-api';
import { hasNonNullSecretField } from '@/lib/secret-guard';
import { stripPayload } from '@/lib/strip-payload';

/**
 * mrqc vòng 14 S4 — họ container mờ (opaque) còn sót vòng 13:
 * Promise/thenable/WeakMap/WeakSet/WeakRef chứa bí mật không có
 * own-key nào để guard đơn lẻ quét (nội dung nằm trong internal
 * slot/closure, chỉ lộ khi consumer await/deref/get sau kiểm), nên
 * hasNonNullSecretField từng trả false; thenable plain-object còn
 * qua cả schema passthrough (snapshot sao chép `then`) và strip
 * (plain-object giữ nguyên `then`), WeakRef qua strip thành bản
 * sao hỏng thay vì null fail-closed. Snapshot/strip từ vòng 12 đã
 * fail-closed Promise/WeakMap/WeakSet — vòng này đồng bộ guard
 * đơn lẻ + thenable/WeakRef vào cùng hợp đồng: container mờ không
 * kiểm chứng được thì fail-closed (guard/schema chặn, strip null
 * hóa nhánh), KHÔNG xóa thầm dữ liệu lành tính: []/0/null/false
 * thật, bí mật null, `then` dữ liệu không phải hàm, Map/Set/Date
 * và tiếng Việt giữ nguyên.
 */
const benign = {
  name: 'Hạng mục 🏥', score: 0, flag: false, empty: [], nothing: null,
  publicKey: 'pub', author: 'Tác giả', shipping: false, monkey: [],
};

describe('mrqc r14 s4 — container mờ/thenable không lách guard/schema/strip', () => {
  it('dữ liệu lành tính cùng họ + bí mật null giữ nguyên', () => {
    const extra = {
      then: 'không phải hàm', thenCount: 0, token: null, apiKey: null,
      meta: { then: null, nested: { then: [], px: 0, flag: false } },
      map: new Map<string, unknown>([['xm', 'A'], ['px', 0], ['empty', []], ['nothing', null]]),
      set: new Set<unknown>(['A', 0, false, null, []]),
      date: new Date(0),
    };
    expect(hasNonNullSecretField({ ...benign, ...extra })).toBe(false);
    const parsed = QcItemSchema.safeParse({ Id: 1, Name: 'Hạng mục', ...extra });
    expect(parsed.success).toBe(true);
    const out = stripPayload({ ...benign, ...extra }) as Record<string, unknown>;
    expect(out.name).toBe('Hạng mục 🏥');
    expect(out.score).toBe(0);
    expect(out.flag).toBe(false);
    expect(out.empty).toEqual([]);
    expect(out.nothing).toBeNull();
    expect(out.then).toBe('không phải hàm');
    // Khóa credential bị strip tuyệt đối kể cả null (hợp đồng cũ);
    // guard/schema ở trên giữ bí mật null, không chặn oan.
    expect(out.token).toBeUndefined();
    expect((out.meta as { nested: { then: unknown } }).nested.then).toEqual([]);
    expect([...(out.map as Map<string, unknown>).entries()]).toEqual([
      ['xm', 'A'], ['px', 0], ['empty', []], ['nothing', null],
    ]);
    expect((out.date as Date).getTime()).toBe(0);
    expect(AppTokenSchema.safeParse({ Token: 'abc.def', xm: 'A', px: 0 }).success).toBe(true);
  });

  it('Promise/thenable chứa bí mật fail-closed mọi cấp', async () => {
    class RowPromise extends Promise<unknown> {}
    const thenable = {
      xm: 'A',
      then(resolve: (v: unknown) => void) {
        resolve({ token: 'SECRETVAL' });
      },
    };
    class ThenableRow {
      xm = 'A';
      then(resolve: (v: unknown) => void) {
        resolve({ apiKey: 'SECRETVAL' });
      }
    }
    const fnThenable = Object.assign(() => 'ok', {
      then(resolve: (v: unknown) => void) {
        resolve({ cookie: 'SECRETVAL' });
      },
    });
    const metas: unknown[] = [
      Promise.resolve({ token: 'SECRETVAL' }),
      RowPromise.resolve({ token: 'SECRETVAL' }),
      { nested: [Promise.resolve({ apiKey: 'SECRETVAL' })] },
      thenable,
      new ThenableRow(),
      fnThenable,
      { refresh: thenable },
      Object.assign([1, 2], {
        then(resolve: (v: unknown) => void) {
          resolve({ sessionId: 'SECRETVAL' });
        },
      }),
      new Map<string, unknown>([['meta', Promise.resolve({ token: 'SECRETVAL' })]]),
    ];
    for (const meta of metas) {
      expect(hasNonNullSecretField({ meta }), String(meta)).toBe(true);
      expect(
        QcItemSchema.safeParse({ Id: 1, Name: 'Hạng mục', meta }).success,
        String(meta),
      ).toBe(false);
      const out = stripPayload({ xm: 'A', meta }) as { xm: string; meta: unknown };
      expect(out.xm).toBe('A');
      // Nhánh mờ bị null hóa; wrapper lành tính quanh nó giữ cấu trúc.
      expect(
        out.meta === null || (JSON.stringify(out.meta) ?? '').includes('null'),
      ).toBe(true);
      expect(JSON.stringify(out) ?? '').not.toContain('SECRETVAL');
    }
    // Guard đơn lẻ ở cấp gốc cũng chặn (không chỉ khi lồng trong object).
    expect(hasNonNullSecretField(Promise.resolve({ token: 'SECRETVAL' }))).toBe(true);
    expect(hasNonNullSecretField(thenable)).toBe(true);
    await Promise.resolve();
  });

  it('WeakMap/WeakSet/WeakRef chứa bí mật fail-closed mọi cấp', () => {
    const key = { xm: 'A' };
    const weakMap = new WeakMap<object, unknown>([[key, { token: 'SECRETVAL' }]]);
    class RowWeakMap extends WeakMap<object, unknown> {}
    const weakSet = new WeakSet<object>([{ apiKey: 'SECRETVAL' }]);
    const weakRef = new WeakRef({ cookie: 'SECRETVAL' });
    const registry = new FinalizationRegistry<unknown>(() => undefined);
    registry.register(key, { token: 'SECRETVAL' });
    const metas: unknown[] = [
      weakMap,
      new RowWeakMap([[key, { token: 'SECRETVAL' }]]),
      weakSet,
      weakRef,
      registry,
      { nested: [weakMap] },
      { nested: { ref: weakRef } },
      new Map<string, unknown>([['meta', weakSet]]),
    ];
    for (const meta of metas) {
      expect(hasNonNullSecretField({ meta })).toBe(true);
      expect(QcItemSchema.safeParse({ Id: 1, Name: 'Hạng mục', meta }).success).toBe(false);
      const out = stripPayload({ xm: 'A', meta }) as { xm: string; meta: unknown };
      expect(out.xm).toBe('A');
      // Nhánh mờ bị null hóa; wrapper lành tính quanh nó giữ cấu trúc.
      expect(
        out.meta === null || (JSON.stringify(out.meta) ?? '').includes('null'),
      ).toBe(true);
      expect(JSON.stringify(out) ?? '').not.toContain('SECRETVAL');
    }
    expect(hasNonNullSecretField(weakMap)).toBe(true);
    expect(hasNonNullSecretField(weakRef)).toBe(true);
  });
});
