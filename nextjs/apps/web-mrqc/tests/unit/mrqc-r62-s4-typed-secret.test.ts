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
 * mrqc vòng 62 S4 — seed/khóa riêng hex trần có ngữ cảnh khóa
 * (residual vòng 60/61: hex 64 trần mơ hồ hash nên giữ nguyên,
 * nhưng khi ngữ cảnh khai rõ là seed/khóa riêng thì là vật
 * liệu bí mật nguyên vẹn): tên field seed/walletSeed/
 * masterSeed/signingSeed/seedHex/entropy/privkey/xpriv/hạt
 * giống chứa hex 32/64/128 ký tự, hoặc field anh em khai
 * curve/algorithm/type/format khóa riêng (secp256k1/ed25519/
 * private-key...) kèm hex 64/128 dưới khóa generic, từng qua
 * guard/strip/schema nguyên vẹn. Nay fail-closed mọi cửa
 * (guard/strip/schema, JSON trùng khóa/base64/một-nháy,
 * YAML/query/XML/văn xuôi, mảng byte, Map/prototype/function,
 * Proxy giấu seed/ngữ cảnh). Hex 64 trần không ngữ cảnh,
 * hash/sha256/checksum/txHash, khóa công khai kèm curve,
 * thuật toán sha256, seed null/rỗng/văn bản/placeholder/toàn
 * 0/lặp, metadata seedLength/seedType, CCCD/GUID, GetAppToken
 * Token JWT + MustChangePassword, lưới người dùng limit=100,
 * nhật ký lành tính và []/0/null/false giữ nguyên. Fixture
 * sinh tại chỗ bằng LCG, không commit secret dạng thật.
 * Residual: hex 64 trần không ngữ cảnh (mơ hồ hash), cột
 * seed trong bảng cột–hàng, SLIP39/Electrum, part/chunk
 * generic không scheme.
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

// Vật liệu tổng hợp xác định bằng LCG, không phải khóa thật.
function synthBytes(seed: number, length: number): number[] {
  let state = (seed * 2654435761) % 2147483648;
  return Array.from({ length }, () => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return Math.floor(state / 65536) % 256;
  });
}

const HEX64 = Buffer.from(synthBytes(62, 32)).toString('hex');
const HEX128 = Buffer.from(synthBytes(63, 64)).toString('hex');
const HEX32 = Buffer.from(synthBytes(64, 16)).toString('hex');
const FRAG = HEX64.slice(8, 24);
const grouped = (hex: string, size: number, sep: string) =>
  (hex.match(new RegExp(`.{${size}}`, 'g')) ?? []).join(sep);

describe('mrqc r62 s4 — seed/khóa riêng hex có ngữ cảnh khóa', () => {
  it('fixture đúng hình: hex 32/64/128, đủ đa dạng ký tự', () => {
    expect(HEX32).toMatch(/^[0-9a-f]{32}$/);
    expect(HEX64).toMatch(/^[0-9a-f]{64}$/);
    expect(HEX128).toMatch(/^[0-9a-f]{128}$/);
    expect(new Set(HEX64).size).toBeGreaterThan(8);
  }, 60_000);

  it('tên field seed/entropy/privkey chứa hex bị chặn mọi dạng', () => {
    const cases: Array<[unknown, string]> = [
      [{ seed: HEX64 }, FRAG],
      [{ walletSeed: HEX64 }, FRAG],
      [{ masterSeed: `0x${HEX64}` }, FRAG],
      [{ signingSeed: HEX64.toUpperCase() }, FRAG.toUpperCase()],
      [{ seedHex: HEX64 }, FRAG],
      [{ hexSeed: grouped(HEX64, 8, ' ') }, HEX64.slice(0, 8)],
      [{ seed: grouped(HEX64, 4, '-') }, HEX64.slice(0, 4)],
      // Seed BIP39 64 byte và entropy 16 byte.
      [{ seed: HEX128 }, HEX128.slice(16, 32)],
      [{ entropy: HEX32 }, HEX32.slice(6, 18)],
      [{ entropy: HEX64 }, FRAG],
      [{ privkey: HEX64 }, FRAG],
      [{ xpriv: HEX64 }, FRAG],
      [{ priv: HEX64 }, FRAG],
      [{ hatGiong: HEX64 }, FRAG],
      [{ 'hạt giống': HEX64 }, FRAG],
      // Mảng byte seed 32 phần tử.
      [{ seed: synthBytes(62, 32) }, String(synthBytes(62, 32)[3])],
      // Cặp gián tiếp và tuple tên seed.
      [{ name: 'seed', value: HEX64 }, FRAG],
      [{ field: 'walletSeed', content: HEX64 }, FRAG],
      [['seed', HEX64], FRAG],
      // Lồng sâu, Map, prototype, function.
      [{ meta: { seed: HEX64, px: 0 } }, FRAG],
      [{ data: new Map<string, unknown>([['seed', HEX64]]) }, FRAG],
      [
        Object.assign(Object.create({ seed: HEX64 }), { px: 0 }),
        FRAG,
      ],
    ];
    for (const [payload, fragment] of cases) expectBlocked(payload, fragment);
    const fn = Object.assign(() => null, { seed: HEX64 });
    expect(hasNonNullSecretField({ meta: fn })).toBe(true);
    expect(JSON.stringify(stripPayload({ meta: fn }))).not.toContain(FRAG);

    // Strip gỡ đúng field seed, giữ anh em lành tính và []/0/null/false.
    expect(
      stripPayload({
        seed: HEX64,
        name: 'Hồ sơ A',
        empty: [],
        nothing: null,
        px: 0,
        flag: false,
      }),
    ).toEqual({
      name: 'Hồ sơ A',
      empty: [],
      nothing: null,
      px: 0,
      flag: false,
    });
    expect(
      QcItemSchema.safeParse({ Id: 1, Name: 'A', seed: HEX64 }).success,
    ).toBe(false);
  }, 60_000);

  it('ngữ cảnh curve/algorithm/type khóa riêng kèm hex generic bị chặn', () => {
    const cases: Array<[unknown, string]> = [
      [{ curve: 'secp256k1', data: HEX64 }, FRAG],
      [{ algorithm: 'ed25519', note: HEX64 }, FRAG],
      [{ type: 'private-key', value: HEX64 }, FRAG],
      [{ format: 'raw-private-key', material: HEX64 }, FRAG],
      [{ keyType: 'x25519', raw: HEX64 }, FRAG],
      [{ scheme: 'ecdsa', bytes: HEX128 }, HEX128.slice(16, 32)],
      [{ alg: 'EdDSA', key: HEX64 }, FRAG],
      [{ curve: 'secp256r1', data: `0x${HEX64}` }, FRAG],
    ];
    for (const [payload, fragment] of cases) expectBlocked(payload, fragment);
    // Strip gỡ đúng vật liệu, giữ ngữ cảnh và anh em lành tính.
    expect(
      stripPayload({ curve: 'secp256k1', data: HEX64, px: 0, flag: false }),
    ).toEqual({ curve: 'secp256k1', px: 0, flag: false });
  }, 60_000);

  it('bọc JSON trùng khóa/base64/một-nháy/YAML/query/XML/văn xuôi bị chặn', () => {
    const cases: Array<[unknown, string]> = [
      [{ data: JSON.stringify({ seed: HEX64 }) }, FRAG],
      // Khóa trùng: seed trước, lành tính sau che bản parse.
      [
        { data: `{"seed":${JSON.stringify(HEX64)},"seed":"lành tính"}` },
        FRAG,
      ],
      [
        {
          data:
            `{"curve":"secp256k1","data":${JSON.stringify(HEX64)},` +
            `"data":"lành tính"}`,
        },
        FRAG,
      ],
      [{ data: `{'seed':'${HEX64}','seed':'lành tính'}` }, FRAG],
      [{ data: b64(JSON.stringify({ walletSeed: HEX64 })) }, FRAG],
      [{ data: `seed: ${HEX64}\npx: 0\n` }, FRAG],
      [{ data: `algorithm: ed25519\nnote: ${HEX64}\n` }, FRAG],
      [{ data: `seed=${HEX64}&px=0` }, FRAG],
      [{ data: `curve=secp256k1&data=${HEX64}` }, FRAG],
      [{ data: `<seed>${HEX64}</seed>` }, FRAG],
      [{ data: `dán nhầm seed: ${HEX64} vào nhật ký` }, FRAG],
      [{ data: `wallet seed = ${HEX64}` }, FRAG],
      [{ data: `entropy ${HEX32}` }, HEX32.slice(6, 18)],
    ];
    for (const [payload, fragment] of cases) expectBlocked(payload, fragment);
  }, 60_000);

  it('hex trần/hash/khóa công khai/placeholder/metadata không chặn oan', () => {
    const guid = ['3fa85f64', '5717', '4562', 'b3fc', '2c963f66', 'afa6'].join('-');
    const benignCases: unknown[] = [
      // Hex 64 trần không ngữ cảnh: mơ hồ hash, giữ nguyên.
      { note: HEX64 },
      { note: `0x${HEX64}` },
      { hash: HEX64 },
      { sha256: HEX64 },
      { checksum: HEX64 },
      { txHash: `0x${HEX64}` },
      { data: `hash: ${HEX64}` },
      { data: `sha256=${HEX64}&px=0` },
      // Khóa công khai/địa chỉ kèm curve, thuật toán băm kèm data.
      { curve: 'secp256k1', publicKey: HEX64 },
      { curve: 'ed25519', x: HEX64, address: HEX64.slice(0, 40) },
      { algorithm: 'sha256', data: HEX64 },
      { type: 'public-key', value: HEX64 },
      { curve: 'secp256k1', fingerprint: HEX64, signature: HEX128 },
      // Seed null/rỗng/văn bản/ngắn/placeholder/toàn 0/lặp.
      { seed: null },
      { seed: '' },
      { seed: 'lành tính' },
      { seed: 'không có' },
      { seed: HEX64.slice(0, 40) },
      { seed: '0'.repeat(64) },
      { seed: 'ab'.repeat(32) },
      { entropy: 'cao', priv: 'lành tính', px: 0, flag: false },
      { data: 'seed: không có', note: 'seed phrase length 12' },
      // Metadata seed và khóa nghiệp vụ gần tên.
      { seedLength: 32, seedType: 'ed25519', seedCount: 1, seedEnabled: true },
      { seedling: HEX64, seeded: HEX64 },
      // CCCD/GUID/limit và ghi chú lành tính.
      { cccd: '079201001234', id: guid, note: 'limit=100' },
      { name: 'Hồ sơ A', empty: [], nothing: null, px: 0, flag: false },
    ];
    for (const payload of benignCases) expectBenign(payload);
  }, 60_000);

  it('Proxy giấu seed/ngữ cảnh fail-closed; GetAppToken + limit=100 giữ nguyên', () => {
    const hide = (target: Record<string, unknown>, visible: string[]) =>
      new Proxy(target, {
        ownKeys: () => visible,
        getOwnPropertyDescriptor: (t, prop) =>
          typeof prop === 'string' && visible.includes(prop)
            ? { enumerable: true, configurable: true, value: t[prop] }
            : undefined,
      });
    const hiddenSeed = hide({ seed: HEX64, px: 0 }, ['px']);
    expect(hasNonNullSecretField({ meta: hiddenSeed })).toBe(true);
    expect(JSON.stringify(stripPayload({ meta: hiddenSeed }))).not.toContain(FRAG);
    const hiddenContext = hide({ curve: 'secp256k1', data: HEX64 }, ['data']);
    expect(hasNonNullSecretField({ meta: hiddenContext })).toBe(true);
    expect(
      JSON.stringify(stripPayload({ meta: hiddenContext })),
    ).not.toContain(FRAG);
    const hiddenData = hide({ curve: 'secp256k1', data: HEX64 }, ['curve']);
    expect(hasNonNullSecretField({ meta: hiddenData })).toBe(true);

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
        meta: { seed: HEX64 },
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
        rows: rows.map((r, i) => (i === 99 ? { ...r, seed: HEX64 } : r)),
      }),
    ).toThrow();

    const grid = normalizeGrid(
      {
        rows: [
          {
            Id: 'l1',
            Description: `seed: ${HEX64} dán nhầm vào nhật ký`,
          },
        ],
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
          rows: [
            {
              Id: 'r1',
              Name: 'Vai trò',
              meta: { seed: HEX64 },
            },
          ],
          total: 1, page: 1, records: 1,
        },
        normalizeRole,
      ),
    ).toThrow('không đúng định dạng');
  }, 60_000);
});
