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
 * mrqc vòng 43 S4 — họ container khóa riêng/bí mật mã hóa
 * không armor PEM trần: PuTTY PPK (PuTTY-User-Key-File-2/3 +
 * Private-Lines), Ansible Vault ($ANSIBLE_VAULT;1.x;AES256 +
 * thân hex), age encrypted file (BEGIN AGE ENCRYPTED FILE),
 * minisign/signify encrypted secret key, blob OpenSSH private
 * key base64/hex trần (magic openssh-key-v1, mất armor) và
 * DER khóa riêng base64/hex trần (PKCS#8/Encrypted PKCS#8/
 * SEC1/PKCS#1, mất armor) nằm dưới khóa lành tính/giữa văn
 * xuôi từng lọt nguyên vẹn vì scanner tên khóa/cặp không thấy
 * tên credential và armor PEM/PGP vòng 34/35 không khớp các
 * định dạng không dùng armor PEM này. Nay nhận diện theo
 * header/magic + cấu trúc thân từng họ (DER phải parse ASN.1
 * đúng hình khóa riêng + OID thuật toán khóa riêng, OpenSSH
 * phải đúng magic/cipher/kdf) rồi fail-closed mọi cửa
 * (guard/strip/schema, JSON trùng khóa/base64/một-nháy, YAML
 * block/query/XML, Map/prototype/function, Proxy giấu note).
 * Nhắc tên định dạng không kèm vật liệu, PPK chỉ có
 * Public-Lines, header trần/thân placeholder x lặp/cắt cụt
 * trước vật liệu, khóa công khai minisign/OpenSSH, DER chứng
 * chỉ/SPKI/RSA public/OID lạ, GetAppToken Token JWT, lưới
 * người dùng limit=100, nhật ký lành tính và []/0/null/false
 * giữ nguyên. Fixture sinh tại chỗ từ mảng byte tổng hợp,
 * ghép mảnh ngắn, không dùng khóa/secret dạng thật.
 * Residual: mnemonic BIP39 trần, khóa hex trần mơ hồ
 * (ETH/Monero), WireGuard/nsec trần, PKCS#12/JKS/KeePass/
 * keytab/DPAPI/Bitwarden blob trần là họ khác, chưa đóng.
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

// Byte tổng hợp xác định, không phải vật liệu khóa thật.
const synth = (length: number, seed: number) =>
  Array.from({ length }, (_, i) => (seed + i * 37 + i * i * 3) % 256);
const b64Bytes = (bytes: number[]) => Buffer.from(bytes).toString('base64');
const hexBytes = (bytes: number[]) => Buffer.from(bytes).toString('hex');
const wrap64 = (value: string) =>
  (value.match(/.{1,64}/g) ?? []).join('\n');

// --- PuTTY PPK -------------------------------------------------
const ppkPrivate = wrap64(b64Bytes(synth(80, 11)));
const PPK = [
  'PuTTY-User-Key-File-2: ssh-rsa',
  'Encryption: none',
  'Comment: synthetic',
  'Public-Lines: 1',
  b64Bytes(synth(48, 13)),
  'Private-Lines: 2',
  ppkPrivate,
  'Private-MAC: ' + hexBytes(synth(20, 17)),
].join('\n');
const PPK3_PRIVATE = b64Bytes(synth(64, 19));
const PPK3 = [
  'PuTTY-User-Key-File-3: ssh-ed25519',
  'Encryption: aes256-cbc',
  'Comment: synthetic',
  'Public-Lines: 1',
  b64Bytes(synth(36, 23)),
  'Key-Derivation: Argon2id',
  'Private-Lines: 1',
  PPK3_PRIVATE,
  'Private-Hash: ' + hexBytes(synth(32, 29)),
].join('\n');
const PPK_FRAGMENT = [
  'Private-Lines: 2',
  wrap64(b64Bytes(synth(80, 31))),
].join('\n');

// --- Ansible Vault ---------------------------------------------
const vaultHex = hexBytes(synth(100, 37));
const ANSIBLE = '$ANSIBLE' + '_VAULT;1.1;AES256\n' +
  (vaultHex.match(/.{1,80}/g) ?? []).join('\n');
const ANSIBLE_ID_HEX = hexBytes(synth(72, 41));
const ANSIBLE_ID = '$ANSIBLE' + '_VAULT;1.2;AES256;prod\n' +
  (ANSIBLE_ID_HEX.match(/.{1,80}/g) ?? []).join('\n');

// --- age / minisign / signify ----------------------------------
const ageBody = wrap64(b64Bytes(synth(96, 43)));
const AGE = '-----BEGIN AGE ENCRYPTED FILE-----\n' + ageBody +
  '\n-----END AGE ENCRYPTED FILE-----';
const AGE_TRUNCATED = '-----BEGIN AGE ENCRYPTED FILE-----\n' +
  wrap64(b64Bytes(synth(72, 47)));
const MINISIGN_BODY = b64Bytes(synth(104, 53));
const MINISIGN = 'untrusted comment: minisign encrypted secret key\n' +
  MINISIGN_BODY;
const SIGNIFY_BODY = b64Bytes(synth(104, 59));
const SIGNIFY = 'untrusted comment: signify secret key\n' + SIGNIFY_BODY;

// --- OpenSSH blob trần (mất armor) ------------------------------
const u32 = (n: number) => [n >>> 24 & 255, n >>> 16 & 255, n >>> 8 & 255, n & 255];
const sshString = (bytes: number[]) => [...u32(bytes.length), ...bytes];
const sshText = (s: string) => sshString([...Buffer.from(s, 'utf8')]);
const OPENSSH_BYTES = [
  ...Buffer.from('openssh' + '-key-v1\0', 'latin1'),
  ...sshText('none'),
  ...sshText('none'),
  ...sshString([]),
  ...u32(1),
  ...sshString(synth(51, 61)),
  ...sshString(synth(120, 67)),
];
const OPENSSH_B64 = b64Bytes(OPENSSH_BYTES);
const OPENSSH_HEX = hexBytes(OPENSSH_BYTES);
const OPENSSH_WRAPPED = wrap64(OPENSSH_B64);

// --- DER khóa riêng trần (mất armor) -----------------------------
const tlv = (tag: number, content: number[]): number[] => {
  const length = content.length < 128
    ? [content.length]
    : content.length < 256
      ? [0x81, content.length]
      : [0x82, content.length >> 8, content.length & 255];
  return [tag, ...length, ...content];
};
const seq = (...children: number[][]) => tlv(0x30, children.flat());
const intDer = (bytes: number[]) => tlv(0x02, bytes);
const octet = (bytes: number[]) => tlv(0x04, bytes);
const bitString = (bytes: number[]) => tlv(0x03, [0, ...bytes]);
const nullDer = () => [0x05, 0x00];
const oidDer = (arcs: number[]) => {
  const body = [40 * arcs[0] + arcs[1]];
  for (const arc of arcs.slice(2)) {
    const stack = [arc & 0x7f];
    let rest = arc >> 7;
    while (rest > 0) {
      stack.unshift((rest & 0x7f) | 0x80);
      rest >>= 7;
    }
    body.push(...stack);
  }
  return tlv(0x06, body);
};
const OID = {
  rsa: [1, 2, 840, 113549, 1, 1, 1],
  ec: [1, 2, 840, 10045, 2, 1],
  p256: [1, 2, 840, 10045, 3, 1, 7],
  ed25519: [1, 3, 101, 112],
  pbes2: [1, 2, 840, 113549, 1, 5, 13],
  sha256: [2, 16, 840, 1, 101, 3, 4, 2, 1],
};
const DER_PKCS8_ED = b64Bytes(seq(
  intDer([0]),
  seq(oidDer(OID.ed25519)),
  octet(octet(synth(32, 71))),
));
const DER_PKCS8_RSA = b64Bytes(seq(
  intDer([0]),
  seq(oidDer(OID.rsa), nullDer()),
  octet(synth(200, 73)),
));
const DER_PKCS8_EC = b64Bytes(seq(
  intDer([0]),
  seq(oidDer(OID.ec), oidDer(OID.p256)),
  octet(synth(121, 79)),
));
const DER_ENCRYPTED = b64Bytes(seq(
  seq(oidDer(OID.pbes2), seq(octet(synth(16, 83)))),
  octet(synth(96, 89)),
));
const DER_SEC1 = b64Bytes(seq(
  intDer([1]),
  octet(synth(32, 97)),
  tlv(0xa0, oidDer(OID.p256)),
  tlv(0xa1, bitString(synth(65, 101))),
));
const DER_PKCS1 = b64Bytes(seq(
  intDer([0]),
  intDer([0, ...synth(128, 103)]),
  intDer([1, 0, 1]),
  intDer(synth(128, 107)),
  intDer(synth(64, 109)),
  intDer(synth(64, 113)),
  intDer(synth(64, 127)),
  intDer(synth(64, 131)),
  intDer(synth(64, 137)),
));
const DER_WRAPPED = wrap64(DER_PKCS8_RSA);
const DER_HEX = hexBytes(seq(
  intDer([0]),
  seq(oidDer(OID.ed25519)),
  octet(octet(synth(32, 139))),
));

// [tên, giá trị, mảnh một dòng đặc trưng để kiểm strip]
const CONTAINERS: Array<[string, string, string]> = [
  ['ppk2', PPK, ppkPrivate.split('\n')[0]],
  ['ppk3', PPK3, PPK3_PRIVATE],
  ['ppk-fragment', PPK_FRAGMENT, PPK_FRAGMENT.split('\n')[1]],
  ['ansible', ANSIBLE, vaultHex.slice(0, 80)],
  ['ansible-id', ANSIBLE_ID, ANSIBLE_ID_HEX.slice(0, 80)],
  ['age', AGE, ageBody.split('\n')[0]],
  ['age-truncated', AGE_TRUNCATED, AGE_TRUNCATED.split('\n')[1]],
  ['minisign', MINISIGN, MINISIGN_BODY],
  ['signify', SIGNIFY, SIGNIFY_BODY],
  ['openssh-b64', OPENSSH_B64, OPENSSH_B64.slice(0, 64)],
  ['openssh-hex', OPENSSH_HEX, OPENSSH_HEX.slice(0, 80)],
  ['openssh-wrapped', OPENSSH_WRAPPED, OPENSSH_B64.slice(0, 64)],
  ['der-pkcs8-ed', DER_PKCS8_ED, DER_PKCS8_ED],
  ['der-pkcs8-rsa', DER_PKCS8_RSA, DER_PKCS8_RSA.slice(0, 64)],
  ['der-pkcs8-ec', DER_PKCS8_EC, DER_PKCS8_EC.slice(0, 64)],
  ['der-encrypted', DER_ENCRYPTED, DER_ENCRYPTED.slice(0, 64)],
  ['der-sec1', DER_SEC1, DER_SEC1.slice(0, 64)],
  ['der-pkcs1', DER_PKCS1, DER_PKCS1.slice(0, 64)],
  ['der-wrapped', DER_WRAPPED, DER_PKCS8_RSA.slice(0, 64)],
  ['der-hex', DER_HEX, DER_HEX],
];

describe('mrqc r43 s4 — container khóa riêng không armor PEM trần', () => {
  it('fixture đúng hình dạng từng họ', () => {
    expect(PPK).toContain('Private-Lines: 2');
    expect(OPENSSH_B64.startsWith('b3BlbnNzaC1rZXktdjEA')).toBe(true);
    expect(DER_PKCS8_ED.startsWith('MC4')).toBe(true);
    expect(ANSIBLE.split('\n')[1]).toHaveLength(80);
    expect(MINISIGN_BODY.length).toBeGreaterThanOrEqual(60);
  });

  it('mọi họ container trong văn xuôi/khóa lành tính bị chặn', () => {
    for (const [name, value, fragment] of CONTAINERS) {
      expectBlocked({ note: `trước ${value} sau` }, fragment);
      expectBlocked({ meta: { item: { value } } }, fragment);
      void name;
    }
    expectBlocked({ items: ['lành tính', { note: PPK }] },
      ppkPrivate.split('\n')[0]);
    expectBlocked(
      { data: new Map<string, unknown>([['note', ANSIBLE]]) },
      vaultHex.slice(0, 80),
    );
    expectBlocked(
      Object.assign(Object.create({ note: MINISIGN }), { px: 0 }),
      MINISIGN_BODY,
    );
    const fn = Object.assign(() => null, { note: DER_PKCS8_ED });
    expect(hasNonNullSecretField({ meta: fn })).toBe(true);
    expect(JSON.stringify(stripPayload({ meta: fn })))
      .not.toContain(DER_PKCS8_ED);

    // Strip chỉ thay đoạn container, giữ văn + []/0/null/false.
    expect(
      stripPayload({
        note: `trước ${DER_PKCS8_ED} sau limit=100`,
        empty: [], nothing: null, px: 0, flag: false,
      }),
    ).toEqual({
      note: 'trước null sau limit=100',
      empty: [], nothing: null, px: 0, flag: false,
    });
    expect(
      stripPayload({ note: `đầu\n${PPK}\ncuối limit=100` }).note,
    ).toBe('đầu\nnull\ncuối limit=100');
    expect(
      QcItemSchema.safeParse({
        Id: 1, Name: 'A', data: { note: PPK },
      }).success,
    ).toBe(false);
  });

  it('bọc JSON trùng khóa/base64/một-nháy/YAML/query/XML bị chặn', () => {
    const cases: Array<[unknown, string]> = [
      [{ data: JSON.stringify({ note: PPK }) }, ppkPrivate.split('\n')[0]],
      // Khóa trùng: container trước, lành tính sau che bản parse.
      [{ data: `{"note":${JSON.stringify(PPK)},"note":"lành tính"}` },
        ppkPrivate.split('\n')[0]],
      [{ data: `{"note":${JSON.stringify(ANSIBLE)},"note":"lành tính"}` },
        vaultHex.slice(0, 80)],
      [{ data: `{"note":"${DER_PKCS8_ED}","note":"lành tính"}` },
        DER_PKCS8_ED],
      [{ data: `{'note':'${DER_PKCS8_ED}','note':'lành tính'}` },
        DER_PKCS8_ED],
      [{ data: b64(PPK) }, ppkPrivate.split('\n')[0]],
      [{ data: b64(JSON.stringify({ note: MINISIGN })) }, MINISIGN_BODY],
      // YAML block scalar: thân container thụt lề hai khoảng trắng.
      [{ data: 'note: |\n' + PPK.split('\n').map((l) => '  ' + l).join('\n') + '\npx: 0\n' },
        ppkPrivate.split('\n')[0]],
      [{ data: `note=${encodeURIComponent(DER_PKCS8_ED)}&px=0` },
        DER_PKCS8_ED],
      [{ data: `<note>${AGE}</note>` }, ageBody.split('\n')[0]],
    ];
    for (const [payload, fragment] of cases) expectBlocked(payload, fragment);
  });

  it('nhắc tên/header trần/placeholder/khóa công khai/DER lành tính không chặn oan', () => {
    const benignCases: unknown[] = [
      // Nhắc tên định dạng không kèm vật liệu.
      { note: 'chính sách cấm lưu PPK, Ansible Vault, age, minisign, PKCS#8 trong hồ sơ' },
      { note: 'định dạng PuTTY-User-Key-File-2 và $ANSIBLE' + '_VAULT;1.1;AES256 là container khóa' },
      // PPK cắt cụt trước vật liệu riêng: chỉ Public-Lines.
      { note: ['PuTTY-User-Key-File-2: ssh-rsa', 'Encryption: none',
        'Public-Lines: 1', b64Bytes(synth(48, 13))].join('\n') },
      { note: 'PuTTY-User-Key-File-2: ssh-rsa\nPrivate-Lines: 2' },
      // Placeholder thân riêng x lặp / EXAMPLE.
      { note: 'Private-Lines: 1\n' + 'x'.repeat(64) },
      { note: '$ANSIBLE' + '_VAULT;1.1;AES256\n' + 'a'.repeat(80) },
      { note: '-----BEGIN AGE ENCRYPTED FILE-----\n' + 'x'.repeat(64) +
        '\n-----END AGE ENCRYPTED FILE-----' },
      { note: '-----BEGIN AGE ENCRYPTED FILE-----\n-----END AGE ENCRYPTED FILE-----' },
      { note: 'untrusted comment: minisign encrypted secret key\n' + 'x'.repeat(64) },
      // Header trần/thân quá ngắn không phải vật liệu.
      { note: '$ANSIBLE' + '_VAULT;1.1;AES256' },
      { note: '$ANSIBLE' + '_VAULT;1.1;AES256\nabcd1234' },
      { note: 'untrusted comment: minisign encrypted secret key' },
      // Khóa công khai minisign/OpenSSH là vật liệu công khai.
      { note: 'untrusted comment: minisign public key 0123ABCD\n' +
        b64Bytes(synth(42, 149)) },
      { note: 'ssh-ed25519 ' + b64Bytes([
        ...sshText('ssh-ed25519'), ...sshString(synth(32, 151)),
      ]) + ' demo@example.vn' },
      // DER chứng chỉ / SPKI / RSA public / OID lạ / cắt cụt.
      { note: b64Bytes(seq(
        seq(tlv(0xa0, intDer([2])), intDer(synth(8, 157)),
          seq(oidDer(OID.sha256))),
        seq(oidDer(OID.rsa), nullDer()),
        bitString(synth(64, 163)),
      )) },
      { note: b64Bytes(seq(
        seq(oidDer(OID.ec), oidDer(OID.p256)),
        bitString(synth(65, 167)),
      )) },
      { note: b64Bytes(seq(
        intDer([0, ...synth(128, 173)]), intDer([1, 0, 1]),
      )) },
      { note: b64Bytes(seq(
        intDer([0]), seq(oidDer(OID.sha256)), octet(synth(32, 179)),
      )) },
      { note: DER_PKCS8_RSA.slice(0, 80) },
      { note: 'M' + 'A'.repeat(120) },
      { note: OPENSSH_B64.slice(0, 60) },
      {
        hashAlgorithm: 'SHA-256',
        hashLength: 32,
        px: 0, flag: false, empty: [], nothing: null,
      },
      { data: '2027-01-01T08:00:00 INFO GetAppToken thành công px=0 limit=100' },
      {
        id: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
        empty: [], nothing: null, px: 0, flag: false,
      },
    ];
    for (const payload of benignCases) expectBenign(payload);
  });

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

    const hidden = hide({ note: PPK, px: 0 }, ['px']);
    expect(JSON.stringify(stripPayload({ meta: hidden })))
      .not.toContain(ppkPrivate.split('\n')[0]);
    expect(hasNonNullSecretField({ meta: { note: ANSIBLE } })).toBe(true);

    const b64url = (s: string) => Buffer.from(s).toString('base64url');
    const fakeJwt =
      `${b64url('{"alg":"HS256","typ":"JWT"}')}.` +
      `${b64url('{"aud":"API.Manage","exp":9999999999}')}.` +
      b64url('fake-signature-not-real');
    expect(AppTokenSchema.parse({ Token: fakeJwt }).Token).toBe(fakeJwt);
    expect(
      AppTokenSchema.safeParse({
        Token: fakeJwt,
        meta: { note: PPK },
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
          i === 99 ? { ...r, note: PPK } : r,
        ),
      }),
    ).toThrow();

    const grid = normalizeGrid(
      {
        rows: [{ Id: 'l1', Description: `Khóa ${DER_PKCS8_ED}` }],
        total: 1, page: 1, records: 1,
      },
      normalizeSysLog,
    );
    expect(grid.rows[0]?.description).not.toContain(DER_PKCS8_ED);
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
          rows: [{ Id: 'r1', Name: 'Vai trò', meta: { note: ANSIBLE } }],
          total: 1, page: 1, records: 1,
        },
        normalizeRole,
      ),
    ).toThrow('không đúng định dạng');
  }, 30_000);
});
