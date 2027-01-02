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
 * mrqc vòng 73 S4 — đóng residual Tezos vòng 71-72: khóa chi
 * tiêu Sapling mã hóa _sask (cùng tiền tố byte 11 237 20 92
 * như sask nhưng vật liệu mã hóa 193 byte nên token 274 ký tự
 * bắt đầu MMXj, không bắt đầu sask), khóa ML-DSA-44 mdsk
 * (tiền tố 9 57 116 57 + vật liệu 3872 byte, token 5298 ký
 * tự) và dạng mã hóa mdesk (tiền tố 5 49 133 39 172 + vật
 * liệu 3896 byte, token 5332 ký tự), scalar secp256k1 mã hóa
 * seesk (tiền tố 1 131 36 86 248 + vật liệu 60 byte, token 93
 * ký tự) cùng scalar trần tương ứng SSp (tiền tố 38 248 136
 * + scalar 32 byte, token 53 ký tự) — tất cả base58check
 * bảng chữ Bitcoin, nằm dưới khóa lành tính/giữa văn xuôi
 * từng lọt nguyên vẹn. Nay fail-closed mọi cửa (guard/strip/
 * schema, JSON trùng khóa/base64/một-nháy, YAML/query/XML/văn
 * xuôi, tách field note1..noteN, Map/prototype/function,
 * Proxy giấu note) theo đúng đặc tả: tiền tố byte từng dạng +
 * đúng độ dài payload + checksum SHA-256 kép + vật liệu không
 * placeholder. Khóa công khai mdpk, địa chỉ tz5/zet1, chữ ký
 * mdsig, phần tử GSp cùng bảng chữ, sai checksum, sai tiền tố
 * byte dù checksum khớp và vẫn giữ hình chữ, cắt cụt/dính ký
 * tự, vật liệu toàn 0/một byte lặp, nhắc tên định dạng,
 * metadata, CCCD/GUID, GetAppToken Token JWT +
 * MustChangePassword, lưới người dùng limit=100, nhật ký lành
 * tính và []/0/null/false giữ nguyên. Fixture sinh tại chỗ từ
 * vật liệu tổng hợp băm nhãn ghép mảnh, không commit khóa
 * dạng thật. Residual: SLsk/SLesk SLH-DSA (tz6), passphrase
 * tự do.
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
      .update(['mrqc', 'r73', 's4', 'tezos', label, String(counter)].join('-'))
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
  ['sapling-esk', [11, 237, 20, 92], 193, 'MMXj', 274],
  ['mldsa-sk', [9, 57, 116, 57], 3872, 'mdsk', 5298],
  ['mldsa-esk', [5, 49, 133, 39, 172], 3896, 'mdesk', 5332],
  ['secp-esk-scalar', [1, 131, 36, 86, 248], 60, 'seesk', 93],
  ['secp-scalar', [38, 248, 136], 32, 'SSp', 53],
] as const;

const SECRETS = SECRET_FORMS.map(([name, prefix, length]) =>
  b58CheckEncode(prefix, synthMaterial(name, length)),
);
const [SAP_ESK, MD_SK, MD_ESK, SE_ESK, S_SCALAR] = SECRETS;
const SAP_ESK_FRAG = SAP_ESK.slice(101, 109);
const MD_SK_FRAG = MD_SK.slice(2001, 2009);
const MD_ESK_FRAG = MD_ESK.slice(2001, 2009);
const SE_ESK_FRAG = SE_ESK.slice(41, 49);

// Vật liệu công khai cùng bảng chữ: khóa công khai ML-DSA-44,
// địa chỉ tz5, chữ ký ML-DSA-44, địa chỉ Sapling zet1 và phần
// tử secp256k1 GSp.
const PUBLIC_FORMS = [
  ['md-pk', [13, 7, 237, 67], 1312, 'mdpk', 1802],
  ['tz5', [6, 161, 169], 20, 'tz5', 36],
  ['md-sig', [1, 156, 45, 210, 3], 2420, 'mdsig', 3316],
  ['zet1', [18, 71, 40, 223], 43, 'zet1', 69],
  ['gsp', [5, 92, 0], 33, 'GSp', 54],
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

describe('mrqc r73 s4 — _sask/mdsk/mdesk/seesk Tezos trần', () => {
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
  }, 60_000);

  it('mọi dạng khóa bí mật trần bị chặn mọi vị trí', () => {
    const mdChunks: Record<string, string> = {};
    for (let i = 0; i < 6; i += 1) {
      mdChunks[`note${i + 1}`] = MD_SK.slice(i * 883, (i + 1) * 883);
    }
    const cases: Array<[unknown, string]> = [
      ...SECRETS.map(
        (token): [unknown, string] => [
          { note: token },
          token.slice(13, 21),
        ],
      ),
      [{ note: `dán nhầm ${SE_ESK} vào nhật ký` }, SE_ESK_FRAG],
      [{ note: `trước ${SAP_ESK} sau` }, SAP_ESK_FRAG],
      [{ meta: { item: { value: SAP_ESK } } }, SAP_ESK.slice(13, 21)],
      // Dạng xuất octez kèm nhãn encrypted:/unencrypted:.
      [{ note: `encrypted:${MD_ESK}` }, MD_ESK_FRAG],
      [{ note: `unencrypted:${MD_SK}` }, MD_SK_FRAG],
      [{ note: `encrypted:${SAP_ESK}` }, SAP_ESK_FRAG],
      [{ data: new Map<string, unknown>([['note', SE_ESK]]) }, SE_ESK_FRAG],
      [Object.assign(Object.create({ note: SAP_ESK }), { px: 0 }), SAP_ESK_FRAG],
      // Tách field hai nửa / nhiều mảnh.
      [
        { note1: SE_ESK.slice(0, 46), note2: SE_ESK.slice(46) },
        SE_ESK_FRAG,
      ],
      [
        { note1: SAP_ESK.slice(0, 137), note2: SAP_ESK.slice(137) },
        SAP_ESK_FRAG,
      ],
      [mdChunks, MD_SK_FRAG],
    ];
    for (const [payload, fragment] of cases) {
      expectBlocked(payload, fragment);
    }
    const fn = Object.assign(() => null, { note: SE_ESK });
    expect(hasNonNullSecretField({ meta: fn })).toBe(true);
    expect(JSON.stringify(stripPayload({ meta: fn }))).not.toContain(
      SE_ESK_FRAG,
    );

    // Strip thay đúng token, giữ văn + []/0/null/false.
    expect(
      stripPayload({
        note: `trước ${SE_ESK} sau limit=100`,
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
        data: { note: SAP_ESK },
      }).success,
    ).toBe(false);
    expect(
      QcItemSchema.safeParse({
        Id: 1,
        Name: 'A',
        data: { note: MD_SK },
      }).success,
    ).toBe(false);
  }, 60_000);

  it('bọc JSON trùng khóa/base64/một-nháy/YAML/query/XML bị chặn', () => {
    const cases: Array<[unknown, string]> = [
      [{ data: JSON.stringify({ note: SE_ESK }) }, SE_ESK_FRAG],
      [
        {
          data: `{"note":${JSON.stringify(SE_ESK)},"note":"lành tính"}`,
        },
        SE_ESK_FRAG,
      ],
      [{ data: `{'note':'${SAP_ESK}','note':'lành tính'}` }, SAP_ESK_FRAG],
      [
        {
          data: `{"note":${JSON.stringify(SAP_ESK)},"note":"lành tính"}`,
        },
        SAP_ESK_FRAG,
      ],
      [
        {
          data: `{"note":${JSON.stringify(MD_SK)},"note":"lành tính"}`,
        },
        MD_SK_FRAG,
      ],
      [{ data: b64(SE_ESK) }, SE_ESK_FRAG],
      [{ data: b64(JSON.stringify({ note: SAP_ESK })) }, SAP_ESK_FRAG],
      [{ data: b64(SAP_ESK) }, SAP_ESK_FRAG],
      [{ data: b64(MD_ESK) }, MD_ESK_FRAG],
      [{ data: `note: |\n  ${SE_ESK}\npx: 0\n` }, SE_ESK_FRAG],
      [{ data: `note=${encodeURIComponent(SAP_ESK)}&px=0` }, SAP_ESK_FRAG],
      [{ data: `<note>${SE_ESK}</note>` }, SE_ESK_FRAG],
      [{ data: `<note>${SAP_ESK}</note>` }, SAP_ESK_FRAG],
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
    // token vẫn giữ hình chữ đúng độ dài: cổng tiền tố byte,
    // không phải hình chữ.
    const wrongPrefixSap = b58CheckEncode(
      [11, 237, 20, 97],
      synthMaterial('wrong-prefix-sap-esk', 193),
    );
    expect(wrongPrefixSap).toHaveLength(274);
    expect(wrongPrefixSap.startsWith('MMXj')).toBe(true);
    expect(b58CheckDecode(wrongPrefixSap)).not.toBeNull();
    const wrongPrefixMd = b58CheckEncode(
      [9, 57, 116, 62],
      synthMaterial('wrong-prefix-md-sk', 3872),
    );
    expect(wrongPrefixMd).toHaveLength(5298);
    expect(wrongPrefixMd.startsWith('mdsk')).toBe(true);
    expect(b58CheckDecode(wrongPrefixMd)).not.toBeNull();
    const wrongPrefixMdEsk = b58CheckEncode(
      [5, 49, 133, 39, 177],
      synthMaterial('wrong-prefix-md-esk', 3896),
    );
    expect(wrongPrefixMdEsk).toHaveLength(5332);
    expect(wrongPrefixMdEsk.startsWith('mdesk')).toBe(true);
    expect(b58CheckDecode(wrongPrefixMdEsk)).not.toBeNull();
    const wrongPrefixSe = b58CheckEncode(
      [1, 131, 36, 86, 253],
      synthMaterial('wrong-prefix-se-esk', 60),
    );
    expect(wrongPrefixSe).toHaveLength(93);
    expect(wrongPrefixSe.startsWith('seesk')).toBe(true);
    expect(b58CheckDecode(wrongPrefixSe)).not.toBeNull();

    const benignCases: unknown[] = [
      // Vật liệu công khai cùng bảng chữ.
      ...PUBLICS.map((token) => ({ note: token })),
      { note: `địa chỉ ${PUBLICS[1]} công khai` },
      // Sai checksum / sai tiền tố byte dù checksum khớp.
      { note: breakChecksum(SAP_ESK) },
      { note: breakChecksum(SE_ESK) },
      { note: breakChecksum(S_SCALAR) },
      { note: wrongPrefixSap },
      { note: wrongPrefixMd },
      { note: wrongPrefixMdEsk },
      { note: wrongPrefixSe },
      // Cắt cụt / dính thêm ký tự base58 thành token dài hơn.
      { note: SAP_ESK.slice(0, 273) },
      { note: `${SAP_ESK}1` },
      { note: SE_ESK.slice(0, 92) },
      { note: `${SE_ESK}1` },
      { note: MD_SK.slice(0, 5297) },
      { note: `${MD_SK}1` },
      // Vật liệu placeholder toàn 0 / một byte lặp.
      { note: b58CheckEncode([11, 237, 20, 92], Buffer.alloc(193)) },
      { note: b58CheckEncode([1, 131, 36, 86, 248], Buffer.alloc(60)) },
      // Nhắc tên định dạng, metadata, văn xuôi.
      { note: 'hướng dẫn sao lưu khóa mdsk, mdesk và seesk an toàn' },
      { note: 'khóa ML-DSA-44 bắt đầu bằng mdsk, địa chỉ bắt đầu bằng tz5' },
      {
        tezosEnabled: true,
        mdskLength: 5298,
        seeskLength: 93,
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
    const hidden = hide({ note: SE_ESK, px: 0 }, ['px']);
    expect(JSON.stringify(stripPayload({ meta: hidden }))).not.toContain(
      SE_ESK_FRAG,
    );
    expect(hasNonNullSecretField({ meta: { note: SAP_ESK } })).toBe(true);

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
        meta: { note: SE_ESK },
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
        rows: rows.map((r, i) => (i === 99 ? { ...r, note: SAP_ESK } : r)),
      }),
    ).toThrow();

    const grid = normalizeGrid(
      {
        rows: [
          {
            Id: 'l1',
            Description: `thẻ: ${SE_ESK} dán nhầm vào nhật ký`,
          },
        ],
        total: 1,
        page: 1,
        records: 1,
      },
      normalizeSysLog,
    );
    expect(grid.rows[0]?.description).not.toContain(SE_ESK_FRAG);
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
              meta: { note: SAP_ESK },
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
