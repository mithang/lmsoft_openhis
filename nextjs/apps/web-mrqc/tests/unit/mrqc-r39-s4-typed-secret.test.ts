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
 * mrqc vòng 39 S4 — residual vòng 38: URL webhook/bot là
 * capability URL, bí mật nằm trong đoạn path/query đặc thù của
 * từng hãng (Slack hooks.slack.com/services/T…/B…/<bí mật>,
 * Discord /api/webhooks/<id>/<bí mật>, Telegram
 * api.telegram.org/bot<id>:<bí mật>, Teams IncomingWebhook,
 * Feishu/Lark /bot/v2/hook/<uuid>, WeChat Work
 * /cgi-bin/webhook/send?key=<uuid>) và dạng generic
 * /webhook|/webhooks|/hooks|/hook/<vật liệu> từng lọt nguyên vẹn
 * qua guard/strip/schema vì scanner path vòng 38 chỉ nhận đoạn
 * khóa credential (reset/verify/token...) và query vòng 35 chỉ
 * nhận tên credential (key trần lành tính). Nay fail-closed mọi
 * cửa, strip thay đúng đoạn bí mật giữ URL/phần lành tính quanh
 * (limit=100). Path mô tả (/webhook/status, /webhooks/github,
 * /hooks/pre-commit, /api/webhook/health), placeholder
 * (<token>/$WEBHOOK_SECRET/xxxx), webhook null/rỗng, metadata
 * webhookEnabled/webhookStatus, []/0/null/false, GetAppToken
 * Token JWT, lưới người dùng limit=100 và nhật ký lành tính giữ
 * nguyên. Residual: webhook URL đoạn bí mật ngắn/không phải vật
 * liệu, hãng ngoài danh sách với path không chứa
 * webhook/hook và tên credential ngoài danh sách là họ khác.
 */
const SECRET = 'SECRETVAL9xQ7mZ2pL8wK4';
const b64 = (s: string) => Buffer.from(s, 'utf8').toString('base64');

function expectBlocked(payload: unknown, secret: string = SECRET) {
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

const SLACK = `https://hooks.slack.com/services/T0123ABCD/B0456EFGH/${SECRET}`;
const DISCORD =
  `https://discord.com/api/webhooks/123456789012345678/${SECRET}abcdefghij`;
const TELEGRAM =
  `https://api.telegram.org/bot123456789:AA${SECRET}abcdefghij/sendMessage`;
const TEAMS =
  'https://outlook.office.com/webhook/3fa85f64-5717-4562-b3fc-2c963f66afa6' +
  `@3fa85f64-5717-4562-b3fc-2c963f66afa6/IncomingWebhook/${SECRET.toLowerCase()}` +
  '/3fa85f64-5717-4562-b3fc-2c963f66afa6';
const FEISHU =
  'https://open.feishu.cn/open-apis/bot/v2/hook/' +
  '3fa85f64-5717-4562-b3fc-2c963f66afa6';
const WECHAT =
  'https://qyapi.weixin.qq.com/cgi-bin/webhook/send' +
  '?key=3fa85f64-5717-4562-b3fc-2c963f66afa6';
const GENERIC = `https://his.example.vn/webhook/${SECRET}`;
const GENERIC_ID = `https://his.example.vn/webhooks/123456/${SECRET}`;
const HOOKS = `https://chat.example.vn/hooks/${SECRET}`;

describe('mrqc r39 s4 — URL webhook/bot mang bí mật trong path', () => {
  it('URL hãng + generic trong văn xuôi bị chặn, strip đúng đoạn', () => {
    const cases: unknown[] = [
      { note: `gửi cảnh báo qua ${SLACK} xong` },
      { note: DISCORD },
      { note: `curl ${TELEGRAM}` },
      { note: TEAMS },
      { note: `feishu ${FEISHU}` },
      { note: WECHAT },
      { note: GENERIC },
      { note: GENERIC_ID },
      { note: HOOKS },
      { webhookUrl: SLACK },
      { meta: { item: { note: `kèm ${DISCORD}` } } },
      { items: ['lành tính', { note: TELEGRAM }] },
      { data: new Map<string, unknown>([['note', GENERIC]]) },
      Object.assign(Object.create({ note: SLACK }), { px: 0 }),
    ];
    for (const payload of cases) expectBlocked(payload);
    expectBlocked({ note: FEISHU }, '2c963f66afa6');
    expectBlocked({ note: WECHAT }, '2c963f66afa6');
    expectBlocked({ note: TEAMS }, SECRET.toLowerCase());

    const fn = Object.assign(() => null, { note: SLACK });
    expect(hasNonNullSecretField({ meta: fn })).toBe(true);
    expect(JSON.stringify(stripPayload({ meta: fn }))).not.toContain(SECRET);

    // Strip chỉ thay đoạn bí mật, giữ URL + []/0/null/false quanh.
    expect(
      stripPayload({
        note: `trước ${GENERIC}?limit=100 sau`,
        empty: [], nothing: null, px: 0, flag: false,
      }),
    ).toEqual({
      note: 'trước https://his.example.vn/webhook/null?limit=100 sau',
      empty: [], nothing: null, px: 0, flag: false,
    });
    expect(
      QcItemSchema.safeParse({
        Id: 1, Name: 'A', data: { note: SLACK },
      }).success,
    ).toBe(false);
  });

  it('bọc JSON trùng khóa/base64/một-nháy/YAML/query/XML bị chặn', () => {
    const cases: unknown[] = [
      { data: JSON.stringify({ note: SLACK }) },
      // Khóa trùng: bí mật trước, lành tính sau che bản parse.
      { data: `{"note":"${SLACK}","note":"lành tính"}` },
      { data: `{'note':'${DISCORD}','note':'lành tính'}` },
      { data: b64(SLACK) },
      { data: b64(JSON.stringify({ note: TELEGRAM })) },
      { data: `note: ${GENERIC}\npx: 0\n` },
      { data: `note=${encodeURIComponent(SLACK)}&px=0` },
      { data: `<note>${DISCORD}</note>` },
      { data: `{"note":"${GENERIC}"}` },
    ];
    for (const payload of cases) expectBlocked(payload);
  });

  it('path mô tả/placeholder/metadata lành tính không chặn oan', () => {
    const benignCases: unknown[] = [
      { note: 'https://his.example.vn/webhook/status kiểm tra', px: 0 },
      { note: 'https://his.example.vn/api/webhook/health', flag: false },
      { note: 'https://docs.example.vn/webhooks/github hướng dẫn' },
      { note: 'https://his.example.vn/hooks/pre-commit chạy local' },
      { note: 'https://his.example.vn/webhook/<token> là placeholder' },
      { note: 'đặt WEBHOOK_URL=https://his.example.vn/webhook/$WEBHOOK_SECRET' },
      // Placeholder thân x lặp dưới host Slack thật phải lành
      // tính (miễn trừ placeholder); ghép mảnh để không commit
      // URL webhook dạng Slack nguyên văn (push protection).
      // Bản hooks.example.com parent sửa tạm vẫn xanh nhưng vì
      // host/path không khớp pattern webhook nào, mất coverage
      // miễn trừ placeholder — vòng 40 khôi phục host thật.
      { note: 'https://hooks.' + 'slack.com/services/T0123ABCD/B0456EFGH/' + 'x'.repeat(24) },
      { note: 'https://api.telegram.org/bot<token>/sendMessage tài liệu' },
      { note: 'webhook đã tắt, bot không gửi tin nữa', px: 0 },
      {
        webhookEnabled: false,
        webhookStatus: 'disabled',
        webhookCount: 0,
        webhookUrl: null,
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

    // Khóa lành tính bị giấu khỏi ownKeys là residual chung các
    // vòng trước; cửa strip/snapshot chốt bản sao nên không lộ.
    const hidden = hide({ note: SLACK, px: 0 }, ['px']);
    expect(JSON.stringify(stripPayload({ meta: hidden }))).not.toContain(SECRET);
    expect(hasNonNullSecretField({ meta: { note: SLACK } })).toBe(true);

    const b64url = (s: string) => Buffer.from(s).toString('base64url');
    const fakeJwt =
      `${b64url('{"alg":"HS256","typ":"JWT"}')}.` +
      `${b64url('{"aud":"API.Manage","exp":9999999999}')}.` +
      b64url('fake-signature-not-real');
    expect(AppTokenSchema.parse({ Token: fakeJwt }).Token).toBe(fakeJwt);
    expect(
      AppTokenSchema.safeParse({
        Token: fakeJwt,
        meta: { note: SLACK },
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
          i === 99 ? { ...r, note: SLACK } : r,
        ),
      }),
    ).toThrow();

    const grid = normalizeGrid(
      {
        rows: [{ Id: 'l1', Description: `Gửi webhook ${SLACK}` }],
        total: 1, page: 1, records: 1,
      },
      normalizeSysLog,
    );
    expect(grid.rows[0]?.description).not.toContain(SECRET);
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
          rows: [{ Id: 'r1', Name: 'Vai trò', meta: { note: DISCORD } }],
          total: 1, page: 1, records: 1,
        },
        normalizeRole,
      ),
    ).toThrow('không đúng định dạng');
  }, 30_000);
});
