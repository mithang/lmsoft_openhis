import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  BASE_TYPED_ROWS_ACTIONS,
  callBase,
  type BaseCallContext,
} from '@/lib/base-api';

/**
 * dot-2430 review vòng 30 (residual review24/dot-2424):
 * ChargeCategory_GetTreeSelectJson là options cây dùng chung
 * nhiều trang (sfdlCode hạng mục phí/thư viện chung, ParentId
 * nhóm lớn cấp trên treeidFieldName=dlId, lọc sfdl) nhưng kind
 * 'rows' còn record lỏng.
 * Đối chiếu gốc: HOSP.Web ChargeCategoryController
 * GetTreeSelectJson(organizeId, treeidFieldName="Code") trả
 * TreeSelectModel {id,text,parentId}; HOSP.API
 * BaseController.Settlement.cs ChargeCategory_GetTreeSelectJson
 * (ScopeOrg, "*" -> SysChargeCategoryBaseRepo xt_sfdl_base,
 * còn lại SysChargeCategoryRepo xt_sfdl; GetValidList
 * OrganizeId=org && zt="1" ORDER BY px) trả Node(...) đủ
 * {id,text,value,parentId,isexpand,complete,showcheck,
 * checkstate,hasChildren,img,Ex1,Code,Ex3}: Code ->
 * id=value=dlCode, parentId=dlCode của cha (ParentId!=0) hoặc
 * null; dlId -> id=value=dlId.ToString(),
 * parentId=ParentId.ToString() hoặc null; text=dlmc.
 * dlCode/dlmc string nullable nên id/text/value/parentId
 * string|null (trắng giữ nguyên, UI tự bỏ option trắng như cũ),
 * cờ cây bool, checkstate int>=0, img/Ex1/Code/Ex3 string|null
 * (API hiện luôn null, giữ nullable bảo thủ như TopOrganizeId
 * dot-2424). Record lỏng cũ cho [{}]/[{id:"DL01"}]/{id:1}/
 * {checkstate:"0"} qua như options thật rồi UI lặng lẽ bỏ dòng
 * thành select rỗng giả; nay typed fail-closed theo action
 * (BAD_SCHEMA), passthrough field lạ, [] thật và action 'rows'
 * ngoài registry giữ nguyên.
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

const NODE_ROW = {
  id: 'DL01',
  text: 'Thuốc',
  value: 'DL01',
  parentId: null,
  isexpand: true,
  complete: true,
  showcheck: true,
  checkstate: 0,
  hasChildren: false,
  img: null,
  Ex1: null,
  Code: null,
  Ex3: null,
};

async function call(data: unknown): Promise<unknown> {
  nextData = data;
  return callBase('ChargeCategory_GetTreeSelectJson', {}, CTX, 'rows');
}

describe('dot-2430 ChargeCategory tree options typed fail-closed', () => {
  it('registry typed rows chứa ChargeCategory_GetTreeSelectJson', () => {
    expect(BASE_TYPED_ROWS_ACTIONS).toContain(
      'ChargeCategory_GetTreeSelectJson',
    );
  });

  it('node Code + node dlId đúng Node gốc qua nguyên vẹn, [] thật giữ nguyên', async () => {
    const child = { ...NODE_ROW, id: 'DL02', value: 'DL02', parentId: 'DL01' };
    const byId = { ...NODE_ROW, id: '7', value: '7', parentId: '3' };
    await expect(call([NODE_ROW, child, byId])).resolves.toEqual([
      NODE_ROW,
      child,
      byId,
    ]);
    await expect(call([])).resolves.toEqual([]);
  });

  it('dlCode/dlmc null/trắng thật và field lạ passthrough giữ nguyên', async () => {
    const blank = { ...NODE_ROW, id: null, value: null, text: null };
    const spaced = { ...NODE_ROW, id: ' ', value: ' ', text: ' ' };
    const extra = { ...NODE_ROW, truongLa: 1 };
    await expect(call([blank, spaced, extra])).resolves.toEqual([
      blank,
      spaced,
      extra,
    ]);
  });

  it('dòng rác/thiếu field/sai kiểu bị chặn BAD_SCHEMA', async () => {
    const bad: unknown[] = [
      [{}],
      [{ id: 'DL01' }],
      [{ ...NODE_ROW, id: 1, value: 1 }],
      [{ ...NODE_ROW, text: 5 }],
      [{ ...NODE_ROW, parentId: 3 }],
      [{ ...NODE_ROW, checkstate: '0' }],
      [{ ...NODE_ROW, checkstate: 1.5 }],
      [{ ...NODE_ROW, checkstate: -1 }],
      [{ ...NODE_ROW, isexpand: 'true' }],
      [{ ...NODE_ROW, hasChildren: 0 }],
      [{ ...NODE_ROW, img: 1 }],
      [{ ...NODE_ROW, Ex1: undefined }],
      // Node(id, text, value=id, ...) cả 2 nhánh Code/dlId.
      [{ ...NODE_ROW, value: 'DL99' }],
      'khong-phai-mang',
    ];
    for (const data of bad) {
      await expect(call(data)).rejects.toMatchObject({ code: 'BAD_SCHEMA' });
    }
  });

  it('Department tree cung typed Node: dong du qua, {id} tran bi chan', async () => {
    // dot-2559: Department_GetTreeSelectJson da vao registry typed
    // (dot-2452) nen {id} thieu field khong con qua nhu record long.
    const dept = { ...NODE_ROW, id: 'KS01', value: 'KS01', text: 'Khoa' };
    nextData = [dept];
    await expect(
      callBase('Department_GetTreeSelectJson', {}, CTX, 'rows'),
    ).resolves.toEqual([dept]);
    nextData = [{ id: 'KS01' }];
    await expect(
      callBase('Department_GetTreeSelectJson', {}, CTX, 'rows'),
    ).rejects.toMatchObject({ code: 'BAD_SCHEMA' });
  });
});
