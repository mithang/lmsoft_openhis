import { describe, expect, it } from 'vitest';
import { normalizeMenuNode } from '@/lib/menu';

/**
 * mrqc vòng 9 S4 — residual vòng 8: normalizeMenuNode pick-field
 * (id/parentId/name/urlAddress/target) drop thầm mọi field khác,
 * kể cả field bí mật non-null, rồi trả node thành công giả. Đường
 * server getMenuListbyAppId đã được SysModuleRowSchema
 * rejectSecretFields guard trước, nhưng helper thuần này còn được
 * Shell (client) gọi trực tiếp trên nodes từ /api/menu — payload
 * lệch spec chứa bí mật bị nuốt mất thay vì fail-closed như mọi họ
 * passthrough/validator vòng 4-8 (schema fail / validator null /
 * sso-admin throw; ở đây throw để Shell .catch hiện menuFailed và
 * route /api/menu lỗi tường minh, không node rỗng giả).
 * Sau: bí mật non-null mọi cấp/biến thể khóa (leet/small-caps/
 * homoglyph/full-width, lồng object/mảng/chuỗi JSON, kể cả giấu
 * trong field khai báo sai kiểu) throw; bí mật null/thiếu,
 * []/0/false nghiệp vụ thật, extra lành tính và menu thật
 * SysModuleVO (13 field) giữ nguyên.
 */
const realNode = {
  id: '20d5a18a-62d5-4ba4-b806-fb97a710f782',
  organizeId: null,
  parentId: null,
  name: 'Kiem soat chat luong Quan ly',
  enName: null,
  code: 'MRQC',
  appId: 'MRQC',
  icon: null,
  urlAddress: '',
  target: 'expand',
  px: 0,
  description: null,
  zt: '1',
};
const expected = {
  id: realNode.id,
  parentId: null,
  name: realNode.name,
  urlAddress: '',
  target: 'expand',
};
// Khóa bí mật thường + biến thể vòng 8 (leet/small-caps/homoglyph).
const secretKeys = [
  'password', 'userPassword', 'userSecretkey', 'token', 'access_token',
  'apiKey', 'client-secret', 'authorization', 'cookie', 'sessionId',
  'privateKey', 'credential', 'bearer', 'jwt', 'passphrase', 'hmac',
  'p4ssw0rd', 'p@ssword', 't0ken', 's3cr3t', 'ap1key', 'c00kie',
  'ᴘᴀssword', 'ᴛᴏᴋᴇɴ', 'pаssword', 'tοken', 'ｔｏｋｅｎ',
];

describe('mrqc r9 s4 — normalizeMenuNode không drop thầm field bí mật', () => {
  it('menu thật + []/0/false lành tính + bí mật null giữ nguyên', () => {
    expect(normalizeMenuNode(realNode)).toEqual(expected);
    expect(
      normalizeMenuNode({
        ...realNode,
        parentId: 'p1',
        px: 0,
        children: [],
        visible: false,
        publicKey: 'pub',
        author: 'Tác giả',
        footprint: 0,
        shipping: false,
        monkey: [],
        auth: 'nội bộ',
        userPassword: null,
        token: null,
        p4ssword: null,
      }),
    ).toEqual({ ...expected, parentId: 'p1' });
    // PascalCase thật vẫn qua.
    expect(
      normalizeMenuNode({ Id: 'y', ParentId: null, Name: 'Quan ly', UrlAddress: '/A', Target: 'expand' }),
    ).toEqual({ id: 'y', parentId: null, name: 'Quan ly', urlAddress: '/A', target: 'expand' });
  });

  it('bí mật non-null cấp trên (kể cả ""/0/false/[]) throw, không node giả', () => {
    for (const key of secretKeys) {
      expect(() => normalizeMenuNode({ ...realNode, [key]: 'x' }), key).toThrow();
      expect(() => normalizeMenuNode({ ...realNode, [key]: null }), `${key} null`).not.toThrow();
    }
    for (const value of ['', 0, false, []] as unknown[]) {
      expect(() => normalizeMenuNode({ ...realNode, token: value }), `token=${String(value)}`).toThrow();
    }
  });

  it('bí mật lồng object/mảng/chuỗi JSON + giấu trong field sai kiểu throw', () => {
    expect(() => normalizeMenuNode({ ...realNode, meta: { apiKey: 'x' } })).toThrow();
    expect(() => normalizeMenuNode({ ...realNode, meta: [{ t0ken: 'x' }] })).toThrow();
    expect(() => normalizeMenuNode({ ...realNode, description: '{"p4ssw0rd":"x"}' })).toThrow();
    // Field khai báo chứa object/chuỗi JSON bí mật: pickString từng
    // bỏ qua thành ''/alias sau, bí mật biến mất thầm.
    expect(() => normalizeMenuNode({ ...realNode, name: { apiKey: 'x' }, Name: 'Quan ly' })).toThrow();
    expect(() => normalizeMenuNode({ ...realNode, id: ['m1', { token: 'x' }], Id: 'm1' })).toThrow();
    expect(() => normalizeMenuNode({ ...realNode, urlAddress: '{"cookie":"x"}' })).toThrow();
    // Chuỗi JSON lồng vượt giới hạn lớp mã hóa: fail-closed như strip.
    let deep = '{"token":"x"}';
    for (let i = 0; i < 6; i += 1) deep = JSON.stringify(deep);
    expect(() => normalizeMenuNode({ ...realNode, description: deep })).toThrow();
  });
});
