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
 * mrqc vòng 37 S4 — residual vòng 36: token vendor tiền tố cố
 * định (ghp_/github_pat_/glpat-/AKIA/sk_live/rk_live/whsec_/
 * sk-proj-/sk-ant-/xoxb-/AIza/ya29./SG./npm_/pypi-/dop_v1_/hf_/
 * shpat_/sq0atp-/AGE-SECRET-KEY-1/hvs./lin_api_/secret_/glsa_/
 * sbp_/SK hex/key- hex/dp.st./sntrys_) nằm trần giữa văn xuôi/
 * log/URL path dưới khóa lành tính từng lọt nguyên vẹn qua
 * guard/strip/schema vì scanner theo tên khóa/cặp không thấy
 * tên credential nào và JWT/PEM vòng 21/34/35 không khớp định
 * dạng vendor. Nay nhận diện theo định dạng vendor đã biết
 * (tiền tố + độ dài/charset tối thiểu của từng hãng) tại chỗ
 * rồi fail-closed mọi cửa (guard/strip/schema, JSON trùng
 * khóa/base64/một-nháy, YAML/query/XML, Map/prototype/
 * function, Proxy giấu khóa data), strip thay đúng span token
 * giữ văn xuôi + tham số lành tính (limit=100) quanh. Khóa
 * công khai pk_live/pk_test, tiền tố trần/thân ngắn, placeholder
 * thân x lặp/AKIA...EXAMPLE, từ ghép chứa sk- ở giữa
 * (task-force/risk-management), mô tả định dạng, []/0/null/
 * false ngoài token, GetAppToken Token JWT, lưới người dùng
 * limit=100 và nhật ký lành tính giữ nguyên, không chặn oan.
 * Residual: cặp khoảng trắng tự do (token <giá trị> không kèm
 * cờ CLI/ENV), -p ngắn mơ hồ, token không tiền tố trong path
 * URL và tên credential nhiều từ ngoài danh sách (recovery
 * code) là họ khác, chưa đóng ở vòng này.
 */
const SECRET = 'SECRETVAL9x';
const b64 = (s: string) => Buffer.from(s, 'utf8').toString('base64');

// Token vendor giả lập đúng định dạng từng hãng, thân chứa
// SECRET (hoặc hex cố định với hãng chỉ nhận hex) để kiểm tra
// strip không sót.
const TOKENS = [
  `ghp_${SECRET}${'A1'.repeat(13)}`,
  `gho_${SECRET}${'A1'.repeat(13)}`,
  `github_pat_${SECRET}${'B2_'.repeat(10)}`,
  `glpat-${SECRET}${'C3-'.repeat(7)}`,
  `AKIA${'SECRETVAL9X12345'}`,
  `ASIA${'SECRETVAL9X12345'}`,
  `sk_live_${SECRET}${'D4'.repeat(8)}`,
  `rk_test_${SECRET}${'D4'.repeat(8)}`,
  `whsec_${SECRET}${'D4'.repeat(8)}`,
  `sk-proj-${SECRET}${'E5-_'.repeat(6)}`,
  `sk-ant-api03-${SECRET}${'E5-_'.repeat(6)}`,
  `xoxb-123456789012-${SECRET}F6`,
  `xapp-1-A0123-${SECRET}F6`,
  `AIza${SECRET}${'G7-_'.repeat(6)}`,
  `ya29.${SECRET}${'H8-_'.repeat(4)}`,
  `SG.${SECRET}${'I9-_'.repeat(3)}.${SECRET}${'J1-_'.repeat(8)}`,
  `npm_${SECRET}${'K2'.repeat(13)}`,
  `pypi-${SECRET}${'L3-_'.repeat(6)}`,
  `dop_v1_${'0123456789abcdef'.repeat(4)}`,
  `hf_${SECRET}${'M4'.repeat(12)}`,
  `shpat_${'0123456789abcdef'.repeat(2)}`,
  `sq0atp-${SECRET}${'N5-_'.repeat(3)}`,
  `AGE-SECRET-KEY-1${'SECRETVAL9X'.repeat(5)}ABC`,
  `hvs.${SECRET}${'P6-_'.repeat(4)}`,
  `lin_api_${SECRET}${'Q7'.repeat(15)}`,
  `secret_${SECRET}${'R8'.repeat(16)}`,
  `glsa_${SECRET}${'S9-_'.repeat(6)}`,
  `sbp_${'0123456789abcdef'.repeat(2)}01234567`,
  `SK${'0123456789abcdef'.repeat(2)}`,
  `key-${'0123456789abcdef'.repeat(2)}`,
  `dp.st.${SECRET}${'T1'.repeat(10)}`,
  `sntrys_${SECRET}${'U2-_'.repeat(3)}`,
];
const GHP = TOKENS[0];

function expectBlocked(payload: unknown, token: string = GHP) {
  expect(hasNonNullSecretField(payload), JSON.stringify(payload)).toBe(true);
  const out = stripPayload(payload);
  expect(JSON.stringify(out), JSON.stringify(payload)).not.toContain(token);
  expect(JSON.stringify(out)).not.toContain(SECRET);
  expect(hasNonNullSecretField(out)).toBe(false);
  return out;
}

function expectBenign(payload: unknown) {
  expect(hasNonNullSecretField(payload), JSON.stringify(payload)).toBe(false);
  expect(stripPayload(payload)).toEqual(payload);
}

describe('mrqc r37 s4 — token vendor tiền tố cố định trần', () => {
  it('mọi định dạng vendor giữa văn xuôi/log/URL path bị chặn, strip đúng span', () => {
    for (const token of TOKENS) {
      expectBlocked({ note: `ghi chú ${token} xong` }, token);
      expectBlocked({ note: token }, token);
    }
    const cases: unknown[] = [
      { note: `2027-01-01T08:00:00 INFO gọi https://api.example.vn/x/${GHP} px=0` },
      { note: 'dán `' + GHP + '` vào cấu hình' },
      { note: `(${GHP}) trong ngoặc` },
      { meta: { item: { note: `kèm ${GHP}` } } },
      { items: ['lành tính', { note: GHP }] },
      { data: new Map<string, unknown>([['note', GHP]]) },
      Object.assign(Object.create({ note: GHP }), { px: 0 }),
    ];
    for (const payload of cases) expectBlocked(payload);

    const fn = Object.assign(() => null, { note: GHP });
    expect(hasNonNullSecretField({ meta: fn })).toBe(true);
    expect(JSON.stringify(stripPayload({ meta: fn }))).not.toContain(GHP);

    // Strip chỉ thay span token, giữ văn xuôi + []/0/null/false
    // ngoài token; preserve không cứu được.
    expect(
      stripPayload({
        note: `trước ${GHP} sau limit=100`,
        empty: [], nothing: null, px: 0, flag: false,
      }),
    ).toEqual({
      note: 'trước null sau limit=100',
      empty: [], nothing: null, px: 0, flag: false,
    });
    expect(stripPayload({ note: GHP }, ['note'])).toEqual({ note: 'null' });
    expect(
      QcItemSchema.safeParse({
        Id: 1, Name: 'A', data: { note: GHP },
      }).success,
    ).toBe(false);
  });

  it('chuỗi JSON/trùng khóa/base64/YAML/query/XML bị chặn, lành tính giữ nguyên', () => {
    const prose = `ghi chú ${GHP} xong`;
    const cases: unknown[] = [
      { data: JSON.stringify({ note: prose }) },
      { data: `{"note":"${GHP}","note":"lành tính"}` },
      { data: b64(JSON.stringify({ note: prose })) },
      { data: b64(prose) },
      { data: `{'note':'${GHP}'}` },
      { data: `note: ${GHP}\npx: 0\n` },
      { data: `note=${encodeURIComponent(prose)}&px=0` },
      { data: `<note>${GHP}</note>` },
    ];
    for (const payload of cases) expectBlocked(payload);

    const benignCases: unknown[] = [
      // Khóa công khai Stripe thiết kế để lộ phía client.
      { note: `pk_live_${'A1'.repeat(12)} là khóa công khai`, px: 0 },
      { note: `pk_test_${'A1'.repeat(12)} trong tài liệu` },
      // Tiền tố trần/thân ngắn/mô tả định dạng không phải token.
      { note: 'tiền tố ghp_/sk_live_/AKIA/xoxb- là định dạng của hãng' },
      { note: 'ghp_abc123 sk_live_ngan AKIA123 hf_ngan trong ví dụ' },
      { note: 'token bắt đầu bằng ghp_ rồi tới 36 ký tự', flag: false },
      // Placeholder thân lặp/tài liệu hãng không phải giá trị thật.
      { note: `ghp_${'x'.repeat(36)} trong tài liệu` },
      { note: `sk_live_${'x'.repeat(24)} trong tài liệu` },
      { note: 'AKIAIOSFODNN7EXAMPLE là ví dụ của AWS' },
      // Từ ghép chứa sk-/key- ở giữa không phải tiền tố vendor.
      { note: 'task-force-management-review-2027-01-01-khoa-noi-tong-hop' },
      { note: 'risk-management-and-patient-safety-committee-meeting-notes' },
      { note: 'monkey-business-and-donkey-kong-arcade-game-collection-01' },
      // Nhật ký + GUID + []/0/null/false lành tính.
      { data: '2027-01-01T08:00:00 INFO GetAppToken thành công px=0 limit=100' },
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

  it('Proxy giấu khóa data fail-closed; GetAppToken + limit=100 giữ nguyên', () => {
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

    const hidden = hide({ data: GHP, px: 0 }, ['px']);
    expect(hasNonNullSecretField({ meta: hidden })).toBe(true);
    expect(JSON.stringify(stripPayload({ meta: hidden }))).not.toContain(GHP);

    // GetAppToken Token JWT hợp lệ không chặn oan (vòng 23),
    // token vendor kèm theo vẫn fail-closed.
    const b64url = (s: string) => Buffer.from(s).toString('base64url');
    const fakeJwt =
      `${b64url('{"alg":"HS256","typ":"JWT"}')}.` +
      `${b64url('{"aud":"API.Manage","exp":9999999999}')}.` +
      b64url('fake-signature-not-real');
    expect(AppTokenSchema.parse({ Token: fakeJwt }).Token).toBe(fakeJwt);
    expect(
      AppTokenSchema.safeParse({
        Token: fakeJwt,
        meta: { note: GHP },
      }).success,
    ).toBe(false);

    // Lưới người dùng limit=100 thật qua schema; một dòng chứa
    // token vendor bị chặn (hai màn từng 502 không hồi quy).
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
          i === 99 ? { ...r, meta: { note: GHP } } : r,
        ),
      }),
    ).toThrow();

    // Lưới nhật ký: Description chứa token vendor được che rồi
    // qua như hợp đồng r6/r22, không chặn oan cả lưới; bí mật ở
    // field khác vẫn ném lỗi fail-closed.
    const grid = normalizeGrid(
      {
        rows: [{ Id: 'l1', Description: `Đăng nhập kèm ${GHP}` }],
        total: 1, page: 1, records: 1,
      },
      normalizeSysLog,
    );
    expect(grid.rows[0]?.description).not.toContain(GHP);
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
          rows: [{ Id: 'r1', Name: 'Vai trò', meta: { note: GHP } }],
          total: 1, page: 1, records: 1,
        },
        normalizeRole,
      ),
    ).toThrow('không đúng định dạng');
  }, 30_000);
});
