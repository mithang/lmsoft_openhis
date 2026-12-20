import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CIS_WORKSPACES, pickInvokeArgs } from '@/lib/cis-workspaces';

/**
 * dot-2006 (verify28) — nối đọc loại xét nghiệm + quản lý đặt lịch
 * đúng action gốc, không field giả, không mở ghi.
 * - InspectionCategoryController.GetTreeGridJson ->
 *   IInspectionCategoryRepo.GetListByOrg(OrganizeId): repo không nhận
 *   keyword (lọc ở controller gốc) nên workspace fields rỗng.
 * - BespeakRegisterManageController.GetTreeGridJson ->
 *   ISysBespeakRegisterDmnService.SelectSysBespeakregister(Pagination,
 *   keyword, OrganizeId): keyword khớp tên khoa/bác sĩ; BFF tiêm
 *   keyword='' khi tải tự động (null -> LIKE '%'+NULL+'%' = 0 dòng).
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-2006 CIS loại xét nghiệm + quản lý đặt lịch chỉ-đọc', () => {
  it('workspace khớp service/method gốc, không field giả', () => {
    expect(CIS_WORKSPACES['loai-xet-nghiem'].service).toBe('IInspectionCategoryRepo');
    expect(CIS_WORKSPACES['loai-xet-nghiem'].method).toBe('GetListByOrg');
    expect(CIS_WORKSPACES['loai-xet-nghiem'].fields).toEqual([]);
    expect(CIS_WORKSPACES['quan-ly-dat-lich'].service).toBe('ISysBespeakRegisterDmnService');
    expect(CIS_WORKSPACES['quan-ly-dat-lich'].method).toBe('SelectSysBespeakregister');
    expect(CIS_WORKSPACES['quan-ly-dat-lich'].fields.map((f) => f.name)).toEqual(['keyword']);
  });

  it('pickInvokeArgs: chỉ keyword + rows/page qua, khóa lạ bị bỏ', () => {
    expect(pickInvokeArgs('IInspectionCategoryRepo', 'GetListByOrg', { keyword: 'x', organizeId: 'y' })).toEqual({
      ok: true,
      args: { rows: 20, page: 1 },
    });
    expect(
      pickInvokeArgs('ISysBespeakRegisterDmnService', 'SelectSysBespeakregister', {
        keyword: ' Nội ',
        deptCode: 'K01',
        rows: 99999,
      }),
    ).toEqual({ ok: true, args: { rows: 100, page: 1, keyword: 'Nội' } });
  });

  it('trang danh-muc render cả hai workspace, hết ghi chú chưa nối', () => {
    const page = read('src/app/danh-muc/page.tsx');
    expect(page).toContain('<CisWorkspace slug="loai-xet-nghiem" />');
    expect(page).toContain('<CisWorkspace slug="quan-ly-dat-lich" />');
    expect(page).not.toContain('chưa nối trang riêng');
  });

  it('BFF tiêm keyword rỗng cho lịch đặt khám khi client không gửi', () => {
    const route = read('src/app/api/cis/invoke/route.ts');
    expect(route).toContain("parsed.data.method === 'SelectSysBespeakregister' && args.keyword === undefined");
    expect(route).toContain("args.keyword = '';");
  });
});
