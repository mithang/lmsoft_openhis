import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { baseBffGet, baseBffPost } from '@/lib/base-bff';
import { SESSION_COOKIE } from '@/lib/cookies';
import { createSession } from '@/lib/session';

/**
 * Vòng 22 S2 — LC-070/071/072: lưới chẩn đoán trống total=0 dù
 * danh mục thật 37.781 dòng thuộc tổ chức của phiên (live vòng
 * 21). Nguyên nhân: BFF ép orgScope='*' cho mọi SysDiagnosis_*
 * nên API đi nhánh GetCommonPagintionList chỉ lọc
 * OrganizeId='*', trong khi phần tra cứu chỉ đọc qua Manage
 * theo tổ chức phiên vẫn thấy đủ danh mục.
 *
 * Sửa: riêng SysDiagnosis_GetGridJson không truyền orgScope,
 * API đi nhánh tổ chức phiên như SysDiagnosisController
 * non-Areas gốc — envelope OrganizeId từ session, không phải
 * cơ sở y tế thì EmptyPaged (fail-closed), đúng thì
 * GetPagintionList(org) lọc OrganizeId='*' hoặc đúng tổ chức
 * phiên. Client không khai được orgScope/OrganizeId (sanitize
 * bỏ mọi hoa-thường) nên không nới quyền sang tổ chức khác.
 * SubmitForm giữ orgScope='*' như Base Web gốc
 * (entity.OrganizeId='*'); chứng hậu/mục từ điển giữ nguyên.
 * callBase mock hoàn toàn — không gọi mạng/DB, không ghi.
 */

const mockCallBase = vi.hoisted(() => vi.fn());
vi.mock('../../src/lib/base-api', async (importOriginal) => {
  const mod = await importOriginal<typeof import('../../src/lib/base-api')>();
  return { ...mod, callBase: mockCallBase };
});

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repo = join(root, '../../..');
const readRepo = (p: string) => readFileSync(join(repo, p), 'utf8');

const operator = {
  userId: 'user-r22-s2',
  userCode: 'NV22S2',
  userName: 'Người kiểm vòng 22',
  organizeId: 'org-phien-r22',
  topOrganizeId: 'top-org-r22',
};

function authedRequest(
  path: string,
  init: { method?: string; headers?: Record<string, string>; body?: string } = {},
): NextRequest {
  const { id } = createSession(operator);
  return new NextRequest(`http://127.0.0.1:3538${path}`, {
    ...init,
    headers: { cookie: `${SESSION_COOKIE}=${id}`, ...(init.headers ?? {}) },
  });
}

beforeEach(() => {
  mockCallBase.mockReset();
  mockCallBase.mockResolvedValue({ rows: [], total: 0, page: 1, records: 0 });
});

describe('vòng 22 S2 — lưới chẩn đoán theo tổ chức phiên, fail-closed', () => {
  it('LC-072: lưới không nhận orgScope=*, tổ chức lấy từ session, client không khai đè được', async () => {
    mockCallBase.mockResolvedValue({
      rows: [{ zdId: 1, zdCode: 'A00', zdmc: 'Bệnh tả' }],
      total: 37781,
      page: 1,
      records: 37781,
    });
    const res = await baseBffGet(
      authedRequest(
        '/api/base?action=SysDiagnosis_GetGridJson&page=1&rows=15&keyword=A00' +
          '&orgScope=*&OrgScope=org-khac&OrganizeId=org-khac&ORGANIZEID=org-khac-2',
      ),
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      ok: boolean;
      data: { total: number };
      count: number;
    };
    expect(body.ok).toBe(true);
    expect(body.data.total).toBe(37781);
    expect(body.count).toBe(1);
    expect(mockCallBase).toHaveBeenCalledTimes(1);
    expect(mockCallBase).toHaveBeenCalledWith(
      'SysDiagnosis_GetGridJson',
      { page: 1, rows: 15, keyword: 'A00' },
      {
        identity: { userCode: 'NV22S2', userName: 'Người kiểm vòng 22' },
        organizeId: 'top-org-r22',
      },
      'paged',
    );
  });

  it('LC-070: lưới không kèm tham số phạm vi cũng không bị ép orgScope', async () => {
    const res = await baseBffGet(
      authedRequest('/api/base?action=SysDiagnosis_GetGridJson'),
    );
    expect(res.status).toBe(200);
    expect(mockCallBase.mock.calls[0]?.[1]).toEqual({});
    expect(mockCallBase.mock.calls[0]?.[2]).toMatchObject({
      organizeId: 'top-org-r22',
    });
  });

  it('chưa đăng nhập: lưới chẩn đoán 401, không gọi upstream', async () => {
    const res = await baseBffGet(
      new NextRequest(
        'http://127.0.0.1:3538/api/base?action=SysDiagnosis_GetGridJson',
      ),
    );
    expect(res.status).toBe(401);
    expect(mockCallBase).not.toHaveBeenCalled();
  });

  it('LC-071: SubmitForm chẩn đoán giữ orgScope=* như Base Web gốc, client không đổi được', async () => {
    mockCallBase.mockResolvedValue({ message: 'Thao tác thành công!' });
    const res = await baseBffPost(
      authedRequest('/api/base', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          action: 'SysDiagnosis_SubmitForm',
          orgScope: 'org-khac',
          entity: { zdCode: 'ZZFAKE22', zdmc: 'Chẩn đoán giả vòng 22' },
        }),
      }),
    );
    expect(res.status).toBe(200);
    expect(mockCallBase.mock.calls[0]?.[1]).toEqual({
      entity: { zdCode: 'ZZFAKE22', zdmc: 'Chẩn đoán giả vòng 22' },
      orgScope: '*',
    });
  });

  it('chứng hậu và mục từ điển vẫn dùng chung orgScope=*, không đổi theo lưới chẩn đoán', async () => {
    for (const action of ['SysTCMSyndrome_GetGridJson', 'ItemsData_GetGridJson']) {
      mockCallBase.mockClear();
      const res = await baseBffGet(
        authedRequest(`/api/base?action=${action}&orgScope=org-khac`),
      );
      expect(res.status).toBe(200);
      expect(mockCallBase.mock.calls[0]?.[1]).toEqual({ orgScope: '*' });
    }
  });

  it('đối chiếu gốc: API nhánh phiên fail-closed, kho lọc * hoặc đúng tổ chức phiên', () => {
    const api = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Catalog.cs',
    );
    const gridAt = api.indexOf('SysDiagnosis_GetGridJson');
    expect(gridAt).toBeGreaterThanOrEqual(0);
    const grid = api.slice(gridAt, api.indexOf('SysDiagnosis_SurgeryGetGridJson', gridAt));
    expect(grid).toContain('if (ScopeOrg(r) == "*")');
    expect(grid).toContain('GetCommonPagintionList(pagination, Keyword(r))');
    expect(grid).toContain('IsMedicalOrganize(org)');
    expect(grid).toContain('return EmptyPaged(pagination);');
    expect(grid).toContain('GetPagintionList(org, pagination, Keyword(r))');

    const repoSrc = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Repository/Settlement/SysDiagnosisRepo.cs',
    );
    // Nhánh dùng chung chỉ thấy OrganizeId='*' (nguyên nhân lưới trống).
    expect(repoSrc).toContain("where (OrganizeId = '*')");
    // Nhánh tổ chức phiên thấy dòng dùng chung + dòng của đúng tổ chức đó.
    expect(repoSrc).toContain("where (OrganizeId = '*' or OrganizeId = @orgId)");
  });
});
