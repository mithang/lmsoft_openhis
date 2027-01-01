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
 * mrqc vòng 60 S4 — khóa bí mật Stellar StrKey trần (secret
 * seed: 56 ký tự base32 RFC 4648, byte phiên bản 0x90 nên
 * bắt đầu bằng S + ký tự thứ hai A–D, payload 32 byte +
 * CRC16-XModem little-endian) nằm dưới khóa lành tính/giữa
 * văn xuôi từng lọt nguyên vẹn: họ bech32 vòng 46 chỉ nhận
 * hrp nsec/ncryptsec/AGE-SECRET-KEY-PQ/Cardano *_sk, khóa
 * công khai Stellar G... cùng hình base32 56 ký tự nên
 * scanner generic không phân biệt được. Dán secret seed vào
 * ghi chú/nhật ký là lộ toàn quyền ký giao dịch tài khoản.
 * Nay fail-closed mọi cửa (guard/strip/schema, JSON trùng
 * khóa/base64/một-nháy, YAML/query/XML, rot13/đảo ngược,
 * Map/prototype/function, Proxy giấu note) theo đúng đặc tả
 * StrKey: byte phiên bản 0x90 + CRC16 khớp + payload không
 * phải vật liệu placeholder, kể cả hoa/thường/lẫn hoa
 * thường, nhóm khoảng trắng/tab/xuống dòng/gạch ngang/gạch
 * dưới, zero-width và chữ fullwidth. Khóa công khai G...
 * hợp lệ, byte phiên bản khác 0x90 dù CRC khớp, sai CRC,
 * sai độ dài, payload toàn 0, placeholder, nhắc tên định
 * dạng, metadata, CCCD/GUID, GetAppToken Token +
 * MustChangePassword, lưới người dùng limit=100, nhật ký
 * lành tính và []/0/null/false giữ nguyên. Fixture sinh tại
 * chỗ bằng LCG + CRC16 tính lúc chạy, không commit secret
 * dạng thật. Residual: seed hex 64 ký tự trần (mơ hồ hash/
 * khóa hex họ khác), mnemonic SEP-0005 đã thuộc BIP39 vòng
 * 57, secret tách field/mảng mảnh, StrKey signed-payload
 * P.../pre-auth T... không phải bí mật nên không chặn.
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

// StrKey tổng hợp xác định: payload LCG, CRC16-XModem và
// base32 tính lúc chạy, không phải khóa thật.
const BASE32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function crc16Xmodem(bytes: readonly number[]): number {
  let crc = 0;
  for (const byte of bytes) {
    crc ^= byte << 8;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc;
}

function base32Encode(bytes: readonly number[]): string {
  let out = '';
  let acc = 0;
  let bits = 0;
  for (const byte of bytes) {
    acc = (acc << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      bits -= 5;
      out += BASE32[(acc >> bits) & 31];
    }
  }
  if (bits > 0) out += BASE32[(acc << (5 - bits)) & 31];
  return out;
}

function synthStrKey(version: number, seed: number): string {
  let state = (seed * 2654435761) % 2147483648;
  const payload = Array.from({ length: 32 }, () => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return Math.floor(state / 65536) % 256;
  });
  const body = [version, ...payload];
  const crc = crc16Xmodem(body);
  return base32Encode([...body, crc & 0xff, (crc >> 8) & 0xff]);
}

const SECRET = synthStrKey(0x90, 60);
const SECRET2 = synthStrKey(0x90, 61);
const PUBLIC = synthStrKey(0x30, 60);
const FRAG = SECRET.slice(8, 24);
const FRAG2 = SECRET2.slice(8, 24);

const group = (value: string, size: number, separator: string) =>
  value.match(new RegExp(`.{1,${size}}`, 'g'))!.join(separator);

describe('mrqc r60 s4 — khóa bí mật Stellar StrKey trần', () => {
  it('fixture đúng đặc tả StrKey 56 ký tự, S + A–D, CRC khớp', () => {
    expect(SECRET).toHaveLength(56);
    expect(SECRET).toMatch(/^S[A-D][A-Z2-7]{54}$/);
    expect(PUBLIC).toMatch(/^G[A-D][A-Z2-7]{54}$/);
    expect(new Set(SECRET).size).toBeGreaterThan(16);
  }, 60_000);

  it('mọi dạng secret seed trong văn xuôi/khóa lành tính bị chặn', () => {
    const fullwidth = SECRET.replace(/[A-Z2-7]/g, (ch) =>
      String.fromCharCode(ch.charCodeAt(0) + 0xfee0),
    );
    const cases: Array<[unknown, string]> = [
      [{ note: SECRET }, FRAG],
      [{ note: `khóa dự phòng ${SECRET} nhé, limit=100` }, FRAG],
      [{ meta: { item: { value: SECRET } } }, FRAG],
      // Hoa/thường/lẫn hoa thường vẫn là cùng seed sau chuẩn hóa.
      [{ note: SECRET.toLowerCase() }, FRAG.toLowerCase()],
      [
        {
          note: SECRET.split('')
            .map((ch, i) => (i % 2 ? ch.toLowerCase() : ch))
            .join(''),
        },
        FRAG.split('')
          .map((ch, i) => ((i + 8) % 2 ? ch.toLowerCase() : ch))
          .join(''),
      ],
      // Nhóm hiển thị: khoảng trắng/tab/xuống dòng/gạch/zero-width.
      [{ note: group(SECRET, 4, ' ') }, group(FRAG, 4, ' ')],
      [{ note: group(SECRET, 8, '-') }, group(FRAG, 8, '-')],
      [{ note: group(SECRET, 7, '_') }, SECRET.slice(7, 14)],
      [{ note: `${SECRET.slice(0, 28)}\n  ${SECRET.slice(28)}` }, FRAG],
      [{ note: `${SECRET.slice(0, 28)}\t${SECRET.slice(28)}` }, FRAG],
      [
        { note: `${SECRET.slice(0, 28)}\u200b${SECRET.slice(28)}` },
        FRAG,
      ],
      // Chữ fullwidth dán qua IME/bảng tính.
      [{ note: fullwidth }, fullwidth.slice(8, 24)],
      // Quote/backtick/ngoặc/markdown/câu kết thúc chấm.
      [{ note: `"${SECRET}"` }, FRAG],
      [{ note: `\`${SECRET}\`` }, FRAG],
      [{ note: `(${SECRET}),` }, FRAG],
      [{ note: `[khóa dự phòng](${SECRET})` }, FRAG],
      [{ note: `dự phòng ${SECRET}.` }, FRAG],
      // Hai seed trong một chuỗi và container object/mảng/Map/prototype.
      [{ note: `${SECRET}; ${SECRET2}` }, FRAG],
      [{ items: ['lành tính', { note: SECRET }] }, FRAG],
      [{ data: new Map<string, unknown>([['note', SECRET]]) }, FRAG],
      [Object.assign(Object.create({ note: SECRET }), { px: 0 }), FRAG],
    ];
    for (const [payload, fragment] of cases) {
      expectBlocked(payload, fragment);
    }
    // Seed thứ hai trong cùng chuỗi cũng bị strip trọn.
    expect(JSON.stringify(stripPayload({ note: `${SECRET}; ${SECRET2}` })))
      .not.toContain(FRAG2);
    const fn = Object.assign(() => null, { note: SECRET });
    expect(hasNonNullSecretField({ meta: fn })).toBe(true);
    expect(JSON.stringify(stripPayload({ meta: fn }))).not.toContain(FRAG);

    // Strip thay toàn seed, giữ văn còn lại và []/0/null/false.
    expect(
      stripPayload({
        note: `dự phòng ${SECRET} nhé`,
        empty: [],
        nothing: null,
        px: 0,
        flag: false,
      }),
    ).toEqual({
      note: 'dự phòng null nhé',
      empty: [],
      nothing: null,
      px: 0,
      flag: false,
    });
    expect(
      QcItemSchema.safeParse({ Id: 1, Name: 'A', data: { note: SECRET } })
        .success,
    ).toBe(false);
  }, 60_000);

  it('bọc JSON trùng khóa/base64/một-nháy/YAML/query/XML/rot13/đảo ngược bị chặn', () => {
    const rot13 = SECRET.replace(/[a-zA-Z]/g, (ch) =>
      String.fromCharCode(
        ((ch.charCodeAt(0) - (ch <= 'Z' ? 65 : 97) + 13) % 26) +
          (ch <= 'Z' ? 65 : 97),
      ),
    );
    const reversed = [...SECRET].reverse().join('');
    const cases: Array<[unknown, string]> = [
      [{ data: JSON.stringify({ note: SECRET }) }, FRAG],
      // Khóa trùng: seed trước, lành tính sau che bản parse.
      [{ data: `{"note":${JSON.stringify(SECRET)},"note":"lành tính"}` }, FRAG],
      [{ data: `{'note':'${SECRET}','note':'lành tính'}` }, FRAG],
      [{ data: b64(SECRET) }, FRAG],
      [{ data: b64(JSON.stringify({ note: SECRET })) }, FRAG],
      [{ data: `note: ${SECRET}\npx: 0\n` }, FRAG],
      [{ data: `note=${SECRET}&px=0` }, FRAG],
      [{ data: `<note>${SECRET}</note>` }, FRAG],
      [{ data: `<a href="?v=${SECRET}">xem</a>` }, FRAG],
      [
        { note: rot13 },
        FRAG.replace(/[a-zA-Z]/g, (ch) =>
          String.fromCharCode(
            ((ch.charCodeAt(0) - (ch <= 'Z' ? 65 : 97) + 13) % 26) +
              (ch <= 'Z' ? 65 : 97),
          ),
        ),
      ],
      [{ note: reversed }, [...FRAG].reverse().join('')],
    ];
    for (const [payload, fragment] of cases) expectBlocked(payload, fragment);
  }, 60_000);

  it('khóa công khai/sai CRC/phiên bản khác/placeholder/CCCD không chặn oan', () => {
    const guid = ['3fa85f64', '5717', '4562', 'b3fc', '2c963f66', 'afa6']
      .join('-');
    // CRC khớp nhưng byte phiên bản 0x91 không phải secret seed.
    const wrongVersion = synthStrKey(0x91, 60);
    // Payload toàn 0: hình StrKey hợp lệ nhưng là placeholder.
    const zeroBody = [0x90, ...Array<number>(32).fill(0)];
    const zeroCrc = crc16Xmodem(zeroBody);
    const zeroSeed = base32Encode([
      ...zeroBody,
      zeroCrc & 0xff,
      (zeroCrc >> 8) & 0xff,
    ]);
    const flippedLast =
      SECRET.slice(0, 55) + (SECRET[55] === 'A' ? 'B' : 'A');
    const benignCases: unknown[] = [
      // Khóa công khai Stellar G... cùng hình, CRC hợp lệ.
      { note: PUBLIC },
      { note: `địa chỉ công khai ${PUBLIC} của quỹ` },
      { note: PUBLIC.toLowerCase() },
      // Sai CRC / phiên bản khác / payload toàn 0 / sai độ dài.
      { note: flippedLast },
      { note: wrongVersion },
      { note: zeroSeed },
      { note: SECRET.slice(0, 55) },
      { note: `${SECRET}A` },
      { note: `A${SECRET}` },
      // Ký tự ngoài bảng base32 (0/1/8/9) chen giữa.
      { note: `${SECRET.slice(0, 20)}1${SECRET.slice(21)}` },
      { note: `${SECRET.slice(0, 20)}8${SECRET.slice(21)}` },
      // Placeholder/nhắc định dạng/metadata.
      { note: `S${'X'.repeat(55)}` },
      { note: `S${'EXAMPLE'.repeat(8).slice(0, 55)}` },
      { note: 'định dạng StrKey của Stellar dài 56 ký tự, khóa công khai bắt đầu G' },
      { stellarEnabled: true, strKeyLength: 56, px: 0, flag: false, empty: [], nothing: null },
      // CCCD/GUID/mã hồ sơ/limit=100.
      { note: 'CCCD 079201001234, mã hồ sơ BN-2026-00123, limit=100' },
      { id: guid, empty: [], nothing: null, px: 0, flag: false },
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

    const hidden = hide({ note: SECRET, px: 0 }, ['px']);
    expect(JSON.stringify(stripPayload({ meta: hidden }))).not.toContain(FRAG);
    expect(hasNonNullSecretField({ meta: { note: SECRET } })).toBe(true);

    const b64url = (s: string) => Buffer.from(s).toString('base64url');
    const fakeJwt =
      `${b64url('{"alg":"HS256","typ":"JWT"}')}.` +
      `${b64url('{"aud":"API.Manage","exp":9999999999}')}.` +
      b64url('fake-signature-not-real');
    const parsed = AppTokenSchema.parse({
      Token: fakeJwt,
      MustChangePassword: true,
    }) as { Token: string; MustChangePassword?: boolean };
    expect(parsed.Token).toBe(fakeJwt);
    expect(parsed.MustChangePassword).toBe(true);
    expect(
      AppTokenSchema.safeParse({
        Token: fakeJwt,
        MustChangePassword: false,
        meta: { note: SECRET },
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
        rows: rows.map((r, i) => (i === 99 ? { ...r, note: SECRET } : r)),
      }),
    ).toThrow();

    const grid = normalizeGrid(
      {
        rows: [{ Id: 'l1', Description: `Chuỗi dán nhầm ${SECRET} vào nhật ký` }],
        total: 1, page: 1, records: 1,
      },
      normalizeSysLog,
    );
    expect(grid.rows[0]?.description).not.toContain(FRAG);
    expect(grid.rows[0]?.description).toContain('vào nhật ký');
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
          rows: [{ Id: 'r1', Name: 'Vai trò', meta: { note: SECRET } }],
          total: 1, page: 1, records: 1,
        },
        normalizeRole,
      ),
    ).toThrow('không đúng định dạng');
  }, 60_000);
});
