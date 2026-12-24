import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  BASE_TYPED_PAGED_ROW_ACTIONS,
  BASE_TYPED_ROWS_ACTIONS,
  callBase,
  type BaseCallContext,
} from '@/lib/base-api';

/**
 * dot-2424 review vòng 24 (Tier A OpenMedicine A126-A130/A134):
 * đối chiếu HOSP.Web PharmacyDepartmentController +
 * OpenMedicineIndex/OpenMadicineForm.cshtml với Next
 * khoa-duoc/danh-sach-mo (dot-2388) + HOSP.API
 * BaseController.Pharmacy.cs. UI lưới/form/options đã đúng gốc và
 * form 'row' đã typed (dot-2367), nhưng 2 đường đọc còn lại vẫn
 * record lỏng:
 * - PharmacyDepartment_GetOpenMedicineGridJson (A127) kind 'paged':
 *   API trả IList<PharmacyDepartmentOpenMedicineRepoVO> mảng trần
 *   (OpenMedicineIndex(Org(r), Keyword(r)); Org throw khi trắng nên
 *   OrganizeId dòng không trắng, Id PK GUID không trắng, VO đủ
 *   yfbmCode/dlCode/TopOrganizeId/yfbmmc/dlmc string|null,
 *   audit CreatorCode/LastModifierCode/zt string|null, CreateTime
 *   DateTime non-nullable chuỗi không trắng, LastModifyTime
 *   DateTime?, px int?). BasePagedSchema cũ cho [{}]/[{Id:null}]/
 *   [{px:1.5}] qua như lưới thật.
 * - PharmacyWindow_PharmacyDepartmentList (A134, options yfbmCode
 *   của form OpenMedicine) kind 'rows': API trả
 *   IList<SysPharmacyDepartmentEntity> (GetList(Org(r), yjbmjb)) —
 *   cùng spec entity đã typed ở PharmacyDepartment_GetFormJson
 *   (dot-2367). BaseRowsSchema cũ cho [{}]/[{yfbmId:"1"}] qua,
 *   options khoa dược dựng trên dữ liệu giả.
 * Nay typed fail-closed theo action (BAD_SCHEMA), passthrough field
 * lạ, [] thật và action paged/rows khác giữ nguyên. ChargeCategory
 * tree options dùng chung nhiều trang — ngoài lát cắt này.
 */

const CTX: BaseCallContext = {
  identity: { userCode: '000000', userName: 'Quản trị' },
  organizeId: 'org-1',
};

let nextData: unknown = null;

beforeEach(() => {
  process.env.HOSP_API_URL = 'http://127.0.0.1:5333';
  process.env.SVC_NEXTJS_ACCOUNT = 'svc-test';
  process.env.SVC_NEXTJS_PASSWORD = 'svc-pass-test';
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => ({
      ok: true,
      status: 200,
      json: async () =>
        String(url).includes('/api/Auth/GetToken')
          ? { code: 10000, sub_msg: null, data: { token: 'tok-test' } }
          : { code: 10000, sub_msg: null, data: nextData },
    })),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const GRID_ROW = {
  Id: 'om-1',
  yfbmCode: 'YF01',
  dlCode: 'DL01',
  OrganizeId: 'org-1',
  TopOrganizeId: null,
  yfbmmc: 'Khoa dược ngoại trú',
  dlmc: 'Thuốc',
  CreatorCode: '000000',
  CreateTime: '2026-12-01 08:00:00',
  LastModifyTime: null,
  LastModifierCode: null,
  zt: '1',
  px: null,
};

const DEPT_ROW = {
  yfbmId: 1,
  yfbmCode: 'YF01',
  yfbmmc: 'Khoa dược ngoại trú',
  OrganizeId: 'org-1',
  ksCode: 'KS01',
  ynwbz: '1',
  yjbmjb: 1,
  fybz: '1',
  mzzybz: '3',
  jsfs: null,
  py: 'KD',
  CreatorCode: '000000',
  CreateTime: '2026-12-01 08:00:00',
  LastModifyTime: null,
  LastModifierCode: null,
  zt: '1',
  px: null,
};

async function call(
  action: string,
  kind: 'paged' | 'rows',
  data: unknown,
): Promise<unknown> {
  nextData = data;
  return callBase(action, {}, CTX, kind);
}

describe('dot-2424 OpenMedicine lưới + options khoa dược typed fail-closed', () => {
  it('registry typed paged/rows chứa đúng 2 action của cụm OpenMedicine', () => {
    expect(BASE_TYPED_PAGED_ROW_ACTIONS).toContain(
      'PharmacyDepartment_GetOpenMedicineGridJson',
    );
    expect(BASE_TYPED_ROWS_ACTIONS).toContain(
      'PharmacyWindow_PharmacyDepartmentList',
    );
  });

  it('lưới mảng trần đúng VO qua nguyên vẹn, [] thật giữ nguyên', async () => {
    await expect(
      call('PharmacyDepartment_GetOpenMedicineGridJson', 'paged', [GRID_ROW]),
    ).resolves.toEqual({ rows: [GRID_ROW], total: 1, page: 1, records: 1 });
    await expect(
      call('PharmacyDepartment_GetOpenMedicineGridJson', 'paged', []),
    ).resolves.toEqual({ rows: [], total: 0, page: 1, records: 0 });
  });

  it('lưới dòng rác/sai kiểu/thiếu field bị chặn BAD_SCHEMA', async () => {
    const bad: unknown[] = [
      [{}],
      [{ ...GRID_ROW, Id: null }],
      [{ ...GRID_ROW, Id: '  ' }],
      [{ ...GRID_ROW, Id: 5 }],
      [{ ...GRID_ROW, OrganizeId: '' }],
      [{ ...GRID_ROW, yfbmmc: 5 }],
      [{ ...GRID_ROW, zt: false }],
      [{ ...GRID_ROW, px: 1.5 }],
      [{ ...GRID_ROW, CreateTime: '  ' }],
      [{ ...GRID_ROW, TopOrganizeId: undefined }],
    ];
    for (const data of bad) {
      await expect(
        call('PharmacyDepartment_GetOpenMedicineGridJson', 'paged', data),
      ).rejects.toMatchObject({ code: 'BAD_SCHEMA' });
    }
  });

  it('options khoa dược đúng entity qua nguyên vẹn, [] thật giữ nguyên', async () => {
    await expect(
      call('PharmacyWindow_PharmacyDepartmentList', 'rows', [DEPT_ROW]),
    ).resolves.toEqual([DEPT_ROW]);
    await expect(
      call('PharmacyWindow_PharmacyDepartmentList', 'rows', []),
    ).resolves.toEqual([]);
  });

  it('options khoa dược dòng rác/sai kiểu bị chặn BAD_SCHEMA', async () => {
    const bad: unknown[] = [
      [{}],
      [{ ...DEPT_ROW, yfbmId: '1' }],
      [{ ...DEPT_ROW, yjbmjb: 256 }],
      [{ ...DEPT_ROW, zt: 1 }],
      [{ ...DEPT_ROW, CreateTime: null }],
    ];
    for (const data of bad) {
      await expect(
        call('PharmacyWindow_PharmacyDepartmentList', 'rows', data),
      ).rejects.toMatchObject({ code: 'BAD_SCHEMA' });
    }
  });

  it('action paged/rows ngoài registry giữ nguyên hành vi cũ', async () => {
    // dot-2503: PharmacyDepartment_GetGridJson đã typed riêng; ví dụ
    // ngoài registry chuyển sang Module tree còn lỏng.
    await expect(
      call('Module_GetTreeGridJson', 'paged', [{ batKy: 1 }]),
    ).resolves.toEqual({
      rows: [{ batKy: 1 }],
      total: 1,
      page: 1,
      records: 1,
    });
    // dot-2430: ChargeCategory tree đã typed riêng; ví dụ ngoài
    // registry chuyển sang Department tree còn lỏng.
    // dot-2503: Department tree cũng đã typed (test đỏ sẵn trên
    // base ea1b8f88c) — ví dụ chuyển sang Organize tree còn lỏng.
    await expect(
      call('Organize_GetTreeSelectJson', 'rows', [{ id: 'KS01' }]),
    ).resolves.toEqual([{ id: 'KS01' }]);
  });
});
