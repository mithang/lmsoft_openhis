import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  ClientsDataPayloadSchema,
  SysItemExtendRowsSchema,
  clientsDataEnums,
  itemDetailNameByCode,
  itemDetailsItems,
  toClientsDataItemDetails,
} from '@/lib/clients-data';

/**
 * mrqc vòng 18 S4 — đóng mục 38 ClientsData/GetAsyncClientsDataJson
 * phần itemDetails (PARTIAL từ vòng 2/3: enum đã typed, itemDetails
 * chưa có đường dữ liệu).
 *
 * Gốc đối chiếu:
 * - Newtouch.MRQC.Web ClientsDataController.GetAsyncClientsDataJson
 *   trả {itemDetails, enums:[ApplyTypeEnum, ApplyStatusEnum]}, nhưng
 *   GetItemDetailsList() của ClientsDataBaseController là stub
 *   `return null` nên itemDetails gốc MRQC luôn null.
 * - Logic thật của họ: HIS.BaseAPI SystemController
 *   POST api/system/GetItemDetailsList (Request<string>, OrganizeId
 *   trắng -> FAIL, còn lại SUCCESS Data=list) ->
 *   SysConfigDmnService.GetItemDetailsList(orgId): Sys_Items zt='1'
 *   thành nhóm {Type=Code, Items=[{Name,Code,zt}]} từ
 *   Sys_ItemsDetail zt='1' + OrganizeId in {'*',orgId} sắp px.
 *   SysItemExtendVO/SysItemDetailVO là kiểu chứa; entity nguồn
 *   Code/Name/zt [Required] NOT NULL (probe kế thừa web-or
 *   dot-2349: 72 nhóm zt='1', 3 nhóm 0 mục, Code đệm cuối giữ
 *   nguyên văn). Data=null không phải rỗng thật (service luôn
 *   .ToList()), [] và Items=[] là rỗng thật.
 * - Wire BaseAPI camelCase {type,items:[{name,code,zt}]} (cùng họ
 *   menu/ứng dụng đã verify); payload ClientsData gốc Pascal
 *   {Type,Items:[{Name,Code,zt}]} như enums {Type,Items}.
 * - framework-ui $.itemDetails.getItems(type): chỉ trả mục khi
 *   đúng 1 nhóm khớp Type, lọc zt==='1' mặc định, còn lại [];
 *   getNameByCode vắng -> '' ở gốc, ở đây null typed như enumLabel.
 */

const wire = [
  {
    type: 'RelativeType',
    items: [
      { name: 'Vợ/Chồng', code: '1', zt: '1' },
      { name: 'Mục đã tắt', code: '9', zt: '0' },
    ],
  },
  { type: 'LoaiTrong', items: [] },
];

describe('mrqc r18 s4 — itemDetails typed fail-closed', () => {
  it('wire SysItemExtendVO hợp lệ qua, [] và Items=[] rỗng thật giữ nguyên', () => {
    expect(SysItemExtendRowsSchema.parse(wire)).toEqual(wire);
    expect(SysItemExtendRowsSchema.parse([])).toEqual([]);
  });

  it('null/thiếu/sai kiểu/trắng/bí mật fail-closed, không thành rỗng giả', () => {
    const bad: unknown[] = [
      null,
      undefined,
      {},
      [{ type: 'X' }],
      [{ type: 'X', items: null }],
      [{ type: '   ', items: [] }],
      [{ type: 'X', items: [{ name: 'A', code: '1' }] }],
      [{ type: 'X', items: [{ name: '', code: '1', zt: '1' }] }],
      [{ type: 'X', items: [{ name: 'A', code: 1, zt: '1' }] }],
      [{ type: 'X', items: [{ name: 'A', code: '1', zt: null }] }],
      [{ type: 'X', items: [{ name: 'A', code: '1', zt: '1', apiKey: 'x' }] }],
      [{ Type: 'X', Items: [] }],
    ];
    for (const v of bad) expect(SysItemExtendRowsSchema.safeParse(v).success).toBe(false);
  });

  it('chuẩn hóa sang shape Pascal của GetAsyncClientsDataJson gốc', () => {
    expect(toClientsDataItemDetails(SysItemExtendRowsSchema.parse(wire))).toEqual([
      {
        Type: 'RelativeType',
        Items: [
          { Name: 'Vợ/Chồng', Code: '1', zt: '1' },
          { Name: 'Mục đã tắt', Code: '9', zt: '0' },
        ],
      },
      { Type: 'LoaiTrong', Items: [] },
    ]);
  });

  it('payload ClientsData đủ {itemDetails, enums}; thiếu/lệch một phần fail', () => {
    const payload = {
      itemDetails: toClientsDataItemDetails(SysItemExtendRowsSchema.parse(wire)),
      enums: clientsDataEnums(),
    };
    expect(ClientsDataPayloadSchema.safeParse(payload).success).toBe(true);
    expect(ClientsDataPayloadSchema.safeParse({ enums: clientsDataEnums() }).success).toBe(false);
    expect(ClientsDataPayloadSchema.safeParse({ itemDetails: null, enums: clientsDataEnums() }).success).toBe(false);
    expect(ClientsDataPayloadSchema.safeParse({ itemDetails: [], enums: [] }).success).toBe(false);
    expect(
      ClientsDataPayloadSchema.safeParse({ itemDetails: [], enums: clientsDataEnums(), token: 'x' }).success,
    ).toBe(false);
  });

  it('getItems/getNameByCode đúng ngữ nghĩa framework-ui gốc', () => {
    const groups = toClientsDataItemDetails(SysItemExtendRowsSchema.parse(wire));
    expect(itemDetailsItems(groups, 'RelativeType')).toEqual([
      { Name: 'Vợ/Chồng', Code: '1', zt: '1' },
    ]);
    expect(itemDetailsItems(groups, 'RelativeType', true)).toHaveLength(2);
    expect(itemDetailsItems(groups, 'LoaiTrong')).toEqual([]);
    expect(itemDetailsItems(groups, 'KhongCo')).toEqual([]);
    expect(itemDetailsItems([...groups, groups[0]], 'RelativeType')).toEqual([]);
    expect(itemDetailNameByCode(groups, 'RelativeType', '1')).toBe('Vợ/Chồng');
    expect(itemDetailNameByCode(groups, 'RelativeType', '9')).toBe('Mục đã tắt');
    expect(itemDetailNameByCode(groups, 'RelativeType', '404')).toBeNull();
    expect(itemDetailNameByCode(groups, 'KhongCo', '1')).toBeNull();
  });
});

describe('mrqc r18 s4 — đường BFF + UI tiêu thụ itemDetails', () => {
  const baseapi = readFileSync(join(process.cwd(), 'src/lib/baseapi.ts'), 'utf8');
  const route = readFileSync(join(process.cwd(), 'src/app/api/qc/clients-data/route.ts'), 'utf8');
  const donXin = readFileSync(join(process.cwd(), 'src/components/DonXinClient.tsx'), 'utf8');

  it('baseapi gọi GetItemDetailsList bằng JWT dịch vụ, org phiên không fallback demo', () => {
    expect(baseapi).toContain('export async function getItemDetailsList');
    expect(baseapi).toContain("'/api/system/GetItemDetailsList'");
    expect(baseapi).toContain('SysItemExtendRowsSchema');
    expect(baseapi).toContain('Phiên đăng nhập thiếu mã tổ chức');
  });

  it('BFF /api/qc/clients-data: 401 phiên, guard query/body, payload gốc, lỗi 502', () => {
    expect(route).toContain('requireApiOperator');
    expect(route).toContain('hasInvalidQueryParams');
    expect(route).toContain('hasUnexpectedBody');
    expect(route).toContain('getItemDetailsList(operator)');
    expect(route).toContain('toClientsDataItemDetails');
    expect(route).toContain('clientsDataEnums()');
    expect(route).toContain('status: 502');
  });

  it('DonXinClient tải itemDetails thật, lỗi/rỗng hiện riêng, không còn nói chưa có nguồn', () => {
    expect(donXin).toContain("fetch('/api/qc/clients-data')");
    expect(donXin).toContain('ClientsDataPayloadSchema');
    expect(donXin).toContain('Chi tiết hạng mục kiểm soát (itemDetails)');
    expect(donXin).not.toContain('chưa có nguồn dữ liệu từ máy chủ nên chưa hiển thị');
  });
});
