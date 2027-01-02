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
 * mrqc vòng 72 S4 — phần còn lại của họ khóa bí mật Tezos
 * trần (residual vòng 71): khóa BLS12-381 mã hóa BLesk 88 ký
 * tự (tiền tố byte 2 5 30 53 25 + payload mã hóa 56 byte) và
 * khóa chi tiêu Sapling sask 241 ký tự (tiền tố byte
 * 11 237 20 92 + vật liệu 169 byte) — cả hai base58check bảng
 * chữ Bitcoin, nằm dưới khóa lành tính/giữa văn xuôi từng lọt
 * nguyên vẹn; lộ BLesk là mở được khóa BLS tz4 khi biết
 * passphrase, lộ sask là chi tiêu được token trong pool
 * Sapling. Nay fail-closed mọi cửa (guard/strip/schema, JSON
 * trùng khóa/base64/một-nháy, YAML/query/XML/văn xuôi, tách
 * field note1/note2, Map/prototype/function, Proxy giấu note)
 * theo đúng đặc tả: tiền tố byte từng dạng + đúng độ dài
 * payload + checksum SHA-256 kép + vật liệu không placeholder.
 * Địa chỉ Sapling zet1, địa chỉ tz4, khóa công khai BLpk, chữ
 * ký BLsig cùng bảng chữ, sai checksum, sai tiền tố byte dù
 * checksum khớp và vẫn bắt đầu BLesk/sask, cắt cụt/dính ký tự,
 * vật liệu toàn 0/một byte lặp, nhắc tên định dạng, metadata,
 * CCCD/GUID, GetAppToken Token JWT + MustChangePassword, lưới
 * người dùng limit=100, nhật ký lành tính và []/0/null/false
 * giữ nguyên. Fixture sinh tại chỗ từ vật liệu tổng hợp băm
 * nhãn ghép mảnh, không commit khóa dạng thật. Residual:
 * _sask (Sapling mã hóa, chưa xác minh tiền tố byte/độ dài),
 * mdsk/mdesk ML-DSA-44 (tz5), seesk (scalar secp256k1 mã hóa),
 * passphrase tự do.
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
      .update(['mrqc', 'r72', 's4', 'tezos', label, String(counter)].join('-'))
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
  ['bl-esk', [2, 5, 30, 53, 25], 56, 'BLesk', 88],
  ['sapling-sk', [11, 237, 20, 92], 169, 'sask', 241],
] as const;

const SECRETS = SECRET_FORMS.map(([name, prefix, length]) =>
  b58CheckEncode(prefix, synthMaterial(name, length)),
);
const [BL_ESK, SASK] = SECRETS;
const BL_ESK_FRAG = BL_ESK.slice(17, 25);
const SASK_FRAG = SASK.slice(101, 109);

// Vật liệu công khai cùng bảng chữ: địa chỉ Sapling zet1, địa
// chỉ tz4, khóa công khai BLS và chữ ký BLS.
const PUBLIC_FORMS = [
  ['zet1', [18, 71, 40, 223], 43, 'zet1', 69],
  ['tz4', [6, 161, 166], 20, 'tz4', 36],
  ['bl-pk', [6, 149, 135, 204], 48, 'BLpk', 76],
  ['bl-sig', [40, 171, 64, 207], 96, 'BLsig', 142],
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

describe('mrqc r72 s4 — BLesk/sask Tezos trần', () => {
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
      [{ note: `dán nhầm ${BL_ESK} vào nhật ký` }, BL_ESK_FRAG],
      [{ note: `trước ${SASK} sau` }, SASK_FRAG],
      [{ meta: { item: { value: SASK } } }, SASK.slice(13, 21)],
      // Dạng xuất octez kèm nhãn encrypted:/unencrypted:.
      [{ note: `encrypted:${BL_ESK}` }, BL_ESK_FRAG],
      [{ note: `unencrypted:${SASK}` }, SASK_FRAG],
      [{ data: new Map<string, unknown>([['note', BL_ESK]]) }, BL_ESK_FRAG],
      [Object.assign(Object.create({ note: SASK }), { px: 0 }), SASK_FRAG],
      // Tách field hai nửa.
      [
        { note1: BL_ESK.slice(0, 44), note2: BL_ESK.slice(44) },
        BL_ESK_FRAG,
      ],
      [
        { note1: SASK.slice(0, 120), note2: SASK.slice(120) },
        SASK_FRAG,
      ],
    ];
    for (const [payload, fragment] of cases) {
      expectBlocked(payload, fragment);
    }
    const fn = Object.assign(() => null, { note: SASK });
    expect(hasNonNullSecretField({ meta: fn })).toBe(true);
    expect(JSON.stringify(stripPayload({ meta: fn }))).not.toContain(
      SASK_FRAG,
    );

    // Strip thay đúng token, giữ văn + []/0/null/false.
    expect(
      stripPayload({
        note: `trước ${BL_ESK} sau limit=100`,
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
        data: { note: SASK },
      }).success,
    ).toBe(false);
    expect(
      QcItemSchema.safeParse({
        Id: 1,
        Name: 'A',
        data: { note: BL_ESK },
      }).success,
    ).toBe(false);
  }, 60_000);

  it('bọc JSON trùng khóa/base64/một-nháy/YAML/query/XML bị chặn', () => {
    const cases: Array<[unknown, string]> = [
      [{ data: JSON.stringify({ note: BL_ESK }) }, BL_ESK_FRAG],
      [
        {
          data: `{"note":${JSON.stringify(BL_ESK)},"note":"lành tính"}`,
        },
        BL_ESK_FRAG,
      ],
      [{ data: `{'note':'${SASK}','note':'lành tính'}` }, SASK_FRAG],
      [
        {
          data: `{"note":${JSON.stringify(SASK)},"note":"lành tính"}`,
        },
        SASK_FRAG,
      ],
      [{ data: b64(BL_ESK) }, BL_ESK_FRAG],
      [{ data: b64(JSON.stringify({ note: SASK })) }, SASK_FRAG],
      [{ data: b64(SASK) }, SASK_FRAG],
      [{ data: `note: |\n  ${BL_ESK}\npx: 0\n` }, BL_ESK_FRAG],
      [{ data: `note=${encodeURIComponent(SASK)}&px=0` }, SASK_FRAG],
      [{ data: `<note>${BL_ESK}</note>` }, BL_ESK_FRAG],
      [{ data: `<note>${SASK}</note>` }, SASK_FRAG],
    ];
    for (const [payload, fragment] of cases) {
      expectBlocked(payload, fragment);
    }
  }, 60_000);

  it('vật liệu công khai/sai checksum/sai tiền tố/placeholder không chặn oan', () => {
    const guid = ['3fa85f64', '5717', '4562', 'b3fc', '2c963f66', 'afa6'].join(
      '-',
    );
    // Sai tiền tố byte (byte cuối đổi) nhưng checksum khớp và
    // token vẫn bắt đầu BLesk/sask đúng độ dài: cổng tiền tố
    // byte, không phải hình chữ.
    const wrongPrefixBl = b58CheckEncode(
      [2, 5, 30, 53, 30],
      synthMaterial('wrong-prefix-bl', 56),
    );
    expect(wrongPrefixBl).toHaveLength(88);
    expect(wrongPrefixBl.startsWith('BLesk')).toBe(true);
    expect(b58CheckDecode(wrongPrefixBl)).not.toBeNull();
    const wrongPrefixSask = b58CheckEncode(
      [11, 237, 20, 97],
      synthMaterial('wrong-prefix-sask', 169),
    );
    expect(wrongPrefixSask).toHaveLength(241);
    expect(wrongPrefixSask.startsWith('sask')).toBe(true);
    expect(b58CheckDecode(wrongPrefixSask)).not.toBeNull();

    const benignCases: unknown[] = [
      // Vật liệu công khai cùng bảng chữ.
      ...PUBLICS.map((token) => ({ note: token })),
      { note: `địa chỉ ${PUBLICS[0]} công khai` },
      // Sai checksum / sai tiền tố byte dù checksum khớp.
      { note: breakChecksum(BL_ESK) },
      { note: breakChecksum(SASK) },
      { note: wrongPrefixBl },
      { note: wrongPrefixSask },
      // Cắt cụt / dính thêm ký tự base58 thành token dài hơn.
      { note: BL_ESK.slice(0, 87) },
      { note: `${BL_ESK}1` },
      { note: SASK.slice(0, 240) },
      { note: `${SASK}1` },
      // Vật liệu placeholder toàn 0 / một byte lặp.
      { note: b58CheckEncode([2, 5, 30, 53, 25], Buffer.alloc(56)) },
      { note: b58CheckEncode([11, 237, 20, 92], Buffer.alloc(169)) },
      { note: b58CheckEncode([11, 237, 20, 92], Buffer.alloc(169, 0x2a)) },
      // Nhắc tên định dạng, metadata, văn xuôi.
      { note: 'hướng dẫn sao lưu khóa BLesk và sask an toàn' },
      { note: 'khóa Sapling bắt đầu bằng sask, địa chỉ bắt đầu bằng zet1' },
      {
        tezosEnabled: true,
        bleskLength: 88,
        saskLength: 241,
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
    const hidden = hide({ note: BL_ESK, px: 0 }, ['px']);
    expect(JSON.stringify(stripPayload({ meta: hidden }))).not.toContain(
      BL_ESK_FRAG,
    );
    expect(hasNonNullSecretField({ meta: { note: SASK } })).toBe(true);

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
        meta: { note: BL_ESK },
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
        rows: rows.map((r, i) => (i === 99 ? { ...r, note: SASK } : r)),
      }),
    ).toThrow();

    const grid = normalizeGrid(
      {
        rows: [
          {
            Id: 'l1',
            Description: `thẻ: ${BL_ESK} dán nhầm vào nhật ký`,
          },
        ],
        total: 1,
        page: 1,
        records: 1,
      },
      normalizeSysLog,
    );
    expect(grid.rows[0]?.description).not.toContain(BL_ESK_FRAG);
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
              meta: { note: SASK },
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
