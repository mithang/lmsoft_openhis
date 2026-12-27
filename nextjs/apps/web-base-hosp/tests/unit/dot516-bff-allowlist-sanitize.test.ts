import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import {
  BASE_FORBIDDEN_FIELDS,
  BASE_READ_ACTIONS,
  BASE_WRITE_ACTIONS,
  sanitizeBasePayload,
} from '@/lib/base-actions';
import { buildBaseEnvelope, identityFromOperator } from '@/lib/base-api';
import { baseBffGet, baseBffPost } from '@/lib/base-bff';
import { catalogEnvelope, CATALOG_APP_ID } from '@/lib/catalog';
import { SESSION_COOKIE } from '@/lib/cookies';
import { hospEnvelope } from '@/lib/hosp-api';
import { manageEnvelope } from '@/lib/manage-api';
import { createSession } from '@/lib/session';

/**
 * dot-516: allowlist exact-match + 403 của parity route /api/base, sanitize
 * identity/envelope, envelope phía server ghi đè client. Số lượng đối chiếu
 * code Base HOSP thật tại caac49cc1 (READ 170 / WRITE 101), không copy portal
 * khác. CHƯA CHẠY theo cổng tài nguyên đóng — queued verifier.
 * Carry ngoài allowed (không khóa expected ở đây): tra allowlist bằng
 * `allowlist[action]` trên object thường và sanitize mảng lồng mảng —
 * xem report dot-516.
 */

const operator = {
  userId: 'user-1',
  userCode: '000000',
  userName: 'Quan tri vien',
  topOrganizeId: 'org-top',
};

function getWithSession(action: string): Promise<Response> {
  const { id } = createSession(operator);
  return baseBffGet(
    new NextRequest(`http://127.0.0.1:3533/api/base?action=${encodeURIComponent(action)}`, {
      headers: { cookie: `${SESSION_COOKIE}=${id}` },
    }),
  );
}

function postWithSession(body: unknown): Promise<Response> {
  const { id } = createSession(operator);
  return baseBffPost(
    new NextRequest('http://127.0.0.1:3533/api/base', {
      method: 'POST',
      body: JSON.stringify(body),
      headers: { cookie: `${SESSION_COOKIE}=${id}` },
    }),
  );
}

describe('dot516 allowlist Base: hình dạng tĩnh', () => {
  it('READ 170 / WRITE 101, không trùng khóa, kind đúng nhóm', () => {
    const readKeys = Object.keys(BASE_READ_ACTIONS);
    const writeKeys = Object.keys(BASE_WRITE_ACTIONS);
    expect(readKeys).toHaveLength(170);
    // dot-2411: bo SysMedicineAuthorityRelation_SubmitForm (ghi tho
    // khong UI goc) khoi write allowlist 101 -> 100; dot-2794 mo
    // Staff_FileUpLoad luu that 100 -> 101.
    expect(writeKeys).toHaveLength(101);
    expect(new Set(readKeys).size).toBe(readKeys.length);
    expect(new Set(writeKeys).size).toBe(writeKeys.length);
    for (const kind of Object.values(BASE_READ_ACTIONS)) {
      expect(['paged', 'rows', 'row', 'any']).toContain(kind);
    }
    for (const kind of Object.values(BASE_WRITE_ACTIONS)) {
      // dot-2553: Staff_OutpatientExport ghi/đọc file kind 'row' typed dot-2482.
      expect(['ack', 'any', 'row']).toContain(kind);
    }
    // Đọc và ghi không giao nhau: một action chỉ thuộc một phía.
    for (const key of readKeys) expect(writeKeys).not.toContain(key);
  });

  it('không khai action BHYT ngoài/access-key/GetNewFieldUniqueValue (upload chữ ký mở dot-2794)', () => {
    const all = [...Object.keys(BASE_READ_ACTIONS), ...Object.keys(BASE_WRITE_ACTIONS)];
    for (const banned of [
      'YibaoUploadApi',
      'SyncYbyp',
      'SaveYpYb',
      'SaveYpcl',
      'SaveYpxm',
      'SaveCodeConstrast',
      'Registor_GetAccessKey',
      'GetNewFieldUniqueValue',
      'SysMedicineAuthorityRelation_SubmitForm',
    ]) {
      expect(all.some((k) => k.includes(banned)), banned).toBe(false);
    }
  });

  it('allowlist không tự sở hữu khóa prototype (dữ liệu sạch)', () => {
    for (const key of ['toString', 'constructor', 'hasOwnProperty', 'valueOf', '__proto__']) {
      expect(Object.hasOwn(BASE_READ_ACTIONS, key), key).toBe(false);
      expect(Object.hasOwn(BASE_WRITE_ACTIONS, key), key).toBe(false);
    }
  });
});

describe('dot516 allowlist exact-match -> 403 (đã login, không gọi upstream)', () => {
  it('GET action lạ / thiếu action / sai hoa-thường / thừa khoảng trắng -> 403', async () => {
    for (const action of [
      'KhongCo_ActionNay',
      '',
      'organize_getgridjson',
      'ORGANIZE_GETGRIDJSON',
      'Organize_GetGridJson ',
      ' Organize_GetGridJson',
      'Organize_GetGridJson/extra',
      '../Auth/GetToken',
    ]) {
      const res = await getWithSession(action);
      expect(res.status, action || '(thiếu)').toBe(403);
    }
  });

  it('GET action ghi -> 403; POST action đọc -> 403', async () => {
    expect((await getWithSession('Organize_SubmitForm')).status).toBe(403);
    expect((await getWithSession('User_SubmitPersonalPassword')).status).toBe(403);
    expect((await postWithSession({ action: 'Organize_GetGridJson' })).status).toBe(403);
    expect((await postWithSession({ action: 'Staff_GetGridJson' })).status).toBe(403);
  });

  it('POST thiếu action / action không phải chuỗi -> 403', async () => {
    expect((await postWithSession({})).status).toBe(403);
    expect((await postWithSession({ action: 123 })).status).toBe(403);
    expect((await postWithSession({ action: null })).status).toBe(403);
    expect((await postWithSession({ action: ['Organize_SubmitForm'] })).status).toBe(403);
    expect((await postWithSession({ action: { name: 'Organize_SubmitForm' } })).status).toBe(403);
  });

  it('POST action cấm BHYT/access-key -> 403 (Staff_FileUpLoad mở dot-2794)', async () => {
    for (const action of [
      'SysMedicine_SaveYpYb',
      'Department_SyncYbyp',
      'Registor_GetAccessKey',
    ]) {
      expect((await postWithSession({ action })).status, action).toBe(403);
    }
  });
});

describe('dot516 sanitizeBasePayload', () => {
  it('đúng 24 trường cấm, khóa thường hóa chữ thường', () => {
    // dot-2547 (review83 X-23): + createtime/lastmodifytime audit
    // thời gian client không khai được như creatorcode.
    // dot-2553 (review85 X-09): + dept/department + cờ quyền/vai
    // trò operator client không khai được (userId/staffId cắt
    // theo action, không nằm trong set cấm toàn cục này).
    expect([...BASE_FORBIDDEN_FIELDS].sort()).toEqual(
      [
        'appid',
        'creatorcode',
        'createtime',
        'lastmodifiercode',
        'lastmodifytime',
        'orgscope',
        'organizeid',
        'rygh',
        'timestamp',
        'token',
        'tokentype',
        'toporganizeid',
        'usercode',
        'username',
        'departmentcode',
        'departmentname',
        'deptcode',
        'deptname',
        'isadministrator',
        'ishospadministrator',
        'isroot',
        'rolecodelist',
        'roleidlist',
        'yfbmcodelist',
      ].sort(),
    );
  });

  it('bỏ mọi trường cấm mọi biến thể hoa-thường ở cấp cao nhất', () => {
    const out = sanitizeBasePayload({
      AppId: 'x',
      TOKEN: 'x',
      TokenType: 'x',
      TimeStamp: 'x',
      OrganizeId: 'x',
      TopOrganizeId: 'x',
      UserCode: 'x',
      RYGH: 'x',
      UserName: 'x',
      CreatorCode: 'x',
      LastModifierCode: 'x',
      OrgScope: 'x',
      keyword: 'thuoc',
    });
    expect(out).toEqual({ keyword: 'thuoc' });
  });

  it('bỏ identity lồng sâu trong entity và object trong mảng', () => {
    const out = sanitizeBasePayload({
      entity: {
        organizeId: 'org-khac',
        detail: { userCode: 'hacker', note: 'giu' },
        yfmc: 'Uong',
      },
      items: [
        { rygh: '999999', entity: { topOrganizeId: 'org-khac', px: 1 }, px: 2 },
        { creatorCode: 'hacker', px: 3 },
      ],
    });
    expect(out).toEqual({
      entity: { detail: { note: 'giu' }, yfmc: 'Uong' },
      items: [{ entity: { px: 1 }, px: 2 }, { px: 3 }],
    });
  });

  it('giữ trường nghiệp vụ gần giống tên cấm, nguyên thủy trong mảng, số/bool', () => {
    const out = sanitizeBasePayload({
      organizeId2: 'giu',
      creator: 'giu',
      userCode2: 'giu',
      tokenNote: 'giu',
      page: 2,
      zt: true,
      codes: ['a', 1, false],
    });
    expect(out).toEqual({
      organizeId2: 'giu',
      creator: 'giu',
      userCode2: 'giu',
      tokenNote: 'giu',
      page: 2,
      zt: true,
      codes: ['a', 1, false],
    });
  });

  it('bỏ null/undefined, bỏ ngày rỗng, giữ chuỗi rỗng không phải ngày', () => {
    const out = sanitizeBasePayload({
      a: null,
      b: undefined,
      kssj: '',
      rq: '',
      startTime: '',
      endDate: '',
      keyword: '',
      ten: 'x',
    });
    expect(out).toEqual({ keyword: '', ten: 'x' });
  });

  it('giới hạn kích thước: chuỗi >200k và mảng >1000 phần tử đều ném lỗi', () => {
    expect(() => sanitizeBasePayload({ keyword: 'x'.repeat(200_001) })).toThrow();
    expect(() => sanitizeBasePayload({ items: Array.from({ length: 1001 }, () => 1) })).toThrow();
    expect(sanitizeBasePayload({ keyword: 'x'.repeat(200_000) }).keyword).toHaveLength(200_000);
  });

  it('không ô nhiễm prototype qua __proto__/constructor lồng nhau', () => {
    const payload = JSON.parse(
      '{"__proto__":{"polluted516":"x"},"entity":{"constructor":{"prototype":{"polluted516":"x"}}},"keyword":"giu"}',
    ) as Record<string, unknown>;
    const out = sanitizeBasePayload(payload);
    expect(out.keyword).toBe('giu');
    expect(({} as Record<string, unknown>).polluted516).toBeUndefined();
    expect((Object.prototype as Record<string, unknown>).polluted516).toBeUndefined();
  });
});

describe('dot516 envelope phía server ghi đè client', () => {
  it('buildBaseEnvelope: payload giả mạo identity/envelope đều bị ghi đè', () => {
    const env = buildBaseEnvelope(
      {
        OrganizeId: 'org-khac',
        Token: 'token-gia',
        TokenType: 'gia',
        Timestamp: '2000-01-01T00:00:00',
        userCode: 'hacker',
        userName: 'Hacker',
        keyword: 'thuoc',
      },
      'token-that',
      { userCode: '000000', userName: 'Quan tri vien' },
      'org-top',
      new Date(Date.UTC(2026, 11, 19, 3, 30, 5)) /* dot-2050 ICT */,
    );
    expect(env.OrganizeId).toBe('org-top');
    expect(env.Token).toBe('token-that');
    expect(env.TokenType).toBe('base.api');
    expect(env.Timestamp).toBe('2026-12-19T10:30:05');
    expect(env.userCode).toBe('000000');
    expect(env.userName).toBe('Quan tri vien');
    expect(env.keyword).toBe('thuoc');
  });

  it('identityFromOperator chỉ lấy userCode/userName từ operator session', () => {
    expect(identityFromOperator(operator)).toEqual({
      userCode: '000000',
      userName: 'Quan tri vien',
    });
  });

  it('catalogEnvelope: AppId cố định, OrganizeId/Data chỉ khi server truyền', () => {
    expect(CATALOG_APP_ID).toBe('His.NextJS');
    const bare = catalogEnvelope();
    expect(bare.AppId).toBe('His.NextJS');
    expect(bare).not.toHaveProperty('OrganizeId');
    expect(bare).not.toHaveProperty('Data');
    const full = catalogEnvelope('org-top', { keyword: 'x' });
    expect(full.OrganizeId).toBe('org-top');
    expect(full.Data).toEqual({ keyword: 'x' });
  });

  it('manageEnvelope/hospEnvelope: trường envelope do server đặt sau data', () => {
    const manage = manageEnvelope({ keyword: 'x' }, 'org-top');
    expect(manage.OrganizeId).toBe('org-top');
    expect(manage.Data).toEqual({ keyword: 'x' });
    expect(manage.AppId).toBe('His.NextJS');

    const hosp = hospEnvelope(
      { Token: 'gia', TokenType: 'gia', Timestamp: 'gia', keyword: 'x' },
      'token-that',
      { userCode: '000000', userName: '' },
      'org-1',
      'MedicineSupplier.Query',
    );
    expect(hosp.Token).toBe('token-that');
    expect(hosp.TokenType).toBe('base.api');
    expect(hosp.Timestamp).not.toBe('gia');
    expect(hosp.keyword).toBe('x');
  });
});
