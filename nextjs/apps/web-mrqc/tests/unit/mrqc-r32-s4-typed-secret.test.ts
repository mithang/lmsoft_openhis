import { describe, expect, it } from 'vitest';
import { AppTokenSchema } from '@/lib/manage-api';
import { QcItemSchema } from '@/lib/mrqc-api';
import {
  hasNonNullSecretField,
  stripPayload,
} from '@/lib/strip-payload';
import { SysUserPageDataSchema } from '@/lib/users';

/**
 * mrqc vòng 32 S4 — residual họ descriptor tự khai báo nhạy cảm:
 * giá trị bí mật nằm ở khóa generic (value/content/data/key/
 * defaultValue) còn dấu nhạy cảm nằm ở field anh em
 * ({value, sensitive:true}, {type:'password'|'secret'|'CONCEALED',
 * value}, {masked:true, key/value}) nên scanner theo tên khóa cho
 * qua nguyên vẹn. Nay nhận diện marker + giá trị generic cùng
 * object rồi fail-closed mọi cửa (guard/strip/schema, JSON trùng
 * khóa/base64/một-nháy, YAML/TOML, query, XML, Map/prototype/
 * function, Proxy giấu một phía). sensitive:false/masked:false,
 * type lành tính, giá trị null, marker không kèm giá trị generic,
 * anh em khác object, []/0/null/false ngoài descriptor,
 * GetAppToken Token JWT, lưới người dùng limit=100 và nhật ký
 * lành tính giữ nguyên, không chặn oan.
 * Residual: descriptor chỉ khai báo bằng nhãn tự do không thuộc
 * tập marker (vd note:'nhạy cảm') cùng hình dạng lành tính nên
 * chưa đóng.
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

describe('mrqc r32 s4 — descriptor sensitive/masked/type + giá trị generic', () => {
  it('object/Map/prototype/function bị chặn/strip đúng giá trị generic', () => {
    const cases: unknown[] = [
      { value: SECRET, sensitive: true },
      { sensitive: true, value: SECRET },
      { isSensitive: true, content: SECRET },
      { sensitive: 'true', data: SECRET },
      { sensitive: 1, defaultValue: SECRET },
      { masked: true, value: SECRET },
      { masked: true, key: SECRET },
      { isMasked: true, key: SECRET, label: 'Khóa' },
      { secret: true, value: SECRET },
      { confidential: true, value: SECRET },
      { type: 'password', value: SECRET },
      { type: 'secret', value: SECRET },
      { type: 'CONCEALED', value: SECRET },
      { type: 'Password', content: SECRET },
      { fieldType: 'password', value: SECRET },
      { inputType: 'password', value: SECRET },
      { kind: 'secret', data: SECRET },
      { classification: 'confidential', value: SECRET },
      { sensitivity: 'sensitive', value: SECRET },
      { meta: { item: { type: 'password', value: SECRET } } },
      {
        fields: [
          { name: 'xm', type: 'text', value: 'Nguyễn Văn A' },
          { name: 'cfg', sensitive: true, value: SECRET },
        ],
      },
      {
        data: new Map<string, unknown>([
          ['sensitive', true],
          ['value', SECRET],
        ]),
      },
      Object.assign(Object.create({ sensitive: true }), { value: SECRET }),
      Object.assign(Object.create({ value: SECRET }), { masked: true }),
    ];
    for (const payload of cases) expectBlocked(payload);

    const fn = Object.assign(() => null, { sensitive: true, value: SECRET });
    expect(hasNonNullSecretField({ meta: fn })).toBe(true);
    expect(JSON.stringify(stripPayload({ meta: fn }))).not.toContain(SECRET);

    // Strip chỉ null giá trị generic, giữ marker/metadata +
    // []/0/null/false ngoài descriptor; preserve không cứu được.
    expect(
      stripPayload({
        name: 'cfg', sensitive: true, value: SECRET,
        empty: [], nothing: null, px: 0, flag: false,
      }),
    ).toEqual({
      name: 'cfg', sensitive: true, value: null,
      empty: [], nothing: null, px: 0, flag: false,
    });
    expect(
      stripPayload({ type: 'password', value: SECRET }, ['value']),
    ).toEqual({ type: 'password', value: null });
    expect(
      QcItemSchema.safeParse({
        Id: 1, Name: 'A',
        data: { sensitive: true, value: SECRET },
      }).success,
    ).toBe(false);

    // 0/false/[] ở phía giá trị vẫn fail-closed; null lành tính.
    for (const value of [[], 0, false]) {
      expect(hasNonNullSecretField({ sensitive: true, value })).toBe(true);
      expect(hasNonNullSecretField({ type: 'secret', value })).toBe(true);
      expect(hasNonNullSecretField({ masked: true, key: value })).toBe(true);
    }
    expectBenign({
      sensitive: true, value: null, px: 0, empty: [], flag: false,
    });
    expectBenign({ type: 'password', value: null, px: 0 });
    expectBenign({ masked: true, key: null, value: null });
  });

  it('chuỗi JSON/trùng khóa/base64/YAML/TOML/query/XML bị chặn, lành tính giữ nguyên', () => {
    const cases: unknown[] = [
      { data: JSON.stringify({ sensitive: true, value: SECRET }) },
      { data: JSON.stringify({ type: 'CONCEALED', value: SECRET }) },
      // Khóa trùng che marker phía sau.
      {
        data:
          `{"sensitive":true,"value":"${SECRET}","sensitive":false}`,
      },
      {
        data:
          `{"type":"password","value":"${SECRET}","type":"text"}`,
      },
      {
        data:
          `{"masked":true,"key":"${SECRET}","masked":false}`,
      },
      { data: b64(JSON.stringify({ masked: true, value: SECRET })) },
      { data: `{'sensitive':true,'value':'${SECRET}'}` },
      // YAML cả hai thứ tự + mục danh sách; TOML section.
      { data: `sensitive: true\nvalue: ${SECRET}\n` },
      { data: `value: ${SECRET}\ntype: password\n` },
      { data: `- name: cfg\n  masked: true\n  key: ${SECRET}\n` },
      { data: `[field]\ntype = "secret"\nvalue = "${SECRET}"\n` },
      // Query/form trọn chuỗi cả hai thứ tự.
      { data: `sensitive=true&value=${SECRET}` },
      { data: `value=${SECRET}&type=CONCEALED` },
      // XML phần tử anh em + thuộc tính marker/giá trị.
      {
        data:
          `<field><sensitive>true</sensitive>` +
          `<value>${SECRET}</value></field>`,
      },
      {
        data:
          `<field type="password"><value>${SECRET}</value></field>`,
      },
      { data: `<field masked="true" key="${SECRET}" />` },
    ];
    for (const payload of cases) expectBlocked(payload);

    const benignCases: unknown[] = [
      // Marker tắt / type lành tính / không kèm giá trị generic.
      { sensitive: false, value: 'production', px: 0 },
      { masked: false, key: 'username', value: 'Nguyễn Văn A' },
      { type: 'text', value: 'Nguyễn Văn A', px: 0 },
      { type: 'number', value: 0, empty: [], nothing: null, flag: false },
      {
        name: 'matKhau', type: 'password', label: 'Mật khẩu',
        required: true, px: 0,
      },
      { sensitive: true, label: 'Cấu hình nhạy cảm', px: 0 },
      { classification: 'public', value: 'production' },
      // Marker và giá trị ở hai object anh em khác nhau.
      { a: { sensitive: true }, b: { value: 'production', px: 0 } },
      [{ sensitive: true }, { value: 'production' }],
      [{ type: 'password' }, { value: 'production' }],
      // Chuỗi lành tính cùng họ.
      { data: 'sensitive: false\nvalue: production\n' },
      { data: 'type: text\nvalue: production\n' },
      { data: 'sensitive=false&value=production' },
      { data: '<field><sensitive>false</sensitive><value>production</value></field>' },
      // Nhật ký nhắc sensitive/password trong văn xuôi.
      { data: '2027-01-01T08:00:00 INFO sensitive field masked, password policy ok px=0' },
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

  it('Proxy giấu một phía descriptor fail-closed; GetAppToken + limit=100 giữ nguyên', () => {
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

    // Giấu value khi marker hiện / giấu marker khi value hiện.
    expect(
      hasNonNullSecretField({
        meta: hide({ sensitive: true, value: SECRET }, ['sensitive']),
      }),
    ).toBe(true);
    expect(
      hasNonNullSecretField({
        meta: hide({ sensitive: true, value: SECRET }, ['value']),
      }),
    ).toBe(true);
    expect(
      hasNonNullSecretField({
        meta: hide({ type: 'password', value: SECRET }, ['type']),
      }),
    ).toBe(true);
    const hiddenMarker = hide(
      { masked: true, key: SECRET },
      ['key'],
    );
    expect(hasNonNullSecretField({ meta: hiddenMarker })).toBe(true);
    expect(
      JSON.stringify(stripPayload({ meta: hiddenMarker })),
    ).not.toContain(SECRET);

    // GetAppToken Token JWT hợp lệ không chặn oan (vòng 23),
    // descriptor bí mật kèm theo vẫn fail-closed.
    const b64url = (s: string) => Buffer.from(s).toString('base64url');
    const fakeJwt =
      `${b64url('{"alg":"HS256","typ":"JWT"}')}.` +
      `${b64url('{"aud":"API.Manage","exp":9999999999}')}.` +
      b64url('fake-signature-not-real');
    expect(AppTokenSchema.parse({ Token: fakeJwt }).Token).toBe(fakeJwt);
    expect(
      AppTokenSchema.safeParse({
        Token: fakeJwt,
        meta: { sensitive: true, value: SECRET },
      }).success,
    ).toBe(false);

    // Lưới người dùng limit=100 thật qua schema; một dòng chứa
    // descriptor bị chặn (hai màn từng 502 không hồi quy).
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
            ? { ...r, meta: { type: 'secret', value: SECRET } }
            : r,
        ),
      }),
    ).toThrow();
  }, 30_000);
});
