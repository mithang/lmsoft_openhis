import { createHash } from 'node:crypto';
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
 * mrqc vòng 71 S4 — khóa bí mật Tezos trần (họ chưa đóng:
 * WIF/BIP32 vòng 42 chỉ nhận version Bitcoin, seed XRPL vòng
 * 70 dùng bảng chữ XRP riêng): seed Ed25519 edsk 54 ký tự
 * (tiền tố 13 15 58 7 + seed 32 byte) và dạng mở rộng edsk 98
 * ký tự (tiền tố 43 246 78 7 + seed‖khóa công khai 64 byte),
 * spsk/p2sk/BLsk 54 ký tự (secp256k1/P-256/BLS12-381, tiền tố
 * 4 byte + bí mật 32 byte) cùng dạng mã hóa edesk/spesk/p2esk
 * 88 ký tự (tiền tố 5 byte + payload mã hóa 56 byte) — tất cả
 * base58check bảng chữ Bitcoin, nằm dưới khóa lành tính/giữa
 * văn xuôi (kể cả dạng xuất octez unencrypted:/encrypted:)
 * từng lọt nguyên vẹn; lộ khóa là ký được mọi giao dịch của
 * tài khoản tz1/tz2/tz3/tz4 tương ứng. Nay fail-closed mọi
 * cửa (guard/strip/schema, JSON trùng khóa/base64/một-nháy,
 * YAML/query/XML/văn xuôi, tách field note1/note2,
 * Map/prototype/function, Proxy giấu note) theo đúng đặc tả:
 * tiền tố byte từng dạng + đúng độ dài payload + checksum
 * SHA-256 kép + vật liệu không placeholder. Khóa công khai
 * edpk/sppk/p2pk/BLpk, địa chỉ tz1/tz2/tz3, chữ ký edsig cùng
 * bảng chữ, sai checksum, sai tiền tố byte dù checksum khớp
 * và vẫn bắt đầu edsk, cắt cụt/dính ký tự, vật liệu toàn
 * 0/một byte lặp, nhắc tên định dạng, metadata, CCCD/GUID,
 * GetAppToken Token JWT + MustChangePassword, lưới người
 * dùng limit=100, nhật ký lành tính và []/0/null/false giữ
 * nguyên. Fixture sinh tại chỗ từ vật liệu tổng hợp băm nhãn
 * ghép mảnh, không commit khóa dạng thật. Residual: BLesk
 * (BLS mã hóa, chưa xác minh tiền tố byte), mdsk/mdesk
 * ML-DSA-44 (tz5), khóa Sapling sask, passphrase tự do.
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

// Bảng chữ base58 Bitcoin ghép từ mảnh ngắn.
const BASE58_ALPHABET = [
  '123456789AB',
  'CDEFGHJKLMN',
  'PQRSTUVWXY',
  'Zabcdefghij',
  'kmnopqrstuv',
  'wxyz',
].join('');

/** Vật liệu tổng hợp xác định từ nhãn ghép mảnh (không phải khóa thật). */
function synthMaterial(label: string, length: number): Buffer {
  const chunks: Buffer[] = [];
  let total = 0;
  for (let counter = 0; total < length; counter += 1) {
    const chunk = createHash('sha256')
      .update(['mrqc', 'r71', 's4', 'tezos', label, String(counter)].join('-'))
      .digest();
    chunks.push(chunk);
    total += chunk.length;
  }
  return Buffer.concat(chunks).subarray(0, length);
}

/** Mã hóa base58check (checksum SHA-256 kép) theo tiền tố byte. */
function b58CheckEncode(prefix: readonly number[], material: Buffer): string {
  const payload = Buffer.concat([Buffer.from(prefix), material]);
  const checksum = createHash('sha256')
    .update(createHash('sha256').update(payload).digest())
    .digest()
    .subarray(0, 4);
  const bytes = Buffer.concat([payload, checksum]);
  let zeros = 0;
  while (zeros < bytes.length && bytes[zeros] === 0) zeros += 1;
  const digits: number[] = [];
  for (let i = zeros; i < bytes.length; i += 1) {
    let carry = bytes[i];
    for (let j = 0; j < digits.length; j += 1) {
      carry += digits[j] * 256;
      digits[j] = carry % 58;
      carry = Math.floor(carry / 58);
    }
    while (carry > 0) {
      digits.push(carry % 58);
      carry = Math.floor(carry / 58);
    }
  }
  return (
    BASE58_ALPHABET[0].repeat(zeros) +
    digits
      .reverse()
      .map((digit) => BASE58_ALPHABET[digit])
      .join('')
  );
}

/** Giải base58check độc lập để kiểm fixture đúng đặc tả. */
function b58CheckDecode(token: string): Buffer | null {
  let zeros = 0;
  while (zeros < token.length && token[zeros] === BASE58_ALPHABET[0]) {
    zeros += 1;
  }
  const bytes: number[] = [];
  for (let i = zeros; i < token.length; i += 1) {
    let carry = BASE58_ALPHABET.indexOf(token[i]);
    if (carry < 0) return null;
    for (let j = 0; j < bytes.length; j += 1) {
      carry += bytes[j] * 58;
      bytes[j] = carry & 0xff;
      carry >>= 8;
    }
    while (carry > 0) {
      bytes.push(carry & 0xff);
      carry >>= 8;
    }
  }
  const decoded = Buffer.concat([
    Buffer.alloc(zeros),
    Buffer.from(bytes.reverse()),
  ]);
  if (decoded.length < 5) return null;
  const payload = decoded.subarray(0, decoded.length - 4);
  const checksum = createHash('sha256')
    .update(createHash('sha256').update(payload).digest())
    .digest()
    .subarray(0, 4);
  return decoded.subarray(decoded.length - 4).equals(checksum)
    ? Buffer.from(payload)
    : null;
}

const SECRET_FORMS = [
  // [tên, tiền tố byte, độ dài vật liệu, tiền tố chữ, độ dài token]
  ['ed-seed', [13, 15, 58, 7], 32, 'edsk', 54],
  ['ed-full', [43, 246, 78, 7], 64, 'edsk', 98],
  ['sp-sk', [17, 162, 224, 201], 32, 'spsk', 54],
  ['p2-sk', [16, 81, 238, 189], 32, 'p2sk', 54],
  ['bl-sk', [3, 150, 192, 40], 32, 'BLsk', 54],
  ['ed-esk', [7, 90, 60, 179, 41], 56, 'edesk', 88],
  ['sp-esk', [9, 237, 241, 174, 150], 56, 'spesk', 88],
  ['p2-esk', [9, 48, 57, 115, 171], 56, 'p2esk', 88],
] as const;

const SECRETS = SECRET_FORMS.map(([name, prefix, length]) =>
  b58CheckEncode(prefix, synthMaterial(name, length)),
);
const [ED_SEED, ED_FULL, SP_SK, , , ED_ESK] = SECRETS;
const ED_SEED_FRAG = ED_SEED.slice(11, 19);
const ED_FULL_FRAG = ED_FULL.slice(21, 29);
const ED_ESK_FRAG = ED_ESK.slice(17, 25);

// Vật liệu công khai cùng bảng chữ: khóa công khai, địa chỉ
// tz1/tz2/tz3 và chữ ký Ed25519.
const PUBLIC_FORMS = [
  ['ed-pk', [13, 15, 37, 217], 32, 'edpk', 54],
  ['sp-pk', [3, 254, 226, 86], 33, 'sppk', 55],
  ['p2-pk', [3, 178, 139, 127], 33, 'p2pk', 55],
  ['bl-pk', [6, 149, 135, 204], 48, 'BLpk', 76],
  ['tz1', [6, 161, 159], 20, 'tz1', 36],
  ['tz2', [6, 161, 161], 20, 'tz2', 36],
  ['tz3', [6, 161, 164], 20, 'tz3', 36],
  ['ed-sig', [9, 245, 205, 134, 18], 64, 'edsig', 99],
] as const;
const PUBLICS = PUBLIC_FORMS.map(([name, prefix, length]) =>
  b58CheckEncode(prefix, synthMaterial(name, length)),
);

/** Token cùng hình nhưng sai checksum (đổi ký tự cuối, kiểm lại). */
function breakChecksum(token: string): string {
  for (const ch of BASE58_ALPHABET) {
    if (ch === token[token.length - 1]) continue;
    const candidate = token.slice(0, -1) + ch;
    if (b58CheckDecode(candidate) === null) return candidate;
  }
  throw new Error('không phá được checksum fixture');
}

describe('mrqc r71 s4 — khóa bí mật Tezos trần', () => {
  it('fixture đúng đặc tả Tezos', () => {
    expect(BASE58_ALPHABET).toHaveLength(58);
    expect(new Set(BASE58_ALPHABET).size).toBe(58);
    SECRET_FORMS.forEach(([name, prefix, length, textPrefix, tokenLength], i) => {
      const token = SECRETS[i];
      expect(token, name).toHaveLength(tokenLength);
      expect(token.startsWith(textPrefix), name).toBe(true);
      const payload = b58CheckDecode(token);
      expect(payload, name).not.toBeNull();
      expect([...(payload as Buffer).subarray(0, prefix.length)], name).toEqual(
        [...prefix],
      );
      expect((payload as Buffer).length, name).toBe(prefix.length + length);
    });
    PUBLIC_FORMS.forEach(([name, , , textPrefix, tokenLength], i) => {
      expect(PUBLICS[i], name).toHaveLength(tokenLength);
      expect(PUBLICS[i].startsWith(textPrefix), name).toBe(true);
      expect(b58CheckDecode(PUBLICS[i]), name).not.toBeNull();
    });
  });

  it('mọi dạng khóa bí mật trần bị chặn mọi vị trí', () => {
    const cases: Array<[unknown, string]> = [
      ...SECRETS.map(
        (token): [unknown, string] => [
          { note: token },
          token.slice(13, 21),
        ],
      ),
      [{ note: `dán nhầm ${ED_SEED} vào nhật ký` }, ED_SEED_FRAG],
      [{ note: `trước ${ED_FULL} sau` }, ED_FULL_FRAG],
      [{ meta: { item: { value: SP_SK } } }, SP_SK.slice(13, 21)],
      // Dạng xuất octez kèm nhãn unencrypted:/encrypted:.
      [{ note: `unencrypted:${ED_SEED}` }, ED_SEED_FRAG],
      [{ note: `encrypted:${ED_ESK}` }, ED_ESK_FRAG],
      [{ data: new Map<string, unknown>([['note', ED_SEED]]) }, ED_SEED_FRAG],
      [Object.assign(Object.create({ note: ED_FULL }), { px: 0 }), ED_FULL_FRAG],
      // Tách field hai nửa.
      [
        { note1: ED_SEED.slice(0, 27), note2: ED_SEED.slice(27) },
        ED_SEED_FRAG,
      ],
    ];
    for (const [payload, fragment] of cases) {
      expectBlocked(payload, fragment);
    }
    const fn = Object.assign(() => null, { note: ED_ESK });
    expect(hasNonNullSecretField({ meta: fn })).toBe(true);
    expect(JSON.stringify(stripPayload({ meta: fn }))).not.toContain(
      ED_ESK_FRAG,
    );

    // Strip thay đúng token, giữ văn + []/0/null/false.
    expect(
      stripPayload({
        note: `trước ${ED_SEED} sau limit=100`,
        empty: [],
        nothing: null,
        px: 0,
        flag: false,
      }),
    ).toEqual({
      note: 'trước null sau limit=100',
      empty: [],
      nothing: null,
      px: 0,
      flag: false,
    });
    expect(
      QcItemSchema.safeParse({
        Id: 1,
        Name: 'A',
        data: { note: ED_FULL },
      }).success,
    ).toBe(false);
    expect(
      QcItemSchema.safeParse({
        Id: 1,
        Name: 'A',
        data: { note: ED_ESK },
      }).success,
    ).toBe(false);
  }, 60_000);

  it('bọc JSON trùng khóa/base64/một-nháy/YAML/query/XML bị chặn', () => {
    const cases: Array<[unknown, string]> = [
      [{ data: JSON.stringify({ note: ED_SEED }) }, ED_SEED_FRAG],
      [
        {
          data: `{"note":${JSON.stringify(ED_SEED)},"note":"lành tính"}`,
        },
        ED_SEED_FRAG,
      ],
      [{ data: `{'note':'${ED_FULL}','note':'lành tính'}` }, ED_FULL_FRAG],
      [
        {
          data: `{"note":${JSON.stringify(ED_ESK)},"note":"lành tính"}`,
        },
        ED_ESK_FRAG,
      ],
      [{ data: b64(ED_SEED) }, ED_SEED_FRAG],
      [{ data: b64(JSON.stringify({ note: ED_FULL })) }, ED_FULL_FRAG],
      [{ data: b64(ED_ESK) }, ED_ESK_FRAG],
      [{ data: `note: |\n  ${ED_SEED}\npx: 0\n` }, ED_SEED_FRAG],
      [{ data: `note=${encodeURIComponent(ED_FULL)}&px=0` }, ED_FULL_FRAG],
      [{ data: `<note>${ED_SEED}</note>` }, ED_SEED_FRAG],
      [{ data: `<note>${ED_ESK}</note>` }, ED_ESK_FRAG],
    ];
    for (const [payload, fragment] of cases) {
      expectBlocked(payload, fragment);
    }
  }, 60_000);

  it('vật liệu công khai/sai checksum/sai tiền tố/placeholder không chặn oan', () => {
    const guid = ['3fa85f64', '5717', '4562', 'b3fc', '2c963f66', 'afa6'].join(
      '-',
    );
    // Sai tiền tố byte (byte cuối 7 -> 12) nhưng checksum khớp
    // và token vẫn bắt đầu edsk/54 ký tự: cổng tiền tố byte,
    // không phải hình chữ.
    const wrongPrefix = b58CheckEncode(
      [13, 15, 58, 12],
      synthMaterial('wrong-prefix', 32),
    );
    expect(wrongPrefix).toHaveLength(54);
    expect(wrongPrefix.startsWith('edsk')).toBe(true);
    expect(b58CheckDecode(wrongPrefix)).not.toBeNull();

    const benignCases: unknown[] = [
      // Vật liệu công khai cùng bảng chữ.
      ...PUBLICS.map((token) => ({ note: token })),
      { note: `địa chỉ ${PUBLICS[4]} công khai` },
      // Sai checksum / sai tiền tố byte dù checksum khớp.
      { note: breakChecksum(ED_SEED) },
      { note: breakChecksum(ED_FULL) },
      { note: breakChecksum(ED_ESK) },
      { note: wrongPrefix },
      // Cắt cụt / dính thêm ký tự base58 thành token dài hơn.
      { note: ED_SEED.slice(0, 53) },
      { note: `${ED_SEED}1` },
      { note: ED_FULL.slice(0, 97) },
      { note: ED_ESK.slice(0, 87) },
      // Vật liệu placeholder toàn 0 / một byte lặp.
      { note: b58CheckEncode([13, 15, 58, 7], Buffer.alloc(32)) },
      { note: b58CheckEncode([17, 162, 224, 201], Buffer.alloc(32, 0x2a)) },
      { note: b58CheckEncode([7, 90, 60, 179, 41], Buffer.alloc(56)) },
      // Nhắc tên định dạng, metadata, văn xuôi.
      { note: 'hướng dẫn sao lưu khóa edsk và spsk an toàn' },
      { note: 'khóa Tezos bắt đầu bằng edsk, địa chỉ bắt đầu bằng tz1' },
      {
        tezosEnabled: true,
        edskLength: 54,
        eskLength: 88,
        px: 0,
        flag: false,
        empty: [],
        nothing: null,
      },
      {
        note:
          'Bệnh nhân nhập viện vì đau ngực, bác sĩ chỉ định xét nghiệm ' +
          'máu và chụp X-quang phổi thẳng vào sáng hôm sau',
      },
      // CCCD/GUID/limit và nhật ký lành tính.
      { cccd: '079201001234', id: guid, note: 'limit=100' },
      { data: '2027-01-01T08:00:00 INFO GetAppToken thành công px=0' },
      { name: 'Hồ sơ A', empty: [], nothing: null, px: 0, flag: false },
    ];
    for (const payload of benignCases) expectBenign(payload);
  }, 60_000);

  it('Proxy giấu note fail-closed; GetAppToken + limit=100 giữ nguyên', () => {
    const hide = (target: Record<string, unknown>, visible: string[]) =>
      new Proxy(target, {
        ownKeys: () => visible,
        getOwnPropertyDescriptor: (t, prop) =>
          typeof prop === 'string' && visible.includes(prop)
            ? { enumerable: true, configurable: true, value: t[prop] }
            : undefined,
      });
    const hidden = hide({ note: ED_SEED, px: 0 }, ['px']);
    expect(JSON.stringify(stripPayload({ meta: hidden }))).not.toContain(
      ED_SEED_FRAG,
    );
    expect(hasNonNullSecretField({ meta: { note: ED_SEED } })).toBe(true);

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
        meta: { note: ED_SEED },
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
        rows: rows.map((r, i) => (i === 99 ? { ...r, note: ED_SEED } : r)),
      }),
    ).toThrow();

    const grid = normalizeGrid(
      {
        rows: [
          {
            Id: 'l1',
            Description: `thẻ: ${ED_ESK} dán nhầm vào nhật ký`,
          },
        ],
        total: 1,
        page: 1,
        records: 1,
      },
      normalizeSysLog,
    );
    expect(grid.rows[0]?.description).not.toContain(ED_ESK_FRAG);
    expect(grid.rows[0]?.description).toContain('vào nhật ký');
    expect(
      normalizeGrid(
        {
          rows: [{ Id: 'l1', Description: 'Đăng nhập thành công' }],
          total: 1,
          page: 1,
          records: 1,
        },
        normalizeSysLog,
      ).rows[0]?.description,
    ).toBe('Đăng nhập thành công');
    expect(() =>
      normalizeGrid(
        {
          rows: [
            {
              Id: 'r1',
              Name: 'Vai trò',
              meta: { note: ED_FULL },
            },
          ],
          total: 1,
          page: 1,
          records: 1,
        },
        normalizeRole,
      ),
    ).toThrow('không đúng định dạng');
  }, 60_000);
});
