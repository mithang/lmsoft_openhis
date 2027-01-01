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
 * mrqc vòng 53 S4 — tên khóa tài nguyên Azure trần
 * (AccountKey trong connection string Storage/Cosmos,
 * primaryKey/secondaryKey của Cosmos/Search,
 * subscriptionKey của API Management,
 * SharedAccessSignature của Service Bus) dưới khóa lành
 * tính/giữa văn xuôi từng lọt nguyên vẹn: segment key trần
 * lành tính (publicKey) và các mảnh SECRET_KEY_PARTS
 * (accesskey/masterkey...) không khớp accountkey/
 * primarykey nên connection string dán vào ghi chú/nhật ký
 * là lộ khóa tài khoản lưu trữ thật, dù SAS sig=/SharedAccessKey
 * đã bị chặn từ vòng trước. Nay fail-closed mọi cửa
 * (guard/strip/schema, JSON trùng khóa/base64/một-nháy,
 * YAML block/query/XML, Map/prototype/function, Proxy giấu
 * AccountKey) theo tên khóa Azure; strip chỉ thay giá trị
 * khóa, giữ AccountName/Endpoint/EndpointSuffix và văn còn
 * lại. AccountName/EndpointSuffix/UseDevelopmentStorage
 * không kèm khóa, URL blob không sig, tham số SAS
 * sv/ss/sp/se không sig, metadata accountKeyLength/
 * primaryKeyName/subscriptionKeyEnabled, khóa null/rỗng/
 * placeholder trong văn bản, GUID/CCCD, GetAppToken Token
 * JWT, lưới người dùng limit=100, nhật ký lành tính và
 * []/0/null/false giữ nguyên. Fixture sinh tại chỗ từ byte
 * tổng hợp, không commit khóa dạng thật. Residual:
 * primaryKey mang nghĩa khóa chính CSDL (giá trị tên cột)
 * bị chặn theo tên như derivedKey vòng 30 — dùng
 * primaryKeyName cho metadata; khóa Azure đứng một mình
 * không kèm tên (mơ hồ base64 thường).
 */
const b64 = (s: string) => Buffer.from(s, 'utf8').toString('base64');

// Khóa tài khoản tổng hợp 64 byte -> base64 88 ký tự như
// AccountKey Azure thật, sinh tại chỗ không phải vật liệu thật.
const KEY = Buffer.from(
  Array.from({ length: 64 }, (_, i) => (i * 37 + 11) % 256),
).toString('base64');
const KEY_FRAGMENT = KEY.slice(4, 12);
const ACCOUNT = 'hisstore';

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

const STORAGE_CONN =
  `DefaultEndpointsProtocol=https;AccountName=${ACCOUNT};` +
  `AccountKey=${KEY};EndpointSuffix=core.windows.net`;

// [tên, payload chứa khóa Azure, mảnh đặc trưng để kiểm strip]
const KEY_CASES: Array<[string, string, string]> = [
  ['storage-conn', STORAGE_CONN, KEY_FRAGMENT],
  ['cosmos-conn',
    `AccountEndpoint=https://${ACCOUNT}.documents.azure.com:443/;` +
    `AccountKey=${KEY};`,
    KEY_FRAGMENT],
  ['endpoints-conn',
    `BlobEndpoint=https://${ACCOUNT}.blob.core.windows.net/;` +
    `QueueEndpoint=https://${ACCOUNT}.queue.core.windows.net/;` +
    `TableEndpoint=https://${ACCOUNT}.table.core.windows.net/;` +
    `AccountName=${ACCOUNT};AccountKey=${KEY}`,
    KEY_FRAGMENT],
  ['bare-pair', `AccountKey=${KEY}`, KEY_FRAGMENT],
  ['lower-pair', `accountkey=${KEY}`, KEY_FRAGMENT],
  ['snake-pair', `account_key=${KEY}`, KEY_FRAGMENT],
  ['colon-pair', `AccountKey: ${KEY}`, KEY_FRAGMENT],
  ['quoted-value', `AccountKey="${KEY}";AccountName=${ACCOUNT}`,
    KEY_FRAGMENT],
  ['primary-key', `primaryKey=${KEY}`, KEY_FRAGMENT],
  ['secondary-key', `secondaryKey=${KEY}`, KEY_FRAGMENT],
  ['subscription-key', `subscriptionKey=${KEY.slice(0, 32)}`,
    KEY.slice(4, 12)],
  ['shared-access-signature',
    `SharedAccessSignature=${KEY.slice(0, 43)}`, KEY_FRAGMENT],
  ['percent-name', `Account%4Bey=${KEY}`, KEY_FRAGMENT],
  ['fullwidth-name', `ＡｃｃｏｕｎｔＫｅｙ=${KEY}`, KEY_FRAGMENT],
];

describe('mrqc r53 s4 — khóa tài nguyên Azure AccountKey/primaryKey trần', () => {
  it('fixture đúng dạng khóa Azure và strip chỉ thay giá trị khóa', () => {
    expect(KEY).toHaveLength(88);
    expect(KEY.endsWith('==')).toBe(true);
    expect(
      stripPayload({
        note: `trước ${STORAGE_CONN} sau limit=100`,
        empty: [], nothing: null, px: 0, flag: false,
      }),
    ).toEqual({
      note:
        `trước DefaultEndpointsProtocol=https;AccountName=${ACCOUNT};` +
        'AccountKey=null;EndpointSuffix=core.windows.net sau limit=100',
      empty: [], nothing: null, px: 0, flag: false,
    });
  }, 60_000);

  it('mọi biến thể khóa Azure trong văn xuôi/khóa lành tính bị chặn', () => {
    for (const [name, value, fragment] of KEY_CASES) {
      expectBlocked({ note: `cấu hình dán nhầm ${value} vào ghi chú` },
        fragment);
      expectBlocked({ meta: { item: { value } } }, fragment);
      void name;
    }
    // Khóa object mang tên Azure trực tiếp.
    expectBlocked({ AccountKey: KEY }, KEY_FRAGMENT);
    expectBlocked({ meta: { primaryKey: KEY } }, KEY_FRAGMENT);
    expectBlocked({ meta: { secondaryKey: KEY } }, KEY_FRAGMENT);
    expectBlocked(
      { meta: { subscriptionKey: KEY.slice(0, 32) } },
      KEY_FRAGMENT,
    );
    expectBlocked(
      { items: ['lành tính', { note: `conn: ${STORAGE_CONN}` }] },
      KEY_FRAGMENT,
    );
    expectBlocked(
      { data: new Map<string, unknown>([['note', STORAGE_CONN]]) },
      KEY_FRAGMENT,
    );
    expectBlocked(
      Object.assign(Object.create({ note: STORAGE_CONN }), { px: 0 }),
      KEY_FRAGMENT,
    );
    const fn = Object.assign(() => null, { note: STORAGE_CONN });
    expect(hasNonNullSecretField({ meta: fn })).toBe(true);
    expect(JSON.stringify(stripPayload({ meta: fn })))
      .not.toContain(KEY_FRAGMENT);
    expect(
      QcItemSchema.safeParse({
        Id: 1, Name: 'A', data: { note: STORAGE_CONN },
      }).success,
    ).toBe(false);
    // Cặp tên–giá trị gián tiếp và cột bảng mang tên AccountKey.
    expectBlocked(
      { name: 'AccountKey', value: KEY },
      KEY_FRAGMENT,
    );
    expectBlocked(
      {
        headers: ['AccountName', 'AccountKey'],
        rows: [[ACCOUNT, KEY]],
      },
      KEY_FRAGMENT,
    );
  }, 60_000);

  it('bọc JSON trùng khóa/base64/một-nháy/YAML/query/XML bị chặn', () => {
    const cases: Array<[unknown, string]> = [
      [{ data: JSON.stringify({ note: STORAGE_CONN }) }, KEY_FRAGMENT],
      // Khóa trùng: connection string trước, lành tính sau che bản parse.
      [{ data: `{"note":${JSON.stringify(STORAGE_CONN)},"note":"lành tính"}` },
        KEY_FRAGMENT],
      [{ data: `{'note':'${STORAGE_CONN}','note':'lành tính'}` },
        KEY_FRAGMENT],
      [{ data: b64(STORAGE_CONN) }, KEY_FRAGMENT],
      [{ data: b64(JSON.stringify({ note: STORAGE_CONN })) }, KEY_FRAGMENT],
      // YAML block scalar: connection string xuống dòng thụt lề.
      [{ data: `note: |\n  ${STORAGE_CONN}\npx: 0\n` }, KEY_FRAGMENT],
      [{ data: `note=${encodeURIComponent(STORAGE_CONN)}&px=0` },
        KEY_FRAGMENT],
      [{ data: `<note>${STORAGE_CONN}</note>` }, KEY_FRAGMENT],
      [{ data: `<a href="?v=${encodeURIComponent(STORAGE_CONN)}">xem</a>` },
        KEY_FRAGMENT],
    ];
    for (const [payload, fragment] of cases) expectBlocked(payload, fragment);
  }, 60_000);

  it('không kèm khóa/metadata/khóa null-placeholder/CCCD không chặn oan', () => {
    const keyId = ['3fa85f64', '5717', '4562', 'b3fc', '2c963f66', 'afa6']
      .join('-');
    const benignCases: unknown[] = [
      { note: `AccountName=${ACCOUNT};EndpointSuffix=core.windows.net` },
      { note: 'UseDevelopmentStorage=true' },
      {
        note:
          `https://${ACCOUNT}.blob.core.windows.net/hoso/file.pdf` +
          '?sv=2023-11-03&ss=b&sp=r&se=2027-01-02T00:00:00Z&spr=https',
      },
      { note: 'AccountKey=null;AccountName=hisstore' },
      { note: 'AccountKey=;AccountName=hisstore' },
      { note: 'AccountKey=********;AccountName=hisstore' },
      { note: 'AccountKey=<account-key>;AccountName=hisstore' },
      { note: 'primaryKey=null;secondaryKey=null' },
      { px: 0, flag: false, empty: [], nothing: null },
      {
        accountName: ACCOUNT,
        accountKeyLength: 88,
        primaryKeyName: 'Id',
        subscriptionKeyEnabled: true,
        px: 0, flag: false, empty: [], nothing: null,
      },
      { note: 'CCCD 079201001234, điện thoại 0901234567, limit=100' },
      { note: `mã máy ${keyId} đã escrow, ngày 2027-01-01 giờ 08:00` },
      { data: '2027-01-01T08:00:00 INFO GetAppToken thành công px=0 limit=100' },
      { id: keyId, empty: [], nothing: null, px: 0, flag: false },
    ];
    for (const payload of benignCases) expectBenign(payload);
    // Khóa Azure null không phải bí mật non-null (strip gỡ
    // field credential kể cả null theo hợp đồng cũ).
    expect(
      hasNonNullSecretField({ AccountKey: null, primaryKey: null, px: 0 }),
    ).toBe(false);
  }, 60_000);

  it('Proxy giấu AccountKey fail-closed; GetAppToken + limit=100 giữ nguyên', () => {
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

    const hidden = hide({ AccountKey: KEY, px: 0 }, ['px']);
    expect(JSON.stringify(stripPayload({ meta: hidden })))
      .not.toContain(KEY_FRAGMENT);
    expect(hasNonNullSecretField({ meta: { AccountKey: KEY } })).toBe(true);

    const b64url = (s: string) => Buffer.from(s).toString('base64url');
    const fakeJwt =
      `${b64url('{"alg":"HS256","typ":"JWT"}')}.` +
      `${b64url('{"aud":"API.Manage","exp":9999999999}')}.` +
      b64url('fake-signature-not-real');
    expect(AppTokenSchema.parse({ Token: fakeJwt }).Token).toBe(fakeJwt);
    expect(
      AppTokenSchema.safeParse({
        Token: fakeJwt,
        meta: { note: STORAGE_CONN },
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
          i === 99 ? { ...r, note: STORAGE_CONN } : r,
        ),
      }),
    ).toThrow();

    const grid = normalizeGrid(
      {
        rows: [{ Id: 'l1', Description: `conn dán nhầm ${STORAGE_CONN}` }],
        total: 1, page: 1, records: 1,
      },
      normalizeSysLog,
    );
    expect(grid.rows[0]?.description).not.toContain(KEY_FRAGMENT);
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
          rows: [{ Id: 'r1', Name: 'Vai trò', meta: { note: STORAGE_CONN } }],
          total: 1, page: 1, records: 1,
        },
        normalizeRole,
      ),
    ).toThrow('không đúng định dạng');
  }, 60_000);
});
