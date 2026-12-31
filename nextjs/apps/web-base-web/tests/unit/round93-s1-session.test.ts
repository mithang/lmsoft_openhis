import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  baseBffGet,
  stripClientIdentitySignature,
  validateBasePagination,
  validateSelfParentSubmit,
} from '@/lib/base-bff';
import { SESSION_COOKIE } from '@/lib/cookies';
import { createSession } from '@/lib/session';

/**
 * Vòng 93 S1 web-base-web, nền 38f3c0799 — residual vòng 92
 * S1: bốn fold khóa phiên/danh tính (session, must-change-
 * password, sso-adopt, identity-sig) đã gấp đồng dạng
 * Cyrillic/Hy Lạp/chữ nhỏ-caps/script (ɑ/ɡ), leet mở rộng
 * 6/9 thành g và 1/!/| như l bên cạnh i, nhưng fold thứ năm
 * ở lib/base-bff.ts (strip identity lớp hai, phân trang,
 * tên cách dùng, tự-cha, trùng khóa query GET vòng 78/80/81)
 * vẫn dừng ở bản vòng 78. Biến thể nhìn như trường đã biết
 * vì thế lọt mọi chốt của BFF chính: 'identitySi9'/
 * 'ɪdentityNonce' sống sót cạnh chữ ký thật của BFF tới
 * upstream (hash phía ký ở identity-sig đã loại chúng nên
 * hai lớp hiểu payload khác nhau), 'pa6e'/'ᴘagination' lách
 * chốt phân trang 400, 'ᴘarentId'/'keyVa1ue' lách chốt
 * tự-cha, và query ?keyValue=A&keyVa1ue=B không bị coi
 * trùng khóa nên đi nguyên hai khóa lên upstream. Nay fold
 * base-bff gấp cùng họ đồng dạng/leet mở rộng vòng 92
 * (1/!/| khớp cả i lẫn l tại từng vị trí, như 'identityS1g'
 * và 'keyVa1ue' cùng qua một fold). Khóa gần giống không
 * gấp trùng (identitySignature, page2) và giá trị thật
 * []/0/false/null giữ nguyên.
 *
 * Quy trình: Planning (worktree/branch riêng, phạm vi duy
 * nhất lib/base-bff.ts + test này, không merge/push, không
 * HO71) → Review (đối chiếu vòng 78/80/81/92 S1) →
 * Development (test đỏ trước, sửa tối thiểu fail-closed) →
 * Testing (targeted vitest + hồi quy fold vòng 78/80/81/84,
 * tsc heap768 nếu RAM cho phép) → Review (đọc lại diff,
 * tiếng Việt đầy đủ dấu) → Publishing (chỉ commit branch
 * slice, parent tích hợp).
 */
const mockCallBase = vi.hoisted(() => vi.fn());
vi.mock('../../src/lib/base-api', async (importOriginal) => {
  const mod = await importOriginal<typeof import('../../src/lib/base-api')>();
  return { ...mod, callBase: mockCallBase };
});

const operator = {
  userId: 'user-r93-s1',
  userCode: 'NV93S1',
  userName: 'Người kiểm vòng 93',
  organizeId: 'org-phien-r93',
  topOrganizeId: 'top-org-r93',
};

function authedRequest(path: string): NextRequest {
  const { id } = createSession(operator);
  return new NextRequest(`http://127.0.0.1:3538${path}`, {
    headers: { cookie: `${SESSION_COOKIE}=${id}` },
  });
}

beforeEach(() => {
  vi.stubEnv('NODE_ENV', 'test');
  vi.stubEnv('BFF_SESSION_SECRET', '');
  mockCallBase.mockReset();
  mockCallBase.mockResolvedValue([]);
});

describe('vòng 93 S1 — fold base-bff gấp đồng dạng/leet mở rộng như vòng 92', () => {
  it('strip chữ ký client lớp hai cắt biến thể nhỏ-caps/leet, khóa gần giống giữ nguyên', () => {
    expect(
      stripClientIdentitySignature({
        identitySig: 'that',
        identitySi9: 'gia',
        identitySi6: 'gia',
        '\u026adentityNonce': 'gia',
        identitySignature: 'giu',
        items: [],
        checkstate: 0,
        active: false,
        note: null,
      }),
    ).toEqual({
      identitySignature: 'giu',
      items: [],
      checkstate: 0,
      active: false,
      note: null,
    });
  });

  it('phân trang biến thể leet 6/nhỏ-caps hỏng vẫn bị chặn, nhất quán gom canonical', () => {
    expect(validateBasePagination({ pa6e: -1 })).not.toBeNull();
    expect(validateBasePagination({ page: 1, pa9e: 2 })).not.toBeNull();
    expect(
      validateBasePagination({ '\u1d18agination': { page: -1 } }),
    ).not.toBeNull();
    const consistent: Record<string, unknown> = { pa6e: 2, rows: 20 };
    expect(validateBasePagination(consistent)).toBeNull();
    expect(consistent).toEqual({ page: 2, rows: 20 });
    const near: Record<string, unknown> = { page2: -1, items: [], active: false };
    expect(validateBasePagination(near)).toBeNull();
    expect(near).toEqual({ page2: -1, items: [], active: false });
  });

  it('tự-cha qua biến thể nhỏ-caps/leet l của keyValue/parentId vẫn bị chặn', () => {
    expect(
      validateSelfParentSubmit('ItemsType_SubmitForm', {
        keyVa1ue: 'id-93',
        entity: { '\u1d18arentId': 'id-93' },
      }),
    ).not.toBeNull();
    expect(
      validateSelfParentSubmit('ItemsType_SubmitForm', {
        keyValue: 'id-93',
        entity: { parentId: 'id-khac', items: [], checkstate: 0 },
      }),
    ).toBeNull();
  });

  it('query GET trùng biến thể leet l/nhỏ-caps bị chặn 400, không gọi upstream', async () => {
    for (const path of [
      '/api/base?action=ClientsData_GetClientsDataJson&keyValue=id-a&keyVa1ue=id-b',
      '/api/base?action=ClientsData_GetClientsDataJson&keyValue=id-a&keyVa!ue=id-b',
      '/api/base?action=ClientsData_GetClientsDataJson&page=1&pa6e=2',
    ]) {
      const res = await baseBffGet(authedRequest(path));
      expect(res.status, path).toBe(400);
      const body = (await res.json()) as { ok: boolean; error?: string };
      expect(body.ok, path).toBe(false);
      expect(body.error, path).toContain('trùng');
    }
    expect(mockCallBase).not.toHaveBeenCalled();
  });
});
