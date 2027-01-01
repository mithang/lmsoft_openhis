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
 * mrqc vòng 58 S4 — authority thiếu scheme dạng
 * user:password@host trần (không có scheme://, residual ghi
 * từ vòng 56) nằm dưới khóa lành tính/giữa văn xuôi từng lọt
 * nguyên vẹn vì scanner userinfo vòng 24 chỉ xét authority
 * sau scheme:// hoặc // toàn chuỗi/href. Chuỗi kết nối dán
 * thiếu scheme vào ghi chú/nhật ký là lộ mật khẩu thật. Nay
 * fail-closed mọi cửa (guard/strip/schema, JSON trùng khóa/
 * base64/một-nháy, YAML/query/XML, Map/prototype/function,
 * Proxy giấu note) theo hình authority: user (kể cả
 * DOMAIN\user, email làm user, user rỗng khi host mạnh) +
 * mật khẩu vật liệu + host (tên miền/host nội bộ một nhãn/
 * IPv4/IPv6/localhost, cổng/đường dẫn tùy chọn), dấu phân
 * cách percent/entity/fullwidth cũng xét, strip thay đúng
 * mật khẩu giữ phần còn lại. Email/mailto/nhãn email, giờ,
 * tỉ lệ, mã hồ sơ/CCCD/GUID, SCP git@host:path, host:cổng,
 * mật khẩu null/placeholder/$VAR, metadata, GetAppToken
 * Token JWT, lưới người dùng limit=100, nhật ký lành tính
 * và []/0/null/false giữ nguyên. Fixture ghép mảnh <=11 ký
 * tự lúc chạy, không commit mật khẩu dạng thật. Residual:
 * mật khẩu chứa ;/&/,/ngoặc/nháy (đụng phân cách cặp),
 * user Unicode, authority đảo ngược host một nhãn không
 * cổng/đường dẫn (trùng hình SCP lành tính), mật khẩu yếu
 * toàn số <=5 ký tự với host một nhãn (trùng mã hồ sơ/giờ).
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

// Mật khẩu tổng hợp ghép mảnh ngắn lúc chạy.
const PW = ['Mat', 'Khau', '!2027', 'xQ'].join('');
const AUTH = `admin:${PW}@db.hospital.local:1433/his`;
const WEAK = `sa:${PW}@SQLDB01`;

describe('mrqc r58 s4 — authority user:password@host thiếu scheme', () => {
  it('mọi dạng authority trần trong văn xuôi/khóa lành tính bị chặn', () => {
    const emailUser = ['bac.si', '@', 'benhvien.vn'].join('');
    const cases: Array<[unknown, string]> = [
      [{ note: AUTH }, PW],
      [{ note: `kết nối dự phòng ${AUTH} lúc 08:30` }, PW],
      [{ note: WEAK }, PW],
      [{ meta: { item: { value: AUTH } } }, PW],
      // Host một nhãn/localhost/IPv4/IPv6, cổng + đường dẫn.
      [{ note: `admin:${PW}@localhost:5432/his` }, PW],
      [{ note: `user:${PW}@192.168.10.25:6379/0` }, PW],
      [{ note: `user:${PW}@[::1]:8080/x` }, PW],
      [{ note: `user:${PW}@[2001:db8::1]/x` }, PW],
      [{ note: `admin:${PW}@db_server-01` }, PW],
      [{ note: `ADMIN:${PW}@DB.HOSPITAL.LOCAL` }, PW],
      // Protocol-relative nhúng giữa văn xuôi (không toàn chuỗi).
      [{ note: `mở //user:${PW}@example.com/x để xem` }, PW],
      // DOMAIN\user và email làm user (hai dấu @).
      [{ note: `BENHVIEN\\admin:${PW}@db01` }, PW],
      [{ note: `${emailUser}:${PW}@db01` }, PW],
      // Mật khẩu chứa @/hai chấm/percent-encode ký tự đặc biệt.
      [{ note: `user:${PW}@zz9@db01` }, PW],
      [{ note: `user:${PW}:zz9@db01` }, PW],
      [{ note: `user:${PW}%40x%3Ay@db01` }, PW],
      // Mật khẩu ngắn có vật liệu, PIN số >=6, mật khẩu Unicode.
      [{ note: `admin:${['Ab', '1!', 'x'].join('')}@db01` }, 'Ab1!x'],
      [{ note: 'admin:123456@db01' }, '123456'],
      [{ note: `admin:${['Mật', 'Khẩu', '123'].join('')}@db01` },
        ['Mật', 'Khẩu', '123'].join('')],
      // User rỗng khi host mạnh (dạng redis thiếu scheme).
      [{ note: `:${PW}@db.example.com:6379/0` }, PW],
      // Quote/backtick/ngoặc/markdown link/câu kết thúc chấm.
      [{ note: `"${AUTH}"` }, PW],
      [{ note: `\`${AUTH}\`` }, PW],
      [{ note: `(${AUTH}),` }, PW],
      [{ note: `[kết nối](${AUTH})` }, PW],
      [{ note: `dự phòng ${WEAK}.` }, PW],
      // Dấu phân cách percent/entity/fullwidth.
      [{ note: `admin%3A${PW}%40db01` }, PW],
      [{ note: `admin&#58;${PW}&#64;db01` }, PW],
      [{ note: `admin&colon;${PW}&commat;db01` }, PW],
      [{ note: `admin：${PW}＠db01` }, PW],
      // Hai authority trong một chuỗi, container object/mảng.
      [{ note: `${WEAK} và ${AUTH}` }, PW],
      [{ items: ['lành tính', { note: AUTH }] }, PW],
      [{ data: new Map<string, unknown>([['note', AUTH]]) }, PW],
      [Object.assign(Object.create({ note: AUTH }), { px: 0 }), PW],
    ];
    for (const [payload, fragment] of cases) {
      expectBlocked(payload, fragment);
    }
    const fn = Object.assign(() => null, { note: AUTH });
    expect(hasNonNullSecretField({ meta: fn })).toBe(true);
    expect(JSON.stringify(stripPayload({ meta: fn }))).not.toContain(PW);

    // Rot13 giữ nguyên hình authority nên bản thường đã chặn;
    // đảo ngược toàn chuỗi xét ở cách đọc đảo ngược.
    const rot13 = AUTH.replace(/[a-zA-Z]/g, (ch) =>
      String.fromCharCode(
        ((ch.charCodeAt(0) - (ch <= 'Z' ? 65 : 97) + 13) % 26) +
          (ch <= 'Z' ? 65 : 97),
      ),
    );
    expectBlocked({ note: rot13 }, rot13.split(':')[1].split('@')[0]);
    const reversed = [...AUTH].reverse().join('');
    expectBlocked({ note: reversed }, [...PW].reverse().join(''));

    // Strip thay đúng mật khẩu, giữ văn + []/0/null/false.
    expect(
      stripPayload({
        note: `trước ${AUTH} sau limit=100`,
        empty: [], nothing: null, px: 0, flag: false,
      }),
    ).toEqual({
      note: 'trước admin:null@db.hospital.local:1433/his sau limit=100',
      empty: [], nothing: null, px: 0, flag: false,
    });
    expect(stripPayload({ note: WEAK })).toEqual({ note: 'sa:null@SQLDB01' });
    expect(stripPayload({ note: `admin%3A${PW}%40db01` })).toEqual({
      note: 'admin%3Anull%40db01',
    });
    expect(stripPayload({ note: `admin：${PW}＠db01` })).toEqual({
      note: 'admin：null＠db01',
    });
    expect(
      QcItemSchema.safeParse({ Id: 1, Name: 'A', data: { note: AUTH } })
        .success,
    ).toBe(false);
  }, 60_000);

  it('bọc JSON trùng khóa/base64/một-nháy/YAML/query/XML bị chặn', () => {
    const cases: Array<[unknown, string]> = [
      [{ data: JSON.stringify({ note: AUTH }) }, PW],
      // Khóa trùng: authority trước, lành tính sau che bản parse.
      [{ data: `{"note":${JSON.stringify(AUTH)},"note":"lành tính"}` }, PW],
      [{ data: `{'note':'${AUTH}','note':'lành tính'}` }, PW],
      [{ data: b64(AUTH) }, PW],
      [{ data: b64(JSON.stringify({ note: AUTH })) }, PW],
      [{ data: `note: ${AUTH}\npx: 0\n` }, PW],
      [{ data: `note=${AUTH}&px=0` }, PW],
      [{ data: `note=${encodeURIComponent(AUTH)}&px=0` }, PW],
      [{ data: `<note>${AUTH}</note>` }, PW],
      [{ data: `<a href="${AUTH}">xem</a>` }, PW],
      [{ data: `<a href="?v=${encodeURIComponent(AUTH)}">xem</a>` }, PW],
    ];
    for (const [payload, fragment] of cases) expectBlocked(payload, fragment);
  }, 60_000);

  it('email/giờ/tỉ lệ/mã hồ sơ/CCCD/placeholder không chặn oan', () => {
    const guid = ['3fa85f64', '5717', '4562', 'b3fc', '2c963f66', 'afa6']
      .join('-');
    const digest = ['a1b2c3d4', 'e5f60718', '293a4b5c', '6d7e8f90',
      'a1b2c3d4', 'e5f60718', '293a4b5c', '6d7e8f90'].join('');
    const benignCases: unknown[] = [
      // Email thường/nhãn email/mailto, kể cả fullwidth/percent.
      { note: 'liên hệ bac.si@benhvien.vn hoặc admin+tag@db.hospital.local' },
      { note: 'mailto:bac.si@benhvien.vn' },
      { note: 'email:bac.si@benhvien.vn' },
      { note: 'contact:bac.si@benhvien.vn' },
      { note: 'username:bac.si@benhvien.vn' },
      { note: 'bac.si＠benhvien.vn' },
      { data: 'email=bac.si%40benhvien.vn&px=0' },
      { note: '@bacsi phụ trách khoa @K01' },
      // Giờ/ngày/tỉ lệ, kể cả giờ kèm @ nơi chốn.
      { note: 'khám lúc 08:30, kết thúc 09:45:10 ngày 2027-01-01' },
      { note: 'ca 08:30@phòng khám, tỉ lệ pha 1:10, nhịp 3:2@K01' },
      { note: '2027-01-01T08:00:00 INFO đăng nhập thành công limit=100' },
      // Mã hồ sơ/bệnh nhân/CCCD/GUID, nhãn mã kèm số.
      { note: 'mã hồ sơ BN-2026-00123, bệnh án BA:2026/00123' },
      { note: 'CCCD 079201001234, HS:079201001234' },
      { note: `mã máy ${guid} đã escrow` },
      { note: 'phòng:101@K01, Hb:12.5@K01, BN:2026@K01' },
      { note: 'K01:08:30@phòng khám, ngay:2027-01-01@K01' },
      { note: 'app:v1.2.3@registry.example.com' },
      // SCP/host:cổng/ảnh container/URL không mật khẩu.
      { note: 'git@github.com:org/repo.git' },
      { note: 'user@db01:/var/his và user@db.hospital.local:8080/path' },
      { note: 'db.hospital.local:1433, 192.168.1.10:5432, [::1]:8080' },
      { note: `localhost:5000/app@sha256:${digest}` },
      { note: 'https://example.com:8080/path@x?px=0&flag=false' },
      { note: 'https://user@example.com/path' },
      { note: 'https://example.com/x?email=user@example.com&px=0' },
      // Mật khẩu null/rỗng/placeholder/biến môi trường.
      { note: 'user:null@db.example.com' },
      { note: 'user:@db.example.com và user@db.example.com' },
      { note: 'user:***@db.example.com' },
      { note: 'user:xxxx@db.example.com' },
      { note: 'user:example@db.example.com' },
      { note: 'user:your-password@db.example.com' },
      { note: 'user:$DB_PASS@db.example.com' },
      // Bản đã strip/placeholder kèm cổng+đường dẫn không bị
      // cách đọc đảo ngược báo lại thành authority gương.
      { note: 'admin:null@db.example.com:1433/his' },
      { note: 'admin:example@db.example.com:1433/his' },
      { note: 'admin:$DB_PASS@db.example.com:1433/his' },
      // Metadata/nhật ký lành tính + []/0/null/false.
      {
        authorityEnabled: true,
        userinfoLength: 12,
        px: 0, flag: false, empty: [], nothing: null,
      },
      { id: guid, empty: [], nothing: null, px: 0, flag: false },
    ];
    for (const payload of benignCases) expectBenign(payload);
  }, 60_000);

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

    const hidden = hide({ note: AUTH, px: 0 }, ['px']);
    expect(JSON.stringify(stripPayload({ meta: hidden }))).not.toContain(PW);
    expect(hasNonNullSecretField({ meta: { note: AUTH } })).toBe(true);

    const b64url = (s: string) => Buffer.from(s).toString('base64url');
    const fakeJwt =
      `${b64url('{"alg":"HS256","typ":"JWT"}')}.` +
      `${b64url('{"aud":"API.Manage","exp":9999999999}')}.` +
      b64url('fake-signature-not-real');
    expect(AppTokenSchema.parse({ Token: fakeJwt }).Token).toBe(fakeJwt);
    expect(
      AppTokenSchema.safeParse({ Token: fakeJwt, meta: { note: AUTH } })
        .success,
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
        rows: rows.map((r, i) => (i === 99 ? { ...r, note: AUTH } : r)),
      }),
    ).toThrow();

    const grid = normalizeGrid(
      {
        rows: [{ Id: 'l1', Description: `Chuỗi dán nhầm ${AUTH}` }],
        total: 1, page: 1, records: 1,
      },
      normalizeSysLog,
    );
    expect(grid.rows[0]?.description).not.toContain(PW);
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
          rows: [{ Id: 'r1', Name: 'Vai trò', meta: { note: AUTH } }],
          total: 1, page: 1, records: 1,
        },
        normalizeRole,
      ),
    ).toThrow('không đúng định dạng');
  }, 60_000);
});
