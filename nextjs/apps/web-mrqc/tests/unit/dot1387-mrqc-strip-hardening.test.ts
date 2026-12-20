import { describe, expect, it } from 'vitest';
import { stripJsonString, stripPayload } from '@/lib/strip-payload';

/**
 * dot-1387 — đóng ghi chú verify dot-1375: (1) key có khoảng trắng
 * (`" Token "`) phải khớp denylist/credential khi so khớp nhưng key
 * nghiệp vụ/preserve giữ nguyên văn; (2) chuỗi JSON lồng hai lớp trở lên
 * (double-encoded) trong ContentData/DefaultContentData và mọi field
 * chuỗi của payload đọc phải strip đệ quy vào lớp trong, có giới hạn độ
 * sâu fail-closed. Hợp đồng dot-1361/1375 giữ nguyên: preserve theo
 * endpoint, credential/`__proto__` strip tuyệt đối, invalid JSON ở gốc
 * ContentData → null / DefaultContentData → keep, MsgSendVo scalar không vỡ.
 */

/** Mã hóa object thành chuỗi JSON `layers` lớp (1 = ContentData thường). */
const encode = (value: unknown, layers: number): string => {
  let out = JSON.stringify(value);
  for (let i = 1; i < layers; i += 1) out = JSON.stringify(out);
  return out;
};

describe('key khoảng trắng (dot-1387)', () => {
  it('strip credential/kỹ thuật có khoảng trắng quanh/trong key, preserve không cứu credential', () => {
    const out = stripPayload(
      {
        ' Token ': 't',
        '\taccess token\n': 'at',
        ' OrganizeId ': 'org',
        'Creator Code': '000000',
        ' __proto__ ': { polluted: true },
        xm: 'A Binh',
      },
      ['Token', 'access token', '__proto__'],
    );
    expect(out).toEqual({ xm: 'A Binh' });
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it('key preserve/nghiệp vụ có khoảng trắng được giữ nguyên văn, không đổi tên', () => {
    const out = stripPayload(
      { ' AppId ': 'MRQC', CreatorCode: '000000', ' Ho Ten ': 'A Binh', ' OrganizeId ': 'org' },
      ['AppId', ' CreatorCode '],
    );
    expect(out).toEqual({ ' AppId ': 'MRQC', CreatorCode: '000000', ' Ho Ten ': 'A Binh' });
  });

  it('key khoảng trắng trong chuỗi ContentData cũng strip, field MsgSendVo giữ nguyên', () => {
    const raw = JSON.stringify({ xm: 'A Binh', jzh: '01000', ' Token ': 't', ' OrganizeId ': 'org' });
    expect(JSON.parse(stripJsonString(raw, [], 'null') as string)).toEqual({ xm: 'A Binh', jzh: '01000' });
  });
});

describe('double-encoded JSON (dot-1387)', () => {
  it('ContentData: field chuỗi JSON lồng strip đệ quy, scalar MsgSendVo không vỡ', () => {
    const raw = JSON.stringify({
      xm: 'A Binh',
      jzh: '01000',
      fknr: 'Thieu chu ky {0}',
      Sfzh: '001',
      detail: JSON.stringify({ ks: 'K01', Token: 't', ' OrganizeId ': 'org', nested: { Password: 'pw', ch: '12' } }),
      list: [JSON.stringify({ AppSecret: 'as', ma: 'M1' })],
    });
    const out = stripJsonString(raw, [], 'null');
    expect(JSON.parse(out as string)).toEqual({
      xm: 'A Binh',
      jzh: '01000',
      fknr: 'Thieu chu ky {0}',
      Sfzh: '001',
      detail: JSON.stringify({ ks: 'K01', nested: { ch: '12' } }),
      list: [JSON.stringify({ ma: 'M1' })],
    });
    expect(out).not.toContain('AppSecret');
  });

  it('ContentData double-encoded ở gốc: giữ nguyên 2 lớp mã hóa, strip lớp trong', () => {
    const raw = encode({ xm: 'A Binh', Token: 't', OrganizeId: 'org' }, 2);
    const out = stripJsonString(raw, [], 'null');
    expect(typeof out).toBe('string');
    // Vẫn double-encoded (parse 1 lần ra chuỗi), không bị unwrap thành object.
    expect(JSON.parse(JSON.parse(out as string) as string)).toEqual({ xm: 'A Binh' });
    expect(out).not.toContain('Token');
    // Idempotent qua lib + route da-gui strip lại.
    expect(stripJsonString(out, [], 'null')).toBe(out);
  });

  it('DefaultContentData: preserve AppId/CreatorCode cả ở lớp trong, credential khoảng trắng vẫn strip', () => {
    const raw = JSON.stringify({
      AppId: 'MRQC',
      CreatorCode: '000000',
      detail: JSON.stringify({ AppId: 'MRQC', ' Token ': 't', DefaultTitle: 'Mau' }),
    });
    const out = stripJsonString(raw, ['AppId', 'CreatorCode', 'Token']);
    expect(JSON.parse(out as string)).toEqual({
      AppId: 'MRQC',
      CreatorCode: '000000',
      detail: JSON.stringify({ AppId: 'MRQC', DefaultTitle: 'Mau' }),
    });
  });

  it('payload đọc: mọi field chuỗi JSON (kể cả trong mảng) strip đệ quy, preserve áp cả lớp trong', () => {
    const out = stripPayload(
      [
        {
          Id: '1',
          AppId: 'MRQC',
          ContentData: JSON.stringify({ xm: 'A', Token: 't' }),
          Other: encode({ AppId: 'MRQC', Password: 'pw', ks: 'K01' }, 2),
          list: ['[{"OrganizeId":"o","jzh":"01000"}]'],
        },
      ],
      ['AppId'],
    );
    expect(out).toEqual([
      {
        Id: '1',
        AppId: 'MRQC',
        ContentData: JSON.stringify({ xm: 'A' }),
        Other: encode({ AppId: 'MRQC', ks: 'K01' }, 2),
        list: ['[{"jzh":"01000"}]'],
      },
    ]);
  });

  it('chuỗi JSON nghiệp vụ không có field phải strip giữ nguyên văn (không reformat)', () => {
    const row = { detail: '{ "ks" : "K01" }', quoted: '"abc"', code: '01000', mau: 'Mau {0} {1}' };
    expect(stripPayload(row)).toEqual(row);
    const raw = JSON.stringify({ xm: 'A', detail: '{ "ks" : "K01" }', fknr: '{chua dong' });
    expect(JSON.parse(stripJsonString(raw, [], 'null') as string)).toEqual({
      xm: 'A',
      detail: '{ "ks" : "K01" }',
      fknr: '{chua dong',
    });
  });
});

describe('giới hạn độ sâu + hợp đồng invalid (dot-1387)', () => {
  it('5 lớp mã hóa vẫn strip được; 6 lớp null hóa fail-closed kể cả onInvalid=keep', () => {
    const five = encode({ xm: 'A', Token: 't' }, 5);
    const out5 = stripJsonString(five, [], 'null') as string;
    expect(out5).not.toContain('Token');
    let layer: unknown = out5;
    for (let i = 0; i < 5; i += 1) layer = JSON.parse(layer as string);
    expect(layer).toEqual({ xm: 'A' });

    const six = encode({ xm: 'A', Token: 't' }, 6);
    expect(stripJsonString(six, [], 'null')).toBeNull();
    expect(stripJsonString(six, ['AppId', 'CreatorCode'])).toBeNull();
  });

  it('field lồng vượt giới hạn trong payload chỉ null hóa field đó, sibling giữ nguyên', () => {
    const out = stripPayload({ xm: 'A Binh', detail: encode({ Token: 't' }, 6) });
    expect(out).toEqual({ xm: 'A Binh', detail: null });
  });

  it('invalid JSON ở gốc giữ hợp đồng dot-1375, kể cả khi bọc thêm một lớp string', () => {
    expect(stripJsonString('{"xm":', [], 'null')).toBeNull();
    expect(stripJsonString(JSON.stringify('{"xm":'), [], 'null')).toBeNull();
    expect(stripJsonString('Mau du lieu {0} {1}', ['AppId', 'CreatorCode'])).toBe('Mau du lieu {0} {1}');
    const wrappedMau = JSON.stringify('Mau du lieu {0} {1}');
    expect(stripJsonString(wrappedMau, ['AppId', 'CreatorCode'])).toBe(wrappedMau);
    // Payload đọc thường: chuỗi không phải JSON là scalar nghiệp vụ, giữ nguyên.
    expect(stripPayload({ fknr: '{"xm":' })).toEqual({ fknr: '{"xm":' });
  });
});
