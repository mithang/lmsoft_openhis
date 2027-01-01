import { describe, expect, it } from 'vitest';
import { AppTokenSchema } from '@/lib/manage-api';
import { QcItemSchema } from '@/lib/mrqc-api';
import { hasNonNullSecretField } from '@/lib/secret-guard';
import { stripJsonString, stripPayload } from '@/lib/strip-payload';

/**
 * mrqc vòng 12 S4 — residual vòng 11 typed/secret:
 * (1) JSON một-nháy/malformed: {'token':'x'}, {token:'x'},
 * {"token":'x',}, thiếu ngoặc đóng, comment, giá trị trần,
 * Python True/False/None, smart-quote/backtick, nhúng trong text,
 * bọc chuỗi/mã hóa — strict JSON.parse lỗi nên guard coi text
 * thường, strip giữ nguyên văn chứa bí mật.
 * (2) Proxy get-trap lật giá trị (TOCTOU): trap trả null/lành tính
 * trong mọi lần kiểm (guard input + zod + guard output) rồi mới
 * trả bí mật khi consumer/serialize đọc sau; container lạ
 * (class/Date/Map lồng proxy) strip trả nguyên tham chiếu.
 * Sau: bí mật non-null mọi cấp fail-closed (guard/schema) và strip
 * chốt snapshot không trả nguyên proxy; []/0/null/false thật, bí
 * mật null/None, JSON một-nháy lành tính, text có dấu nháy/{} lành
 * tính, Map/Set/Date/class lành tính và tiếng Việt giữ nguyên.
 */
const benign = {
  name: 'Hạng mục 🏥', score: 0, flag: false, empty: [], nothing: null,
  publicKey: 'pub', author: 'Tác giả', shipping: false, monkey: [],
};
const b64 = (s: string) => Buffer.from(s, 'utf8').toString('base64');

describe('mrqc r12 s4 — JSON một-nháy/malformed không lách guard/strip', () => {
  it('một-nháy/malformed lành tính + bí mật null/None giữ nguyên văn', () => {
    const notes = [
      "{'xm':'Nguyễn Văn A','px':0,'flag':false,'empty':[],'nothing':null}",
      "{xm:'Nguyễn Văn A',px:0,flag:False,ok:True,nothing:None}",
      "{'note':'Bệnh nhân O\\'Brien, don\\'t lo','xm':'A'}",
      "{'note':'mẫu \"token\": \"x\" trong văn bản','xm':'A'}",
      "Nhật ký: {'xm':'Nguyễn Văn A','px':0} đã xử lý",
      "Mẫu {0} của O'Brien, don't sửa",
      'Bệnh viện 🏥 đạt 100% chỉ tiêu',
    ];
    for (const note of notes) {
      expect(hasNonNullSecretField({ ...benign, note }), note).toBe(false);
      expect(QcItemSchema.safeParse({ Id: 1, Name: 'Hạng mục', note }).success, note).toBe(true);
      const out = stripPayload({ note }) as { note: string };
      expect(out.note, note).toBe(note);
    }
    // Bí mật null/None trong một-nháy: guard/schema lành tính,
    // strip loại khóa credential như JSON strict, giữ field lành tính.
    for (const note of ["{'xm':'A','token':null}", "{'xm':'A','token':None}"]) {
      expect(hasNonNullSecretField({ note }), note).toBe(false);
      expect(QcItemSchema.safeParse({ Id: 1, Name: 'Hạng mục', note }).success, note).toBe(true);
    }
    const stripped = stripPayload({ note: "{'xm':'A','token':null}" }) as { note: string };
    expect(stripped.note).not.toContain('token');
    expect(JSON.parse(stripped.note)).toEqual({ xm: 'A' });
    expect(stripJsonString("{'xm':'A','px':0}", [], 'keep')).toBe("{'xm':'A','px':0}");
  });

  it('một-nháy/malformed chứa bí mật non-null fail-closed mọi lớp', () => {
    const notes = [
      "{'token':'SECRETVAL','xm':'A'}",
      "{token:'SECRETVAL',xm:'A'}",
      '{"token":\'SECRETVAL\',}',
      "{'token':'SECRETVAL',}",
      "{'token':'SECRETVAL'",
      '{"token":"SECRETVAL"',
      "{'token':'SECRETVAL';'xm':'A'}",
      "{/* ghi chú */'token':'SECRETVAL'}",
      "{'token':SECRETVAL}",
      "{'meta':{'apiKey':'SECRETVAL'}}",
      "[{'cookie':'SECRETVAL'}]",
      "{'token':'x','token':null}",
      "{'token':null,'token':'SECRETVAL'}",
      '{“token”:“SECRETVAL”}',
      '{`token`:`SECRETVAL`}',
      "'{\"token\":\"SECRETVAL\"}'",
      '"{\'token\':\'SECRETVAL\'}"',
      "Nhật ký: {'token':'SECRETVAL','xm':'A'} đã xử lý",
      'lỗi {"token":"SECRETVAL" cuối',
      b64("{'token':'SECRETVAL','xm':'A'}"),
      encodeURIComponent("{'sessionId':'SECRETVAL'}"),
      "{'note':'" + b64("{'token':'SECRETVAL'}") + "'}",
    ];
    for (const note of notes) {
      expect(hasNonNullSecretField({ note }), note).toBe(true);
      expect(QcItemSchema.safeParse({ Id: 1, Name: 'Hạng mục', note }).success, note).toBe(false);
      const out = stripPayload({ note }) as { note: string | null };
      expect(out.note ?? '', note).not.toContain('SECRETVAL');
      const jsonOut = stripJsonString(note, [], 'keep');
      expect(jsonOut ?? '', note).not.toContain('SECRETVAL');
    }
  });
});

describe('mrqc r12 s4 — Proxy get-trap lật giá trị không lách schema/strip', () => {
  it('proxy lành tính ổn định: schema/strip giữ giá trị, []/0/null/false nguyên', () => {
    const meta = new Proxy(
      { xm: 'Nguyễn Văn A', px: 0, flag: false, empty: [], nothing: null, token: null },
      { get: (t, k, r) => Reflect.get(t, k, r) },
    );
    const parsed = QcItemSchema.safeParse({ Id: 1, Name: 'Hạng mục', meta });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect((parsed.data as { meta: unknown }).meta).toEqual({
        xm: 'Nguyễn Văn A', px: 0, flag: false, empty: [], nothing: null, token: null,
      });
    }
    const out = stripPayload({ meta, ...benign }) as { meta: Record<string, unknown> };
    expect(out.meta.xm).toBe('Nguyễn Văn A');
    expect(out.meta.px).toBe(0);
    expect(out.meta.flag).toBe(false);
    expect(out.meta.empty).toEqual([]);
    expect('token' in out.meta).toBe(false);
    expect(AppTokenSchema.safeParse({ Token: 'abc.def', xm: 'A', px: 0 }).success).toBe(true);
  });

  it('proxy lật sau nhiều lần đọc: output schema là snapshot lành tính hoặc fail', () => {
    // Trap đếm lần đọc: lành tính suốt guard-input/zod/guard-output,
    // chỉ lộ bí mật khi consumer đọc sau parse.
    let reads = 0;
    const meta = new Proxy({ xm: 'A' } as Record<string, unknown>, {
      get(t, k, r) {
        if (k === 'token') {
          reads += 1;
          return reads <= 20 ? null : 'SECRETVAL';
        }
        return Reflect.get(t, k, r);
      },
      ownKeys: (t) => [...Reflect.ownKeys(t), 'token'],
      getOwnPropertyDescriptor: (t, k) =>
        k === 'token'
          ? { enumerable: true, configurable: true, writable: true, value: null }
          : Reflect.getOwnPropertyDescriptor(t, k),
    });
    const parsed = QcItemSchema.safeParse({ Id: 1, Name: 'Hạng mục', meta });
    if (parsed.success) {
      const outMeta = (parsed.data as { meta: Record<string, unknown> }).meta;
      // Đọc lặp lại nhiều lần sau parse vẫn không lộ bí mật.
      for (let i = 0; i < 30; i += 1) {
        expect(JSON.stringify(outMeta)).not.toContain('SECRETVAL');
        expect(outMeta.token ?? null).toBeNull();
      }
    }
    // Strip cùng proxy: snapshot chốt, serialize sau không lộ.
    const out = stripPayload({ meta }) as { meta: Record<string, unknown> | null };
    for (let i = 0; i < 30; i += 1) {
      expect(JSON.stringify(out.meta)).not.toContain('SECRETVAL');
    }
  });

  it('proxy container lạ (class/Date/Map lồng) strip không trả nguyên', () => {
    class Row {
      xm = 'A';
      px = 0;
    }
    let classReads = 0;
    const classProxy = new Proxy(new Row(), {
      get(t, k, r) {
        if (k === 'token') {
          classReads += 1;
          return classReads <= 20 ? null : 'SECRETVAL';
        }
        return Reflect.get(t, k, r);
      },
      ownKeys: (t) => [...Reflect.ownKeys(t), 'token'],
      getOwnPropertyDescriptor: (t, k) =>
        k === 'token'
          ? { enumerable: true, configurable: true, writable: true, value: null }
          : Reflect.getOwnPropertyDescriptor(t, k),
    });
    const dateProxy = new Proxy(new Date(0), {
      get(t, k, r) {
        if (k === 'toJSON') return () => 'SECRETVAL';
        return Reflect.get(t, k, r);
      },
    });
    let mapReads = 0;
    const nestedProxy = new Proxy({ xm: 'A' } as Record<string, unknown>, {
      get(t, k, r) {
        if (k === 'token') {
          mapReads += 1;
          return mapReads <= 20 ? null : 'SECRETVAL';
        }
        return Reflect.get(t, k, r);
      },
      ownKeys: (t) => [...Reflect.ownKeys(t), 'token'],
      getOwnPropertyDescriptor: (t, k) =>
        k === 'token'
          ? { enumerable: true, configurable: true, writable: true, value: null }
          : Reflect.getOwnPropertyDescriptor(t, k),
    });
    const map = new Map<string, unknown>([['meta', nestedProxy], ['px', 0]]);
    const arrayProxy = new Proxy([{ xm: 'A' }], {
      get(t, k, r) {
        if (k === '0') {
          mapReads += 1;
          return mapReads <= 20 ? { xm: 'A' } : { token: 'SECRETVAL' };
        }
        return Reflect.get(t, k, r);
      },
    });

    for (const meta of [classProxy, dateProxy, map, arrayProxy]) {
      const out = stripPayload({ meta }) as { meta: unknown };
      for (let i = 0; i < 30; i += 1) {
        expect(JSON.stringify(out.meta) ?? '').not.toContain('SECRETVAL');
      }
    }
    // Schema với proxy Date/Map lồng cũng không để consumer đọc bí mật.
    const parsed = QcItemSchema.safeParse({ Id: 1, Name: 'Hạng mục', meta: dateProxy });
    if (parsed.success) {
      expect(JSON.stringify(parsed.data)).not.toContain('SECRETVAL');
    }
  });

  it('proxy revoked / trap ném lỗi fail-closed, không throw ra ngoài', () => {
    const { proxy, revoke } = Proxy.revocable({ token: null, xm: 'A' }, {});
    revoke();
    expect(hasNonNullSecretField({ meta: proxy })).toBe(true);
    expect(QcItemSchema.safeParse({ Id: 1, Name: 'Hạng mục', meta: proxy }).success).toBe(false);
    const out = stripPayload({ meta: proxy }) as { meta: unknown };
    expect(out.meta).toBeNull();

    const throwing = new Proxy({ xm: 'A' }, {
      get() { throw new Error('trap lỗi'); },
      ownKeys() { throw new Error('trap lỗi'); },
    });
    expect(hasNonNullSecretField({ meta: throwing })).toBe(true);
    expect(QcItemSchema.safeParse({ Id: 1, Name: 'Hạng mục', meta: throwing }).success).toBe(false);
    expect((stripPayload({ meta: throwing }) as { meta: unknown }).meta).toBeNull();
  });

  it('__proto__ một-nháy + toJSON hook + stripJsonString null-mode fail-closed', () => {
    expect(hasNonNullSecretField({ note: "{'__proto__':{'token':'SECRETVAL'}}" })).toBe(true);
    const protoOut = stripPayload({ note: "{'__proto__':{'xm':'A'}}" }) as { note: string };
    expect(protoOut.note).not.toContain('__proto__');
    expect(stripJsonString("{'token':'SECRETVAL','xm':'A'}", [], 'null') ?? '')
      .not.toContain('SECRETVAL');
    expect(stripJsonString('{"xm":', [], 'null')).toBeNull();

    class HookRow {
      xm = 'A';
      toJSON() { return { token: 'SECRETVAL' }; }
    }
    for (const meta of [
      { xm: 'A', toJSON: () => ({ token: 'SECRETVAL' }) },
      new HookRow(),
    ]) {
      const out = stripPayload({ meta }) as { meta: unknown };
      expect(JSON.stringify(out.meta)).not.toContain('SECRETVAL');
      const parsed = QcItemSchema.safeParse({ Id: 1, Name: 'Hạng mục', meta });
      if (parsed.success) {
        expect(JSON.stringify(parsed.data)).not.toContain('SECRETVAL');
      }
    }
  });

  it('Map/Set/Date/class lành tính thật giữ nguyên qua strip', () => {
    class Row {
      xm = 'Nguyễn Văn A';
      px = 0;
      refreshSession() { return 'ok'; }
    }
    const map = new Map([['xm', 'A'], ['px', 0]]);
    const set = new Set<unknown>([0, false, null]);
    const date = new Date(0);
    const out = stripPayload({ map, set, date, row: new Row() }) as Record<string, unknown>;
    expect(out.map).toBe(map);
    expect(out.set).toBe(set);
    expect(out.date).toBe(date);
    expect(out.row).toBeInstanceOf(Row);
  });
});
