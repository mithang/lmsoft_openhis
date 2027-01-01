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
 * mrqc vòng 41 S4 — họ dump credential Windows/AD định dạng cố
 * định trần (residual trực tiếp vòng 40: NTLM hex trần mơ hồ nên
 * không chặn, nhưng bố cục dump thì không mơ hồ): SAM/pwdump/
 * secretsdump user:RID:LM:NT:::, NetNTLMv1/v2 dạng Responder/
 * hashcat user::domain:challenge:proof:blob, Kerberos hashcat
 * $krb5asrep$/$krb5tgs$/$krb5pa$ và cached domain credential
 * $DCC2$<iter>#user#hash nằm dưới khóa lành tính/giữa văn xuôi/
 * log từng lọt nguyên vẹn vì không kèm tên credential và hash
 * vòng 40 không nhận các bố cục này. Đây là vật liệu credential
 * (pass-the-hash/offline cracking) nên fail-closed mọi cửa,
 * strip thay đúng đoạn dump giữ văn quanh (limit=100). Nhắc tên
 * giao thức, dòng passwd uid/gid, SAM rỗng cả LM+NT (hằng số
 * mật khẩu trống), placeholder x/0 lặp, bản cắt cụt, MAC/IPv6/
 * giờ/GUID, metadata, []/0/null/false, GetAppToken Token JWT,
 * lưới người dùng limit=100 và nhật ký lành tính giữ nguyên.
 */
const b64 = (s: string) => Buffer.from(s, 'utf8').toString('base64');

function expectBlocked(payload: unknown, secret: string) {
  expect(hasNonNullSecretField(payload), JSON.stringify(payload)).toBe(true);
  const out = stripPayload(payload);
  expect(JSON.stringify(out), JSON.stringify(payload)).not.toContain(secret);
  expect(hasNonNullSecretField(out)).toBe(false);
  return out;
}

function expectBenign(payload: unknown) {
  expect(hasNonNullSecretField(payload), JSON.stringify(payload)).toBe(false);
  expect(stripPayload(payload)).toEqual(payload);
}

// Fixture ghép mảnh: không commit chuỗi credential giả nguyên văn.
const LM = 'a1b2c3d4' + 'e5f60718' + '293a4b5c' + '6d7e8f90';
const NT = 'b2c3d4e5' + 'f6071829' + '3a4b5c6d' + '7e8f90a1';
const CHALLENGE = '11223344' + '55667788';
const PROOF = 'c3d4e5f6' + '0718293a' + '4b5c6d7e' + '8f90a1b2';
const RESP48 = PROOF + 'd4e5f607' + '18293a4b';
const BLOB = '01010000' + '00000000' + 'aabbccdd' + 'eeff0011'.repeat(6);
const EDATA = 'e5f60718' + '293a4b5c'.repeat(8);
const SAM = ['svc.backup', '1105', LM, NT, '', '', ''].join(':');
const SAM_DOMAIN = ['BV01\\svc.backup', '1105', LM, NT, '', '', ''].join(':');
const SAM_NT_ONLY = ['svc.backup', '1105', '', NT, '', '', ''].join(':');
const NETNTLM_V1 = ['svc.backup', '', 'BV01', RESP48, RESP48, CHALLENGE].join(':');
const NETNTLM_V2 = ['svc.backup', '', 'BV01', CHALLENGE, PROOF, BLOB].join(':');
const KRB_ASREP =
  '$krb5asrep$23$' + 'svc.backup@BV01.LOCAL:' + PROOF + '$' + EDATA;
const KRB_TGS =
  '$krb5tgs$23$*' + 'svc.backup$BV01.LOCAL$MSSQLSvc/db01*$' +
  PROOF + '$' + EDATA;
const KRB_PA =
  '$krb5pa$23$' + 'svc.backup$BV01.LOCAL$BV01.LOCALsvc.backup$' + EDATA;
const DCC2 = '$DCC2$10240#' + 'svc.backup#' + NT;

const DUMPS: Array<[string, string, string]> = [
  ['sam', SAM, NT],
  ['sam-domain', SAM_DOMAIN, NT],
  ['sam-nt-only', SAM_NT_ONLY, NT],
  ['netntlm-v1', NETNTLM_V1, RESP48],
  ['netntlm-v2', NETNTLM_V2, PROOF],
  ['krb5-asrep', KRB_ASREP, EDATA],
  ['krb5-tgs', KRB_TGS, EDATA],
  ['krb5-pa', KRB_PA, EDATA],
  ['dcc2', DCC2, NT],
];

describe('mrqc r41 s4 — dump credential Windows/AD định dạng cố định trần', () => {
  it('mọi định dạng dump trong văn xuôi/khóa lành tính bị chặn, strip đúng đoạn', () => {
    for (const [name, dump, secret] of DUMPS) {
      expectBlocked({ note: `dump ${name}: ${dump} hết` }, secret);
      expectBlocked({ meta: { item: { value: dump } } }, secret);
    }
    expectBlocked({ items: ['lành tính', { note: SAM }] }, NT);
    expectBlocked(
      { data: new Map<string, unknown>([['note', NETNTLM_V2]]) },
      PROOF,
    );
    expectBlocked(
      Object.assign(Object.create({ note: KRB_ASREP }), { px: 0 }),
      EDATA,
    );
    const fn = Object.assign(() => null, { note: SAM });
    expect(hasNonNullSecretField({ meta: fn })).toBe(true);
    expect(JSON.stringify(stripPayload({ meta: fn }))).not.toContain(NT);

    // Strip chỉ thay đoạn dump, giữ văn + []/0/null/false quanh.
    expect(
      stripPayload({
        note: `trước ${SAM} sau limit=100`,
        empty: [], nothing: null, px: 0, flag: false,
      }),
    ).toEqual({
      note: 'trước null sau limit=100',
      empty: [], nothing: null, px: 0, flag: false,
    });
    expect(
      QcItemSchema.safeParse({
        Id: 1, Name: 'A', data: { note: NETNTLM_V2 },
      }).success,
    ).toBe(false);
  });

  it('bọc JSON trùng khóa/base64/một-nháy/YAML/query/XML bị chặn', () => {
    const cases: Array<[unknown, string]> = [
      [{ data: JSON.stringify({ note: SAM }) }, NT],
      // Khóa trùng: dump trước, lành tính sau che bản parse.
      [{ data: `{"note":"${SAM}","note":"lành tính"}` }, NT],
      [{ data: `{'note':'${NETNTLM_V2}','note':'lành tính'}` }, PROOF],
      [{ data: b64(DCC2) }, NT],
      [{ data: b64(JSON.stringify({ note: KRB_TGS })) }, EDATA],
      [{ data: `note: ${SAM}\npx: 0\n` }, NT],
      [{ data: `note=${encodeURIComponent(NETNTLM_V2)}&px=0` }, PROOF],
      [{ data: `<note>${KRB_ASREP}</note>` }, EDATA],
    ];
    for (const [payload, secret] of cases) expectBlocked(payload, secret);
  });

  it('nhắc giao thức/passwd/SAM rỗng/placeholder/cắt cụt lành tính không chặn oan', () => {
    // Hằng số LM/NT của mật khẩu trống: cả hai cùng rỗng là không
    // có vật liệu credential.
    const emptyLm = 'aad3b435' + 'b51404ee' + 'aad3b435' + 'b51404ee';
    const emptyNt = '31d6cfe0' + 'd16ae931' + 'b73c59d7' + 'e0c089c0';
    const benignCases: unknown[] = [
      { note: 'máy chủ tắt NetNTLMv1, chỉ còn NetNTLMv2 và Kerberos', px: 0 },
      { note: 'rà soát AS-REP roasting và DCC2 trong chính sách AD', flag: false },
      { note: 'root:x:0:0:root:/root:/bin/bash' },
      { note: 'svc.backup:x:1105:1105:dịch vụ sao lưu:/home/svc:/usr/sbin/nologin' },
      { note: `svc.backup:1105:${emptyLm}:${emptyNt}:::` },
      { note: `svc.backup:1105:${'x'.repeat(32)}:${'x'.repeat(32)}:::` },
      { note: `svc.backup:1105:${'0'.repeat(32)}:${'0'.repeat(32)}:::` },
      { note: 'svc.backup::BV01:abc123 là bản ghi cắt cụt' },
      { note: '$krb5asrep$23$svc.backup@BV01.LOCAL: chưa có dữ liệu' },
      { note: '$DCC2$10240#svc.backup#ngan' },
      { note: 'MAC 00:1a:2b:3c:4d:5e, IPv6 fe80::1a2b:3c4d, lúc 08:30:45' },
      {
        hashAlgorithm: 'NTLM',
        hashLength: 32,
        hash: null,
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

    const hidden = hide({ note: SAM, px: 0 }, ['px']);
    expect(JSON.stringify(stripPayload({ meta: hidden }))).not.toContain(NT);
    expect(hasNonNullSecretField({ meta: { note: SAM } })).toBe(true);

    const b64url = (s: string) => Buffer.from(s).toString('base64url');
    const fakeJwt =
      `${b64url('{"alg":"HS256","typ":"JWT"}')}.` +
      `${b64url('{"aud":"API.Manage","exp":9999999999}')}.` +
      b64url('fake-signature-not-real');
    expect(AppTokenSchema.parse({ Token: fakeJwt }).Token).toBe(fakeJwt);
    expect(
      AppTokenSchema.safeParse({
        Token: fakeJwt,
        meta: { note: SAM },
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
          i === 99 ? { ...r, note: SAM } : r,
        ),
      }),
    ).toThrow();

    const grid = normalizeGrid(
      {
        rows: [{ Id: 'l1', Description: `Dump SAM ${SAM}` }],
        total: 1, page: 1, records: 1,
      },
      normalizeSysLog,
    );
    expect(grid.rows[0]?.description).not.toContain(NT);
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
          rows: [{ Id: 'r1', Name: 'Vai trò', meta: { note: NETNTLM_V2 } }],
          total: 1, page: 1, records: 1,
        },
        normalizeRole,
      ),
    ).toThrow('không đúng định dạng');
  }, 30_000);
});
