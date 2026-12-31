import { describe, expect, it } from 'vitest';
import { AppTokenSchema } from '@/lib/manage-api';
import { QcItemSchema } from '@/lib/mrqc-api';
import { hasNonNullSecretField } from '@/lib/secret-guard';
import { stripPayload } from '@/lib/strip-payload';

/**
 * mrqc vòng 11 S4 — typed/secret-guard còn sót sau vòng 4-10:
 * (1) Chuỗi mã hóa/nhúng: JSON bí mật bọc URL-encode, HTML entity,
 * base64/base64url, hoặc nhúng trong text tự do (`log {...} hết`)
 * không parse được ở gốc nên guard coi như text thường và strip
 * giữ nguyên văn chứa bí mật qua passthrough.
 * (2) Bí mật kế thừa qua prototype: Object.create({token}) / getter
 * trên prototype của class — guard chỉ quét own-key nên sót, strip
 * trả nguyên container không plain.
 * (3) Getter đổi giá trị giữa hai lần đọc (TOCTOU): guard kiểm
 * input đọc lần 1 thấy null/lành tính, zod passthrough đọc lần 2
 * lấy bí mật vào output; strip container lạ có getter cũng trả
 * nguyên để lần serialize sau mới lộ.
 * Sau: bí mật non-null mọi cấp fail-closed (guard/schema) và strip
 * không trả nguyên; []/0/null/false thật, bí mật null, text/mã hóa
 * lành tính (kể cả base64/URL/HTML-entity của JSON lành tính, text
 * chứa JSON lành tính), Map/Set/Date lành tính, extra lành tính
 * (publicKey/author/shipping/monkey) và tiếng Việt có dấu giữ nguyên.
 */
const benign = {
  name: 'Hạng mục 🏥', score: 0, flag: false, empty: [], nothing: null,
  publicKey: 'pub', author: 'Tác giả', shipping: false, monkey: [],
};
const b64 = (s: string) => Buffer.from(s, 'utf8').toString('base64');
const b64url = (s: string) => Buffer.from(s, 'utf8').toString('base64url');

describe('mrqc r11 s4 — chuỗi mã hóa/nhúng JSON không lách guard/strip', () => {
  it('text/mã hóa lành tính + bí mật null giữ nguyên văn', () => {
    const notes = [
      'Bệnh viện 🏥 đạt 100% chỉ tiêu &amp; an toàn',
      encodeURIComponent('{"xm":"Nguyễn Văn A","px":0}'),
      '&#123;&quot;xm&quot;:&quot;Nguyễn Văn A&quot;,&quot;px&quot;:0&#125;',
      b64('{"xm":"Nguyễn Văn A","px":0,"flag":false}'),
      b64url('[{"xm":"A"},0,false,null,[]]'),
      'Nhật ký: {"xm":"Nguyễn Văn A","px":0} đã xử lý',
      'Tom &amp; Jerry &lt;3',
      b64('ảnh bệnh viện 🏥 không phải JSON'),
    ];
    for (const note of notes) {
      expect(hasNonNullSecretField({ ...benign, note }), note).toBe(false);
      expect(QcItemSchema.safeParse({ Id: 1, Name: 'Hạng mục', note }).success, note).toBe(true);
      const out = stripPayload({ note }) as { note: string };
      expect(out.note, note).toBe(note);
    }
    // Bí mật null trong lớp mã hóa: guard/schema lành tính, strip
    // vẫn loại khóa credential rồi mã hóa lại cùng dạng (không
    // null hóa cả chuỗi, không giữ khóa).
    const encodedNull = b64('{"xm":"A","token":null}');
    expect(hasNonNullSecretField({ note: encodedNull })).toBe(false);
    const stripped = stripPayload({ note: encodedNull }) as { note: string };
    expect(Buffer.from(stripped.note, 'base64').toString('utf8')).toBe('{"xm":"A"}');
  });

  it('URL/HTML/base64/nhúng chứa bí mật non-null fail-closed', () => {
    const notes = [
      encodeURIComponent('{"token":"SECRETVAL","xm":"A"}'),
      '%7B%22apiKey%22%3A%22x%22%7D',
      '&#123;&quot;token&quot;:&quot;x&quot;&#125;',
      '&#x7b;&#x22;cookie&#x22;:&#x22;x&#x22;&#x7d;',
      b64('{"token":"SECRETVAL","xm":"A"}'),
      b64url('{"meta":{"sessionId":"SECRETVAL"}}'),
      b64(JSON.stringify({ note: b64('{"token":"SECRETVAL"}') })),
      'Nhật ký: {"token":"SECRETVAL","xm":"A"} đã xử lý',
      'lỗi [{"apiKey":"SECRETVAL"}] cuối',
      '{"token":"SECRETVAL"} rác phía sau',
    ];
    for (const note of notes) {
      expect(hasNonNullSecretField({ note }), note).toBe(true);
      expect(QcItemSchema.safeParse({ Id: 1, Name: 'Hạng mục', note }).success, note).toBe(false);
      const out = stripPayload({ note }) as { note: string | null };
      expect(out.note ?? '', note).not.toContain('SECRETVAL');
    }
  });
});

describe('mrqc r11 s4 — bí mật kế thừa prototype không lách guard/strip', () => {
  it('kế thừa lành tính/null + method tên chứa session giữ nguyên', () => {
    class Row {
      xm = 'Nguyễn Văn A';
      px = 0;
      refreshSession() { return 'ok'; }
    }
    const inherited = Object.create({ xm: 'A', token: null, px: 0 }) as object;
    expect(hasNonNullSecretField({ meta: inherited, row: new Row(), ...benign })).toBe(false);
    const out = stripPayload({ row: new Row() }) as { row: unknown };
    expect(out.row).toBeInstanceOf(Row);
  });

  it('Object.create/getter prototype chứa bí mật fail-closed', () => {
    class GetterRow {
      xm = 'A';
      get token() { return 'SECRETVAL'; }
    }
    class NestedRow {
      xm = 'A';
      get meta() { return { apiKey: 'SECRETVAL' }; }
    }
    for (const meta of [
      Object.create({ token: 'SECRETVAL' }) as object,
      Object.create({ meta: { cookie: 'SECRETVAL' } }) as object,
      new GetterRow(),
      new NestedRow(),
    ]) {
      expect(hasNonNullSecretField({ meta })).toBe(true);
      expect(QcItemSchema.safeParse({ Id: 1, Name: 'Hạng mục', meta }).success).toBe(false);
      const out = stripPayload({ meta }) as { meta: unknown };
      expect(JSON.stringify(out.meta) ?? '').not.toContain('"SECRETVAL"');
      expect(out.meta).toBeNull();
    }
  });
});

describe('mrqc r11 s4 — getter đổi giá trị giữa kiểm và parse fail-closed', () => {
  it('getter ổn định lành tính + Token cấp trên hợp lệ giữ nguyên', () => {
    let reads = 0;
    const row = {
      Id: 1,
      Name: 'Hạng mục',
      get note() { reads += 1; return 'Nguyễn Văn A'; },
      score: 0, flag: false, empty: [], nothing: null,
    };
    const parsed = QcItemSchema.safeParse(row);
    expect(parsed.success).toBe(true);
    expect(reads).toBeGreaterThan(0);
    expect(AppTokenSchema.safeParse({ Token: 'abc.def', xm: 'A', px: 0 }).success).toBe(true);
  });

  it('getter lần 1 null/lành tính, lần 2 bí mật -> schema fail', () => {
    let tokenReads = 0;
    const flipToken = {
      Id: 1,
      Name: 'Hạng mục',
      get token() { tokenReads += 1; return tokenReads === 1 ? null : 'SECRETVAL'; },
    };
    expect(QcItemSchema.safeParse(flipToken).success).toBe(false);

    let metaReads = 0;
    const flipMeta = {
      Id: 1,
      Name: 'Hạng mục',
      get meta() { metaReads += 1; return metaReads === 1 ? { xm: 'A' } : { apiKey: 'SECRETVAL' }; },
    };
    expect(QcItemSchema.safeParse(flipMeta).success).toBe(false);

    // Token cấp trên hợp lệ nhưng extra getter lật thành bí mật lồng.
    let extraReads = 0;
    const flipExtra = {
      Token: 'abc.def',
      get meta() { extraReads += 1; return extraReads === 1 ? { xm: 'A' } : { cookie: 'SECRETVAL' }; },
    };
    expect(AppTokenSchema.safeParse(flipExtra).success).toBe(false);
  });

  it('strip container lạ có getter lật giá trị không trả nguyên', () => {
    let reads = 0;
    class FlipRow {
      xm = 'A';
      get note() { reads += 1; return reads === 1 ? 'lành tính' : { token: 'SECRETVAL' }; }
    }
    const out = stripPayload({ meta: new FlipRow() }) as { meta: unknown };
    // Bản snapshot đã chốt ở lần đọc đầu (lành tính) hoặc null hóa;
    // tuyệt đối không giữ tham chiếu để serialize sau mới lộ bí mật.
    expect(JSON.stringify(out.meta) ?? '').not.toContain('"SECRETVAL"');
    expect(JSON.stringify(out.meta) ?? '').not.toContain('token');
  });
});
