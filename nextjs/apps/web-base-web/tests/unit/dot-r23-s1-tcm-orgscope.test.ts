import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { baseBffGet, baseBffPost } from '@/lib/base-bff';
import { SESSION_COOKIE } from '@/lib/cookies';
import { rowAllowEdit } from '@/lib/derived-column';
import { createSession } from '@/lib/session';

/**
 * Vòng 23 S1 — LC-090..094: lưới chứng hậu Đông y trống
 * "Tổng 0" che 1 hàng thật thuộc OrganizeId bệnh viện vì BFF ép
 * orgScope='*' (live vòng 22), nút Sửa khóa cả với hàng ZZFAKE
 * nên sửa/vô hiệu qua UI không chạy được. Cùng họ defect chẩn
 * đoán LC-070..072 (vòng 22 S2) và AllowEdit từ điển LC-016
 * (vòng 20 S1).
 *
 * Sửa: (1) riêng SysTCMSyndrome_GetGridJson không truyền
 * orgScope, API đi nhánh tổ chức phiên như controller
 * non-Areas gốc — envelope OrganizeId từ session, không phải cơ
 * sở y tế thì EmptyPaged (fail-closed), đúng thì
 * GetPagintionList(org) lọc OrganizeId='*' hoặc đúng tổ chức
 * phiên. Client không khai được orgScope/OrganizeId (sanitize
 * bỏ mọi hoa-thường) nên không nới quyền sang tổ chức khác.
 * SubmitForm giữ orgScope='*' như Base Web gốc
 * (entity.OrganizeId='*').
 * (2) Bỏ field AllowEdit suy từ OrganizeId (dot-1856 lấy từ
 * lưới HOSP non-Areas): lưới gốc Base Web
 * SysTCMSyndrome/Index không có cột AllowEdit, btn_edit chỉ
 * kiểm đã chọn bản ghi, nên chứng hậu dùng chung OrganizeId='*'
 * (kể cả ZZFAKE vừa tạo qua UI) sửa/vô hiệu được đúng quyền
 * gốc. AllowEdit của Organize (cơ sở) giữ nguyên.
 * callBase mock hoàn toàn — không gọi mạng/DB, không ghi.
 */

const mockCallBase = vi.hoisted(() => vi.fn());
vi.mock('../../src/lib/base-api', async (importOriginal) => {
  const mod = await importOriginal<typeof import('../../src/lib/base-api')>();
  return { ...mod, callBase: mockCallBase };
});

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repo = join(root, '../../..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const readRepo = (p: string) => readFileSync(join(repo, p), 'utf8');

const operator = {
  userId: 'user-r23-s1',
  userCode: 'NV23S1',
  userName: 'Người kiểm vòng 23',
  organizeId: 'org-phien-r23',
  topOrganizeId: 'top-org-r23',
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

describe('vòng 23 S1 — lưới chứng hậu theo tổ chức phiên, fail-closed', () => {
  it('LC-092: lưới không nhận orgScope=*, tổ chức lấy từ session, hàng thật hiện, client không khai đè được', async () => {
    mockCallBase.mockResolvedValue({
      rows: [
        { zhId: 1, zhCode: 'ZZTHAT', zhmc: 'Chứng hậu thật', OrganizeId: 'top-org-r23' },
      ],
      total: 1,
      page: 1,
      records: 1,
    });
    const res = await baseBffGet(
      authedRequest(
        '/api/base?action=SysTCMSyndrome_GetGridJson&page=1&rows=15&keyword=ZZ' +
          '&orgScope=*&OrgScope=org-khac&OrganizeId=org-khac&ORGANIZEID=org-khac-2',
      ),
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      ok: boolean;
      data: { total: number; rows: unknown[] };
      count: number;
    };
    expect(body.ok).toBe(true);
    expect(body.data.total).toBe(1);
    expect(body.count).toBe(1);
    expect(mockCallBase).toHaveBeenCalledTimes(1);
    expect(mockCallBase).toHaveBeenCalledWith(
      'SysTCMSyndrome_GetGridJson',
      { page: 1, rows: 15, keyword: 'ZZ' },
      {
        identity: { userCode: 'NV23S1', userName: 'Người kiểm vòng 23' },
        organizeId: 'top-org-r23',
      },
      'paged',
    );
  });

  it('LC-090: lưới không kèm tham số phạm vi cũng không bị ép orgScope', async () => {
    const res = await baseBffGet(
      authedRequest('/api/base?action=SysTCMSyndrome_GetGridJson'),
    );
    expect(res.status).toBe(200);
    expect(mockCallBase.mock.calls[0]?.[1]).toEqual({});
    expect(mockCallBase.mock.calls[0]?.[2]).toMatchObject({
      organizeId: 'top-org-r23',
    });
  });

  it('chưa đăng nhập: lưới chứng hậu 401, không gọi upstream', async () => {
    const res = await baseBffGet(
      new NextRequest(
        'http://127.0.0.1:3538/api/base?action=SysTCMSyndrome_GetGridJson',
      ),
    );
    expect(res.status).toBe(401);
    expect(mockCallBase).not.toHaveBeenCalled();
  });

  it('LC-094: SubmitForm chứng hậu giữ orgScope=* như Base Web gốc, client không đổi được', async () => {
    mockCallBase.mockResolvedValue({ message: 'Thao tác thành công!' });
    const res = await baseBffPost(
      authedRequest('/api/base', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          action: 'SysTCMSyndrome_SubmitForm',
          orgScope: 'org-khac',
          entity: { zhCode: 'ZZFAKE23', zhmc: 'Chứng hậu giả vòng 23', zt: '0' },
        }),
      }),
    );
    expect(res.status).toBe(200);
    expect(mockCallBase.mock.calls[0]?.[1]).toEqual({
      entity: { zhCode: 'ZZFAKE23', zhmc: 'Chứng hậu giả vòng 23', zt: '0' },
      orgScope: '*',
    });
  });

  it('không nới lan: lưới chẩn đoán vẫn tổ chức phiên, mục từ điển vẫn orgScope=*', async () => {
    const diag = await baseBffGet(
      authedRequest('/api/base?action=SysDiagnosis_GetGridJson&orgScope=org-khac'),
    );
    expect(diag.status).toBe(200);
    expect(mockCallBase.mock.calls[0]?.[1]).toEqual({});
    mockCallBase.mockClear();
    const dict = await baseBffGet(
      authedRequest('/api/base?action=ItemsData_GetGridJson&orgScope=org-khac'),
    );
    expect(dict.status).toBe(200);
    expect(mockCallBase.mock.calls[0]?.[1]).toEqual({ orgScope: '*' });
  });

  it('đối chiếu gốc: API nhánh phiên fail-closed, kho lọc * hoặc đúng tổ chức phiên', () => {
    const api = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Catalog.cs',
    );
    const gridAt = api.indexOf('SysTCMSyndrome_GetGridJson');
    expect(gridAt).toBeGreaterThanOrEqual(0);
    const grid = api.slice(gridAt, api.indexOf('SysTCMSyndrome_GetFormJson', gridAt));
    expect(grid).toContain('if (ScopeOrg(r) == "*")');
    expect(grid).toContain('GetCommonPagintionList(pagination, Keyword(r))');
    expect(grid).toContain('IsMedicalOrganize(org)');
    expect(grid).toContain('return EmptyPaged(pagination);');
    expect(grid).toContain('GetPagintionList(org, pagination, Keyword(r))');

    const repoSrc = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Repository/Settlement/SysTCMSyndromeRepo.cs',
    );
    // Nhánh dùng chung chỉ thấy OrganizeId='*' (nguyên nhân lưới trống).
    expect(repoSrc).toContain("where (OrganizeId = '*')");
    // Nhánh tổ chức phiên thấy dòng dùng chung + dòng của đúng tổ chức đó.
    expect(repoSrc).toContain("where (OrganizeId = '*' or OrganizeId = @orgId)");
  });
});

describe('vòng 23 S1 — AllowEdit chứng hậu đúng gốc Base Web', () => {
  it('provenance: Base Web gốc không AllowEdit, btn_edit chỉ kiểm chọn, SubmitForm ép *; AllowEdit là của HOSP non-Areas', () => {
    const index = readRepo(
      'nextjs/apps/web-base-web/fixtures/base-web-mvc-snapshot/Views/SysTCMSyndrome/Index.cshtml',
    );
    expect(index).not.toContain('AllowEdit');
    expect(index).toContain('function btn_edit()');
    expect(index).toContain('Vui lòng chọn một bản ghi');
    const controller = readRepo(
      'nextjs/apps/web-base-web/fixtures/base-web-mvc-snapshot/Controllers/Settlement/SysTCMSyndromeController.cs',
    );
    expect(controller).toContain('entity.OrganizeId = "*";');
    const hospGrid = readRepo(
      'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/SysTCMSyndrome/Index.cshtml',
    );
    expect(hospGrid).toContain('label: "Cho phép sửa", name: "AllowEdit"');
    expect(hospGrid).toContain("AllowEdit.indexOf('fa-toggle-off')");
  });

  it('LC-091: trang chứng hậu không khai AllowEdit, ZZFAKE OrganizeId=* sửa/vô hiệu được, không nút xóa', () => {
    const page = read('src/app/du-lieu-co-ban/chung-hau-dong-y/page.tsx');
    expect(page).not.toContain("name: 'AllowEdit'");
    expect(page).toContain("listAction: 'SysTCMSyndrome_GetGridJson'");
    expect(page).toContain("formAction: 'SysTCMSyndrome_GetFormJson'");
    expect(page).toContain("submitAction: 'SysTCMSyndrome_SubmitForm'");
    expect(page).not.toContain('deleteAction');
    // Chữ hiển thị không còn hứa cột Cho phép sửa / chỉ đọc.
    expect(page).not.toContain('Cột Cho phép sửa');
    expect(page).not.toContain('chỉ đọc, không sửa tại cơ sở');
    // Config không AllowEdit thì rowAllowEdit không chặn nút Sửa,
    // kể cả hàng ZZFAKE OrganizeId='*' và hàng thật của cơ sở.
    const fields = [{ name: 'zhCode' }, { name: 'zhmc' }, { name: 'zt' }];
    expect(rowAllowEdit(fields, { OrganizeId: '*' })).toBeUndefined();
    expect(rowAllowEdit(fields, { OrganizeId: 'top-org-r23' })).toBeUndefined();
  });

  it('không nới lan: trang cơ sở giữ AllowEdit thật, cơ chế chặn còn nguyên', () => {
    expect(read('src/app/co-so/page.tsx')).toContain("name: 'AllowEdit'");
    const organizeFields = [{ name: 'AllowEdit', hideInForm: true }];
    expect(rowAllowEdit(organizeFields, { AllowEdit: false })).toBe(false);
    expect(rowAllowEdit(organizeFields, { AllowEdit: true })).toBe(true);
  });
});
