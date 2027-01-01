import { describe, expect, it } from 'vitest';
import { AppTokenSchema } from '@/lib/manage-api';
import { QcItemSchema } from '@/lib/mrqc-api';
import { hasNonNullSecretField } from '@/lib/secret-guard';
import { snapshotPayloadValue, stripPayload } from '@/lib/strip-payload';

/**
 * mrqc vòng 15 S4 — họ container iterator/generator còn sót vòng 14:
 * nội dung nằm trong closure/internal slot, không có own-key nào để
 * guard quét, chỉ lộ khi consumer iterate/next() sau kiểm (như
 * Promise/thenable vòng 14 nhưng qua giao thức iterator):
 * generator/async-generator object, iterator tự khai {next()},
 * iterable tự khai {[Symbol.iterator]}, iterator built-in
 * (Map.entries()/Array iterator/URLSearchParams), mảng/Map bị gắn
 * đè Symbol.iterator/next. Snapshot từng sao chép nguyên
 * Symbol.iterator/next nên schema passthrough cũng lọt. Nay cùng
 * hợp đồng container mờ: không kiểm chứng được mà không tiêu thụ
 * (consume có side-effect) thì fail-closed mọi cửa (guard/schema
 * chặn, strip null hóa nhánh, snapshot ném lỗi). KHÔNG phá lành
 * tính: `next` dữ liệu không phải hàm (chuỗi/0/null/false/[]),
 * mảng/Map/Set/String wrapper/TypedArray iterable built-in đã được
 * quét phần tử, []/0/null/false thật, bí mật null, tiếng Việt giữ
 * nguyên.
 */
const benign = {
  name: 'Hạng mục 🏥', score: 0, flag: false, empty: [], nothing: null,
  publicKey: 'pub', author: 'Tác giả', shipping: false, monkey: [],
};

function* secretGen(): Generator<unknown> {
  yield { token: 'bí-mật' };
}
async function* secretAsyncGen(): AsyncGenerator<unknown> {
  yield { apiKey: 'bí-mật' };
}

describe('mrqc r15 s4 — iterator/generator không lách guard/schema/strip', () => {
  it('dữ liệu lành tính cùng họ + bí mật null giữ nguyên', () => {
    const extra = {
      next: 'trang-2', nextCount: 0, token: null, apiKey: null,
      meta: { next: null, nested: { next: [], px: 0, flag: false } },
      list: ['A', 0, false, null, []],
      map: new Map<string, unknown>([['xm', 'A'], ['px', 0], ['empty', []], ['nothing', null]]),
      set: new Set<unknown>(['A', 0, false, null, []]),
      wrapped: new String('Bệnh án'),
      bytes: new Uint8Array([1, 0, 2]),
      date: new Date(0),
    };
    expect(hasNonNullSecretField({ ...benign, ...extra })).toBe(false);
    expect(hasNonNullSecretField({ [Symbol.iterator]: null, name: 'A' })).toBe(false);
    const parsed = QcItemSchema.safeParse({ Id: 1, Name: 'Hạng mục', ...extra });
    expect(parsed.success).toBe(true);
    const out = stripPayload({ ...benign, ...extra }) as Record<string, unknown>;
    expect(out.name).toBe('Hạng mục 🏥');
    expect(out.score).toBe(0);
    expect(out.flag).toBe(false);
    expect(out.empty).toEqual([]);
    expect(out.nothing).toBeNull();
    expect(out.next).toBe('trang-2');
    expect((out.meta as { nested: { next: unknown } }).nested.next).toEqual([]);
    expect([...(out.map as Map<string, unknown>).entries()]).toEqual([
      ['xm', 'A'], ['px', 0], ['empty', []], ['nothing', null],
    ]);
    expect([...(out.set as Set<unknown>).values()]).toEqual(['A', 0, false, null, []]);
    expect([...(out.list as unknown[])]).toEqual(['A', 0, false, null, []]);
    expect(AppTokenSchema.safeParse({ Token: 'abc.def', xm: 'A', px: 0 }).success).toBe(true);
    // Snapshot lành tính vẫn iterate được như cũ.
    const snap = snapshotPayloadValue({ ...extra }) as typeof extra;
    expect([...snap.list]).toEqual(['A', 0, false, null, []]);
    expect([...snap.map.keys()]).toEqual(['xm', 'px', 'empty', 'nothing']);
    expect(snap.next).toBe('trang-2');
  });

  it('generator/async-generator chứa bí mật fail-closed mọi cấp', () => {
    expect(hasNonNullSecretField(secretGen())).toBe(true);
    expect(hasNonNullSecretField({ items: secretGen() })).toBe(true);
    expect(hasNonNullSecretField([{ meta: secretAsyncGen() }])).toBe(true);
    expect(QcItemSchema.safeParse({ Id: 1, Name: 'A', items: secretGen() }).success).toBe(false);
    expect(QcItemSchema.safeParse({ Id: 1, Name: 'A', items: [secretAsyncGen()] }).success).toBe(false);
    const out = stripPayload({ name: 'A', items: secretGen(), px: 0 }) as Record<string, unknown>;
    expect(out.items).toBeNull();
    expect(out.name).toBe('A');
    expect(out.px).toBe(0);
    expect(stripPayload(secretGen())).toBeNull();
    expect(() => snapshotPayloadValue({ items: secretGen() })).toThrow();
  });

  it('iterator/iterable tự khai (next/Symbol.iterator/asyncIterator) fail-closed', () => {
    const iterator = { next: () => ({ value: { apiKey: 'bí-mật' }, done: false }) };
    const iterable = {
      [Symbol.iterator]: function* (): Generator<unknown> {
        yield { password: 'bí-mật' };
      },
    };
    const asyncIterable = {
      [Symbol.asyncIterator]: async function* (): AsyncGenerator<unknown> {
        yield { secret: 'bí-mật' };
      },
    };
    class EvilIterator {
      next(): { value: unknown; done: boolean } {
        return { value: { token: 'bí-mật' }, done: false };
      }
    }
    class EvilIterable {
      *[Symbol.iterator](): Generator<unknown> {
        yield { token: 'bí-mật' };
      }
    }
    for (const evil of [iterator, iterable, asyncIterable, new EvilIterator(), new EvilIterable()]) {
      expect(hasNonNullSecretField({ data: evil })).toBe(true);
      expect(QcItemSchema.safeParse({ Id: 1, Name: 'A', data: evil }).success).toBe(false);
      const out = stripPayload({ name: 'A', data: evil }) as Record<string, unknown>;
      expect(out.data).toBeNull();
      expect(out.name).toBe('A');
      expect(() => snapshotPayloadValue({ data: evil })).toThrow();
    }
  });

  it('iterator built-in/URLSearchParams mờ fail-closed', () => {
    const mapIter = new Map([['token', 'bí-mật']]).entries();
    const arrIter = [{ token: 'bí-mật' }][Symbol.iterator]();
    const setIter = new Set([{ apiKey: 'bí-mật' }]).values();
    const params = new URLSearchParams('token=b%C3%AD-m%E1%BA%ADt');
    for (const evil of [mapIter, arrIter, setIter, params]) {
      expect(hasNonNullSecretField({ data: evil })).toBe(true);
      expect(QcItemSchema.safeParse({ Id: 1, Name: 'A', data: evil }).success).toBe(false);
      const out = stripPayload({ name: 'A', data: evil }) as Record<string, unknown>;
      expect(out.data).toBeNull();
      expect(() => snapshotPayloadValue({ data: evil })).toThrow();
    }
  });

  it('mảng/Map gắn đè iterator/next hoặc subclass override iterator fail-closed', () => {
    const arrOwnIter = ['A', 0] as unknown[] & Record<PropertyKey, unknown>;
    arrOwnIter[Symbol.iterator] = function* (): Generator<unknown> {
      yield { token: 'bí-mật' };
    };
    const arrOwnNext = ['A'] as unknown[] & Record<string, unknown>;
    arrOwnNext.next = () => ({ value: { token: 'bí-mật' }, done: false });
    class EvilArray extends Array<unknown> {
      *[Symbol.iterator](): Generator<unknown> {
        yield { token: 'bí-mật' };
      }
    }
    const evilArray = new EvilArray();
    evilArray.push('A', 0);
    const mapOwnNext = new Map<string, unknown>([['xm', 'A']]) as Map<string, unknown> &
      Record<string, unknown>;
    mapOwnNext.next = () => ({ value: { token: 'bí-mật' }, done: false });

    for (const evil of [arrOwnIter, arrOwnNext, evilArray, mapOwnNext]) {
      expect(hasNonNullSecretField({ data: evil })).toBe(true);
      expect(QcItemSchema.safeParse({ Id: 1, Name: 'A', data: evil }).success).toBe(false);
      const out = stripPayload({ name: 'A', data: evil }) as Record<string, unknown>;
      expect(out.data).toBeNull();
      expect(() => snapshotPayloadValue({ data: evil })).toThrow();
    }
  });

  it('function gắn next/Symbol.iterator fail-closed, function lành tính giữ nguyên', () => {
    const fnNext = Object.assign(() => 'A', {
      next: () => ({ value: { token: 'bí-mật' }, done: false }),
    });
    const fnIter = Object.assign(() => 'A', {
      [Symbol.iterator]: function* (): Generator<unknown> {
        yield { token: 'bí-mật' };
      },
    });
    expect(hasNonNullSecretField({ data: fnNext })).toBe(true);
    expect(hasNonNullSecretField({ data: fnIter })).toBe(true);
    expect(stripPayload({ data: fnNext })).toEqual({ data: null });
    const benignFn = Object.assign(() => 'A', { label: 'Hạng mục' });
    expect(hasNonNullSecretField({ data: benignFn })).toBe(false);
    expect((stripPayload({ data: benignFn }) as { data: unknown }).data).toBe(benignFn);
  });
});
