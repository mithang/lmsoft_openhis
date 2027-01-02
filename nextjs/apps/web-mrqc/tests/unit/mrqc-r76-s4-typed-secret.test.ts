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
 * mrqc vòng 76 S4 — đóng residual vòng 75 "passphrase tự do"
 * ở dạng ngữ cảnh khóa chặt, không chặn văn xuôi lành tính:
 * tên field passphrase/passPhrase trần đã là credential từ
 * vòng 6, nhưng passphrase nằm ở field generic
 * (value/input/material/data/text) kèm anh em khai ngữ cảnh
 * từng lọt nguyên vẹn — descriptor label/purpose/title =
 * passphrase (type=passphrase đã đóng vòng 32, label/purpose
 * thì chưa), anh em thuật toán KDF (algorithm/kdf/derivation
 * = PBKDF2/scrypt/argon2/bcrypt/hkdf) kèm tham số dẫn xuất
 * (salt/iterations/rounds/memoryCost/dkLen/N-r-p/m-t-p), cặp
 * salt+iterations không tên thuật toán, và field tên
 * passphrase* dạng cờ (passphraseRequired) kèm anh em KDF —
 * guard từng báo true nhờ salt/passphraseRequired trong khi
 * strip vẫn để value generic nguyên vẹn (lệch guard/strip).
 * Cùng vòng: alias BIP39 twentyFifthWord/25thWord (passphrase
 * là "từ thứ 25"), cặp văn xuôi hai từ "pass phrase:"/"pass
 * phrase is" và "cụm từ bí mật:" từng lọt vì tên nhiều từ
 * chưa có trong bảng cặp. Chỉ giá trị chuỗi/mảng chuỗi
 * generic mới fail-closed theo ngữ cảnh; thuật toán KDF đơn
 * độc không tham số, label chính sách passphrase, mô tả dài
 * nhắc passphrase, checksum SHA-256, giá trị
 * null/rỗng/0/false/[], CCCD/GUID, GetAppToken Token JWT +
 * MustChangePassword, lưới người dùng limit=100, nhật ký
 * lành tính giữ nguyên. Fixture ghép mảnh tại chỗ, không
 * commit passphrase dạng thật. Residual: passphrase trần
 * không ngữ cảnh trong văn xuôi (passphrase <các từ> không
 * dấu phân cách), extraWord trần, value+algorithm KDF đơn
 * độc không tham số/nhãn, mô tả dài kèm value.
 */
const b64 = (s: string) => Buffer.from(s, 'utf8').toString('base64');

// Passphrase tổng hợp ghép mảnh (ví dụ kinh điển, không thật).
const PASS = ['correct', 'horse', 'battery', 'staple', '42'].join('-');
const FRAG = 'battery';
const SALT = ['c2Fs', 'dA=='].join('');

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

describe('mrqc r76 s4 — passphrase ngữ cảnh khóa chặt (label/KDF)', () => {
  it('descriptor label/purpose/title passphrase + giá trị generic bị chặn', () => {
    const cases: unknown[] = [
      { label: 'Passphrase', value: PASS },
      { purpose: 'passphrase', value: PASS },
      { title: 'Wallet passphrase', input: PASS },
      { caption: 'pass phrase', material: PASS },
      { fieldLabel: 'Passphrase', data: PASS },
      { displayName: 'SSH passphrase', text: PASS },
      { description: 'wallet passphrase', value: PASS },
      { label: 'Passphrase', value: ['correct', 'horse', 'battery'] },
      { meta: { item: { label: 'Passphrase', value: PASS } } },
      {
        data: new Map<string, unknown>([
          ['label', 'Passphrase'],
          ['value', PASS],
        ]),
      },
    ];
    for (const payload of cases) expectBlocked(payload);

    // Strip null đúng giá trị generic, giữ nhãn + []/0/null/false.
    expect(
      stripPayload({
        label: 'Passphrase',
        value: PASS,
        empty: [],
        nothing: null,
        px: 0,
        flag: false,
      }),
    ).toEqual({
      label: 'Passphrase',
      value: null,
      empty: [],
      nothing: null,
      px: 0,
      flag: false,
    });
  }, 60_000);

  it('giá trị generic + anh em thuật toán KDF/tham số bị chặn, strip không lệch guard', () => {
    const cases: unknown[] = [
      { value: PASS, algorithm: 'PBKDF2', salt: SALT },
      { value: PASS, algorithm: 'PBKDF2', iterations: 600000 },
      { input: PASS, kdf: 'scrypt', salt: SALT, iterations: 100000 },
      { material: PASS, algorithm: 'scrypt', salt: SALT },
      { data: PASS, kdfAlgorithm: 'argon2id', memoryCost: 65536 },
      { text: PASS, derivation: 'PBKDF2-HMAC-SHA256', rounds: 100000 },
      { value: PASS, algorithm: 'argon2id', m: 65536, t: 3, p: 4 },
      { value: PASS, kdf: 'bcrypt', cost: 12 },
      { ikm: PASS, algorithm: 'HKDF', salt: SALT },
      // Không tên thuật toán: cặp salt + iterations vẫn khóa chặt.
      { value: PASS, salt: SALT, iterations: 600000 },
      { value: PASS, salt: SALT, dkLen: 32 },
      // Object KDF lồng: name là thuật toán, input là passphrase.
      { kdf: { name: 'scrypt', input: PASS, N: 32768, r: 8, p: 1 } },
      {
        kdfParams: {
          algorithm: 'PBKDF2',
          value: PASS,
          salt: SALT,
          iterations: 600000,
        },
      },
      // Field tên passphrase* dạng cờ + anh em KDF + value generic.
      { passphraseRequired: true, value: PASS, algorithm: 'PBKDF2' },
      { requiresPassphrase: true, value: PASS, iterations: 600000 },
      { passPhrase: true, value: PASS, kdf: 'scrypt' },
    ];
    for (const payload of cases) expectBlocked(payload);

    // Strip giữ thuật toán/tham số lành tính, null value, gỡ salt.
    expect(
      stripPayload({
        value: PASS,
        algorithm: 'PBKDF2',
        iterations: 600000,
        limit: 100,
        px: 0,
        flag: false,
        empty: [],
        nothing: null,
      }),
    ).toEqual({
      value: null,
      algorithm: 'PBKDF2',
      iterations: 600000,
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
        data: { value: PASS, algorithm: 'PBKDF2', iterations: 600000 },
      }).success,
    ).toBe(false);
  }, 60_000);

  it('alias twentyFifthWord + cặp văn xuôi pass phrase/cụm từ bí mật bị chặn', () => {
    const cases: unknown[] = [
      { twentyFifthWord: PASS },
      { '25thWord': PASS },
      { myTwentyFifthWord: PASS },
      { note: `pass phrase: ${PASS}` },
      { note: `the pass phrase is ${PASS}` },
      { note: `cụm từ bí mật: ${PASS}` },
      { note: `dán nhầm pass phrase: ${PASS} vào nhật ký` },
    ];
    for (const payload of cases) expectBlocked(payload);
    expect(
      stripPayload({ note: `trước pass phrase: ${PASS} sau limit=100` }),
    ).toEqual({ note: 'trước pass phrase: null sau limit=100' });
  }, 60_000);

  it('bọc JSON trùng khóa/base64/YAML bị chặn', () => {
    const cases: unknown[] = [
      { data: JSON.stringify({ label: 'Passphrase', value: PASS }) },
      {
        data: `{"label":"Passphrase","value":${JSON.stringify(PASS)},"label":"Tên"}`,
      },
      {
        data: JSON.stringify({
          value: PASS,
          algorithm: 'PBKDF2',
          iterations: 600000,
        }),
      },
      {
        data: `{"value":${JSON.stringify(PASS)},"algorithm":"PBKDF2","iterations":600000,"algorithm":"SHA-256"}`,
      },
      { data: b64(JSON.stringify({ purpose: 'passphrase', value: PASS })) },
      {
        data: b64(
          JSON.stringify({ value: PASS, kdf: 'scrypt', salt: SALT }),
        ),
      },
      { data: `label: Passphrase\nvalue: ${PASS}\npx: 0\n` },
      { data: `value: ${PASS}\nkdf: scrypt\nsalt: ${SALT}\n` },
      { data: `value: ${PASS}\nalgorithm: PBKDF2\niterations: 600000\n` },
      { data: `label=Passphrase&value=${PASS}&px=0` },
      { data: `value=${PASS}&algorithm=PBKDF2&iterations=600000` },
      { data: `<cfg label="Passphrase" value="${PASS}"/>` },
      {
        data: `<cfg><label>Passphrase</label><value>${PASS}</value></cfg>`,
      },
      {
        data:
          `<cfg><algorithm>PBKDF2</algorithm>` +
          `<iterations>600000</iterations><value>${PASS}</value></cfg>`,
      },
      { data: `<field label="Passphrase"><value>${PASS}</value></field>` },
      {
        data:
          `<field algorithm="PBKDF2" iterations="600000">` +
          `<value>${PASS}</value></field>`,
      },
    ];
    for (const payload of cases) expectBlocked(payload);
  }, 60_000);

  it('ngữ cảnh yếu/văn xuôi lành tính/metadata không chặn oan', () => {
    const guid = ['3fa85f64', '5717', '4562', 'b3fc', '2c963f66', 'afa6'].join('-');
    const benignCases: unknown[] = [
      // Thuật toán KDF đơn độc, không tham số/nhãn: chưa khóa chặt.
      { value: 'PBKDF2 là thuật toán dẫn xuất khóa', algorithm: 'PBKDF2' },
      { name: 'scrypt', value: 'Thuật toán dẫn xuất khóa từ passphrase' },
      { algorithm: 'PBKDF2', iterations: 600000, dkLen: 32 },
      // Checksum/hash lành tính.
      { value: 'aabbccddeeff00112233445566778899', algorithm: 'SHA-256' },
      // Label chính sách/mô tả dài nhắc passphrase, không phải giá trị.
      { label: 'Passphrase policy', value: 'Tối thiểu 12 ký tự' },
      { label: 'Passphrase length', value: '12-64' },
      {
        description: 'Hướng dẫn đặt passphrase an toàn cho người dùng',
        value: 'Xem tài liệu nội bộ',
      },
      { label: 'Tên bệnh nhân', value: 'Nguyễn Văn A' },
      { purpose: 'Đăng nhập', value: 'Màn hình chính' },
      // Giá trị vắng mặt/0/false/[] trong ngữ cảnh KDF giữ nguyên.
      { label: 'Passphrase', value: null },
      { label: 'Passphrase', value: '' },
      { value: null, algorithm: 'PBKDF2', iterations: 600000 },
      { value: 0, algorithm: 'PBKDF2', iterations: 600000 },
      { value: false, kdf: 'scrypt', iterations: 100000 },
      { value: [], algorithm: 'argon2id', memoryCost: 65536 },
      { value: '', label: 'Passphrase', px: 0, flag: false },
      // Văn xuôi nhắc passphrase/pass phrase, không giá trị.
      { note: 'Người dùng nên đặt passphrase dài và dễ nhớ' },
      { note: 'pass phrase policy: tối thiểu 12 ký tự' },
      { note: 'cụm từ bí mật phải được giữ kín, không chia sẻ' },
      // Metadata alias + extraWord trần (residual) giữ nguyên.
      { twentyFifthWordLength: 28, px: 0, flag: false },
      { extraWord: 'hello', px: 0 },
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
  }, 60_000);

  it('Proxy giấu value fail-closed; GetAppToken + limit=100 giữ nguyên', () => {
    const hide = (target: Record<string, unknown>, visible: string[]) =>
      new Proxy(target, {
        ownKeys: () => visible,
        getOwnPropertyDescriptor: (t, prop) =>
          typeof prop === 'string' && visible.includes(prop)
            ? { enumerable: true, configurable: true, value: t[prop] }
            : undefined,
      });
    const hidden = hide(
      { label: 'Passphrase', value: PASS, px: 0 },
      ['label', 'px'],
    );
    expect(JSON.stringify(stripPayload({ meta: hidden }))).not.toContain(FRAG);
    expect(
      hasNonNullSecretField({
        meta: { value: PASS, algorithm: 'PBKDF2', iterations: 600000 },
      }),
    ).toBe(true);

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
        meta: { label: 'Passphrase', value: PASS },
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
          i === 99
            ? {
                ...r,
                meta: {
                  value: PASS,
                  algorithm: 'PBKDF2',
                  iterations: 600000,
                },
              }
            : r,
        ),
      }),
    ).toThrow();

    const grid = normalizeGrid(
      {
        rows: [
          {
            Id: 'l1',
            Description: `thẻ: pass phrase: ${PASS} dán nhầm vào nhật ký`,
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
              meta: { label: 'Passphrase', value: PASS },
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
