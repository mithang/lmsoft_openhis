import { describe, expect, it } from 'vitest';
import { AppTokenSchema } from '@/lib/manage-api';
import { QcItemSchema } from '@/lib/mrqc-api';
import {
  hasNonNullSecretField,
  stripPayload,
} from '@/lib/strip-payload';
import {
  normalizeGrid,
  normalizeRole,
  normalizeSysLog,
} from '@/lib/sso-admin';
import { SysUserPageDataSchema } from '@/lib/users';

/**
 * mrqc vòng 55 S4 — token PASETO trần (v1–v4 .local mã hóa /
 * .public ký, payload base64url + footer tùy chọn) nằm dưới
 * khóa lành tính/giữa văn xuôi từng lọt nguyên vẹn vì không
 * kèm tên credential và header v4.local không khớp scanner
 * JWT/vendor/Fernet các vòng trước — dịch vụ tích hợp HIS
 * dùng PASETO thay JWT dán token phiên vào ghi chú/nhật ký là
 * lộ bearer credential dùng lại được (local còn chứa claims
 * mã hóa). Residual đã ghi từ vòng 54. Nay fail-closed mọi
 * cửa (guard/strip/schema, JSON trùng khóa/base64/một-nháy,
 * YAML block/query/XML, Map/prototype/function, Proxy giấu
 * note) theo header phiên bản/mục đích + payload giải mã đủ
 * kích thước tối thiểu từng họ (nonce/tag/chữ ký) + vật liệu
 * nhị phân thật; strip thay toàn token gồm footer, giữ văn
 * còn lại. Nhắc tên PASETO/header trần, phiên bản v5/mục đích
 * private, payload ngắn/dưới ngưỡng từng họ, placeholder x
 * lặp/EXAMPLE/toàn 0/chu kỳ, metadata, tên file v4.local.txt,
 * CCCD/mã bệnh nhân, GetAppToken Token JWT, lưới người dùng
 * limit=100, nhật ký lành tính và []/0/null/false giữ nguyên.
 * Fixture sinh tại chỗ từ byte tổng hợp, không commit token
 * dạng thật. Residual: mnemonic BIP39, authority
 * user:pass@host thiếu scheme, khóa Fernet 32 byte trần,
 * PASETO payload nhóm khoảng trắng/cắt cụt dưới ngưỡng là họ
 * khác, chưa đóng.
 */
const b64 = (s: string) => Buffer.from(s, 'utf8').toString('base64');

function expectBlocked(payload: unknown, fragment: string) {
  expect(hasNonNullSecretField(payload), JSON.stringify(payload)).toBe(true);
  const out = stripPayload(payload);
  expect(JSON.stringify(out), JSON.stringify(payload)).not.toContain(fragment);
  expect(hasNonNullSecretField(out)).toBe(false);
  return out;
}

function expectBenign(payload: unknown) {
  expect(hasNonNullSecretField(payload), JSON.stringify(payload)).toBe(false);
  expect(stripPayload(payload)).toEqual(payload);
}

// Byte tổng hợp xác định, không phải vật liệu mã hóa/ký thật.
const synthBytes = (length: number, seed: number) =>
  Array.from({ length }, (_, i) => (i * 37 + seed * 11 + 7) % 256);

const payloadOf = (length: number, seed: number) =>
  Buffer.from(synthBytes(length, seed)).toString('base64url');

// Kích thước payload tối thiểu từng họ: local = nonce +
// ciphertext + tag, public = message + chữ ký.
const tokenOf = (
  version: string,
  purpose: string,
  length: number,
  seed: number,
) => `${version}.${purpose}.${payloadOf(length, seed)}`;

const TOKEN = tokenOf('v4', 'local', 80, 7);
const TOKEN_FRAGMENT = TOKEN.slice(24, 36);
const FOOTER = Buffer.from(
  JSON.stringify({ kid: 'synth-1' }),
  'utf8',
).toString('base64url');

const wrapPayload = (token: string) => {
  const [version, purpose, payload] = token.split('.');
  const chunks = payload.match(/.{1,64}/g) ?? [];
  return `${version}.${purpose}.${chunks.join('\n  ')}`;
};

// [tên, giá trị, mảnh đặc trưng để kiểm strip]
const TOKENS: Array<[string, string, string]> = [
  ['v4-local', TOKEN, TOKEN_FRAGMENT],
  ['v4-local-footer', `${TOKEN}.${FOOTER}`, TOKEN_FRAGMENT],
  ['v2-local', tokenOf('v2', 'local', 56, 11),
    tokenOf('v2', 'local', 56, 11).slice(24, 36)],
  ['v1-local', tokenOf('v1', 'local', 96, 13),
    tokenOf('v1', 'local', 96, 13).slice(24, 36)],
  ['v3-local', tokenOf('v3', 'local', 96, 17),
    tokenOf('v3', 'local', 96, 17).slice(24, 36)],
  ['v4-public', tokenOf('v4', 'public', 80, 19),
    tokenOf('v4', 'public', 80, 19).slice(25, 37)],
  ['v2-public', tokenOf('v2', 'public', 80, 23),
    tokenOf('v2', 'public', 80, 23).slice(25, 37)],
  ['v3-public', tokenOf('v3', 'public', 112, 29),
    tokenOf('v3', 'public', 112, 29).slice(25, 37)],
  ['v1-public', tokenOf('v1', 'public', 272, 31),
    tokenOf('v1', 'public', 272, 31).slice(25, 37)],
  ['v4-local-long', tokenOf('v4', 'local', 320, 37),
    tokenOf('v4', 'local', 320, 37).slice(120, 132)],
  ['uppercase', TOKEN.toUpperCase(), TOKEN_FRAGMENT.toUpperCase()],
  ['percent-dot', TOKEN.replaceAll('.', '%2E'), TOKEN_FRAGMENT],
  ['fullwidth-dot', TOKEN.replaceAll('.', '．'), TOKEN_FRAGMENT],
  ['entity-dot', TOKEN.replaceAll('.', '&#46;'), TOKEN_FRAGMENT],
  ['wrapped-payload', wrapPayload(tokenOf('v4', 'local', 160, 41)),
    tokenOf('v4', 'local', 160, 41).slice(120, 132)],
  ['quoted', `"${TOKEN}"`, TOKEN_FRAGMENT],
  ['backtick', `\`${TOKEN}\``, TOKEN_FRAGMENT],
];

describe('mrqc r55 s4 — token PASETO trần', () => {
  it('fixture đúng bố cục PASETO từng phiên bản/mục đích', () => {
    expect(TOKEN.startsWith('v4.local.')).toBe(true);
    expect(
      Buffer.from(TOKEN.split('.')[2], 'base64url').length,
    ).toBe(80);
    expect(
      Buffer.from(tokenOf('v1', 'public', 272, 31).split('.')[2],
        'base64url').length,
    ).toBe(272);
    expect(FOOTER.length).toBeGreaterThan(8);
  }, 60_000);

  it('mọi dạng token PASETO trong văn xuôi/khóa lành tính bị chặn', () => {
    for (const [name, value, fragment] of TOKENS) {
      expectBlocked({ note: `trước ${value} sau` }, fragment);
      expectBlocked({ meta: { item: { value } } }, fragment);
      void name;
    }
    expectBlocked(
      { items: ['lành tính', { note: TOKEN }] },
      TOKEN_FRAGMENT,
    );
    expectBlocked(
      { data: new Map<string, unknown>([['note', TOKEN]]) },
      TOKEN_FRAGMENT,
    );
    expectBlocked(
      Object.assign(Object.create({ note: TOKEN }), { px: 0 }),
      TOKEN_FRAGMENT,
    );
    const fn = Object.assign(() => null, { note: TOKEN });
    expect(hasNonNullSecretField({ meta: fn })).toBe(true);
    expect(JSON.stringify(stripPayload({ meta: fn })))
      .not.toContain(TOKEN_FRAGMENT);

    // Strip thay toàn token gồm footer, giữ văn + []/0/null/false.
    expect(
      stripPayload({
        note: `trước ${TOKEN}.${FOOTER} sau limit=100`,
        empty: [], nothing: null, px: 0, flag: false,
      }),
    ).toEqual({
      note: 'trước null sau limit=100',
      empty: [], nothing: null, px: 0, flag: false,
    });
    expect(
      QcItemSchema.safeParse({
        Id: 1, Name: 'A', data: { note: TOKEN },
      }).success,
    ).toBe(false);
  }, 60_000);

  it('bọc JSON trùng khóa/base64/một-nháy/YAML/query/XML bị chặn', () => {
    const cases: Array<[unknown, string]> = [
      [{ data: JSON.stringify({ note: TOKEN }) }, TOKEN_FRAGMENT],
      // Khóa trùng: token trước, lành tính sau che bản parse.
      [{ data: `{"note":${JSON.stringify(TOKEN)},"note":"lành tính"}` },
        TOKEN_FRAGMENT],
      [{ data: `{'note':'${TOKEN}','note':'lành tính'}` },
        TOKEN_FRAGMENT],
      [{ data: b64(TOKEN) }, TOKEN_FRAGMENT],
      [{ data: b64(JSON.stringify({ note: TOKEN })) }, TOKEN_FRAGMENT],
      // YAML block scalar: payload xuống dòng thụt lề hai khoảng trắng.
      [{ data: `note: |\n  ${wrapPayload(tokenOf('v4', 'local', 160, 41))}\npx: 0\n` },
        tokenOf('v4', 'local', 160, 41).slice(120, 132)],
      [{ data: `note=${encodeURIComponent(TOKEN)}&px=0` },
        TOKEN_FRAGMENT],
      [{ data: `<note>${TOKEN}</note>` }, TOKEN_FRAGMENT],
      [{ data: `<a href="?v=${encodeURIComponent(TOKEN)}">xem</a>` },
        TOKEN_FRAGMENT],
    ];
    for (const [payload, fragment] of cases) expectBlocked(payload, fragment);
  }, 60_000);

  it('nhắc định dạng/sai phiên bản/dưới ngưỡng/placeholder không chặn oan', () => {
    const keyId = ['3fa85f64', '5717', '4562', 'b3fc', '2c963f66', 'afa6']
      .join('-');
    const benignCases: unknown[] = [
      // Nhắc tên định dạng/header trần không kèm vật liệu.
      { note: 'PASETO v4.local và v2.public là định dạng token' },
      { note: 'v4.local.' },
      { note: 'sao-luu-v4.local.txt, ban v2.public.beta' },
      // Phiên bản/mục đích không thuộc đặc tả PASETO.
      { note: tokenOf('v5', 'local', 80, 7) },
      { note: tokenOf('v4', 'private', 80, 7) },
      // Payload ngắn và dưới ngưỡng tối thiểu từng họ.
      { note: 'v4.local.abc123' },
      { note: tokenOf('v1', 'local', 80, 7) },
      { note: tokenOf('v3', 'public', 80, 7) },
      { note: tokenOf('v1', 'public', 112, 7) },
      { note: tokenOf('v2', 'local', 40, 7) },
      // Placeholder x lặp/EXAMPLE/toàn 0/chu kỳ ngắn.
      { note: `v4.local.${'x'.repeat(120)}` },
      { note: `v4.local.EXAMPLE${payloadOf(80, 7).slice(7)}` },
      { note: `v4.local.${Buffer.alloc(80).toString('base64url')}` },
      { note: `v4.local.${'abcd'.repeat(30)}` },
      // Metadata, GUID, CCCD/mã bệnh nhân.
      { note: `mã máy ${keyId} đã escrow, ngày 2027-01-01 giờ 08:00` },
      { note: 'CCCD 079201001234, mã bệnh nhân BN-2026-00123, limit=100' },
      {
        pasetoEnabled: true,
        pasetoVersion: 'v4',
        px: 0, flag: false, empty: [], nothing: null,
      },
      { data: '2027-01-01T08:00:00 INFO GetAppToken thành công px=0 limit=100' },
      { id: keyId, empty: [], nothing: null, px: 0, flag: false },
    ];
    for (const payload of benignCases) expectBenign(payload);
  }, 60_000);

  it('Proxy giấu note fail-closed; GetAppToken + limit=100 giữ nguyên', () => {
    const hide = (
      target: Record<string, unknown>,
      visible: string[],
    ) =>
      new Proxy(target, {
        ownKeys: () => visible,
        getOwnPropertyDescriptor: (t, prop) =>
          typeof prop === 'string' && visible.includes(prop)
            ? { enumerable: true, configurable: true, value: t[prop] }
            : undefined,
      });

    const hidden = hide({ note: TOKEN, px: 0 }, ['px']);
    expect(JSON.stringify(stripPayload({ meta: hidden })))
      .not.toContain(TOKEN_FRAGMENT);
    expect(hasNonNullSecretField({ meta: { note: TOKEN } })).toBe(true);

    const b64url = (s: string) => Buffer.from(s).toString('base64url');
    const fakeJwt =
      `${b64url('{"alg":"HS256","typ":"JWT"}')}.` +
      `${b64url('{"aud":"API.Manage","exp":9999999999}')}.` +
      b64url('fake-signature-not-real');
    expect(AppTokenSchema.parse({ Token: fakeJwt }).Token).toBe(fakeJwt);
    expect(
      AppTokenSchema.safeParse({
        Token: fakeJwt,
        meta: { note: TOKEN },
      }).success,
    ).toBe(false);

    const row = {
      gh: '000001',
      name: 'Người Dùng 1',
      departmentCode: 'K01',
      departmentName: 'Khoa Nội tổng hợp',
      organizeId: '6d5752a7-234a-403e-aa1c-df8b45d3469f',
      organizeName: null,
      id: '41548378-4576-42eb-ad88-12ab690ab1a4',
      topOrganizeId: '6d5752a7-234a-403e-aa1c-df8b45d3469f',
      account: 'user01',
      languageType: null,
      userPassword: null,
      userSecretkey: null,
      mustChangePassword: null,
      locked: false,
      zt: '1',
    };
    const rows = Array.from({ length: 100 }, (_, i) => ({
      ...row,
      gh: String(i + 1).padStart(6, '0'),
      account: `user${String(i + 1).padStart(2, '0')}`,
    }));
    expect(
      SysUserPageDataSchema(0, 100).parse({ total: 100, rows }).rows,
    ).toHaveLength(100);
    expect(() =>
      SysUserPageDataSchema(0, 100).parse({
        total: 100,
        rows: rows.map((r, i) =>
          i === 99 ? { ...r, note: TOKEN } : r,
        ),
      }),
    ).toThrow();

    const grid = normalizeGrid(
      {
        rows: [{ Id: 'l1', Description: `Token dán nhầm ${TOKEN}` }],
        total: 1, page: 1, records: 1,
      },
      normalizeSysLog,
    );
    expect(grid.rows[0]?.description).not.toContain(TOKEN_FRAGMENT);
    expect(
      normalizeGrid(
        {
          rows: [{ Id: 'l1', Description: 'Đăng nhập thành công' }],
          total: 1, page: 1, records: 1,
        },
        normalizeSysLog,
      ).rows[0]?.description,
    ).toBe('Đăng nhập thành công');
    expect(() =>
      normalizeGrid(
        {
          rows: [{ Id: 'r1', Name: 'Vai trò', meta: { note: TOKEN } }],
          total: 1, page: 1, records: 1,
        },
        normalizeRole,
      ),
    ).toThrow('không đúng định dạng');
  }, 60_000);
});
