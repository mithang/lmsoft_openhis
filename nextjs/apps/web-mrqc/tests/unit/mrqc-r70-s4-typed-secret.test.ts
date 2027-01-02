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
 * mrqc vòng 70 S4 — seed XRPL trần (họ chưa đóng: mnemonic
 * Electrum/Monero legacy đã đóng vòng 64/66, WIF/BIP32 vòng
 * 42 chỉ nhận bảng base58 Bitcoin): family seed secp256k1
 * (tiền tố 0x21 + entropy 16 byte, 29 ký tự bắt đầu s), seed
 * Ed25519 (tiền tố 01 e1 4b + entropy 16 byte, 31 ký tự bắt
 * đầu sEd) mã hóa base58check theo bảng chữ XRP Ledger riêng
 * (thứ tự khác Bitcoin nên scanner vòng 42 không giải được),
 * và secret numbers XLS-12 (8 khối 6 số, 5 số đầu là giá trị
 * 16-bit, số cuối checksum (X*(2i+1)) mod 9 theo vị trí khối
 * i từ 0) — cả ba đều là vật liệu chi tiêu trực tiếp của tài
 * khoản XRPL nhưng nằm dưới khóa lành tính/giữa văn xuôi từng
 * lọt nguyên vẹn. Nay fail-closed mọi cửa (guard/strip/
 * schema, JSON trùng khóa/base64/một-nháy, YAML/query/XML/văn
 * xuôi, mảng khối secret numbers, tách field note1/note2 cho
 * dạng base58, Map/prototype/function, Proxy giấu note) theo
 * đúng đặc tả: bảng chữ XRP + checksum SHA-256 kép + tiền tố
 * phiên bản + entropy không placeholder, secret numbers đúng
 * checksum từng khối và không phải khối lặp/toàn 0. Địa chỉ
 * tài khoản r.../khóa công khai a.../node n... cùng bảng chữ,
 * sai checksum, sai tiền tố phiên bản dù checksum khớp, thân
 * cắt cụt/dính ký tự, entropy toàn 0/một byte lặp, secret
 * numbers sai checksum/thiếu khối/khối vượt 65535/khối lặp,
 * nhắc tên XRPL/family seed, metadata, CCCD/GUID,
 * GetAppToken Token JWT + MustChangePassword, lưới người
 * dùng limit=100, nhật ký lành tính và []/0/null/false giữ
 * nguyên. Fixture sinh tại chỗ từ entropy tổng hợp băm nhãn
 * ghép mảnh, không commit seed dạng thật. Residual: secret
 * numbers XLS-25 (khối thông tin + nhân 13, còn là đề xuất),
 * tách field từng khối secret numbers (block1..block8),
 * seed hex 16 byte trần (mơ hồ), passphrase XRPL tự do.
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

// Bảng chữ base58 XRP Ledger (thứ tự riêng, khác Bitcoin).
const XRP_ALPHABET = [
  'rpshnaf39wBUDNEGHJKLM4PQRST7VWXYZ2',
  'bcdeCg65jkm8oFqi1tuvAxyz',
].join('');

/** Entropy tổng hợp xác định từ nhãn ghép mảnh (không phải seed thật). */
function synthEntropy(label: string, length: number): Buffer {
  const chunks: Buffer[] = [];
  let total = 0;
  for (let counter = 0; total < length; counter += 1) {
    const chunk = createHash('sha256')
      .update(['mrqc', 'r70', 's4', 'xrpl', label, String(counter)].join('-'))
      .digest();
    chunks.push(chunk);
    total += chunk.length;
  }
  return Buffer.concat(chunks).subarray(0, length);
}

/** Mã hóa base58check theo bảng chữ XRP (checksum SHA-256 kép). */
function xrpEncode(prefix: readonly number[], entropy: Buffer): string {
  const payload = Buffer.concat([Buffer.from(prefix), entropy]);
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
    XRP_ALPHABET[0].repeat(zeros) +
    digits
      .reverse()
      .map((digit) => XRP_ALPHABET[digit])
      .join('')
  );
}

/** Token cùng hình nhưng sai checksum (đổi ký tự cuối, kiểm lại). */
function breakChecksum(token: string): string {
  for (const ch of XRP_ALPHABET) {
    if (ch === token[token.length - 1]) continue;
    const candidate = token.slice(0, -1) + ch;
    if (!xrpSeedValid(candidate)) return candidate;
  }
  throw new Error('không phá được checksum fixture');
}

/** Giải base58check XRP độc lập để kiểm fixture đúng đặc tả. */
function xrpDecode(token: string): Buffer | null {
  let zeros = 0;
  while (zeros < token.length && token[zeros] === XRP_ALPHABET[0]) {
    zeros += 1;
  }
  const bytes: number[] = [];
  for (let i = zeros; i < token.length; i += 1) {
    let carry = XRP_ALPHABET.indexOf(token[i]);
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

function xrpSeedValid(token: string): boolean {
  const payload = xrpDecode(token);
  if (payload === null) return false;
  if (payload.length === 17 && payload[0] === 0x21) return true;
  return (
    payload.length === 19 &&
    payload[0] === 0x01 &&
    payload[1] === 0xe1 &&
    payload[2] === 0x4b
  );
}

const SECP_SEED = xrpEncode([0x21], synthEntropy('secp256k1', 16));
const ED_SEED = xrpEncode([0x01, 0xe1, 0x4b], synthEntropy('ed25519', 16));
const SECP_FRAG = SECP_SEED.slice(9, 17);
const ED_FRAG = ED_SEED.slice(11, 19);

// Vật liệu công khai cùng bảng chữ: địa chỉ r... (0x00 + 20
// byte), khóa công khai a... (0x23 + 33 byte), node n...
// (0x1c + 33 byte).
const ACCOUNT_ADDRESS = xrpEncode([0x00], synthEntropy('address', 20));
const ACCOUNT_PUBLIC_KEY = xrpEncode([0x23], synthEntropy('pubkey', 33));
const NODE_PUBLIC_KEY = xrpEncode([0x1c], synthEntropy('node', 33));

// Tiền tố phiên bản sai (0x22) nhưng checksum khớp và vẫn bắt
// đầu s/29 ký tự để chứng minh cổng tiền tố, không phải hình.
function wrongVersionSeed(): string {
  for (let counter = 0; counter < 256; counter += 1) {
    const token = xrpEncode(
      [0x22],
      synthEntropy(`wrong-version-${counter}`, 16),
    );
    if (token.length === 29 && token.startsWith('s')) return token;
  }
  throw new Error('không sinh được fixture sai tiền tố');
}

// Secret numbers XLS-12: 8 khối, khối i là X*10 + (X*(2i+1))%9.
const SECRET_VALUES = Array.from({ length: 8 }, (_, i) =>
  synthEntropy('secret-numbers', 16).readUInt16BE(i * 2),
);
const SECRET_BLOCKS = SECRET_VALUES.map((value, i) =>
  String(value * 10 + ((value * (2 * i + 1)) % 9)).padStart(6, '0'),
);
const SECRET_NUMBERS = SECRET_BLOCKS.join('-');
const SECRET_FRAG = SECRET_BLOCKS.slice(2, 4).join('-');

function secretNumbersValid(blocks: readonly string[]): boolean {
  return (
    blocks.length === 8 &&
    blocks.every((block, i) => {
      if (!/^[0-9]{6}$/.test(block)) return false;
      const value = Math.floor(Number(block) / 10);
      return (
        value <= 65535 &&
        Number(block) % 10 === (value * (2 * i + 1)) % 9
      );
    })
  );
}

describe('mrqc r70 s4 — seed XRPL trần', () => {
  it('fixture đúng đặc tả XRPL/XLS-12', () => {
    expect(XRP_ALPHABET).toHaveLength(58);
    expect(new Set(XRP_ALPHABET).size).toBe(58);
    expect(SECP_SEED).toHaveLength(29);
    expect(SECP_SEED.startsWith('s')).toBe(true);
    expect(xrpSeedValid(SECP_SEED)).toBe(true);
    expect(ED_SEED).toHaveLength(31);
    expect(ED_SEED.startsWith(['s', 'Ed'].join(''))).toBe(true);
    expect(xrpSeedValid(ED_SEED)).toBe(true);
    expect(ACCOUNT_ADDRESS.startsWith('r')).toBe(true);
    expect(xrpSeedValid(ACCOUNT_ADDRESS)).toBe(false);
    expect(secretNumbersValid(SECRET_BLOCKS)).toBe(true);
    expect(new Set(SECRET_BLOCKS).size).toBeGreaterThan(2);
  });

  it('family seed/seed Ed25519/secret numbers trần bị chặn mọi vị trí', () => {
    const cases: Array<[unknown, string]> = [
      [{ note: SECP_SEED }, SECP_FRAG],
      [{ note: ED_SEED }, ED_FRAG],
      [{ note: SECRET_NUMBERS }, SECRET_FRAG],
      [{ note: `dán nhầm ${SECP_SEED} vào nhật ký` }, SECP_FRAG],
      [{ note: `trước ${ED_SEED} sau` }, ED_FRAG],
      [{ meta: { item: { value: SECP_SEED } } }, SECP_FRAG],
      [{ note: SECRET_BLOCKS.join(' ') }, SECRET_BLOCKS[3]],
      [{ note: SECRET_BLOCKS.join('') }, SECRET_BLOCKS[3]],
      [{ note: SECRET_BLOCKS.join('\n') }, SECRET_BLOCKS[3]],
      // Mảng khối secret numbers (chuỗi và số nguyên).
      [{ note: [...SECRET_BLOCKS] }, SECRET_BLOCKS[3]],
      [
        { items: ['lành tính', ...SECRET_BLOCKS, 0] },
        SECRET_BLOCKS[7],
      ],
      [{ note: SECRET_BLOCKS.map((block) => Number(block)) }, ''],
      [{ data: new Map<string, unknown>([['note', SECP_SEED]]) }, SECP_FRAG],
      [Object.assign(Object.create({ note: ED_SEED }), { px: 0 }), ED_FRAG],
      // Tách field hai nửa dạng base58.
      [
        {
          note1: SECP_SEED.slice(0, 15),
          note2: SECP_SEED.slice(15),
        },
        SECP_FRAG,
      ],
    ];
    for (const [payload, fragment] of cases) {
      if (fragment === '') {
        expect(hasNonNullSecretField(payload)).toBe(true);
        const out = stripPayload(payload) as { note: unknown[] };
        expect(out.note).toEqual(Array<null>(8).fill(null));
        continue;
      }
      expectBlocked(payload, fragment);
    }
    const fn = Object.assign(() => null, { note: SECP_SEED });
    expect(hasNonNullSecretField({ meta: fn })).toBe(true);
    expect(JSON.stringify(stripPayload({ meta: fn }))).not.toContain(
      SECP_FRAG,
    );

    // Strip thay đúng token, giữ văn + []/0/null/false.
    expect(
      stripPayload({
        note: `trước ${SECP_SEED} sau limit=100`,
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
    // Mảng khối: phần tử thuộc cụm null hóa, anh em giữ nguyên.
    const strippedArray = stripPayload({
      note: [...SECRET_BLOCKS, 0],
      px: 0,
      label: 'lành tính',
    }) as { note: unknown[]; px: number; label: string };
    expect(strippedArray.note).toEqual([...Array<null>(8).fill(null), 0]);
    expect(strippedArray.px).toBe(0);
    expect(strippedArray.label).toBe('lành tính');
    expect(
      QcItemSchema.safeParse({
        Id: 1,
        Name: 'A',
        data: { note: ED_SEED },
      }).success,
    ).toBe(false);
    expect(
      QcItemSchema.safeParse({
        Id: 1,
        Name: 'A',
        data: { note: SECRET_NUMBERS },
      }).success,
    ).toBe(false);
  }, 60_000);

  it('bọc JSON trùng khóa/base64/một-nháy/YAML/query/XML bị chặn', () => {
    const cases: Array<[unknown, string]> = [
      [{ data: JSON.stringify({ note: SECP_SEED }) }, SECP_FRAG],
      [
        {
          data: `{"note":${JSON.stringify(SECP_SEED)},"note":"lành tính"}`,
        },
        SECP_FRAG,
      ],
      [{ data: `{'note':'${ED_SEED}','note':'lành tính'}` }, ED_FRAG],
      [
        {
          data: `{"note":${JSON.stringify(SECRET_NUMBERS)},"note":"lành tính"}`,
        },
        SECRET_FRAG,
      ],
      [{ data: b64(SECP_SEED) }, SECP_FRAG],
      [{ data: b64(JSON.stringify({ note: ED_SEED })) }, ED_FRAG],
      [{ data: b64(SECRET_NUMBERS) }, SECRET_FRAG],
      [
        {
          data: `note: |\n  ${SECP_SEED}\npx: 0\n`,
        },
        SECP_FRAG,
      ],
      [{ data: `note=${encodeURIComponent(ED_SEED)}&px=0` }, ED_FRAG],
      [{ data: `<note>${SECP_SEED}</note>` }, SECP_FRAG],
      [{ data: `<note>${SECRET_NUMBERS}</note>` }, SECRET_FRAG],
    ];
    for (const [payload, fragment] of cases) {
      expectBlocked(payload, fragment);
    }
  }, 60_000);

  it('vật liệu công khai/sai checksum/sai tiền tố/placeholder không chặn oan', () => {
    const guid = ['3fa85f64', '5717', '4562', 'b3fc', '2c963f66', 'afa6'].join(
      '-',
    );
    const brokenBlocks = [...SECRET_BLOCKS];
    brokenBlocks[3] =
      brokenBlocks[3].slice(0, 5) +
      String((Number(brokenBlocks[3][5]) + 1) % 10);
    expect(secretNumbersValid(brokenBlocks)).toBe(false);
    // Bản sai checksum không được tình cờ là BitLocker hợp lệ.
    expect(
      brokenBlocks.some((block) => Number(block) % 11 !== 0),
    ).toBe(true);
    const overBlocks = [...SECRET_BLOCKS];
    overBlocks[0] = '655360';
    expect(secretNumbersValid(overBlocks)).toBe(false);

    const benignCases: unknown[] = [
      // Vật liệu công khai cùng bảng chữ XRP.
      { note: ACCOUNT_ADDRESS },
      { note: ACCOUNT_PUBLIC_KEY },
      { note: NODE_PUBLIC_KEY },
      { note: `địa chỉ ${ACCOUNT_ADDRESS} công khai` },
      // Sai checksum / sai tiền tố phiên bản dù checksum khớp.
      { note: breakChecksum(SECP_SEED) },
      { note: breakChecksum(ED_SEED) },
      { note: wrongVersionSeed() },
      // Cắt cụt / dính thêm ký tự base58 thành token dài hơn.
      { note: SECP_SEED.slice(0, 28) },
      { note: `${SECP_SEED}r` },
      { note: ED_SEED.slice(0, 30) },
      // Entropy placeholder toàn 0 / một byte lặp.
      { note: xrpEncode([0x21], Buffer.alloc(16)) },
      { note: xrpEncode([0x21], Buffer.alloc(16, 0x2a)) },
      { note: xrpEncode([0x01, 0xe1, 0x4b], Buffer.alloc(16)) },
      // Secret numbers sai checksum/thiếu khối/vượt bound/lặp.
      { note: brokenBlocks.join('-') },
      { note: SECRET_BLOCKS.slice(0, 7).join('-') },
      { note: overBlocks.join('-') },
      { note: Array<string>(8).fill('000000').join('-') },
      { note: Array<string>(8).fill('000090').join('-') },
      { note: [...SECRET_BLOCKS.slice(0, 7)] },
      // Nhắc tên định dạng, metadata, văn xuôi.
      { note: 'hướng dẫn sao lưu family seed và secret numbers an toàn' },
      { note: 'seed XRPL bắt đầu bằng chữ s, địa chỉ bắt đầu bằng r' },
      {
        xrplEnabled: true,
        familySeedLength: 29,
        numbersBlockCount: 8,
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
    const hidden = hide({ note: SECP_SEED, px: 0 }, ['px']);
    expect(JSON.stringify(stripPayload({ meta: hidden }))).not.toContain(
      SECP_FRAG,
    );
    expect(hasNonNullSecretField({ meta: { note: SECP_SEED } })).toBe(true);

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
        meta: { note: SECP_SEED },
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
        rows: rows.map((r, i) => (i === 99 ? { ...r, note: SECP_SEED } : r)),
      }),
    ).toThrow();

    const grid = normalizeGrid(
      {
        rows: [
          {
            Id: 'l1',
            Description: `thẻ: ${SECRET_NUMBERS} dán nhầm vào nhật ký`,
          },
        ],
        total: 1,
        page: 1,
        records: 1,
      },
      normalizeSysLog,
    );
    expect(grid.rows[0]?.description).not.toContain(SECRET_FRAG);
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
              meta: { note: ED_SEED },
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
