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
 * mrqc vòng 77 S4 — đóng residual vòng 76 "passphrase vật
 * liệu trần còn sót" ở dạng hình vật liệu khóa chặt: alias
 * BIP39 extraWord trần (extraWord/myExtraWord, cả cặp gián
 * tiếp name=extraWord và cặp văn bản extraWord=...) mang giá
 * trị trông như passphrase (nhóm từ nối gạch/underscore, cụm
 * >=4 từ thường không từ chức năng/mô tả, token trộn
 * hoa-thường-số dài), giá trị generic kèm thuật toán KDF đơn
 * độc không tham số/nhãn, field passphrase* dạng cờ kèm giá
 * trị generic không KDF (guard từng báo true nhờ tên field
 * còn strip để value nguyên vẹn), mô tả dài nhắc passphrase
 * kèm giá trị generic, và văn xuôi passphrase/pass phrase/
 * cụm từ bí mật/extra word + cụm >=4 từ thường không dấu
 * phân cách từng lọt nguyên vẹn. Chỉ giá trị đúng hình vật
 * liệu mới fail-closed theo các ngữ cảnh yếu này: extraWord
 * một từ ngắn, mô tả/chính sách tiếng Việt và tiếng Anh có
 * từ chức năng, slug thuật toán, GUID/CCCD, giá trị
 * null/rỗng/0/false/[], GetAppToken Token JWT +
 * MustChangePassword, lưới người dùng limit=100, nhật ký
 * lành tính giữ nguyên. Fixture ghép mảnh tại chỗ, không
 * commit passphrase dạng thật. Residual: passphrase chứa từ
 * chức năng tiếng Anh/viết hoa đầu từ/có dấu tiếng Việt,
 * extraWord một từ thường duy nhất, cụm 3 từ trong văn xuôi.
 */
const b64 = (s: string) => Buffer.from(s, 'utf8').toString('base64');

// Passphrase tổng hợp ghép mảnh (ví dụ kinh điển, không thật).
const PASS = ['correct', 'horse', 'battery', 'staple', '42'].join('-');
const WORDS = ['correct', 'horse', 'battery', 'staple'].join(' ');
const FRAG = 'battery';

function expectBlocked(payload: unknown, fragment: string = FRAG) {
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

describe('mrqc r77 s4 — passphrase vật liệu trần (extraWord/KDF đơn độc/văn xuôi)', () => {
  it('extraWord trần mang vật liệu passphrase bị chặn mọi dạng bọc', () => {
    const cases: unknown[] = [
      { extraWord: PASS },
      { extraWord: WORDS },
      { myExtraWord: PASS },
      { extra_word: WORDS },
      { extraWord: ['correct', 'horse', 'battery', 'staple'] },
      { name: 'extraWord', value: PASS },
      { meta: { item: { extraWord: PASS } } },
      {
        data: new Map<string, unknown>([['extraWord', PASS]]),
      },
      { data: JSON.stringify({ extraWord: PASS }) },
      {
        data: `{"extraWord":${JSON.stringify(PASS)},"extraWord":"hello"}`,
      },
      { data: b64(JSON.stringify({ extraWord: WORDS })) },
      { data: `extraWord: ${PASS}\npx: 0\n` },
      { data: `extraWord=${PASS}&px=0` },
      { data: `<cfg extraWord="${PASS}"/>` },
      { data: `<cfg><extraWord>${PASS}</extraWord></cfg>` },
    ];
    for (const payload of cases) expectBlocked(payload);

    // Strip null đúng extraWord, giữ []/0/null/false/limit.
    expect(
      stripPayload({
        extraWord: PASS,
        empty: [],
        nothing: null,
        px: 0,
        flag: false,
        limit: 100,
      }),
    ).toEqual({
      extraWord: null,
      empty: [],
      nothing: null,
      px: 0,
      flag: false,
      limit: 100,
    });
  }, 60_000);

  it('giá trị generic + KDF đơn độc/cờ passphrase/mô tả dài bị chặn, strip không lệch guard', () => {
    const cases: unknown[] = [
      { value: PASS, algorithm: 'PBKDF2' },
      { value: WORDS, algorithm: 'scrypt' },
      { input: PASS, kdf: 'argon2id' },
      { material: WORDS, derivation: 'HKDF' },
      { value: PASS, name: 'bcrypt' },
      // Cờ passphrase không KDF: trước đây strip để value lại.
      { passphraseRequired: true, value: PASS },
      { requiresPassphrase: true, value: WORDS },
      { passPhrase: true, input: PASS },
      // Mô tả dài nhắc passphrase + giá trị vật liệu.
      {
        description:
          'Hướng dẫn đặt passphrase an toàn cho người dùng trong hệ thống',
        value: PASS,
      },
      {
        label: 'Passphrase policy',
        value: PASS,
      },
      { meta: { value: PASS, algorithm: 'PBKDF2' } },
      { data: JSON.stringify({ value: PASS, algorithm: 'PBKDF2' }) },
      {
        data: `{"value":${JSON.stringify(PASS)},"algorithm":"PBKDF2","algorithm":"SHA-256"}`,
      },
      { data: b64(JSON.stringify({ value: WORDS, kdf: 'scrypt' })) },
      { data: `value: ${PASS}\nalgorithm: PBKDF2\npx: 0\n` },
      { data: `value=${PASS}&algorithm=PBKDF2&px=0` },
      { data: `<cfg algorithm="PBKDF2" value="${PASS}"/>` },
      {
        data: `<cfg><algorithm>PBKDF2</algorithm><value>${PASS}</value></cfg>`,
      },
    ];
    for (const payload of cases) expectBlocked(payload);

    expect(
      stripPayload({
        value: PASS,
        algorithm: 'PBKDF2',
        limit: 100,
        px: 0,
        flag: false,
        empty: [],
        nothing: null,
      }),
    ).toEqual({
      value: null,
      algorithm: 'PBKDF2',
      limit: 100,
      px: 0,
      flag: false,
      empty: [],
      nothing: null,
    });
    expect(
      QcItemSchema.safeParse({
        Id: 1,
        Name: 'A',
        data: { value: PASS, algorithm: 'PBKDF2' },
      }).success,
    ).toBe(false);
    expect(
      QcItemSchema.safeParse({
        Id: 1,
        Name: 'A',
        data: { extraWord: PASS },
      }).success,
    ).toBe(false);
  }, 60_000);

  it('văn xuôi passphrase + cụm từ thường không dấu phân cách bị chặn', () => {
    const cases: unknown[] = [
      { note: `passphrase ${WORDS}` },
      { note: `passphrase is ${WORDS}` },
      { note: `the passphrase ${WORDS} was leaked` },
      { note: `pass phrase ${WORDS}` },
      { note: `cụm từ bí mật ${WORDS}` },
      { note: `extra word ${WORDS}` },
      { note: `dán nhầm passphrase ${WORDS} vào nhật ký` },
      { note: `passphrase ${WORDS} 42` },
    ];
    for (const payload of cases) expectBlocked(payload);
    expect(
      stripPayload({ note: `trước passphrase ${WORDS} sau limit=100` }),
    ).toEqual({ note: 'trước passphrase null sau limit=100' });
    expect(
      stripPayload({ note: `the passphrase ${WORDS} was leaked` }),
    ).toEqual({ note: 'the passphrase null was leaked' });
  }, 60_000);

  it('mô tả/chính sách/metadata không chặn oan', () => {
    const guid = ['3fa85f64', '5717', '4562', 'b3fc', '2c963f66', 'afa6'].join('-');
    const benignCases: unknown[] = [
      // extraWord một từ ngắn/metadata giữ nguyên như vòng 76.
      { extraWord: 'hello', px: 0 },
      { extraWord: null, px: 0, flag: false },
      { extraWordLength: 28, px: 0 },
      { extraWordPolicy: 'Tối thiểu 12 ký tự', px: 0 },
      // KDF đơn độc + giá trị mô tả/slug/GUID, không vật liệu.
      { value: 'PBKDF2 là thuật toán dẫn xuất khóa', algorithm: 'PBKDF2' },
      { name: 'scrypt', value: 'Thuật toán dẫn xuất khóa từ passphrase' },
      { value: 'key derivation function output', algorithm: 'PBKDF2' },
      { value: 'pbkdf2-sha256-output', algorithm: 'PBKDF2' },
      { value: guid, algorithm: 'PBKDF2' },
      { value: '079201001234', algorithm: 'scrypt' },
      { algorithm: 'PBKDF2', iterations: 600000, dkLen: 32 },
      // Mô tả dài + giá trị lành tính.
      {
        description:
          'Hướng dẫn đặt passphrase an toàn cho người dùng trong hệ thống',
        value: 'Xem tài liệu nội bộ',
      },
      { label: 'Passphrase policy', value: 'Tối thiểu 12 ký tự' },
      // Văn xuôi khuyên bảo, không giá trị vật liệu.
      { note: 'Người dùng nên đặt passphrase dài và dễ nhớ' },
      { note: 'passphrase should be long and memorable for users' },
      { note: 'passphrase policy minimum twelve characters required' },
      { note: 'cụm từ bí mật phải được giữ kín, không chia sẻ' },
      { note: 'extra word count is shown on the form' },
      // CCCD/GUID/limit và nhật ký lành tính.
      { cccd: '079201001234', id: guid, note: 'limit=100' },
      { data: '2027-01-01T08:00:00 INFO GetAppToken thành công px=0' },
      { name: 'Hồ sơ A', empty: [], nothing: null, px: 0, flag: false },
      {
        note:
          'Bệnh nhân nhập viện vì đau ngực, bác sĩ chỉ định xét nghiệm ' +
          'máu và chụp X-quang phổi thẳng vào sáng hôm sau',
      },
    ];
    for (const payload of benignCases) expectBenign(payload);

    // Cờ passphrase tự nó là khóa credential (guard báo true,
    // strip gỡ cờ) nhưng giá trị chính sách/vắng mặt đi kèm
    // không bị null oan.
    for (const value of ['Tối thiểu 12 ký tự', '12-64', null, 0]) {
      const stripped = stripPayload({ passphraseRequired: true, value });
      expect(stripped).toEqual({ value });
      expect(hasNonNullSecretField(stripped)).toBe(false);
    }
  }, 60_000);

  it('Proxy giấu extraWord fail-closed; GetAppToken + limit=100 giữ nguyên', () => {
    const hide = (target: Record<string, unknown>, visible: string[]) =>
      new Proxy(target, {
        ownKeys: () => visible,
        getOwnPropertyDescriptor: (t, prop) =>
          typeof prop === 'string' && visible.includes(prop)
            ? { enumerable: true, configurable: true, value: t[prop] }
            : undefined,
      });
    const hidden = hide({ extraWord: PASS, px: 0 }, ['px']);
    expect(JSON.stringify(stripPayload({ meta: hidden }))).not.toContain(FRAG);
    expect(hasNonNullSecretField({ meta: { extraWord: PASS } })).toBe(true);

    const b64url = (s: string) => Buffer.from(s).toString('base64url');
    const fakeJwt =
      `${b64url('{"alg":"HS256","typ":"JWT"}')}.` +
      `${b64url('{"aud":"API.Manage","exp":9999999999}')}.` +
      b64url('fake-signature-not-real');
    const parsed = AppTokenSchema.parse({
      Token: fakeJwt,
      MustChangePassword: true,
    }) as { Token: string; MustChangePassword?: boolean };
    expect(parsed.Token).toBe(fakeJwt);
    expect(parsed.MustChangePassword).toBe(true);
    expect(
      AppTokenSchema.safeParse({
        Token: fakeJwt,
        MustChangePassword: false,
        meta: { extraWord: PASS },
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
          i === 99 ? { ...r, meta: { extraWord: PASS } } : r,
        ),
      }),
    ).toThrow();

    const grid = normalizeGrid(
      {
        rows: [
          {
            Id: 'l1',
            Description: `thẻ: passphrase ${WORDS} dán nhầm vào nhật ký`,
          },
        ],
        total: 1,
        page: 1,
        records: 1,
      },
      normalizeSysLog,
    );
    expect(grid.rows[0]?.description).not.toContain(FRAG);
    expect(grid.rows[0]?.description).toContain('vào nhật ký');
    expect(
      normalizeGrid(
        {
          rows: [{ Id: 'l1', Description: 'Đăng nhập thành công' }],
          total: 1,
          page: 1,
          records: 1,
        },
        normalizeSysLog,
      ).rows[0]?.description,
    ).toBe('Đăng nhập thành công');
    expect(() =>
      normalizeGrid(
        {
          rows: [
            {
              Id: 'r1',
              Name: 'Vai trò',
              meta: { value: PASS, algorithm: 'PBKDF2' },
            },
          ],
          total: 1,
          page: 1,
          records: 1,
        },
        normalizeRole,
      ),
    ).toThrow('không đúng định dạng');
  }, 60_000);
});
