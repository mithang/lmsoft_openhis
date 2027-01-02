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
 * mrqc vòng 75 S4 — đóng residual vòng 74: khóa bí mật
 * BLS48-581 (tz7) của Tezos, B8sk (scalar 518-bit, vật liệu
 * 65 byte) và dạng mã hóa B8esk (vật liệu mã hóa 89 byte =
 * 65 + 24 như mọi dạng esk Tezos), nằm dưới khóa lành
 * tính/giữa văn xuôi từng lọt nguyên vẹn. Tài liệu Octez
 * công bố tiền tố chữ B8pk/B8sk/B8esk/B8sig/tz7, khóa công
 * khai 73 byte, khóa bí mật 65 byte, chữ ký 584 byte và địa
 * chỉ hash 20 byte nhưng không công bố byte tiền tố, nên
 * cổng là tiền tố chữ + đúng độ dài payload giải mã (tiền tố
 * 4/5 byte theo quy ước Tezos cho tiền tố chữ 4/5 ký tự +
 * vật liệu) + checksum SHA-256 kép + vật liệu không
 * placeholder; vì byte tiền tố chưa công bố, cả hai độ dài
 * token khả thi theo payload (B8sk 99/100, B8esk 133/134)
 * đều fail-closed — token giả cùng hình nhưng sai checksum
 * vẫn giữ nguyên. Khóa công khai B8pk, địa chỉ tz7 36 ký
 * tự, sai checksum, cắt cụt/dính ký tự, vật liệu toàn 0,
 * nhắc tên định dạng, metadata, CCCD/GUID, GetAppToken
 * Token JWT + MustChangePassword, lưới người dùng
 * limit=100, nhật ký lành tính và []/0/null/false giữ
 * nguyên. Fixture sinh tại chỗ: vật liệu tổng hợp băm nhãn
 * ghép mảnh, byte tiền tố được tìm tại chỗ sao cho token
 * mang đúng tiền tố chữ + độ dài đặc tả — không commit khóa
 * dạng thật. Residual: passphrase tự do.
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
      .update(['mrqc', 'r75', 's4', 'bls48', label, String(counter)].join('-'))
      .digest();
    chunks.push(chunk);
    total += chunk.length;
  }
  return Buffer.concat(chunks).subarray(0, length);
}

/** Mã hóa base58check (checksum SHA-256 kép) theo tiền tố byte. */
function b58CheckEncode(prefix: Buffer, material: Buffer): string {
  const payload = Buffer.concat([prefix, material]);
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

/**
 * Tìm byte tiền tố (độ dài cho trước) sao cho token base58check
 * của vật liệu mang đúng tiền tố chữ + độ dài token đặc tả.
 * Khoảng giá trị của tiền tố suy từ khoảng số nguyên của các
 * token bắt đầu bằng tiền tố chữ; quét từ đầu khoảng.
 */
function encodeWithTextPrefix(
  textPrefix: string,
  prefixLength: number,
  material: Buffer,
  tokenLength: number,
): string {
  let head = 0n;
  for (const ch of textPrefix) {
    head = head * 58n + BigInt(BASE58_ALPHABET.indexOf(ch));
  }
  const tailDigits = BigInt(tokenLength - textPrefix.length);
  const lowValue = head * 58n ** tailDigits;
  const shift = BigInt((material.length + 4) * 8);
  let prefixInt = lowValue >> shift;
  for (let attempt = 0; attempt < 1_000_000; attempt += 1) {
    const prefix = Buffer.alloc(prefixLength);
    let rest = prefixInt;
    for (let i = prefixLength - 1; i >= 0; i -= 1) {
      prefix[i] = Number(rest & 0xffn);
      rest >>= 8n;
    }
    if (rest === 0n && prefix[0] !== 0) {
      const token = b58CheckEncode(prefix, material);
      if (token.length === tokenLength && token.startsWith(textPrefix)) {
        return token;
      }
    }
    prefixInt += 1n;
  }
  throw new Error(`không tìm được tiền tố cho ${textPrefix}`);
}

const SECRET_FORMS = [
  // [tên, tiền tố chữ, độ dài byte tiền tố, độ dài vật liệu, độ dài token]
  // Byte tiền tố chưa công bố: cả hai độ dài token khả thi
  // theo payload đều phải fail-closed (xem đầu file).
  ['bls48-sk-99', 'B8sk', 4, 65, 99],
  ['bls48-sk-100', 'B8sk', 4, 65, 100],
  ['bls48-esk-133', 'B8esk', 5, 89, 133],
  ['bls48-esk-134', 'B8esk', 5, 89, 134],
] as const;

const SECRETS = SECRET_FORMS.map(([name, textPrefix, prefixLength, length, tokenLength]) =>
  encodeWithTextPrefix(textPrefix, prefixLength, synthMaterial(name, length), tokenLength),
);
const [, SL_SK, , SL_ESK] = SECRETS;
const SL_SK_FRAG = SL_SK.slice(41, 49);
const SL_ESK_FRAG = SL_ESK.slice(61, 69);

// Vật liệu công khai cùng hệ: khóa công khai B8pk (73 byte)
// và địa chỉ tz7 (hash 20 byte).
const PUBLIC_FORMS = [
  ['bls48-pk', 'B8pk', 4, 73, 110],
  ['tz7', 'tz7', 3, 20, 36],
] as const;
const PUBLICS = PUBLIC_FORMS.map(([name, textPrefix, prefixLength, length, tokenLength]) =>
  encodeWithTextPrefix(textPrefix, prefixLength, synthMaterial(name, length), tokenLength),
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

describe('mrqc r75 s4 — B8sk/B8esk BLS48-581 Tezos trần', () => {
  it('fixture đúng đặc tả BLS48-581 Tezos', () => {
    expect(BASE58_ALPHABET).toHaveLength(58);
    expect(new Set(BASE58_ALPHABET).size).toBe(58);
    SECRET_FORMS.forEach(([name, textPrefix, prefixLength, length, tokenLength], i) => {
      const token = SECRETS[i];
      expect(token, name).toHaveLength(tokenLength);
      expect(token.startsWith(textPrefix), name).toBe(true);
      const payload = b58CheckDecode(token);
      expect(payload, name).not.toBeNull();
      expect((payload as Buffer).length, name).toBe(prefixLength + length);
    });
    PUBLIC_FORMS.forEach(([name, textPrefix, , , tokenLength], i) => {
      expect(PUBLICS[i], name).toHaveLength(tokenLength);
      expect(PUBLICS[i].startsWith(textPrefix), name).toBe(true);
      expect(b58CheckDecode(PUBLICS[i]), name).not.toBeNull();
    });
  }, 60_000);

  it('mọi dạng khóa bí mật trần bị chặn mọi vị trí', () => {
    const cases: Array<[unknown, string]> = [
      ...SECRETS.map(
        (token): [unknown, string] => [{ note: token }, token.slice(13, 21)],
      ),
      [{ note: `dán nhầm ${SL_SK} vào nhật ký` }, SL_SK_FRAG],
      [{ note: `trước ${SL_ESK} sau` }, SL_ESK_FRAG],
      [{ meta: { item: { value: SL_ESK } } }, SL_ESK.slice(13, 21)],
      // Dạng xuất octez kèm nhãn encrypted:/unencrypted:.
      [{ note: `encrypted:${SL_ESK}` }, SL_ESK_FRAG],
      [{ note: `unencrypted:${SL_SK}` }, SL_SK_FRAG],
      [{ data: new Map<string, unknown>([['note', SL_SK]]) }, SL_SK_FRAG],
      [Object.assign(Object.create({ note: SL_ESK }), { px: 0 }), SL_ESK_FRAG],
      // Tách field hai nửa.
      [{ note1: SL_SK.slice(0, 50), note2: SL_SK.slice(50) }, SL_SK_FRAG],
      [{ note1: SL_ESK.slice(0, 67), note2: SL_ESK.slice(67) }, SL_ESK_FRAG],
    ];
    for (const [payload, fragment] of cases) {
      expectBlocked(payload, fragment);
    }
    const fn = Object.assign(() => null, { note: SL_SK });
    expect(hasNonNullSecretField({ meta: fn })).toBe(true);
    expect(JSON.stringify(stripPayload({ meta: fn }))).not.toContain(SL_SK_FRAG);

    // Strip thay đúng token, giữ văn + []/0/null/false.
    expect(
      stripPayload({
        note: `trước ${SL_SK} sau limit=100`,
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
      QcItemSchema.safeParse({ Id: 1, Name: 'A', data: { note: SL_SK } }).success,
    ).toBe(false);
    expect(
      QcItemSchema.safeParse({ Id: 1, Name: 'A', data: { note: SL_ESK } }).success,
    ).toBe(false);
  }, 60_000);

  it('bọc JSON trùng khóa/base64/một-nháy/YAML/query/XML bị chặn', () => {
    const cases: Array<[unknown, string]> = [
      [{ data: JSON.stringify({ note: SL_SK }) }, SL_SK_FRAG],
      [
        { data: `{"note":${JSON.stringify(SL_SK)},"note":"lành tính"}` },
        SL_SK_FRAG,
      ],
      [{ data: `{'note':'${SL_ESK}','note':'lành tính'}` }, SL_ESK_FRAG],
      [
        { data: `{"note":${JSON.stringify(SL_ESK)},"note":"lành tính"}` },
        SL_ESK_FRAG,
      ],
      [{ data: b64(SL_SK) }, SL_SK_FRAG],
      [{ data: b64(JSON.stringify({ note: SL_ESK })) }, SL_ESK_FRAG],
      [{ data: b64(SL_ESK) }, SL_ESK_FRAG],
      [{ data: `note: |\n  ${SL_SK}\npx: 0\n` }, SL_SK_FRAG],
      [{ data: `note=${encodeURIComponent(SL_ESK)}&px=0` }, SL_ESK_FRAG],
      [{ data: `<note>${SL_SK}</note>` }, SL_SK_FRAG],
      [{ data: `<note>${SL_ESK}</note>` }, SL_ESK_FRAG],
    ];
    for (const [payload, fragment] of cases) {
      expectBlocked(payload, fragment);
    }
  }, 60_000);

  it('vật liệu công khai/sai checksum/placeholder không chặn oan', () => {
    const guid = ['3fa85f64', '5717', '4562', 'b3fc', '2c963f66', 'afa6'].join('-');
    const benignCases: unknown[] = [
      // Vật liệu công khai cùng hệ.
      ...PUBLICS.map((token) => ({ note: token })),
      { note: `địa chỉ ${PUBLICS[1]} công khai` },
      // Sai checksum dù cùng hình chữ/độ dài (mọi dạng).
      ...SECRETS.map((token) => ({ note: breakChecksum(token) })),
      // Cắt cụt / dính thêm ký tự base58 thành token dài hơn.
      ...SECRETS.map((token) => ({ note: token.slice(0, -1) })),
      ...SECRETS.map((token) => ({ note: `${token}1` })),
      // Vật liệu placeholder toàn 0 (vẫn đúng hình/checksum).
      { note: encodeWithTextPrefix('B8sk', 4, Buffer.alloc(65), 99) },
      { note: encodeWithTextPrefix('B8sk', 4, Buffer.alloc(65), 100) },
      { note: encodeWithTextPrefix('B8esk', 5, Buffer.alloc(89), 133) },
      { note: encodeWithTextPrefix('B8esk', 5, Buffer.alloc(89), 134) },
      // Nhắc tên định dạng, metadata, văn xuôi.
      { note: 'hướng dẫn sao lưu khóa B8sk và B8esk an toàn' },
      { note: 'khóa BLS48-581 bắt đầu bằng B8sk, địa chỉ bắt đầu bằng tz7' },
      {
        bls48Enabled: true,
        b8skLength: 100,
        b8eskLength: 134,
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
    const hidden = hide({ note: SL_SK, px: 0 }, ['px']);
    expect(JSON.stringify(stripPayload({ meta: hidden }))).not.toContain(SL_SK_FRAG);
    expect(hasNonNullSecretField({ meta: { note: SL_ESK } })).toBe(true);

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
        meta: { note: SL_SK },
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
        rows: rows.map((r, i) => (i === 99 ? { ...r, note: SL_ESK } : r)),
      }),
    ).toThrow();

    const grid = normalizeGrid(
      {
        rows: [{ Id: 'l1', Description: `thẻ: ${SL_SK} dán nhầm vào nhật ký` }],
        total: 1,
        page: 1,
        records: 1,
      },
      normalizeSysLog,
    );
    expect(grid.rows[0]?.description).not.toContain(SL_SK_FRAG);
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
          rows: [{ Id: 'r1', Name: 'Vai trò', meta: { note: SL_ESK } }],
          total: 1,
          page: 1,
          records: 1,
        },
        normalizeRole,
      ),
    ).toThrow('không đúng định dạng');
  }, 60_000);
});
