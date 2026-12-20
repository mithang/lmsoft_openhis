import { describe, expect, it } from 'vitest';
import { stripPayload } from '@/lib/strip-payload';

/**
 * dot-1361 — strip payload passthrough BFF MRQC.
 * Khóa: field kỹ thuật/credential bị loại đệ quy không phân biệt
 * hoa/thường; cột tường minh (Sfzh/HealthCardNo + preserve theo
 * endpoint) được giữ; credential không preserve được; input không bị sửa.
 */
describe('stripPayload (dot-1361)', () => {
  it('strip đệ quy OrganizeId/TopOrganizeId/AppId/CreatorCode/LastModifierCode mọi casing', () => {
    const out = stripPayload([
      {
        Id: '1',
        OrganizeId: 'org',
        topOrganizeId: 'top',
        APPID: 'MRQC',
        CreatorCode: '000000',
        lastmodifiercode: '000001',
        nested: { organize_id: 'org2', Name: 'Loại bệnh án', list: [{ AppId: 'x', Code: 'A' }] },
      },
    ]);
    expect(out).toEqual([{ Id: '1', nested: { Name: 'Loại bệnh án', list: [{ Code: 'A' }] } }]);
  });

  it('strip credential token/pwd/secret/password + biến thể, kể cả khi lỡ preserve', () => {
    const out = stripPayload(
      {
        Token: 't',
        access_token: 'at',
        pwd: 'p',
        PWD: 'p2',
        secret: 's',
        AppSecret: 'as',
        Password: 'pw',
        userPassword: 'up',
        userSecretkey: 'usk',
        account: '000000',
      },
      ['Token', 'Password', 'secret'],
    );
    expect(out).toEqual({ account: '000000' });
  });

  it('giữ Sfzh/HealthCardNo và mọi cột nghiệp vụ tường minh', () => {
    const row = { Xm: 'A', Sfzh: '001', HealthCardNo: 'BH01', Zyh: '01000', TotalFee: 10 };
    expect(stripPayload([row])).toEqual([row]);
  });

  it('preserve theo endpoint giữ đúng cột tường minh, field kỹ thuật khác vẫn strip', () => {
    // loai/mau-benh-an + BllxTree: OrganizeId nhãn "Tổ chức".
    expect(stripPayload({ OrganizeId: 'org', CreatorCode: 'c', Bllxmc: 'Loại' }, ['OrganizeId'])).toEqual({
      OrganizeId: 'org',
      Bllxmc: 'Loại',
    });
    // NoticeGroups/NoticeTabs: AppId + CreatorCode.
    expect(
      stripPayload({ AppId: 'MRQC', CreatorCode: '000000', OrganizeId: 'org', LastModifierCode: 'm' }, [
        'AppId',
        'CreatorCode',
      ]),
    ).toEqual({ AppId: 'MRQC', CreatorCode: '000000' });
    // SysConfigClient: LastModifierCode "Người sửa cuối".
    expect(
      stripPayload({ Code: 'X', OrganizeId: 'org', CreatorCode: 'c', LastModifierCode: 'm' }, ['LastModifierCode']),
    ).toEqual({ Code: 'X', LastModifierCode: 'm' });
    // Người dùng: organizeId/topOrganizeId tường minh, credential strip.
    expect(
      stripPayload({ organizeId: 'org', topOrganizeId: 'top', userPassword: 'pw', account: 'a' }, [
        'organizeId',
        'topOrganizeId',
      ]),
    ).toEqual({ organizeId: 'org', topOrganizeId: 'top', account: 'a' });
  });

  it('loại __proto__ lồng nhau, không pollute prototype, không sửa input', () => {
    const input = JSON.parse('{"Id":"1","__proto__":{"polluted":true},"child":{"__proto__":{"x":1},"Name":"n"}}') as Record<
      string,
      unknown
    >;
    const out = stripPayload(input) as Record<string, unknown>;
    expect(out).toEqual({ Id: '1', child: { Name: 'n' } });
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    expect(Object.prototype).not.toHaveProperty('polluted');
    expect(input).toHaveProperty('__proto__');
  });

  it('giữ nguyên thủy/null/Date và cấu trúc mảng lồng nhau', () => {
    const d = new Date('2026-12-20T00:00:00.000Z');
    expect(stripPayload({ d, n: null, rows: [[1, 'a'], []] })).toEqual({ d, n: null, rows: [[1, 'a'], []] });
    expect(stripPayload('chuỗi')).toBe('chuỗi');
    expect(stripPayload(null)).toBeNull();
  });
});
