import { describe, expect, it } from 'vitest';
import { QcItemSchema } from '@/lib/mrqc-api';
import { hasNonNullSecretField, stripPayload } from '@/lib/strip-payload';

/**
 * mrqc vòng 26 S4 — cặp tên–giá trị GIÁN TIẾP còn sót sau vòng
 * 25: tên credential không nằm ở khóa mà nằm ở GIÁ TRỊ của field
 * tên (name/key/field/header/code/path) và bí mật nằm ở field
 * giá trị kề (value/content/defaultValue), dạng object cấu hình/
 * header/env/JSON Patch, tuple ['token', bí mật], chuỗi JSON của
 * chúng, YAML list name/value kiểu k8s env, HTML dl dt/dd và
 * hàng bảng khóa–giá trị, XML entry/property và phần tử
 * name/value. Scanner khóa trực tiếp không thấy khóa credential
 * nào nên guard/schema/strip từng cho qua nguyên vẹn. Nay
 * fail-closed mọi cửa, strip null đúng phía giá trị và giữ phía
 * tên/phần lành tính. KHÔNG phá lành tính: tên credential giá
 * trị null, metadata pinLength/shipping, tên nghiệp vụ với
 * []/0/null/false thật và nội dung lành tính giữ nguyên văn.
 */
const SECRET = 'SECRETVAL';
const benign = {
  name: 'Hạng mục', score: 0, flag: false, empty: [], nothing: null,
};

const b64 = (s: string) => Buffer.from(s, 'utf8').toString('base64');
const rot13 = (s: string) =>
  s.replace(/[a-zA-Z]/g, (ch) => {
    const base = ch <= 'Z' ? 65 : 97;
    return String.fromCharCode(((ch.charCodeAt(0) - base + 13) % 26) + base);
  });

function expectBlockedText(data: string) {
  expect(hasNonNullSecretField({ data }), data).toBe(true);
  const out = stripPayload({ xm: 'A', data }).data as string;
  expect(out, data).not.toContain(SECRET);
  expect(out, data).not.toContain('123456');
  expect(hasNonNullSecretField({ data: out }), data).toBe(false);
  return out;
}

function expectBenignText(data: string) {
  expect(hasNonNullSecretField({ ...benign, data }), data).toBe(false);
  expect(stripPayload({ data }).data, data).toBe(data);
}

describe('mrqc r26 s4 — cặp tên–giá trị gián tiếp không lách', () => {
  it('object name/key/field/header/code/path + value/content/default', () => {
    const cases: unknown[] = [
      { data: [{ name: 'token', value: SECRET }, { name: 'xm', value: 'A' }] },
      { data: [{ key: 'token', value: SECRET }] },
      { data: [{ name: 'Authorization', value: `Bearer ${SECRET}` }] },
      { data: [{ headerName: 'X-Api-Key', value: SECRET }] },
      { data: [{ fieldName: 'apiKey', defaultValue: SECRET }] },
      { data: [{ code: 'sessionId', value: SECRET }] },
      { data: [{ key: 'matKhau', content: SECRET }] },
      { data: [{ Name: 'otp', Value: 123456 }] },
      { data: [{ op: 'replace', path: '/token', value: SECRET }] },
      { data: [{ op: 'replace', path: '/a/b/token', value: SECRET }] },
      { data: [{ name: 'token', values: [SECRET] }] },
      { data: { config: { name: 'token', value: { nested: SECRET } } } },
      // Chuỗi JSON / mã hóa của cùng cặp gián tiếp.
      { data: JSON.stringify([{ name: 'token', value: SECRET }]) },
      { data: rot13(JSON.stringify([{ name: 'token', value: SECRET }])) },
      { data: b64(JSON.stringify([{ name: 'token', value: SECRET }])) },
      // Khóa trùng che phía tên/giá trị trong văn bản JSON gốc.
      { data: `{"name":"token","name":"xm","value":"${SECRET}"}` },
      { data: `{"name":"token","value":"${SECRET}","value":null}` },
    ];
    for (const payload of cases) {
      expect(hasNonNullSecretField(payload), JSON.stringify(payload)).toBe(true);
      const out = stripPayload(payload);
      expect(JSON.stringify(out), JSON.stringify(payload)).not.toContain(SECRET);
      expect(JSON.stringify(out)).not.toContain('123456');
      expect(hasNonNullSecretField(out)).toBe(false);
    }

    expect(
      stripPayload({
        data: [
          { name: 'token', value: SECRET },
          { name: 'xm', value: 'A' },
          { name: 'px', value: 0 },
        ],
      }),
    ).toEqual({
      data: [
        { name: 'token', value: null },
        { name: 'xm', value: 'A' },
        { name: 'px', value: 0 },
      ],
    });
    expect(
      QcItemSchema.safeParse({
        Id: 1, Name: 'A',
        data: [{ name: 'token', value: SECRET }],
      }).success,
    ).toBe(false);

    const benignCases: unknown[] = [
      { data: [{ name: 'token', value: null }, { name: 'xm', value: 'A' }] },
      { data: [{ name: 'pinLength', value: 6 }, { name: 'shipping', value: false }] },
      { data: [{ name: 'xm', value: 0 }, { name: 'flag', value: false }] },
      { data: [{ name: 'empty', value: [] }, { name: 'nothing', value: null }] },
      { data: [{ name: 'Khoa nội', value: 'KN01' }, { code: 'KN01', value: 'A' }] },
      { data: [{ op: 'replace', path: '/xm', value: 0 }] },
      { data: [{ name: 'A', value: 'token' }] },
      { data: JSON.stringify([{ name: 'token', value: null }]) },
    ];
    for (const payload of benignCases) {
      expect(hasNonNullSecretField(payload), JSON.stringify(payload)).toBe(false);
      expect(stripPayload(payload)).toEqual(payload);
    }
  });

  it('tuple [tên credential, bí mật] mọi cấp', () => {
    const cases: unknown[] = [
      { data: [['token', SECRET], ['xm', 'A']] },
      { data: [['Authorization', `Bearer ${SECRET}`]] },
      { data: [['otp', 123456]] },
      { data: { entries: [['matKhau', SECRET]] } },
      { data: JSON.stringify([['token', SECRET], ['xm', 'A']]) },
    ];
    for (const payload of cases) {
      expect(hasNonNullSecretField(payload), JSON.stringify(payload)).toBe(true);
      const out = stripPayload(payload);
      expect(JSON.stringify(out)).not.toContain(SECRET);
      expect(JSON.stringify(out)).not.toContain('123456');
      expect(hasNonNullSecretField(out)).toBe(false);
    }
    expect(
      stripPayload({
        data: [
          ['token', SECRET], ['xm', 'A'], ['px', 0],
          ['flag', false], ['empty', []], ['nothing', null],
        ],
      }),
    ).toEqual({
      data: [
        ['token', null], ['xm', 'A'], ['px', 0],
        ['flag', false], ['empty', []], ['nothing', null],
      ],
    });

    const benignCases: unknown[] = [
      { data: [['token', null], ['xm', 'A'], ['px', 0]] },
      { data: [['pinLength', 6], ['shipping', false], ['empty', []]] },
      { data: [['A', 'B'], ['C', 0]] },
    ];
    for (const payload of benignCases) {
      expect(hasNonNullSecretField(payload), JSON.stringify(payload)).toBe(false);
      expect(stripPayload(payload)).toEqual(payload);
    }
  });

  it('văn bản YAML name/value, HTML dl/hàng bảng, XML entry/name-value', () => {
    const cases = [
      `env:\n  - name: TOKEN\n    value: ${SECRET}\n  - name: XM\n    value: A`,
      `env:\n  - value: ${SECRET}\n    name: token\n  - name: px\n    value: 0`,
      `name: token\nvalue: ${SECRET}`,
      `<dl><dt>token</dt><dd>${SECRET}</dd><dt>xm</dt><dd>A</dd></dl>`,
      `<table><tr><th>token</th><td>${SECRET}</td></tr>` +
        `<tr><th>xm</th><td>A</td></tr></table>`,
      `<table><tr><td>otp</td><td>123456</td></tr></table>`,
      `<entry key="token">${SECRET}</entry>`,
      `<property name="token"><value>${SECRET}</value></property>`,
      `<entry><name>token</name><value>${SECRET}</value></entry>`,
      `<token value="${SECRET}"/>`,
      rot13(`env:\n  - name: TOKEN\n    value: ${SECRET}`),
      b64(`<dl><dt>token</dt><dd>${SECRET}</dd></dl>`),
    ];
    for (const data of cases) expectBlockedText(data);

    expect(
      stripPayload({
        data: `env:\n  - name: TOKEN\n    value: ${SECRET}\n  - name: XM\n    value: A`,
      }).data,
    ).toBe('env:\n  - name: TOKEN\n    value: null\n  - name: XM\n    value: A');
    expect(
      stripPayload({
        data: `<dl><dt>token</dt><dd>${SECRET}</dd><dt>xm</dt><dd>A</dd></dl>`,
      }).data,
    ).toBe('<dl><dt>token</dt><dd>null</dd><dt>xm</dt><dd>A</dd></dl>');
    expect(
      stripPayload({ data: `<entry key="token">${SECRET}</entry>` }).data,
    ).toBe('<entry key="token">null</entry>');

    const benignCases = [
      'env:\n  - name: TOKEN\n    value: null\n  - name: XM\n    value: A',
      'env:\n  - name: pinLength\n    value: 6\n  - name: shipping\n    value: false',
      'name: xm\nvalue: A\npx: 0',
      '<dl><dt>token</dt><dd>null</dd><dt>xm</dt><dd>A</dd></dl>',
      '<table><tr><th>token</th><td>null</td></tr>' +
        '<tr><th>xm</th><td>A</td></tr></table>',
      '<entry key="token">null</entry>',
      '<entry><name>xm</name><value>A</value></entry>',
      '<token value="null"/>',
      '<p>Ghi chú: token=null, session: không có</p>',
    ];
    for (const data of benignCases) expectBenignText(data);
    expect(hasNonNullSecretField(benign)).toBe(false);
    expect(stripPayload(benign)).toEqual(benign);
  });
});
