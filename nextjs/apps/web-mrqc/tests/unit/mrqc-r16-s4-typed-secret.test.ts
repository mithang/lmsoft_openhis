import { describe, expect, it } from 'vitest';
import { AppTokenSchema } from '@/lib/manage-api';
import { QcItemSchema } from '@/lib/mrqc-api';
import { hasNonNullSecretField } from '@/lib/secret-guard';
import { snapshotPayloadValue, stripPayload } from '@/lib/strip-payload';

/**
 * mrqc vòng 16 S4 — residual vòng 15: Proxy ownKeys nói dối ở
 * guard đơn lẻ. Reflect.ownKeys là cửa liệt kê duy nhất guard/
 * snapshot dùng, nên ownKeys trap giấu khóa credential (token/
 * apiKey/access_token/Token/Symbol.for('token')) khỏi danh sách
 * trong khi get/getOwnPropertyDescriptor/has vẫn lộ bí mật khi
 * consumer đọc trực tiếp theo tên sau kiểm — hasNonNullSecretField
 * từng trả false, schema/strip/snapshot chỉ tình cờ loại thầm
 * field giấu thay vì fail-closed đồng bộ. Cùng họ: credential ảo
 * (ownKeys/descriptor/has đều giấu, chỉ get lộ), descriptor chứa
 * bí mật nhưng get trả null, khóa credential bịa không descriptor,
 * chỉ số mảng bị giấu khỏi ownKeys, ownKeys đổi/mutation trong lúc
 * quét (getter thêm token), function/prototype proxy giấu token,
 * và container mờ còn sót Blob/ReadableStream (nội dung chỉ lộ khi
 * consumer text()/đọc stream sau kiểm, như Promise vòng 14).
 * Nay probe trực tiếp tên credential + chỉ số mảng + tái liệt kê
 * để đối chiếu, fail-closed mọi cửa (guard/schema chặn, strip
 * loại field/null hóa nhánh không plain, snapshot ném lỗi).
 * KHÔNG phá lành tính: proxy ownKeys trung thực, bí mật null liệt
 * kê thật, method tên chứa session/token trên prototype, mảng
 * thưa/chỉ số lành tính bị giấu, getter lazy thêm field lành
 * tính, []/0/null/false thật và tiếng Việt giữ nguyên.
 */
const benign = {
  name: 'Hạng mục 🏥', score: 0, flag: false, empty: [], nothing: null,
  publicKey: 'pub', author: 'Tác giả', shipping: false, monkey: [],
};

/** Proxy giấu các khóa `hidden` khỏi ownKeys, còn lại trung thực. */
function hideKeys<T extends object>(target: T, hidden: readonly PropertyKey[]): T {
  const hide = new Set<PropertyKey>(hidden);
  return new Proxy(target, {
    ownKeys: (t) => Reflect.ownKeys(t).filter((k) => !hide.has(k)),
  });
}

describe('mrqc r16 s4 — Proxy ownKeys giấu credential không lách guard/schema/strip/snapshot', () => {
  it('proxy trung thực + bí mật null + method prototype + mảng thưa giữ nguyên', () => {
    const meta = new Proxy(
      { xm: 'Nguyễn Văn A', px: 0, flag: false, empty: [], nothing: null, token: null },
      { get: (t, k, r) => Reflect.get(t, k, r) },
    );
    class Row {
      xm = 'Bệnh án';
      token = null;
      refreshSession() { return 'ok'; }
      session() { return 'ok'; }
    }
    const sparse: unknown[] = ['A', , 0, false, null, []];
    const extra = { meta, row: new Row(), sparse, list: ['A', 0, false, null, []] };
    expect(hasNonNullSecretField({ ...benign, ...extra })).toBe(false);
    const parsed = QcItemSchema.safeParse({ Id: 1, Name: 'Hạng mục', ...extra });
    expect(parsed.success).toBe(true);
    const out = stripPayload({ ...benign, ...extra }) as Record<string, unknown>;
    expect(out.name).toBe('Hạng mục 🏥');
    expect(out.score).toBe(0);
    expect(out.flag).toBe(false);
    expect(out.empty).toEqual([]);
    expect(out.nothing).toBeNull();
    expect((out.meta as Record<string, unknown>).xm).toBe('Nguyễn Văn A');
    expect('token' in (out.meta as object)).toBe(false);
    const snap = snapshotPayloadValue({ sparse }) as { sparse: unknown[] };
    expect(snap.sparse.length).toBe(6);
    expect(1 in snap.sparse).toBe(false);
    expect(snap.sparse[0]).toBe('A');
    // Token cấp trên hợp lệ (allowTopKeys) kể cả khi ownKeys giấu:
    // guard cho phép đúng khóa đó, schema vẫn nhận Token thật.
    const hiddenToken = hideKeys({ Token: 'abc.def', xm: 'A', px: 0 }, ['Token']);
    expect(hasNonNullSecretField(hiddenToken, ['Token'])).toBe(false);
    expect(AppTokenSchema.safeParse(hiddenToken).success).toBe(true);
    expect(AppTokenSchema.safeParse({ Token: 'abc.def', xm: 'A', px: 0 }).success).toBe(true);
  });

  it('ownKeys giấu khóa credential (kể cả token null) fail-closed mọi cấp', () => {
    const cases: unknown[] = [
      hideKeys({ xm: 'A', token: 'SECRETVAL' }, ['token']),
      hideKeys({ xm: 'A', apiKey: 'SECRETVAL' }, ['apiKey']),
      hideKeys({ xm: 'A', access_token: 'SECRETVAL' }, ['access_token']),
      hideKeys({ xm: 'A', Token: 'SECRETVAL' }, ['Token']),
      hideKeys({ xm: 'A', password: 'SECRETVAL' }, ['password']),
      hideKeys({ xm: 'A', [Symbol.for('token')]: 'SECRETVAL' }, [Symbol.for('token')]),
      // Liệt kê nói dối về khóa credential kể cả giá trị null:
      // không kiểm chứng được lần đọc sau nên fail-closed, khác
      // token:null liệt kê trung thực ở test lành tính trên.
      hideKeys({ xm: 'A', token: null }, ['token']),
    ];
    for (const meta of cases) {
      expect(hasNonNullSecretField(meta)).toBe(true);
      expect(hasNonNullSecretField({ meta })).toBe(true);
      expect(QcItemSchema.safeParse({ Id: 1, Name: 'A', meta }).success).toBe(false);
      expect(() => snapshotPayloadValue({ meta })).toThrow();
      // Strip plain-object: field giấu bị loại, field lành tính giữ.
      const out = stripPayload({ meta }) as { meta: Record<string, unknown> };
      expect(out.meta.xm).toBe('A');
      expect(JSON.stringify(out)).not.toContain('SECRETVAL');
    }
    // Container không plain (class) giấu token: strip null hóa nhánh.
    class Row { xm = 'A'; token = 'SECRETVAL'; }
    const classMeta = hideKeys(new Row(), ['token']);
    expect(hasNonNullSecretField({ meta: classMeta })).toBe(true);
    expect(QcItemSchema.safeParse({ Id: 1, Name: 'A', meta: classMeta }).success).toBe(false);
    expect((stripPayload({ meta: classMeta }) as { meta: unknown }).meta).toBeNull();
    expect(() => snapshotPayloadValue({ meta: classMeta })).toThrow();
  });

  it('credential ảo/descriptor lệch get/khóa bịa không descriptor fail-closed', () => {
    // ownKeys + descriptor + has đều giấu, chỉ get lộ bí mật.
    const virtual = new Proxy({ xm: 'A' } as Record<string, unknown>, {
      get: (t, k, r) => (k === 'token' ? 'SECRETVAL' : Reflect.get(t, k, r)),
      has: (t, k) => (k === 'token' ? false : Reflect.has(t, k)),
      getOwnPropertyDescriptor: (t, k) =>
        k === 'token' ? undefined : Reflect.getOwnPropertyDescriptor(t, k),
    });
    // ownKeys liệt kê token nhưng descriptor chứa bí mật, get trả null.
    const descriptorSecret = new Proxy({ xm: 'A', token: 'SECRETVAL' }, {
      get: (t, k, r) => (k === 'token' ? null : Reflect.get(t, k, r)),
    });
    // Khóa lành tính: descriptor chứa object bí mật, get trả lành tính.
    const descriptorNested = new Proxy(
      { xm: 'A', meta: { token: 'SECRETVAL' } } as Record<string, unknown>,
      { get: (t, k, r) => (k === 'meta' ? { xm: 'B' } : Reflect.get(t, k, r)) },
    );
    // ownKeys bịa khóa credential không descriptor, get hiện tại null.
    const invented = new Proxy({ xm: 'A' } as Record<string, unknown>, {
      ownKeys: (t) => [...Reflect.ownKeys(t), 'token'],
      getOwnPropertyDescriptor: (t, k) =>
        k === 'token' ? undefined : Reflect.getOwnPropertyDescriptor(t, k),
      get: (t, k, r) => (k === 'token' ? null : Reflect.get(t, k, r)),
    });
    for (const meta of [virtual, descriptorSecret, descriptorNested, invented]) {
      expect(hasNonNullSecretField({ meta })).toBe(true);
      expect(QcItemSchema.safeParse({ Id: 1, Name: 'A', meta }).success).toBe(false);
      expect(() => snapshotPayloadValue({ meta })).toThrow();
      const out = stripPayload({ meta }) as { meta: unknown };
      expect(JSON.stringify(out)).not.toContain('SECRETVAL');
    }
  });

  it('chỉ số mảng bị giấu khỏi ownKeys: bí mật chặn, lành tính giữ', () => {
    const secretArr = hideKeys([{ xm: 'A' }, { token: 'SECRETVAL' }, 0], ['1']);
    expect(hasNonNullSecretField({ items: secretArr })).toBe(true);
    expect(QcItemSchema.safeParse({ Id: 1, Name: 'A', items: secretArr }).success).toBe(false);
    expect(() => snapshotPayloadValue({ items: secretArr })).toThrow();
    const stripped = stripPayload({ items: secretArr }) as { items: unknown[] };
    expect(JSON.stringify(stripped)).not.toContain('SECRETVAL');
    expect(stripped.items[0]).toEqual({ xm: 'A' });

    const benignArr = hideKeys([{ xm: 'Nguyễn Văn A' }, { px: 0 }, false, null, []], ['1']);
    expect(hasNonNullSecretField({ items: benignArr })).toBe(false);
    const parsed = QcItemSchema.safeParse({ Id: 1, Name: 'A', items: benignArr });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect((parsed.data as { items: unknown[] }).items[1]).toEqual({ px: 0 });
    }
    const snap = snapshotPayloadValue({ items: benignArr }) as { items: unknown[] };
    expect(snap.items[1]).toEqual({ px: 0 });
  });

  it('ownKeys đổi/mutation trong lúc quét fail-closed, getter lazy lành tính giữ', () => {
    // Getter thêm token vào target trong lúc guard quét khóa trước.
    const mutating: Record<string, unknown> = {
      get xm() {
        mutating.token = 'SECRETVAL';
        return 'A';
      },
    };
    expect(hasNonNullSecretField({ meta: mutating })).toBe(true);

    // ownKeys lần đầu giấu token, lần sau liệt kê.
    let enumerations = 0;
    const alternating = new Proxy({ xm: 'A', token: 'SECRETVAL' }, {
      ownKeys: (t) => {
        enumerations += 1;
        return enumerations === 1
          ? Reflect.ownKeys(t).filter((k) => k !== 'token')
          : Reflect.ownKeys(t);
      },
    });
    expect(hasNonNullSecretField({ meta: alternating })).toBe(true);
    expect(QcItemSchema.safeParse({ Id: 1, Name: 'A', meta: alternating }).success).toBe(false);

    // Getter thêm token trong lúc snapshot sao chép / strip đọc.
    const snapMutating: Record<string, unknown> = {
      get xm() {
        snapMutating.token = 'SECRETVAL';
        return 'A';
      },
    };
    expect(() => snapshotPayloadValue({ meta: snapMutating })).toThrow();
    const stripMutating: Record<string, unknown> = {
      get xm() {
        stripMutating.token = 'SECRETVAL';
        stripMutating.cached = 'Nguyễn Văn A';
        return 'A';
      },
    };
    const stripped = stripPayload({ meta: stripMutating }) as {
      meta: Record<string, unknown>;
    };
    expect(JSON.stringify(stripped)).not.toContain('SECRETVAL');
    expect(stripped.meta.xm).toBe('A');
    expect(stripped.meta.cached).toBe('Nguyễn Văn A');

    // Getter lazy chỉ thêm field lành tính: guard/strip/schema giữ.
    const lazy: Record<string, unknown> = {
      get xm() {
        lazy.cached = 'Bệnh án';
        return 'A';
      },
    };
    expect(hasNonNullSecretField({ meta: lazy })).toBe(false);
    const lazyOut = stripPayload({ meta: lazy }) as { meta: Record<string, unknown> };
    expect(lazyOut.meta.cached).toBe('Bệnh án');
  });

  it('function/prototype proxy giấu token fail-closed, function lành tính giữ', () => {
    const fn = Object.assign(() => 'A', { token: 'SECRETVAL', label: 'Hạng mục' });
    const hiddenFn = hideKeys(fn, ['token']);
    expect(hasNonNullSecretField({ data: hiddenFn })).toBe(true);
    expect(stripPayload({ data: hiddenFn })).toEqual({ data: null });
    expect(() => snapshotPayloadValue({ data: hiddenFn })).toThrow();

    const benignFn = Object.assign(() => 'A', { label: 'Hạng mục' });
    expect(hasNonNullSecretField({ data: benignFn })).toBe(false);
    expect((stripPayload({ data: benignFn }) as { data: unknown }).data).toBe(benignFn);

    const proto = hideKeys({ token: 'SECRETVAL', xm: 'A' }, ['token']);
    const inherited = Object.create(proto) as object;
    expect(hasNonNullSecretField({ meta: inherited })).toBe(true);
    expect(QcItemSchema.safeParse({ Id: 1, Name: 'A', meta: inherited }).success).toBe(false);
    expect((stripPayload({ meta: inherited }) as { meta: unknown }).meta).toBeNull();
  });

  it('container mờ còn sót Blob/ReadableStream fail-closed đồng bộ', () => {
    const blob = new Blob(['{"token":"SECRETVAL"}'], { type: 'application/json' });
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new TextEncoder().encode('{"apiKey":"SECRETVAL"}'));
        controller.close();
      },
    });
    for (const data of [blob, stream]) {
      expect(hasNonNullSecretField({ data })).toBe(true);
      expect(QcItemSchema.safeParse({ Id: 1, Name: 'A', data }).success).toBe(false);
      expect((stripPayload({ name: 'A', data }) as { data: unknown }).data).toBeNull();
      expect(() => snapshotPayloadValue({ data })).toThrow();
    }
  });
});
