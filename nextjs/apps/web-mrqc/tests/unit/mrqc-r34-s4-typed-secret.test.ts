import { describe, expect, it } from 'vitest';
import { AppTokenSchema } from '@/lib/manage-api';
import { QcItemSchema } from '@/lib/mrqc-api';
import {
  hasNonNullSecretField,
  stripPayload,
} from '@/lib/strip-payload';
import { SysUserPageDataSchema } from '@/lib/users';

/**
 * mrqc vòng 34 S4 — họ khóa riêng PGP/PEM thiếu END: PEM đầy đủ
 * BEGIN...END PRIVATE KEY đã đóng vòng 21 nhưng bản cắt cụt
 * (log/nhật ký cắt dòng, copy thiếu đuôi, END lệch nhãn/thiếu
 * gạch, PGP PRIVATE KEY BLOCK, OPENSSH/ENCRYPTED, header armor
 * Version/Proc-Type/DEK-Info + thân base64, checksum =xxxx)
 * lọt nguyên vẹn qua guard/strip/schema vì regex cũ đòi cặp
 * BEGIN/END khớp. Nay nhận diện marker BEGIN ... PRIVATE KEY
 * kèm vật liệu thân armor (hoặc DEK-Info) rồi fail-closed mọi
 * cửa (guard/strip/schema, JSON trùng khóa/base64/một-nháy,
 * YAML/query/XML, Map/prototype/function, Proxy giấu khóa
 * privateKey), strip thay đúng span armor giữ văn xuôi quanh.
 * PUBLIC KEY/CERTIFICATE/PGP PUBLIC KEY BLOCK, marker trần
 * không thân, thân null/[]/0/false/placeholder, []/0/null/false
 * ngoài armor, GetAppToken Token JWT, lưới người dùng limit=100
 * và nhật ký lành tính giữ nguyên.
 * Residual: cặp tên=giá trị trần giữa văn xuôi, URL query
 * credential trong văn xuôi và PGP MESSAGE là họ khác, chưa
 * đóng ở vòng này.
 */
const SECRET = 'SECRETVAL9x';
const b64 = (s: string) => Buffer.from(s, 'utf8').toString('base64');
const pem = (label = 'PRIVATE KEY') =>
  `-----BEGIN ${label}-----\n${SECRET}\n`;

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

describe('mrqc r34 s4 — khóa riêng PGP/PEM thiếu END', () => {
  it('PEM/PGP cắt cụt mọi nhãn/văn xuôi/Map/prototype/function bị chặn, strip đúng span', () => {
    const cases: unknown[] = [
      { note: pem() },
      { note: pem('RSA PRIVATE KEY') },
      { note: pem('EC PRIVATE KEY') },
      { note: pem('OPENSSH PRIVATE KEY') },
      { note: pem('ENCRYPTED PRIVATE KEY') },
      { note: `-----BEGIN PGP PRIVATE KEY BLOCK-----\n\n${SECRET}\n` },
      {
        note:
          '-----BEGIN PGP PRIVATE KEY BLOCK-----\n' +
          `Version: GnuPG v2\nComment: khoa ky\n\n${SECRET}\n=AbC1\n`,
      },
      {
        note:
          '-----BEGIN RSA PRIVATE KEY-----\n' +
          'Proc-Type: 4,ENCRYPTED\n' +
          'DEK-Info: AES-128-CBC,0123456789ABCDEF0123456789ABCDEF\n\n' +
          `${SECRET}\n`,
      },
      // Cắt cụt ngay sau DEK-Info (IV) vẫn là vật liệu khóa.
      {
        note:
          '-----BEGIN RSA PRIVATE KEY-----\n' +
          'Proc-Type: 4,ENCRYPTED\n' +
          `DEK-Info: AES-128-CBC,${SECRET}\n`,
      },
      { note: `-----begin private key-----\n${SECRET}` },
      { note: `---BEGIN   PRIVATE   KEY---\n${SECRET}` },
      { note: `-----BEGIN PRIVATE KEY\n${SECRET}` },
      { note: `-----BEGIN PRIVATE KEY-----\\n${SECRET}\\n` },
      { note: `-----BEGIN PRIVATE KEY-----\r\n${SECRET}\r\n` },
      { note: `khóa ký: -----BEGIN RSA PRIVATE KEY----- ${SECRET} hết` },
      { note: 'ghi chú `-----BEGIN PRIVATE KEY-----\n' + SECRET + '`' },
      // END lệch nhãn / thiếu gạch / chữ thường không cứu được.
      { note: `${pem()}-----END PUBLIC KEY-----\n` },
      { note: `${pem()}-----END PRIVATE KEY---\n` },
      { note: `${pem()}-----end private key-----\n` },
      { note: `${pem()}-----END PGP PRIVATE KEY BLOCK-----\n` },
      { meta: { item: { note: pem() } } },
      { items: ['lành tính', { note: pem('OPENSSH PRIVATE KEY') }] },
      {
        data: new Map<string, unknown>([['note', pem()]]),
      },
      Object.assign(Object.create({ note: pem() }), { px: 0 }),
    ];
    for (const payload of cases) expectBlocked(payload);

    const fn = Object.assign(() => null, { note: pem() });
    expect(hasNonNullSecretField({ meta: fn })).toBe(true);
    expect(JSON.stringify(stripPayload({ meta: fn }))).not.toContain(SECRET);

    // Strip chỉ thay span armor, giữ văn xuôi + []/0/null/false
    // ngoài armor; preserve không cứu được.
    expect(
      stripPayload({
        note: `trước\n${pem()}sau`,
        empty: [], nothing: null, px: 0, flag: false,
      }),
    ).toEqual({
      note: 'trước\nnull\nsau',
      empty: [], nothing: null, px: 0, flag: false,
    });
    expect(stripPayload({ note: pem() }, ['note'])).toEqual({
      note: 'null\n',
    });
    expect(
      QcItemSchema.safeParse({
        Id: 1, Name: 'A', data: { note: pem() },
      }).success,
    ).toBe(false);
  });

  it('chuỗi JSON/trùng khóa/base64/YAML/query/XML bị chặn, lành tính giữ nguyên', () => {
    const cases: unknown[] = [
      { data: JSON.stringify({ note: pem() }) },
      {
        data:
          `{"note":"-----BEGIN PRIVATE KEY-----\\n${SECRET}\\n",` +
          '"note":"lành tính"}',
      },
      { data: b64(JSON.stringify({ note: pem() })) },
      { data: `{'note':'-----BEGIN PRIVATE KEY-----\\n${SECRET}'}` },
      { data: `note: |\n  -----BEGIN PRIVATE KEY-----\n  ${SECRET}\npx: 0\n` },
      { data: `note=${encodeURIComponent(pem())}&px=0` },
      { data: `<note>-----BEGIN PRIVATE KEY-----\n${SECRET}</note>` },
      {
        data:
          '<note>-----BEGIN PGP PRIVATE KEY BLOCK-----\n\n' +
          `${SECRET}\n</note>`,
      },
    ];
    for (const payload of cases) expectBlocked(payload);

    const benignCases: unknown[] = [
      // Armor công khai không phải bí mật, cả khi cắt cụt.
      {
        note:
          '-----BEGIN PUBLIC KEY-----\nMFwwDQYJKoZIhvcNAQEBBQADSwAwSAJB\n' +
          '-----END PUBLIC KEY-----',
        px: 0,
      },
      { note: '-----BEGIN PUBLIC KEY-----\nMFwwDQYJKoZIhvcNAQEBBQADSwAwSAJB\n' },
      {
        note:
          '-----BEGIN CERTIFICATE-----\nMIIBszCCAVmgAwIBAgIUQ2VydA==\n' +
          '-----END CERTIFICATE-----',
      },
      { note: '-----BEGIN PGP PUBLIC KEY BLOCK-----\n\nmQINBFakePublic9x\n' },
      // Marker trần / thân vắng mặt / placeholder không vật liệu.
      { note: '-----BEGIN PRIVATE KEY-----', px: 0 },
      { note: '-----BEGIN PRIVATE KEY-----\nnull\n', flag: false },
      { note: '-----BEGIN PRIVATE KEY-----\n[]\n' },
      { note: '-----BEGIN PRIVATE KEY-----\n0\n' },
      { note: '-----BEGIN PRIVATE KEY-----\nfalse\n' },
      { note: '-----BEGIN PRIVATE KEY-----\n<your-private-key-here>\n' },
      { note: '-----BEGIN PRIVATE KEY-----\nREDACTED\n' },
      { note: '-----BEGIN PRIVATE KEY----- là marker mở đầu của khóa' },
      { note: 'private key phải cất trong HSM, không ghi vào nhật ký' },
      // Nhật ký + GUID + []/0/null/false lành tính.
      { data: '2027-01-01T08:00:00 INFO private key policy ok px=0' },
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

  it('Proxy giấu khóa privateKey fail-closed; GetAppToken + limit=100 giữ nguyên', () => {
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

    const hidden = hide({ privateKey: pem(), px: 0 }, ['px']);
    expect(hasNonNullSecretField({ meta: hidden })).toBe(true);
    expect(JSON.stringify(stripPayload({ meta: hidden }))).not.toContain(SECRET);

    // GetAppToken Token JWT hợp lệ không chặn oan (vòng 23),
    // armor cắt cụt kèm theo vẫn fail-closed.
    const b64url = (s: string) => Buffer.from(s).toString('base64url');
    const fakeJwt =
      `${b64url('{"alg":"HS256","typ":"JWT"}')}.` +
      `${b64url('{"aud":"API.Manage","exp":9999999999}')}.` +
      b64url('fake-signature-not-real');
    expect(AppTokenSchema.parse({ Token: fakeJwt }).Token).toBe(fakeJwt);
    expect(
      AppTokenSchema.safeParse({
        Token: fakeJwt,
        meta: { note: pem() },
      }).success,
    ).toBe(false);

    // Lưới người dùng limit=100 thật qua schema; một dòng chứa
    // armor cắt cụt bị chặn (hai màn từng 502 không hồi quy).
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
          i === 99 ? { ...r, meta: { note: pem() } } : r,
        ),
      }),
    ).toThrow();
  }, 30_000);
});
