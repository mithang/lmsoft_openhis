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
 * mrqc vòng 59 S4 — URI TOTP/HOTP otpauth://totp|hotp (secret=
 * BASE32) nằm dưới khóa lành tính/giữa văn xuôi: dạng plain
 * secret= đã bị scanner cặp generic chặn từ trước nhưng strip
 * nuốt cả tham số lành tính đứng sau secret (issuer/digits/
 * counter) theo cách đọc phân cách pipe/; khi secret đứng đầu
 * query, nhãn email Issuer:bac.si@benhvien.vn bị scanner
 * authority vòng 58 chặn oan, secret nhóm khoảng trắng/xuống
 * dòng/tab để lại phần sau trong bản strip, và các biến thể
 * dấu phân cách fullwidth (？/＆/＝), khóa chứa zero-width,
 * tham số key=/seed= trong ngữ cảnh otpauth, secret nằm ở
 * nhãn (label BASE32 trần) lọt nguyên vẹn qua guard/schema.
 * Nay fail-closed mọi cửa (guard/strip/schema, JSON trùng
 * khóa/base64/một-nháy, YAML/query/XML, rot13/đảo ngược,
 * Map/prototype/function, Proxy giấu note) theo ngữ pháp URI
 * otpauth: strip chỉ thay đúng giá trị secret/key/seed, giữ
 * issuer/label/digits/period/algorithm/counter lành tính.
 * URI không secret, secret null/rỗng/placeholder/$VAR, nhãn
 * email/username, metadata totpEnabled/otpLength, CCCD/GUID,
 * GetAppToken Token JWT, lưới người dùng limit=100, nhật ký
 * lành tính và []/0/null/false giữ nguyên. Fixture sinh BASE32
 * tổng hợp tại chỗ bằng LCG, không commit secret dạng thật.
 * Residual: secret nhóm khoảng trắng mà nhóm sau ngắn/dạng
 * văn xuôi, nhãn BASE32 trộn hoa-thường ngắn, scheme/khóa mã
 * hóa lồng nhiều lớp ngoài các lớp hiện có, otpauth-migration
 * đã đóng vòng 50.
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

// BASE32 tổng hợp xác định (LCG), không phải secret thật.
const synthBase32 = (length: number, seed: number) => {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let state = (seed * 2654435761) % 2147483648;
  return Array.from({ length }, () => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return alphabet[Math.floor(state / 65536) % 32];
  }).join('');
};

const S = synthBase32(32, 59);
const FRAG = S.slice(8, 24);
const URI =
  `otpauth://totp/Issuer:acct?secret=${S}` +
  '&issuer=Issuer&digits=6&period=30&algorithm=SHA1';
const URI_STRIPPED =
  'otpauth://totp/Issuer:acct?secret=null' +
  '&issuer=Issuer&digits=6&period=30&algorithm=SHA1';

describe('mrqc r59 s4 — URI otpauth TOTP/HOTP', () => {
  it('mọi dạng URI trong văn xuôi/khóa lành tính bị chặn, strip giữ issuer/label', () => {
    const cases: Array<[unknown, string]> = [
      [{ note: URI }, FRAG],
      [{ note: `mã dự phòng ${URI} nhé, limit=100` }, FRAG],
      [{ meta: { item: { value: URI } } }, FRAG],
      // HOTP counter trước/sau secret, secret không đứng đầu.
      [{ note: `otpauth://hotp/Issuer:acct?secret=${S}&counter=42&issuer=Issuer` }, FRAG],
      [{ note: `otpauth://hotp/acct?counter=7&secret=${S}&issuer=Issuer` }, FRAG],
      [{ note: `otpauth://totp/acct?issuer=Issuer&secret=${S}` }, FRAG],
      // Hoa/thường, dấu chấm phẩy, fragment, thiếu gạch chéo.
      [{ note: `OTPAUTH://TOTP/acct?SECRET=${S}&ISSUER=Issuer` }, FRAG],
      [{ note: `otpauth://totp/acct?issuer=Issuer;secret=${S}` }, FRAG],
      [{ note: `otpauth://totp/acct?secret=${S};issuer=Issuer` }, FRAG],
      [{ note: `otpauth://totp/acct?issuer=Issuer#secret=${S}` }, FRAG],
      [{ note: `otpauth:totp/acct?secret=${S}&issuer=Issuer` }, FRAG],
      [{ note: `otpauth:/totp/acct?secret=${S}&issuer=Issuer` }, FRAG],
      // Secret thường/thấp/đệm =, giá trị quote, trùng tham số.
      [{ note: `otpauth://totp/acct?secret=${S.toLowerCase()}&issuer=Issuer` },
        S.toLowerCase().slice(8, 24)],
      [{ note: `otpauth://totp/acct?secret=${S.slice(0, 16)}&issuer=Issuer` },
        S.slice(8, 16)],
      [{ note: `otpauth://totp/acct?secret=${S}====&issuer=Issuer` }, FRAG],
      [{ note: `otpauth://totp/acct?secret="${S}"&issuer=Issuer` }, FRAG],
      [{ note: `otpauth://totp/acct?secret=null&secret=${S}&issuer=Issuer` }, FRAG],
      [{ note: `otpauth://totp/acct?secret=${S}&secret=null&issuer=Issuer` }, FRAG],
      [{ note: `otpauth://totp/a?secret=${S}&secret=${S}&issuer=Issuer` }, FRAG],
      // Secret nhóm khoảng trắng/tab/xuống dòng/%20/+/gạch.
      [{ note: `otpauth://totp/acct?secret=${S.slice(0, 4)} ${S.slice(4, 8)} ${S.slice(8, 12)} ${S.slice(12)}&issuer=Issuer` }, FRAG],
      [{ note: `otpauth://totp/acct?secret=${S.slice(0, 8)} ${S.slice(8)}&issuer=Issuer` }, FRAG],
      [{ note: `otpauth://totp/acct?secret=${S.slice(0, 8)}\t${S.slice(8)}` }, FRAG],
      [{ note: `otpauth://totp/acct?secret=${S.slice(0, 8)}\n${S.slice(8)}` }, FRAG],
      [{ note: `otpauth://totp/acct?secret=${S.slice(0, 8)}%20${S.slice(8)}&issuer=Issuer` }, FRAG],
      [{ note: `otpauth://totp/acct?secret=${S.slice(0, 8)}+${S.slice(8)}&issuer=Issuer` }, FRAG],
      [{ note: `otpauth://totp/acct?secret=${S.slice(0, 8)}-${S.slice(8)}&issuer=Issuer` }, FRAG],
      [{ note: `otpauth://totp/acct?secret=${S.slice(0, 8)}_${S.slice(8)}&issuer=Issuer` }, FRAG],
      // Tham số key=/seed= trong ngữ cảnh otpauth.
      [{ note: `otpauth://totp/acct?key=${S}&issuer=Issuer` }, FRAG],
      [{ note: `otpauth://totp/acct?seed=${S}&issuer=Issuer` }, FRAG],
      // Dấu phân cách percent/entity/fullwidth, zero-width, homoglyph.
      [{ note: `otpauth://totp/acct?sec%72et=${S}&issuer=Issuer` }, FRAG],
      [{ note: `otpauth://totp/acct?secret%3D${S}&issuer=Issuer` }, FRAG],
      [{ note: `otpauth%3A%2F%2Ftotp/acct?secret=${S}&issuer=Issuer` }, FRAG],
      [{ note: `otpauth://totp/acct?issuer=Issuer&amp;secret=${S}` }, FRAG],
      [{ note: `otpauth://totp/acct?secret&#61;${S}&issuer=Issuer` }, FRAG],
      [{ note: `otpauth://totp/acct?sec&#114;et=${S}&issuer=Issuer` }, FRAG],
      [{ note: `otpauth：//totp/acct？secret＝${S}＆issuer＝Issuer` }, FRAG],
      [{ note: `otpauth://totp/acct？secret=${S}&issuer=Issuer` }, FRAG],
      [{ note: `otpauth://totp/acct?issuer=Issuer＆secret=${S}` }, FRAG],
      [{ note: `otpauth://totp/acct?sec\u200bret=${S}&issuer=Issuer` }, FRAG],
      [{ note: `otp\u200bauth://totp/acct?secret=${S}&issuer=Issuer` }, FRAG],
      [{ note: `otpauth://totp/acct?s\u0435cret=${S}&issuer=Issuer` }, FRAG],
      // Nhãn email kèm secret, secret nằm ở nhãn BASE32 trần.
      [{ note: `otpauth://totp/Issuer:bac.si@benhvien.vn?secret=${S}&issuer=Issuer` }, FRAG],
      [{ note: `otpauth://totp/Issuer:${S}?issuer=Issuer` }, FRAG],
      [{ note: `otpauth://totp/${S}?issuer=Issuer` }, FRAG],
      // Quote/backtick/ngoặc/markdown link/câu kết thúc chấm.
      [{ note: `"${URI}"` }, FRAG],
      [{ note: `\`${URI}\`` }, FRAG],
      [{ note: `(${URI}),` }, FRAG],
      [{ note: `[mã xác thực](${URI})` }, FRAG],
      [{ note: `dự phòng ${URI}.` }, FRAG],
      // Hai URI trong một chuỗi, container object/mảng/Map/prototype.
      [{ note: `${URI} và otpauth://hotp/b?secret=${S}&counter=3` }, FRAG],
      [{ items: ['lành tính', { note: URI }] }, FRAG],
      [{ data: new Map<string, unknown>([['note', URI]]) }, FRAG],
      [Object.assign(Object.create({ note: URI }), { px: 0 }), FRAG],
    ];
    for (const [payload, fragment] of cases) {
      expectBlocked(payload, fragment);
    }
    const fn = Object.assign(() => null, { note: URI });
    expect(hasNonNullSecretField({ meta: fn })).toBe(true);
    expect(JSON.stringify(stripPayload({ meta: fn }))).not.toContain(FRAG);

    // Strip chỉ thay giá trị secret, giữ issuer/label/tham số
    // lành tính và []/0/null/false.
    expect(
      stripPayload({
        note: URI, empty: [], nothing: null, px: 0, flag: false,
      }),
    ).toEqual({
      note: URI_STRIPPED, empty: [], nothing: null, px: 0, flag: false,
    });
    expect(
      stripPayload({
        note: `otpauth://hotp/Issuer:acct?secret=${S}&counter=42&issuer=Issuer`,
      }),
    ).toEqual({
      note: 'otpauth://hotp/Issuer:acct?secret=null&counter=42&issuer=Issuer',
    });
    expect(
      stripPayload({
        note: `otpauth://totp/Issuer:bac.si@benhvien.vn?secret=${S}&issuer=Issuer`,
      }),
    ).toEqual({
      note: 'otpauth://totp/Issuer:bac.si@benhvien.vn?secret=null&issuer=Issuer',
    });
    expect(
      stripPayload({ note: `otpauth://totp/acct?key=${S}&issuer=Issuer` }),
    ).toEqual({ note: 'otpauth://totp/acct?key=null&issuer=Issuer' });
    expect(
      QcItemSchema.safeParse({ Id: 1, Name: 'A', data: { note: URI } })
        .success,
    ).toBe(false);
  }, 60_000);

  it('bọc JSON trùng khóa/base64/một-nháy/YAML/query/XML/rot13/đảo ngược bị chặn', () => {
    const rot13 = URI.replace(/[a-zA-Z]/g, (ch) =>
      String.fromCharCode(
        ((ch.charCodeAt(0) - (ch <= 'Z' ? 65 : 97) + 13) % 26) +
          (ch <= 'Z' ? 65 : 97),
      ),
    );
    const reversed = [...URI].reverse().join('');
    const cases: Array<[unknown, string]> = [
      [{ data: JSON.stringify({ note: URI }) }, FRAG],
      // Khóa trùng: URI trước, lành tính sau che bản parse.
      [{ data: `{"note":${JSON.stringify(URI)},"note":"lành tính"}` }, FRAG],
      [{ data: `{'note':'${URI}','note':'lành tính'}` }, FRAG],
      // Khóa trùng với biến thể generic không thấy (key=/fullwidth).
      [{ data: `{"note":"otpauth://totp/acct?key=${S}&issuer=Issuer","note":"lành tính"}` }, FRAG],
      [{ data: `{"note":"otpauth：//totp/acct？secret＝${S}","note":"lành tính"}` }, FRAG],
      [{ data: b64(URI) }, FRAG],
      [{ data: b64(JSON.stringify({ note: URI })) }, FRAG],
      [{ data: `note: ${URI}\npx: 0\n` }, FRAG],
      [{ data: `note=${URI}&px=0` }, FRAG],
      [{ data: `note=${encodeURIComponent(URI)}&px=0` }, FRAG],
      [{ data: `<note>${URI}</note>` }, FRAG],
      [{ data: `<a href="${URI}">xem</a>` }, FRAG],
      [{ data: `<a href="?v=${encodeURIComponent(URI)}">xem</a>` }, FRAG],
      [{ note: rot13 }, FRAG.replace(/[a-zA-Z]/g, (ch) =>
        String.fromCharCode(
          ((ch.charCodeAt(0) - (ch <= 'Z' ? 65 : 97) + 13) % 26) +
            (ch <= 'Z' ? 65 : 97),
        ),
      )],
      [{ note: reversed }, [...FRAG].reverse().join('')],
    ];
    for (const [payload, fragment] of cases) expectBlocked(payload, fragment);
  }, 60_000);

  it('URI không secret/placeholder/nhãn email/CCCD không chặn oan', () => {
    const guid = ['3fa85f64', '5717', '4562', 'b3fc', '2c963f66', 'afa6']
      .join('-');
    const benignCases: unknown[] = [
      // Không secret: chỉ issuer/digits/period/algorithm/counter.
      { note: 'otpauth://totp/Issuer:acct?issuer=Issuer&digits=6&period=30&algorithm=SHA1' },
      { note: 'otpauth://hotp/Issuer:acct?issuer=Issuer&counter=42' },
      // Nhãn email/username lành tính.
      { note: 'otpauth://totp/Issuer:bac.si@benhvien.vn?issuer=Issuer' },
      { note: 'otpauth://totp/bacsi01?issuer=Issuer' },
      // Secret null/rỗng/placeholder/che sao/biến môi trường.
      { note: 'otpauth://totp/acct?secret=null&issuer=Issuer' },
      { note: 'otpauth://totp/acct?secret=&issuer=Issuer' },
      { note: 'otpauth://totp/acct?secret=EXAMPLE&issuer=Issuer' },
      { note: 'otpauth://totp/acct?secret=****&issuer=Issuer' },
      { note: 'otpauth://totp/acct?secret=xxxx&issuer=Issuer' },
      { note: 'otpauth://totp/acct?secret=$OTP_SECRET&issuer=Issuer' },
      { note: 'otpauth://totp/acct?secret=your-secret-here&issuer=Issuer' },
      { note: 'otpauth://totp/acct?key=null&issuer=Issuer' },
      { note: 'otpauth://totp/acct?seed=EXAMPLE&issuer=Issuer' },
      // Nhắc định dạng/metadata, CCCD/GUID, limit=100.
      { note: 'hướng dẫn otpauth totp cho nhân viên, limit=100' },
      { totpEnabled: true, otpLength: 6, px: 0, flag: false, empty: [], nothing: null },
      { note: 'CCCD 079201001234, mã hồ sơ BN-2026-00123' },
      { id: guid, empty: [], nothing: null, px: 0, flag: false },
      { note: 'https://example.com/x?issuer=Issuer&digits=6&px=0' },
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

    const hidden = hide({ note: URI, px: 0 }, ['px']);
    expect(JSON.stringify(stripPayload({ meta: hidden }))).not.toContain(FRAG);
    expect(hasNonNullSecretField({ meta: { note: URI } })).toBe(true);

    const b64url = (s: string) => Buffer.from(s).toString('base64url');
    const fakeJwt =
      `${b64url('{"alg":"HS256","typ":"JWT"}')}.` +
      `${b64url('{"aud":"API.Manage","exp":9999999999}')}.` +
      b64url('fake-signature-not-real');
    expect(AppTokenSchema.parse({ Token: fakeJwt }).Token).toBe(fakeJwt);
    expect(
      AppTokenSchema.safeParse({ Token: fakeJwt, meta: { note: URI } })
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
        rows: rows.map((r, i) => (i === 99 ? { ...r, note: URI } : r)),
      }),
    ).toThrow();

    const grid = normalizeGrid(
      {
        rows: [{ Id: 'l1', Description: `Chuỗi dán nhầm ${URI}` }],
        total: 1, page: 1, records: 1,
      },
      normalizeSysLog,
    );
    expect(grid.rows[0]?.description).not.toContain(FRAG);
    expect(grid.rows[0]?.description).toContain('issuer=Issuer');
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
          rows: [{ Id: 'r1', Name: 'Vai trò', meta: { note: URI } }],
          total: 1, page: 1, records: 1,
        },
        normalizeRole,
      ),
    ).toThrow('không đúng định dạng');
  }, 60_000);
});
