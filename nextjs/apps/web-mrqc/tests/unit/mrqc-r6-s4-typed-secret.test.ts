import { describe, expect, it } from 'vitest';
import { hasNonNullSecretField } from '@/lib/secret-guard';
import { SysModuleRowSchema, UserIdentitySchema } from '@/lib/baseapi';
import { CenterPatientSchema, DrgMedRecordSchema } from '@/lib/manage-api';
import { ClientsDataEnumsSchema, clientsDataEnums } from '@/lib/clients-data';
import { normalizeGrid, normalizeRole, normalizeSysLog } from '@/lib/sso-admin';

/**
 * mrqc vòng 6 S4 — typed/secret-guard/clients còn sót sau vòng 5:
 * (1) secret-guard + bản sao baseapi chưa phủ key bí mật dạng
 * bearer/jwt/passphrase/hmac/signingKey/encryptionKey/masterKey/
 * authKey và key Unicode toàn-width/có dấu (ａｐｉＫｅｙ, pässword)
 * nên bí mật non-null các dạng này lọt passthrough/strip thầm;
 * (2) UserIdentitySchema (GetUserInfo, UserIdentity.cs/Identity.cs:
 * AppId/TokenType/Token/UserId/UserCode/UserName/Account/
 * SignalConnId/OrganizeId/TopOrganizeId string?, MustChangePassword
 * bool) là z.object({}).passthrough() trần: {} / toàn null-trắng /
 * {locked:false} thành "có danh tính" giả ở getUserInfoByToken,
 * field bí mật lạ lọt nguyên; Token/TokenType cấp trên cùng là
 * field gốc hợp lệ duy nhất được giữ;
 * (3) DrgMedRecordSchema strip-unknown không guard: field bí mật lạ
 * bị strip thầm thành record hợp lệ, Index/gender/dept/leavingType/
 * version trắng, age/ageDay/weight/inHospitalTime âm-lẻ và mã
 * zdList/ssList trắng qua thành record gửi engine DRG giả (record
 * thật: age/weight 0, ssList [], remark '' giữ nguyên);
 * (4) ClientsDataEnumsSchema nhận []/trùng Type/trùng Name-Value
 * trong nhóm thành enums rỗng/mơ hồ giả;
 * (5) sso-admin normalizeGrid pick field nên field bí mật non-null
 * cấp trên/dòng bị drop thầm thành lưới thành công giả.
 * Sau: bí mật non-null mọi cấp fail tường minh; []/0/null/false
 * nghiệp vụ thật, bí mật null/thiếu, extra lành tính giữ nguyên.
 */
const NEW_SECRETS: Record<string, unknown>[] = [
  { bearer: 'x' },
  { jwt: 'x' },
  { passphrase: '' },
  { hmac: 0 },
  { signingKey: 'x' },
  { encryption_key: false },
  { masterKey: [] },
  { authKey: 'x' },
  { 'ａｐｉＫｅｙ': 'x' },
  { pässword: 'x' },
  { meta: { bearer: 'x' } },
  { meta: '{"jwt":"x"}' },
];

describe('mrqc r6 s4 — secret-guard phủ key bearer/jwt/passphrase/hmac/*Key + Unicode', () => {
  it('key bí mật dạng mới non-null mọi cấp bị chặn, null giữ, key lành tính không chặn oan', () => {
    for (const secret of NEW_SECRETS) {
      expect(hasNonNullSecretField(secret), JSON.stringify(secret)).toBe(true);
      expect(CenterPatientSchema.safeParse({ Zyh: '01000', ...secret }).success).toBe(false);
    }
    expect(hasNonNullSecretField({ bearer: null, jwt: null, signingKey: null })).toBe(false);
    // publicKey/author/footprint/shipping/monkey không phải bí mật.
    expect(
      hasNonNullSecretField({ publicKey: 'p', author: 'a', footprint: 0, shipping: false, monkey: [] }),
    ).toBe(false);
    expect(CenterPatientSchema.safeParse({ Zyh: '01000', publicKey: 'p', author: 'a' }).success).toBe(true);
  });

  it('bản sao baseapi cùng semantics: dòng menu chứa key dạng mới fail, null qua', () => {
    const row = { id: 'm1', name: 'Menu', zt: '1', px: 0, organizeId: null };
    expect(SysModuleRowSchema.safeParse(row).success).toBe(true);
    for (const secret of NEW_SECRETS) {
      expect(SysModuleRowSchema.safeParse({ ...row, ...secret }).success, JSON.stringify(secret)).toBe(false);
    }
    expect(SysModuleRowSchema.safeParse({ ...row, bearer: null, jwt: null }).success).toBe(true);
  });
});

describe('mrqc r6 s4 — UserIdentitySchema typed, không danh tính giả', () => {
  it('danh tính thật qua, Token/TokenType gốc cấp trên cùng giữ, false/0/null thật giữ', () => {
    expect(UserIdentitySchema.safeParse({ userCode: '000000' }).success).toBe(true);
    expect(
      UserIdentitySchema.safeParse({
        UserId: 'u1',
        UserCode: '000000',
        Account: '000000',
        Token: 'abc.def',
        TokenType: 'Web',
        OrganizeId: null,
        MustChangePassword: false,
      }).success,
    ).toBe(true);
    expect(UserIdentitySchema.safeParse({ account: '000000', token: 'abc', apiKey: null }).success).toBe(true);
  });

  it('{} / toàn null-trắng / không field danh tính fail thay vì true giả', () => {
    for (const v of [
      {},
      { userCode: null, userId: '  ', account: '' },
      { locked: false, px: 0, rows: [] },
      { Token: 'abc.def', TokenType: 'Web' },
      { userCode: { v: 1 } },
      { userId: 'u1', userCode: 123 },
      { userId: 'u1', MustChangePassword: 'false' },
    ]) {
      expect(UserIdentitySchema.safeParse(v).success, JSON.stringify(v)).toBe(false);
    }
  });

  it('field bí mật lạ non-null mọi cấp fail, kể cả lồng/chuỗi JSON', () => {
    for (const secret of [...NEW_SECRETS, { apiKey: 'k' }, { meta: { token: 't' } }]) {
      expect(
        UserIdentitySchema.safeParse({ userCode: '000000', ...secret }).success,
        JSON.stringify(secret),
      ).toBe(false);
    }
  });
});

describe('mrqc r6 s4 — DrgMedRecordSchema fail-closed', () => {
  const record = {
    Index: '01000',
    gender: '1',
    age: 0,
    ageDay: 0,
    weight: 0,
    dept: 'KS01',
    inHospitalTime: 0,
    leavingType: '1',
    zdList: ['0.001'],
    ssList: [],
    remark: '',
    version: 'chs_drg_11',
  };

  it('record thật (0/[]/remark rỗng) qua, extra lành tính strip như cũ, bí mật null qua', () => {
    expect(DrgMedRecordSchema.parse(record)).toEqual(record);
    expect(DrgMedRecordSchema.parse({ ...record, extra: 'x' })).toEqual(record);
    expect(DrgMedRecordSchema.safeParse({ ...record, apiKey: null }).success).toBe(true);
  });

  it('field bí mật lạ non-null fail thay vì strip thầm', () => {
    for (const secret of [...NEW_SECRETS, { apiKey: 'k' }, { remark: '{"apiKey":"k"}' }]) {
      expect(DrgMedRecordSchema.safeParse({ ...record, ...secret }).success, JSON.stringify(secret)).toBe(false);
    }
  });

  it('mã trắng / số âm-lẻ / mã chẩn đoán-thủ thuật trắng fail', () => {
    for (const patch of [
      { Index: '  ' },
      { gender: '' },
      { dept: ' ' },
      { leavingType: '' },
      { version: '  ' },
      { age: -1 },
      { age: 1.5 },
      { ageDay: -1 },
      { weight: -1 },
      { weight: 2.5 },
      { inHospitalTime: -1 },
      { inHospitalTime: 0.5 },
      { zdList: [''] },
      { zdList: ['K80.302', '  '] },
      { ssList: [' '] },
    ]) {
      expect(DrgMedRecordSchema.safeParse({ ...record, ...patch }).success, JSON.stringify(patch)).toBe(false);
    }
  });
});

describe('mrqc r6 s4 — ClientsDataEnumsSchema không rỗng, không trùng', () => {
  it('đúng 2 nhóm gốc (mọi thứ tự) qua, Value 0 thật giữ', () => {
    expect(ClientsDataEnumsSchema.parse(clientsDataEnums())).toMatchObject(clientsDataEnums());
    const reversed = [...clientsDataEnums()].reverse();
    expect(ClientsDataEnumsSchema.safeParse(reversed).success).toBe(true);
    expect(
      ClientsDataEnumsSchema.safeParse(
        clientsDataEnums().map((g) => ({ ...g, apiKey: null, extra: [] })),
      ).success,
    ).toBe(true);
  });

  it('[] / trùng Type / trùng Name-Value / Value âm / Name đệm fail', () => {
    const [applyType, applyStatus] = clientsDataEnums();
    for (const bad of [
      [],
      [applyType, applyType],
      [applyType, applyStatus, applyStatus],
      [
        { ...applyType, Items: [...applyType.Items, { Name: 'khac', Value: 0, Desc: 'Khác' }] },
        applyStatus,
      ],
      [
        { ...applyType, Items: [...applyType.Items, { Name: 'xjbl', Value: 9, Desc: 'Trùng tên' }] },
        applyStatus,
      ],
      [
        { ...applyType, Items: [{ Name: 'xjbl', Value: -1, Desc: 'Hồ sơ mới' }] },
        applyStatus,
      ],
      [
        { ...applyType, Items: [{ Name: ' xjbl ', Value: 0, Desc: 'Hồ sơ mới' }] },
        applyStatus,
      ],
    ]) {
      expect(ClientsDataEnumsSchema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });
});

describe('mrqc r6 s4 — sso-admin normalizeGrid chặn bí mật non-null', () => {
  const grid = { rows: [{ Id: 'r1', Name: 'Vai trò', Px: 0, Zt: '1' }], total: 1, page: 1, records: 1 };

  it('lưới thật + rỗng thật + bí mật null qua, extra lành tính drop như cũ', () => {
    expect(normalizeGrid(grid, normalizeRole).rows).toEqual([
      { id: 'r1', name: 'Vai trò', code: null, description: null, px: 0, zt: '1' },
    ]);
    expect(normalizeGrid({ rows: [], total: 0, page: 1, records: 0 }, normalizeRole)).toEqual({
      rows: [],
      total: 0,
      page: 1,
      records: 0,
    });
    expect(normalizeGrid({ ...grid, apiKey: null }, normalizeRole).records).toBe(1);
    // Description nhật ký chứa token=... vẫn qua và được che như cũ.
    const log = normalizeGrid(
      { rows: [{ Id: 'l1', Description: 'token=abc' }], total: 1, page: 1, records: 1 },
      normalizeSysLog,
    );
    expect(log.rows[0]?.description).toBe('token=***');
  });

  it('bí mật non-null cấp trên/dòng/lồng/chuỗi JSON ném lỗi thay vì drop thầm', () => {
    for (const bad of [
      { ...grid, apiKey: 'k' },
      { ...grid, bearer: 'x' },
      { ...grid, rows: [{ ...grid.rows[0], sessionId: 's' }] },
      { ...grid, rows: [{ ...grid.rows[0], meta: { password: 'x' } }] },
      { ...grid, rows: [{ ...grid.rows[0], meta: '{"jwt":"x"}' }] },
    ]) {
      expect(() => normalizeGrid(bad, normalizeRole)).toThrow('không đúng định dạng');
    }
  });
});
