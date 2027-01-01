import { describe, expect, it } from 'vitest';
import { AppTokenSchema } from '@/lib/manage-api';
import { QcItemSchema } from '@/lib/mrqc-api';
import {
  hasNonNullSecretField,
  stripPayload,
} from '@/lib/strip-payload';
import { SysUserPageDataSchema } from '@/lib/users';

/**
 * mrqc vòng 31 S4 — residual vòng 30 (ghi rõ trong test r30):
 * container secret-manager theo ngữ cảnh mà giá trị bí mật nằm ở
 * khóa tùy ý/generic nên scanner theo tên khóa cho qua nguyên vẹn:
 * HashiCorp Vault KV (data.data/data khóa tùy ý + lease/request),
 * AWS SSM Parameter Type=SecureString + Value, GCP Secret Manager
 * payload.data (+dataCrc32c / name .../secrets/.../versions/...),
 * Azure Key Vault value + id ...vault.azure.net/secrets/... và
 * SealedSecret spec.encryptedData khóa tùy ý. Nay nhận diện theo
 * ngữ cảnh mạnh của từng container rồi fail-closed; parameter
 * String/StringList, payload topic, id keys/, data.data nghiệp vụ
 * thiếu dấu Vault, request_id đơn lẻ, giá trị null, GUID/số liệu,
 * []/0/null/false, GetAppToken Token JWT, lưới người dùng
 * limit=100 và nhật ký lành tính giữ nguyên, không chặn oan.
 * Residual: Docker secret/config inspect cùng hình dạng không
 * phân biệt được nên chưa đóng.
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

const vaultKv2 = {
  request_id: 'req-1',
  lease_id: '',
  renewable: false,
  lease_duration: 0,
  data: {
    data: { username: 'admin', config: SECRET },
    metadata: {
      created_time: '2027-01-01T00:00:00Z',
      deletion_time: '',
      destroyed: false,
      version: 1,
    },
  },
  wrap_info: null,
  warnings: null,
  auth: null,
};

describe('mrqc r31 s4 — secret-manager container Vault/SSM/GCP/Azure/Sealed', () => {
  it('Vault KV + AWS SSM SecureString bị chặn/strip đúng giá trị', () => {
    const cases: unknown[] = [
      vaultKv2,
      // Vault KV v1: data khóa tùy ý + dấu lease/request.
      {
        request_id: 'req-2',
        lease_id: 'lease-1',
        lease_duration: 3600,
        renewable: true,
        data: { username: 'admin', config: SECRET },
      },
      { meta: { item: vaultKv2 } },
      {
        data: new Map<string, unknown>([
          ['request_id', 'req-3'],
          ['lease_id', 'lease-2'],
          ['data', { config: SECRET }],
        ]),
      },
      // AWS SSM SecureString đơn + trong Parameters lẫn String.
      {
        Parameter: {
          Name: '/his/db', Type: 'SecureString', Value: SECRET,
          Version: 1, DataType: 'text',
        },
      },
      {
        Parameters: [
          { Name: '/his/mode', Type: 'String', Value: 'production' },
          { Name: '/his/db', Type: 'SecureString', Value: SECRET },
        ],
      },
      { name: '/his/db', type: 'securestring', value: SECRET },
      // Chuỗi JSON/trùng khóa che data/base64.
      { data: JSON.stringify(vaultKv2) },
      {
        data:
          '{"request_id":"r","lease_id":"l",' +
          `"data":{"data":{"config":"${SECRET}"},"metadata":{"destroyed":false,"version":1}},` +
          '"data":{"data":{"config":null},"metadata":{"destroyed":false,"version":1}}}',
      },
      {
        data: `{"Type":"SecureString","Type":"String","Value":"${SECRET}"}`,
      },
      {
        data: b64(JSON.stringify({
          Name: '/his/db', Type: 'SecureString', Value: SECRET,
        })),
      },
      // YAML Vault KV v2 + SSM; TOML SSM.
      {
        data:
          'request_id: req-1\nlease_id: lease-1\nlease_duration: 0\n' +
          'data:\n  data:\n    username: admin\n' +
          `    config: ${SECRET}\n` +
          '  metadata:\n    destroyed: false\n    version: 1\n',
      },
      {
        data:
          'Parameter:\n  Name: /his/db\n  Type: SecureString\n' +
          `  Value: ${SECRET}\n  Version: 1\n`,
      },
      {
        data:
          '[Parameter]\nName = "/his/db"\nType = "SecureString"\n' +
          `Value = "${SECRET}"\n`,
      },
    ];
    for (const payload of cases) expectBlocked(payload);

    // Strip chỉ null giá trị bí mật, giữ metadata/khóa +
    // []/0/null/false ngoài container; preserve không cứu được.
    expect(
      stripPayload({
        ...vaultKv2,
        empty: [], nothing: null, px: 0, flag: false,
      }),
    ).toEqual({
      ...vaultKv2,
      data: {
        data: { username: null, config: null },
        metadata: vaultKv2.data.metadata,
      },
      empty: [], nothing: null, px: 0, flag: false,
    });
    expect(
      stripPayload(
        { Name: '/his/db', Type: 'SecureString', Value: SECRET, Version: 1 },
        ['value'],
      ),
    ).toEqual({ Name: '/his/db', Type: 'SecureString', Value: null, Version: 1 });
    expect(
      QcItemSchema.safeParse({
        Id: 1, Name: 'A',
        data: { Name: '/his/db', Type: 'SecureString', Value: SECRET },
      }).success,
    ).toBe(false);

    // 0/false/[] trong container vẫn fail-closed; null lành tính.
    for (const value of [[], 0, false]) {
      expect(
        hasNonNullSecretField({ Type: 'SecureString', Value: value }),
      ).toBe(true);
      expect(
        hasNonNullSecretField({
          request_id: 'r', lease_id: 'l', data: { config: value },
        }),
      ).toBe(true);
    }
    expectBenign({
      request_id: 'r', lease_id: 'l',
      data: { config: null }, px: 0, empty: [], flag: false,
    });
    expectBenign({ Type: 'SecureString', Value: null, px: 0 });
  });

  it('GCP/Azure/SealedSecret bị chặn/strip, container lành tính giữ nguyên', () => {
    const cases: unknown[] = [
      // GCP Secret Manager: name secrets/versions + payload.data.
      {
        name: 'projects/123/secrets/db/versions/1',
        payload: { data: b64(SECRET), dataCrc32c: '123456' },
      },
      { meta: { payload: { data: SECRET, dataCrc32c: '42' } } },
      // Azure Key Vault secret bundle: value + id secrets/.
      {
        value: SECRET,
        id: 'https://his.vault.azure.net/secrets/db/abc123',
        attributes: { enabled: true, recoveryLevel: 'Recoverable' },
        contentType: 'text/plain',
      },
      // SealedSecret encryptedData khóa tùy ý + encryptedData trần.
      {
        apiVersion: 'bitnami.com/v1alpha1',
        kind: 'SealedSecret',
        metadata: { name: 'db', namespace: 'his' },
        spec: {
          encryptedData: { username: 'AgBy3i4OJSWK', config: SECRET },
          template: { metadata: { name: 'db' }, type: 'Opaque' },
        },
      },
      { meta: { encryptedData: { config: SECRET } } },
      // Chuỗi JSON/base64 + YAML GCP/Azure/Sealed + TOML Sealed.
      {
        data: JSON.stringify({
          name: 'projects/123/secrets/db/versions/1',
          payload: { data: SECRET, dataCrc32c: '42' },
        }),
      },
      {
        data: b64(JSON.stringify({
          value: SECRET,
          id: 'https://his.vault.azure.net/secrets/db/abc123',
        })),
      },
      {
        data:
          'name: projects/123/secrets/db/versions/1\n' +
          `payload:\n  data: ${b64(SECRET)}\n  dataCrc32c: "42"\n`,
      },
      {
        data:
          `value: ${SECRET}\n` +
          'id: https://his.vault.azure.net/secrets/db/abc123\n' +
          'attributes:\n  enabled: true\n',
      },
      {
        data:
          'apiVersion: bitnami.com/v1alpha1\nkind: SealedSecret\n' +
          'metadata:\n  name: db\nspec:\n  encryptedData:\n' +
          `    config: ${SECRET}\n  template:\n    type: Opaque\n`,
      },
      {
        data:
          'kind = "SealedSecret"\n[spec.encryptedData]\n' +
          `config = "${SECRET}"\n`,
      },
    ];
    for (const payload of cases) expectBlocked(payload);

    expect(
      stripPayload({
        name: 'projects/123/secrets/db/versions/1',
        payload: { data: SECRET, dataCrc32c: '42' },
        empty: [], nothing: null, px: 0, flag: false,
      }),
    ).toEqual({
      name: 'projects/123/secrets/db/versions/1',
      payload: { data: null, dataCrc32c: '42' },
      empty: [], nothing: null, px: 0, flag: false,
    });
    expect(
      stripPayload({
        value: SECRET,
        id: 'https://his.vault.azure.net/secrets/db/abc123',
        attributes: { enabled: true },
      }),
    ).toEqual({
      value: null,
      id: 'https://his.vault.azure.net/secrets/db/abc123',
      attributes: { enabled: true },
    });

    for (const value of [[], 0, false]) {
      expect(
        hasNonNullSecretField({ payload: { data: value, dataCrc32c: '42' } }),
      ).toBe(true);
      expect(
        hasNonNullSecretField({
          value,
          id: 'https://his.vault.azure.net/secrets/db/abc123',
        }),
      ).toBe(true);
      expect(
        hasNonNullSecretField({ encryptedData: { config: value } }),
      ).toBe(true);
    }

    const benignCases: unknown[] = [
      // SSM String/StringList là cấu hình thường.
      { Name: '/his/mode', Type: 'String', Value: 'production', Version: 2 },
      { Name: '/his/hosts', Type: 'StringList', Value: 'a,b', px: 0 },
      {
        data:
          'Parameter:\n  Name: /his/mode\n  Type: String\n' +
          '  Value: production\n',
      },
      // data.data nghiệp vụ thiếu dấu Vault + request_id đơn lẻ.
      {
        data: {
          data: { xm: 'Nguyễn Văn A', px: 0 },
          metadata: { version: 1, created_time: '2027-01-01T00:00:00Z' },
        },
        empty: [], nothing: null, flag: false,
      },
      { request_id: 'req-9', data: { xm: 'Nguyễn Văn A', px: 0 } },
      // GCP topic payload + payload.data trần không ngữ cảnh.
      {
        name: 'projects/123/topics/qc-events',
        payload: { data: b64('hello'), attributes: { px: '0' } },
      },
      { payload: { data: 'nội dung nghiệp vụ', px: 0 } },
      // Azure key bundle id keys/ + value/id generic.
      {
        value: 'production',
        id: 'https://his.vault.azure.net/keys/signing/abc123',
        attributes: { enabled: true },
      },
      { value: 'production', id: 'https://example.test/secrets/db', px: 0 },
      // SealedSecret không giá trị + encryptedData null.
      {
        kind: 'SealedSecret',
        spec: { encryptedData: { config: null }, template: { type: 'Opaque' } },
        empty: [], nothing: null, px: 0, flag: false,
      },
      // Nhật ký nhắc Vault/SecureString trong văn xuôi.
      { data: '2027-01-01T08:00:00 INFO Vault lease ok SecureString loaded px=0' },
      {
        data: [
          { time: '2027-01-01T08:00:00', level: 'info', message: 'GetAppToken thành công', px: 0, flag: false, empty: [], nothing: null },
          { time: '2027-01-01T08:01:00', level: 'info', message: 'Khoa nội — Nguyễn Văn A', px: 0 },
        ],
      },
      {
        id: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
        empty: [], nothing: null, px: 0, flag: false,
      },
    ];
    for (const payload of benignCases) expectBenign(payload);
  });

  it('Proxy giấu một phía container fail-closed; GetAppToken + limit=100 giữ nguyên', () => {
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

    // Giấu Value khi Type hiện / giấu Type khi Value hiện (SSM).
    expect(
      hasNonNullSecretField({
        meta: hide(
          { Name: '/his/db', Type: 'SecureString', Value: SECRET },
          ['Name', 'Type'],
        ),
      }),
    ).toBe(true);
    expect(
      hasNonNullSecretField({
        meta: hide(
          { Name: '/his/db', Type: 'SecureString', Value: SECRET },
          ['Name', 'Value'],
        ),
      }),
    ).toBe(true);
    // Giấu payload khi name secrets hiện (GCP).
    expect(
      hasNonNullSecretField({
        meta: hide(
          {
            name: 'projects/123/secrets/db/versions/1',
            payload: { data: SECRET, dataCrc32c: '42' },
          },
          ['name'],
        ),
      }),
    ).toBe(true);
    // Giấu spec khi kind SealedSecret hiện.
    const hiddenSpec = hide(
      {
        kind: 'SealedSecret',
        spec: { encryptedData: { config: SECRET } },
      },
      ['kind'],
    );
    expect(hasNonNullSecretField({ meta: hiddenSpec })).toBe(true);
    expect(
      JSON.stringify(stripPayload({ meta: hiddenSpec })),
    ).not.toContain(SECRET);

    // GetAppToken Token JWT hợp lệ không chặn oan (vòng 23),
    // container bí mật kèm theo vẫn fail-closed.
    const b64url = (s: string) => Buffer.from(s).toString('base64url');
    const fakeJwt =
      `${b64url('{"alg":"HS256","typ":"JWT"}')}.` +
      `${b64url('{"aud":"API.Manage","exp":9999999999}')}.` +
      b64url('fake-signature-not-real');
    expect(AppTokenSchema.parse({ Token: fakeJwt }).Token).toBe(fakeJwt);
    expect(
      AppTokenSchema.safeParse({
        Token: fakeJwt,
        meta: { Type: 'SecureString', Value: SECRET },
      }).success,
    ).toBe(false);

    // Lưới người dùng limit=100 thật qua schema; một dòng chứa
    // SecureString bị chặn (hai màn từng 502 không hồi quy).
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
            ? { ...r, meta: { Type: 'SecureString', Value: SECRET } }
            : r,
        ),
      }),
    ).toThrow();
  }, 30_000);
});
