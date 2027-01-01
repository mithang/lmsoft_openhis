import { describe, expect, it } from 'vitest';
import { AppTokenSchema } from '@/lib/manage-api';
import { QcItemSchema } from '@/lib/mrqc-api';
import {
  hasNonNullSecretField,
  stripPayload,
} from '@/lib/strip-payload';
import { SysUserPageDataSchema } from '@/lib/users';

/**
 * mrqc vòng 30 S4 — residual vòng 29: (1) container bí mật theo
 * ngữ cảnh Kubernetes Secret (kind: Secret + data/stringData với
 * khóa tùy ý username/tls.crt/config.json — giá trị là bí mật bất
 * kể tên khóa) và (2) khóa credential ngắn pass/authCode/derivedKey
 * (cả compound userPass/authCode/myAuth/derived_key) từng qua
 * guard/strip/schema nguyên vẹn. Nay nhận diện theo ngữ cảnh
 * kind/type của Secret và theo segment exact như otp/pin vòng 23
 * rồi fail-closed; ConfigMap data, Secret không data, metadata
 * passCount/passRate/authEnabled/authType/authMethod/
 * derivedKeyLength, author/passenger/passport, GUID/số liệu,
 * []/0/null/false, GetAppToken Token JWT, lưới người dùng
 * limit=100 và nhật ký lành tính giữ nguyên, không chặn oan.
 * Residual: Vault/AWS/Docker secret container chưa đóng.
 */
const SECRET = 'SECRETVAL';
const b64 = (s: string) => Buffer.from(s, 'utf8').toString('base64');

function expectBlocked(payload: unknown) {
  expect(hasNonNullSecretField(payload), JSON.stringify(payload)).toBe(true);
  const out = stripPayload(payload);
  expect(JSON.stringify(out), JSON.stringify(payload)).not.toContain(SECRET);
  expect(hasNonNullSecretField(out)).toBe(false);
  return out;
}

function expectBenign(payload: unknown) {
  expect(hasNonNullSecretField(payload), JSON.stringify(payload)).toBe(false);
  expect(stripPayload(payload)).toEqual(payload);
}

describe('mrqc r30 s4 — k8s Secret + khóa ngắn pass/auth/derivedKey', () => {
  it('khóa ngắn pass/auth/derivedKey và compound bị chặn/strip', () => {
    const cases: unknown[] = [
      { pass: SECRET },
      { derivedKey: SECRET },
      { userPass: SECRET },
      { passValue: SECRET },
      { authCode: SECRET },
      { authValue: SECRET },
      { myAuth: SECRET },
      { derived_key: SECRET },
      { 'derived-key': SECRET },
      { nested: { deep: [{ pass: SECRET }] } },
      { data: JSON.stringify({ authCode: SECRET }) },
      { data: `{"pass":"${SECRET}","pass":null}` },
      { data: b64(JSON.stringify({ derivedKey: SECRET })) },
      { data: `xm: A\npass: ${SECRET}\npx: 0` },
      { data: `xm=A\nauthCode=${SECRET}\npx=0` },
      // Tên gián tiếp/cột bảng mang khóa ngắn cũng fail-closed.
      { name: 'pass', value: SECRET },
      { headers: ['xm', 'authCode'], rows: [['A', SECRET]] },
      { headers: ['derivedKey'], rows: [[SECRET]] },
    ];
    for (const payload of cases) expectBlocked(payload);

    // 0/false/[] dưới khóa ngắn vẫn fail-closed; null giữ nguyên.
    for (const value of [[], 0, false]) {
      expect(hasNonNullSecretField({ pass: value })).toBe(true);
      expect(hasNonNullSecretField({ authCode: value })).toBe(true);
    }
    // Null không chặn; strip gỡ khóa credential như token null.
    expect(hasNonNullSecretField({ pass: null, authCode: null, derivedKey: null, px: 0 })).toBe(false);
    expect(stripPayload({ pass: null, authCode: null, derivedKey: null, px: 0 })).toEqual({ px: 0 });
    // auth trần là nhãn lành tính đã chốt vòng 8/9, chỉ compound chặn.
    expectBenign({ auth: 'nội bộ', px: 0, empty: [], flag: false });

    const benignCases: unknown[] = [
      {
        passCount: 12, passRate: 0.98, passStatus: 'Đạt',
        authEnabled: true, authType: 'SSO', authMethod: 'OIDC',
        authStatus: 'ok', derivedKeyLength: 32,
        author: 'Nguyễn Văn A', passenger: 'Trần Thị B',
        passport: 'B1234567', authority: 'Sở Y tế',
        empty: [], nothing: null, px: 0, flag: false,
      },
      { data: 'passCount=12 authEnabled=true derivedKeyLength=32' },
    ];
    for (const payload of benignCases) expectBenign(payload);
  });

  it('Kubernetes Secret data/stringData khóa tùy ý bị chặn/strip đúng giá trị', () => {
    const cases: unknown[] = [
      {
        apiVersion: 'v1', kind: 'Secret',
        metadata: { name: 'db', namespace: 'his' },
        type: 'Opaque',
        stringData: { username: 'admin', config: SECRET },
      },
      {
        kind: 'Secret', type: 'kubernetes.io/tls',
        data: { 'tls.crt': 'CERTDATA', 'tls.key': SECRET },
      },
      {
        kind: 'Secret', type: 'kubernetes.io/dockerconfigjson',
        data: { '.dockerconfigjson': SECRET },
      },
      {
        kind: 'Secret', type: 'kubernetes.io/service-account-token',
        data: { 'ca.crt': 'CADATA', namespace: 'his', note: SECRET },
      },
      // kind biến thể hoa/thường + lồng sâu + Map.
      { meta: { item: { kind: 'secret', stringData: { note: SECRET } } } },
      {
        data: new Map<string, unknown>([
          ['kind', 'Secret'],
          ['stringData', { note: SECRET }],
        ]),
      },
      // Chuỗi JSON/trùng khóa che kind/base64.
      {
        data: JSON.stringify({
          kind: 'Secret', stringData: { note: SECRET },
        }),
      },
      {
        data: `{"kind":"Secret","kind":"ConfigMap","stringData":{"note":"${SECRET}"}}`,
      },
      {
        data: b64(JSON.stringify({
          kind: 'Secret', data: { note: SECRET },
        })),
      },
      // YAML manifest Secret (stringData/data block).
      {
        data:
          'apiVersion: v1\nkind: Secret\nmetadata:\n  name: db\n' +
          `stringData:\n  username: admin\n  config: ${SECRET}\n`,
      },
      {
        data:
          'kind: Secret\ntype: Opaque\ndata:\n' +
          `  note: ${b64(SECRET)}\n`,
      },
      {
        data: b64(
          'apiVersion: v1\nkind: Secret\n' +
          `stringData:\n  note: ${SECRET}\n`,
        ),
      },
    ];
    for (const payload of cases) expectBlocked(payload);

    // Strip chỉ null giá trị dưới data/stringData của Secret,
    // giữ kind/metadata/khóa + []/0/null/false ngoài container;
    // preserve không cứu được giá trị bí mật.
    expect(
      stripPayload({
        kind: 'Secret',
        metadata: { name: 'db' },
        stringData: { username: 'admin', config: SECRET },
        empty: [], nothing: null, px: 0, flag: false,
      }),
    ).toEqual({
      kind: 'Secret',
      metadata: { name: 'db' },
      stringData: { username: null, config: null },
      empty: [], nothing: null, px: 0, flag: false,
    });
    expect(
      stripPayload(
        { kind: 'Secret', data: { note: SECRET } },
        ['data'],
      ),
    ).toEqual({ kind: 'Secret', data: { note: null } });
    expect(
      QcItemSchema.safeParse({
        Id: 1, Name: 'A',
        data: { kind: 'Secret', stringData: { note: SECRET } },
      }).success,
    ).toBe(false);

    // Giá trị 0/false/[] trong Secret vẫn fail-closed; null lành.
    for (const value of [[], 0, false]) {
      expect(
        hasNonNullSecretField({
          kind: 'Secret', stringData: { note: value },
        }),
      ).toBe(true);
    }
    expectBenign({
      kind: 'Secret', stringData: { note: null }, px: 0,
    });

    const benignCases: unknown[] = [
      // ConfigMap data là cấu hình thường, không phải bí mật.
      {
        apiVersion: 'v1', kind: 'ConfigMap',
        metadata: { name: 'app-config' },
        data: { 'app.mode': 'production', 'log.level': 'info', px: '0' },
      },
      // Secret không có data/stringData + metadata lành tính.
      {
        kind: 'Secret', type: 'Opaque',
        metadata: { name: 'db', namespace: 'his' },
        empty: [], nothing: null, px: 0, flag: false,
      },
      // kind khác + data nghiệp vụ + GUID/số liệu.
      {
        kind: 'Service', data: { xm: 'Nguyễn Văn A', px: 0 },
        id: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
      },
      {
        data:
          'apiVersion: v1\nkind: ConfigMap\ndata:\n' +
          '  app.mode: production\n  log.level: info\n',
      },
      // Nhật ký nhắc Secret/kind trong văn xuôi không chặn oan.
      { data: '2027-01-01T08:00:00 INFO kind=Secret metadata ok px=0' },
      {
        data: [
          { time: '2027-01-01T08:00:00', level: 'info', message: 'GetAppToken thành công', px: 0, flag: false, empty: [], nothing: null },
          { time: '2027-01-01T08:01:00', level: 'info', message: 'Khoa nội — Nguyễn Văn A', px: 0 },
        ],
      },
    ];
    for (const payload of benignCases) expectBenign(payload);
  });

  it('Proxy giấu kind/stringData fail-closed; GetAppToken + limit=100 giữ nguyên', () => {
    const hiddenData = new Proxy(
      { kind: 'Secret', stringData: { note: SECRET } },
      {
        ownKeys: () => ['kind'],
        getOwnPropertyDescriptor: (target, prop) =>
          prop === 'kind'
            ? { enumerable: true, configurable: true, value: target.kind }
            : undefined,
      },
    );
    expect(hasNonNullSecretField({ meta: hiddenData })).toBe(true);
    expect(JSON.stringify(stripPayload({ meta: hiddenData }))).not.toContain(SECRET);

    const hiddenKind = new Proxy(
      { kind: 'Secret', stringData: { note: SECRET } },
      {
        ownKeys: () => ['stringData'],
        getOwnPropertyDescriptor: (target, prop) =>
          prop === 'stringData'
            ? { enumerable: true, configurable: true, value: target.stringData }
            : undefined,
      },
    );
    expect(hasNonNullSecretField({ meta: hiddenKind })).toBe(true);

    // GetAppToken Token JWT hợp lệ không chặn oan (vòng 23),
    // Secret/khóa ngắn kèm theo vẫn fail-closed.
    const b64url = (s: string) => Buffer.from(s).toString('base64url');
    const fakeJwt =
      `${b64url('{"alg":"HS256","typ":"JWT"}')}.` +
      `${b64url('{"aud":"API.Manage","exp":9999999999}')}.` +
      b64url('fake-signature-not-real');
    expect(AppTokenSchema.parse({ Token: fakeJwt }).Token).toBe(fakeJwt);
    expect(
      AppTokenSchema.safeParse({
        Token: fakeJwt,
        meta: { kind: 'Secret', stringData: { note: SECRET } },
      }).success,
    ).toBe(false);
    expect(
      AppTokenSchema.safeParse({ Token: fakeJwt, pass: SECRET }).success,
    ).toBe(false);

    // Lưới người dùng limit=100 thật qua schema; một dòng chứa
    // Secret bị chặn (hai màn từng 502 không hồi quy).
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
          i === 99
            ? { ...r, meta: { kind: 'Secret', stringData: { note: SECRET } } }
            : r,
        ),
      }),
    ).toThrow();
  }, 30_000);
});
