import { describe, expect, it } from 'vitest';
import { stripJsonString } from '@/lib/strip-payload';

/**
 * dot-1375 — strip chuỗi JSON lồng ContentData/DefaultContentData gốc
 * (residual dot-1361: bản `parsed` đã strip nhưng chuỗi gốc vẫn trả
 * browser). Khóa: credential/__proto__/kỹ thuật trong chuỗi bị loại,
 * preserve theo endpoint giữ đúng cột tường minh nhưng không cứu được
 * credential, field nghiệp vụ MsgSendVo giữ nguyên, quyết định
 * invalid-JSON theo consumer (ContentData 'null', DefaultContentData
 * 'keep').
 */
describe('stripJsonString (dot-1375)', () => {
  it('ContentData: strip credential/kỹ thuật trong chuỗi, giữ field nghiệp vụ MsgSendVo', () => {
    const raw = JSON.stringify({
      xm: 'A Binh',
      jzh: '01000',
      fknr: 'Thieu chu ky',
      Sfzh: '001',
      Token: 't',
      access_token: 'at',
      userPassword: 'pw',
      AppSecret: 'as',
      OrganizeId: 'org',
      AppId: 'MRQC',
      CreatorCode: '000000',
      nested: { secretkey: 'sk', LastModifierCode: 'm', ks: 'K01' },
      list: [{ pwd: 'p', ch: '12' }],
    });
    const out = stripJsonString(raw, [], 'null');
    expect(typeof out).toBe('string');
    expect(JSON.parse(out as string)).toEqual({
      xm: 'A Binh',
      jzh: '01000',
      fknr: 'Thieu chu ky',
      Sfzh: '001',
      nested: { ks: 'K01' },
      list: [{ ch: '12' }],
    });
    // Chuỗi trả browser không còn dấu vết giá trị nhạy cảm.
    expect(out).not.toContain('userPassword');
    expect(out).not.toContain('AppSecret');
  });

  it('preserve theo endpoint giữ AppId/CreatorCode trong chuỗi, credential vẫn strip tuyệt đối', () => {
    const raw = JSON.stringify({
      AppId: 'MRQC',
      CreatorCode: '000000',
      OrganizeId: 'org',
      Token: 't',
      Password: 'pw',
      DefaultTitle: 'Mau',
    });
    const out = stripJsonString(raw, ['AppId', 'CreatorCode', 'Token', 'Password']);
    expect(JSON.parse(out as string)).toEqual({
      AppId: 'MRQC',
      CreatorCode: '000000',
      DefaultTitle: 'Mau',
    });
  });

  it('loại __proto__ trong chuỗi JSON, không pollute prototype', () => {
    const raw = '{"xm":"A","__proto__":{"polluted":true},"child":{"__proto__":{"x":1},"ks":"K01"}}';
    const out = stripJsonString(raw, [], 'null');
    expect(JSON.parse(out as string)).toEqual({ xm: 'A', child: { ks: 'K01' } });
    expect(out).not.toContain('__proto__');
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    expect(Object.prototype).not.toHaveProperty('polluted');
  });

  it('mảng JSON ở gốc chuỗi cũng strip đệ quy', () => {
    const out = stripJsonString('[{"xm":"A","Token":"t"},{"OrganizeId":"o","jzh":"01000"}]', [], 'null');
    expect(JSON.parse(out as string)).toEqual([{ xm: 'A' }, { jzh: '01000' }]);
  });

  it('invalid JSON: ContentData (onInvalid=null) → null; DefaultContentData (keep) giữ nguyên mẫu hiển thị', () => {
    expect(stripJsonString('{"xm":', [], 'null')).toBeNull();
    expect(stripJsonString('khong-phai-json', [], 'null')).toBeNull();
    expect(stripJsonString('Mau du lieu {0} {1}', ['AppId', 'CreatorCode'])).toBe('Mau du lieu {0} {1}');
  });

  it('null/undefined/rỗng và JSON nguyên thủy giữ nguyên văn', () => {
    expect(stripJsonString(null, [], 'null')).toBeNull();
    expect(stripJsonString(undefined, [], 'null')).toBeUndefined();
    expect(stripJsonString('', [], 'null')).toBe('');
    expect(stripJsonString('123', [], 'null')).toBe('123');
    expect(stripJsonString('"abc"', [], 'null')).toBe('"abc"');
    expect(stripJsonString('true', [], 'null')).toBe('true');
  });

  it('idempotent: strip chuỗi đã strip cho cùng kết quả (lib + route da-gui)', () => {
    const raw = JSON.stringify({ xm: 'A', Token: 't', OrganizeId: 'o' });
    const once = stripJsonString(raw, [], 'null');
    expect(stripJsonString(once, [], 'null')).toBe(once);
  });
});
