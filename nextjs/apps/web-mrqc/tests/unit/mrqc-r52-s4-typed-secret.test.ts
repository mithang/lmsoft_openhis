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
 * mrqc vòng 52 S4 — mã QR Wi-Fi trần (chuẩn ZXing
 * WIFI:T:WPA;S:<ssid>;P:<mật khẩu>;;) dưới khóa lành tính/
 * giữa văn xuôi từng lọt nguyên vẹn: trường mật khẩu mang tên
 * một ký tự P nên scanner tên credential/cặp không thấy, dù
 * bệnh viện hay dán QR Wi-Fi phòng khám/khu chờ và payload
 * QR lọt vào ghi chú/nhật ký là lộ mật khẩu mạng thật. Nay
 * fail-closed mọi cửa (guard/strip/schema, JSON trùng khóa/
 * base64/một-nháy, YAML block/query/XML, Map/prototype/
 * function, Proxy giấu note) theo ngữ pháp trường QR: thứ tự
 * trường tùy ý, T/S/P/H/E/I/A/PH2 + trường mở rộng, escape
 * \; \, \: \\ trong giá trị, SSID quote, passphrase có khoảng
 * trắng, dấu phân cách percent/entity/fullwidth, thiếu ;;
 * cuối. Strip chỉ thay giá trị P, giữ SSID/loại mạng/văn còn
 * lại. Mạng mở nopass không P, chỉ SSID, P rỗng/null/che
 * sao/placeholder/<password>/ngắn/lặp một ký tự, nhắc định
 * dạng, khóa công khai DPP (Wi-Fi Easy Connect), metadata
 * wifiEnabled/ssidLength, GUID/CCCD, GetAppToken Token JWT,
 * lưới người dùng limit=100, nhật ký lành tính và
 * []/0/null/false giữ nguyên. Fixture ghép mảnh ngắn tại chỗ,
 * không commit mật khẩu dạng thật. Residual: WIFI:P: trần
 * không trường ngữ cảnh và không ;;, mật khẩu Wi-Fi đứng một
 * mình không kèm QR (mơ hồ chuỗi thường), WPS PIN.
 */
const b64 = (s: string) => Buffer.from(s, 'utf8').toString('base64');

// Mật khẩu tổng hợp ghép mảnh, không phải vật liệu mạng thật.
const PASS = ['Xk9', 'mQ2', 'vR7', 'pL4'].join('');
const PASS_FRAGMENT = PASS.slice(3, 11);
const SSID = 'PhongKham';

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

// [tên, payload QR, mảnh đặc trưng để kiểm strip]
const QR_CASES: Array<[string, string, string]> = [
  ['wpa', `WIFI:T:WPA;S:${SSID};P:${PASS};;`, PASS_FRAGMENT],
  ['order-hidden', `WIFI:S:${SSID};P:${PASS};T:WPA;H:true;;`, PASS_FRAGMENT],
  ['wep', `WIFI:T:WEP;S:${SSID};P:${PASS.slice(0, 10)};;`,
    PASS.slice(3, 10)],
  ['wpa3-sae', `WIFI:T:SAE;S:${SSID};P:${PASS};;`, PASS_FRAGMENT],
  ['eap', `WIFI:T:WPA2-EAP;S:${SSID};E:TTLS;I:nhanvien01;P:${PASS};PH2:MSCHAPV2;;`,
    PASS_FRAGMENT],
  // T:nopass mà vẫn kèm P là mâu thuẫn — P hiện diện vẫn là bí mật.
  ['nopass-with-p', `WIFI:T:nopass;S:${SSID};P:${PASS};;`, PASS_FRAGMENT],
  ['lowercase', `wifi:t:wpa;s:${SSID.toLowerCase()};p:${PASS};;`,
    PASS_FRAGMENT],
  ['quoted-ssid', `WIFI:T:WPA;S:"Phong Kham";P:${PASS};;`, PASS_FRAGMENT],
  ['escaped-value', String.raw`WIFI:T:WPA;S:${SSID};P:Ab\;Cd\:Ef\,Gh\\Ij;;`,
    String.raw`Cd\:Ef`],
  ['passphrase-spaces', `WIFI:T:WPA;S:${SSID};P:meo trang chay nhanh 42;;`,
    'trang chay'],
  ['single-semi', `WIFI:T:WPA;S:${SSID};P:${PASS};`, PASS_FRAGMENT],
  ['no-terminator', `WIFI:T:WPA;S:${SSID};P:${PASS}`, PASS_FRAGMENT],
  ['only-p-double-semi', `WIFI:P:${PASS};;`, PASS_FRAGMENT],
  ['extension-field', `WIFI:T:WPA;X1:abc;S:${SSID};P:${PASS};;`,
    PASS_FRAGMENT],
  ['percent-separators',
    `WIFI%3AT%3AWPA%3BS%3A${SSID}%3BP%3A${PASS}%3B%3B`, PASS_FRAGMENT],
  ['entity-separators',
    `WIFI&#58;T&#58;WPA&#59;S&#58;${SSID}&#59;P&#58;${PASS}&#59;&#59;`,
    PASS_FRAGMENT],
  ['fullwidth-separators',
    `WIFI：T：WPA；S：${SSID}；P：${PASS}；；`, PASS_FRAGMENT],
];

describe('mrqc r52 s4 — mã QR Wi-Fi WIFI:...;P:...;; trần', () => {
  it('fixture đúng ngữ pháp QR và strip chỉ thay giá trị P', () => {
    expect(PASS).toHaveLength(12);
    expect(
      stripPayload({
        note: `trước WIFI:T:WPA;S:${SSID};P:${PASS};; sau limit=100`,
        empty: [], nothing: null, px: 0, flag: false,
      }),
    ).toEqual({
      note: `trước WIFI:T:WPA;S:${SSID};P:null;; sau limit=100`,
      empty: [], nothing: null, px: 0, flag: false,
    });
  }, 60_000);

  it('mọi biến thể QR trong văn xuôi/khóa lành tính bị chặn', () => {
    for (const [name, value, fragment] of QR_CASES) {
      expectBlocked({ note: `quét mã ${value} để vào mạng` }, fragment);
      expectBlocked({ meta: { item: { value } } }, fragment);
      void name;
    }
    const qr = QR_CASES[0][1];
    expectBlocked(
      { items: ['lành tính', { note: `QR dán ở quầy: ${qr}` }] },
      PASS_FRAGMENT,
    );
    expectBlocked(
      { data: new Map<string, unknown>([['note', qr]]) },
      PASS_FRAGMENT,
    );
    expectBlocked(
      Object.assign(Object.create({ note: qr }), { px: 0 }),
      PASS_FRAGMENT,
    );
    const fn = Object.assign(() => null, { note: qr });
    expect(hasNonNullSecretField({ meta: fn })).toBe(true);
    expect(JSON.stringify(stripPayload({ meta: fn })))
      .not.toContain(PASS_FRAGMENT);
    expect(
      QcItemSchema.safeParse({
        Id: 1, Name: 'A', data: { note: qr },
      }).success,
    ).toBe(false);
  }, 60_000);

  it('bọc JSON trùng khóa/base64/một-nháy/YAML/query/XML bị chặn', () => {
    const qr = QR_CASES[0][1];
    const cases: Array<[unknown, string]> = [
      [{ data: JSON.stringify({ note: qr }) }, PASS_FRAGMENT],
      // Khóa trùng: QR trước, lành tính sau che bản parse.
      [{ data: `{"note":${JSON.stringify(qr)},"note":"lành tính"}` },
        PASS_FRAGMENT],
      [{ data: `{'note':'${qr}','note':'lành tính'}` }, PASS_FRAGMENT],
      [{ data: b64(qr) }, PASS_FRAGMENT],
      [{ data: b64(JSON.stringify({ note: qr })) }, PASS_FRAGMENT],
      // YAML block scalar: payload QR xuống dòng thụt lề.
      [{ data: `note: |\n  ${qr}\npx: 0\n` }, PASS_FRAGMENT],
      [{ data: `note=${encodeURIComponent(qr)}&px=0` }, PASS_FRAGMENT],
      [{ data: `<note>${qr}</note>` }, PASS_FRAGMENT],
      [{ data: `<a href="?v=${encodeURIComponent(qr)}">xem</a>` },
        PASS_FRAGMENT],
    ];
    for (const [payload, fragment] of cases) expectBlocked(payload, fragment);
  }, 60_000);

  it('mạng mở/chỉ SSID/P placeholder/DPP công khai/CCCD không chặn oan', () => {
    const keyId = ['3fa85f64', '5717', '4562', 'b3fc', '2c963f66', 'afa6']
      .join('-');
    // Khóa công khai EC P-256 dạng SPKI DER tổng hợp cho DPP.
    const spki = Buffer.from([
      0x30, 0x59, 0x30, 0x13, 0x06, 0x07, 0x2a, 0x86, 0x48, 0xce, 0x3d,
      0x02, 0x01, 0x06, 0x08, 0x2a, 0x86, 0x48, 0xce, 0x3d, 0x03, 0x01,
      0x07, 0x03, 0x42, 0x00, 0x04,
      ...Array.from({ length: 64 }, (_, i) => (i * 37 + 11) % 256),
    ]).toString('base64');
    const benignCases: unknown[] = [
      { note: `WIFI:T:nopass;S:${SSID};;` },
      { note: `WIFI:T:WPA;S:${SSID};H:true;;` },
      { note: `WIFI:S:${SSID};;` },
      { note: `WIFI:T:WPA;S:${SSID};P:;;` },
      { note: `WIFI:T:WPA;S:${SSID};P:null;;` },
      { note: `WIFI:T:WPA;S:${SSID};P:********;;` },
      { note: `WIFI:T:WPA;S:${SSID};P:xxxxxxxx;;` },
      { note: `WIFI:T:WPA;S:${SSID};P:<password>;;` },
      { note: `WIFI:T:WPA;S:${SSID};P:EXAMPLE1234;;` },
      { note: `WIFI:T:WPA;S:${SSID};P:password;;` },
      { note: `WIFI:T:WPA;S:${SSID};P:abc;;` },
      { note: `WIFI:T:WPA;S:${SSID};P:aaaaaaaa;;` },
      {
        note: 'Mã QR Wi-Fi có dạng WIFI:T:WPA;S:<ssid>;P:<password>;; ' +
          'theo chuẩn ZXing',
      },
      { note: `DPP:C:81/1;M:001122334455;K:${spki};;` },
      { note: `Wi-Fi phòng khám SSID ${SSID}, kênh 6, limit=100` },
      { note: 'CCCD 079201001234, điện thoại 0901234567, limit=100' },
      { note: `mã máy ${keyId} đã escrow, ngày 2027-01-01 giờ 08:00` },
      {
        networkName: SSID,
        wifiEnabled: true,
        ssidLength: 9,
        px: 0, flag: false, empty: [], nothing: null,
      },
      { data: '2027-01-01T08:00:00 INFO GetAppToken thành công px=0 limit=100' },
      { id: keyId, empty: [], nothing: null, px: 0, flag: false },
    ];
    for (const payload of benignCases) expectBenign(payload);
  }, 60_000);

  it('Proxy giấu note fail-closed; GetAppToken + limit=100 giữ nguyên', () => {
    const qr = QR_CASES[0][1];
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

    const hidden = hide({ note: qr, px: 0 }, ['px']);
    expect(JSON.stringify(stripPayload({ meta: hidden })))
      .not.toContain(PASS_FRAGMENT);
    expect(hasNonNullSecretField({ meta: { note: qr } })).toBe(true);

    const b64url = (s: string) => Buffer.from(s).toString('base64url');
    const fakeJwt =
      `${b64url('{"alg":"HS256","typ":"JWT"}')}.` +
      `${b64url('{"aud":"API.Manage","exp":9999999999}')}.` +
      b64url('fake-signature-not-real');
    expect(AppTokenSchema.parse({ Token: fakeJwt }).Token).toBe(fakeJwt);
    expect(
      AppTokenSchema.safeParse({
        Token: fakeJwt,
        meta: { note: qr },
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
          i === 99 ? { ...r, note: qr } : r,
        ),
      }),
    ).toThrow();

    const grid = normalizeGrid(
      {
        rows: [{ Id: 'l1', Description: `QR Wi-Fi ở quầy ${qr}` }],
        total: 1, page: 1, records: 1,
      },
      normalizeSysLog,
    );
    expect(grid.rows[0]?.description).not.toContain(PASS_FRAGMENT);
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
          rows: [{ Id: 'r1', Name: 'Vai trò', meta: { note: qr } }],
          total: 1, page: 1, records: 1,
        },
        normalizeRole,
      ),
    ).toThrow('không đúng định dạng');
  }, 60_000);
});
