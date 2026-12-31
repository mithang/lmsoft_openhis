import { describe, expect, it } from 'vitest';
import {
  BASE_TYPED_PAGED_ACTIONS,
  BasePagedSchema,
  SysChargeItemGridPagedSchema,
  SysMedicineGridPagedSchema,
  ChargeCategoryTreeGridPagedSchema,
  DepartmentTreeGridPagedSchema,
  ItemsTypeTreeGridPagedSchema,
  OrganizeTreeGridPagedSchema,
  basePagedSchemaForAction,
} from '@/lib/base-api';

/**
 * Vòng 57 S4 — typed fail-closed bốn lưới cây còn qua
 * BasePagedSchema record lỏng (loại từ điển, cây tổ chức, cây
 * khoa, cây nhóm thu phí), form 'row' của chúng đã typed.
 *
 * Spec gốc HOSP.API + repo: cả bốn trả List<TreeRow> mảng trần
 * (entity + id/parentId/isLeaf/expanded/hasChildren, isLeaf =
 * !hasChildren, expanded = hasChildren, hasChildren tính trên
 * danh sách đã lọc từ khóa). ItemsType GetList không lọc zt;
 * Organize CTE neo một nút (parentId null + AllowEdit false)
 * + hậu duệ (AllowEdit true, chuỗi cha về nút neo), không lọc
 * zt; Department lọc OrganizeId = @org một cơ sở, LEFT JOIN
 * OrganizeName/gjksmc null giữ + nhân dòng cùng Id/Code,
 * không lọc zt; ChargeCategory lọc OrganizeId = @org/'*' một
 * cơ sở, id = dlId chuỗi, parentId = ParentId int chuỗi khi
 * khác 0/null. Trước sửa dòng {}/sai kiểu/thiếu trường, trùng
 * khóa/mã, lẫn cơ sở, lệch id/parentId/isLeaf/hasChildren và
 * mảng thưa có lỗ đều qua thành lưới giả.
 */

const audit = {
  CreatorCode: '000000',
  CreateTime: '2026-01-01T00:00:00',
  LastModifyTime: null,
  LastModifierCode: null,
  zt: '1',
  px: 0,
};
const leaf = { isLeaf: true, expanded: false, hasChildren: false };
const branch = { isLeaf: false, expanded: true, hasChildren: true };

const itemsRoot = {
  Id: 'item-type-1',
  ParentId: null,
  Name: 'Loại từ điển mẫu',
  Code: 'LTD01',
  Description: null,
  ...audit,
  id: 'item-type-1',
  parentId: null,
  ...branch,
};
const itemsChild = {
  ...itemsRoot,
  Id: 'item-type-2',
  ParentId: 'item-type-1',
  Code: 'LTD02',
  id: 'item-type-2',
  parentId: 'item-type-1',
  ...leaf,
};
const organizeRoot = {
  Id: 'org-1',
  ParentId: 'org-top',
  TopOrganizeId: 'org-top',
  Name: 'Bệnh viện mẫu',
  Code: 'BV01',
  ShortName: null,
  CategoryCode: null,
  ManagerCode: null,
  TelePhone: null,
  WeChat: null,
  Fax: null,
  Email: null,
  AreaId: null,
  Address: null,
  Description: null,
  gjjgdm: null,
  ybxzqhCode: null,
  ybxzqhName: null,
  ...audit,
  AllowEdit: false,
  id: 'org-1',
  parentId: null,
  ...branch,
};
const organizeChild = {
  ...organizeRoot,
  Id: 'org-2',
  ParentId: 'org-1',
  Code: 'BV02',
  AllowEdit: true,
  id: 'org-2',
  parentId: 'org-1',
  ...leaf,
};
const deptRoot = {
  Id: 'dept-1',
  OrganizeId: 'org-1',
  TopOrganizeId: null,
  ParentId: null,
  Name: 'Khoa mẫu',
  Code: 'K01',
  py: 'K',
  mzzybz: 0,
  yjbz: false,
  zxks: null,
  ybksbm: null,
  zlks: null,
  UploadYB: null,
  RevokeYB: 0,
  ...audit,
  OrganizeName: 'Bệnh viện mẫu',
  gjksmc: null,
  id: 'dept-1',
  parentId: null,
  ...branch,
};
const deptChild = {
  ...deptRoot,
  Id: 'dept-2',
  ParentId: 'dept-1',
  Code: 'K02',
  id: 'dept-2',
  parentId: 'dept-1',
  ...leaf,
};
const chargeRoot = {
  dlId: 1,
  dlCode: 'NTP01',
  dlmc: 'Nhóm thu phí mẫu',
  OrganizeId: '*',
  mzzybz: null,
  mzprintreportcode: null,
  mzprintbillcode: null,
  py: 'NTP',
  ...audit,
  ParentId: 0,
  reportdlcode: null,
  dllb: null,
  fjCode: null,
  fjmc: null,
  sn: 0,
  id: '1',
  parentId: null,
  ...branch,
};
const chargeChild = {
  ...chargeRoot,
  dlId: 2,
  dlCode: 'NTP02',
  ParentId: 1,
  id: '2',
  parentId: '1',
  ...leaf,
};

const pagedObject = (rows: unknown[]) => ({
  rows,
  total: 1,
  page: 1,
  records: rows.length,
});

describe('vòng 57 S4 lưới cây typed fail-closed', () => {
  it('định tuyến theo action, khóa 25/25, hai lưới cuối đã typed vòng 58', () => {
    expect(basePagedSchemaForAction('ItemsType_GetTreeGridJson')).toBe(
      ItemsTypeTreeGridPagedSchema,
    );
    expect(basePagedSchemaForAction('Organize_GetTreeGridJson')).toBe(
      OrganizeTreeGridPagedSchema,
    );
    expect(basePagedSchemaForAction('Department_GetTreeGridJson')).toBe(
      DepartmentTreeGridPagedSchema,
    );
    expect(basePagedSchemaForAction('ChargeCategory_GetTreeGridJson')).toBe(
      ChargeCategoryTreeGridPagedSchema,
    );
    expect(BASE_TYPED_PAGED_ACTIONS).toHaveLength(25);
    // Vòng 58 S4 typed hai lưới cuối: 23 -> 25/25, không còn
    // action paged nào giữ schema chung (vòng 77 S4 sửa stale).
    expect(basePagedSchemaForAction('SysMedicine_GetGridJson')).toBe(
      SysMedicineGridPagedSchema,
    );
    expect(basePagedSchemaForAction('SysChargeItem_GetGridJson')).toBe(
      SysChargeItemGridPagedSchema,
    );
    expect(basePagedSchemaForAction('constructor')).toBe(BasePagedSchema);
  });

  it('dữ liệu thật/[]/0/null/passthrough giữ, đối tượng phân trang bị chặn', () => {
    const cases = [
      [ItemsTypeTreeGridPagedSchema, itemsRoot, itemsChild],
      [OrganizeTreeGridPagedSchema, organizeRoot, organizeChild],
      [DepartmentTreeGridPagedSchema, deptRoot, deptChild],
      [ChargeCategoryTreeGridPagedSchema, chargeRoot, chargeChild],
    ] as const;
    for (const [schema, root, child] of cases) {
      expect(schema.parse([])).toEqual({
        rows: [],
        total: 0,
        page: 1,
        records: 0,
      });
      // zt '0', px 0 và trường lạ passthrough là giá trị thật;
      // không lọc zt ở cả bốn họ (ChargeCategory zt chỉ lọc khi
      // tham số không rỗng).
      const parsed = schema.parse([
        { ...root, zt: '0', truongLa: 'giữ nguyên' },
        child,
      ]) as { rows: Array<Record<string, unknown>>; records: number };
      expect(parsed.records).toBe(2);
      expect(parsed.rows[0]?.zt).toBe('0');
      expect(parsed.rows[0]?.px).toBe(0);
      expect(parsed.rows[0]?.truongLa).toBe('giữ nguyên');
      // Mảng trần là spec gốc; đối tượng phân trang là lệch spec.
      expect(schema.safeParse(pagedObject([root, child])).success).toBe(false);
    }
    // ParentId trắng/'0' legacy + cha lạ vẫn qua ở ItemsType;
    // nút lá đơn độc hasChildren false thật.
    expect(
      ItemsTypeTreeGridPagedSchema.safeParse([
        { ...itemsRoot, ParentId: '0', parentId: '0', ...leaf },
        {
          ...itemsChild,
          ParentId: 'cha-la',
          parentId: 'cha-la',
          Code: 'LTD03',
        },
      ]).success,
    ).toBe(true);
    // Department: dòng nhân do LEFT JOIN cùng Id + Code, join
    // miss null giữ.
    const depts = DepartmentTreeGridPagedSchema.parse([
      deptRoot,
      { ...deptRoot, gjksmc: 'Khoa BHYT mẫu' },
      deptChild,
    ]) as { rows: Array<Record<string, unknown>> };
    expect(depts.rows).toHaveLength(3);
    expect(depts.rows[0]?.gjksmc).toBeNull();
    expect(depts.rows[0]?.mzzybz).toBe(0);
    expect(depts.rows[0]?.yjbz).toBe(false);
    // ChargeCategory ParentId null và 0 đều là gốc, sn 0 giữ.
    const charges = ChargeCategoryTreeGridPagedSchema.parse([
      { ...chargeRoot, ParentId: null },
      chargeChild,
    ]) as { rows: Array<Record<string, unknown>> };
    expect(charges.rows[0]?.parentId).toBeNull();
    expect(charges.rows[0]?.sn).toBe(0);
  });

  it('dòng rác/sai kiểu/thiếu trường/lệch TreeRow fail-closed', () => {
    const { CreateTime: _dropped, ...itemsMissing } = itemsRoot;
    void _dropped;
    for (const rows of [
      [{}],
      [null],
      [itemsMissing],
      [{ ...itemsRoot, id: 'item-type-9' }],
      [{ ...itemsRoot, parentId: 'item-type-9' }],
      [{ ...itemsRoot, isLeaf: true }],
      [{ ...itemsRoot, expanded: false }],
      [{ ...itemsRoot, hasChildren: 'true' }],
      // hasChildren true nhưng không nút con nào trong payload.
      [itemsRoot],
      // Nút con trỏ cha nhưng cha khai lá.
      [{ ...itemsRoot, ...leaf }, itemsChild],
    ]) {
      expect(ItemsTypeTreeGridPagedSchema.safeParse(rows).success).toBe(false);
    }
    for (const rows of [
      [{}],
      // Hai nút neo / không nút neo / nút neo AllowEdit true.
      [organizeRoot, { ...organizeChild, parentId: null, AllowEdit: false }],
      [{ ...organizeRoot, parentId: 'org-top', AllowEdit: true }],
      [{ ...organizeRoot, AllowEdit: true }, organizeChild],
      [{ ...organizeChild, AllowEdit: false }],
      // Cha ngoài cây và chu trình không qua được CTE gốc.
      [
        { ...organizeRoot, ...leaf },
        { ...organizeChild, ParentId: 'org-la', parentId: 'org-la' },
      ],
      [
        organizeRoot,
        { ...organizeChild, ...branch },
        {
          ...organizeChild,
          Id: 'org-3',
          ParentId: 'org-2',
          Code: 'BV03',
          id: 'org-3',
          parentId: 'org-2',
          ...branch,
        },
      ],
    ]) {
      expect(OrganizeTreeGridPagedSchema.safeParse(rows).success).toBe(false);
    }
    // Chu trình thật: org-2 <-> org-3, nút neo đứng riêng.
    expect(
      OrganizeTreeGridPagedSchema.safeParse([
        { ...organizeRoot, ...leaf },
        { ...organizeChild, ParentId: 'org-3', parentId: 'org-3', ...branch },
        {
          ...organizeChild,
          Id: 'org-3',
          ParentId: 'org-2',
          Code: 'BV03',
          id: 'org-3',
          parentId: 'org-2',
          ...branch,
        },
      ]).success,
    ).toBe(false);
    for (const rows of [
      [{}],
      [{ ...deptRoot, mzzybz: 256 }],
      [{ ...deptRoot, mzzybz: 1.5 }],
      [{ ...deptRoot, yjbz: 'false' }],
      [{ ...deptRoot, OrganizeId: null }],
      [{ ...deptRoot, OrganizeId: '  ' }],
      [{ ...deptRoot, id: 1 }],
    ]) {
      expect(DepartmentTreeGridPagedSchema.safeParse(rows).success).toBe(false);
    }
    for (const rows of [
      [{}],
      [{ ...chargeRoot, dlId: '1' }],
      [{ ...chargeRoot, dlId: 1.5 }],
      [{ ...chargeRoot, id: '01' }],
      [{ ...chargeRoot, parentId: '0' }],
      [{ ...chargeRoot, OrganizeId: null }],
      [{ ...chargeRoot, sn: '0' }],
      [{ ...chargeRoot, ParentId: '0' }],
    ]) {
      expect(ChargeCategoryTreeGridPagedSchema.safeParse(rows).success).toBe(
        false,
      );
    }
  });

  it('trùng khóa chính/mã, lẫn cơ sở, mảng thưa có lỗ fail-closed', () => {
    expect(
      ItemsTypeTreeGridPagedSchema.safeParse([
        itemsRoot,
        { ...itemsChild, Code: ' ltd01 ' },
      ]).success,
    ).toBe(false);
    expect(
      ItemsTypeTreeGridPagedSchema.safeParse([
        itemsRoot,
        { ...itemsRoot, Code: 'LTD99' },
      ]).success,
    ).toBe(false);
    const sparse: unknown[] = [itemsRoot, itemsChild];
    sparse.length = 3;
    expect(ItemsTypeTreeGridPagedSchema.safeParse(sparse).success).toBe(
      false,
    );

    expect(
      OrganizeTreeGridPagedSchema.safeParse([
        organizeRoot,
        { ...organizeChild, Code: ' bv01 ' },
      ]).success,
    ).toBe(false);
    // Lẫn cơ sở ở Department/ChargeCategory; cùng cơ sở khác
    // hoa-thường vẫn qua.
    expect(
      DepartmentTreeGridPagedSchema.safeParse([
        deptRoot,
        { ...deptChild, OrganizeId: 'org-2' },
      ]).success,
    ).toBe(false);
    expect(
      DepartmentTreeGridPagedSchema.safeParse([
        deptRoot,
        { ...deptChild, OrganizeId: ' ORG-1 ' },
      ]).success,
    ).toBe(true);
    expect(
      DepartmentTreeGridPagedSchema.safeParse([
        deptRoot,
        { ...deptChild, Code: ' k01 ' },
      ]).success,
    ).toBe(false);
    expect(
      ChargeCategoryTreeGridPagedSchema.safeParse([
        chargeRoot,
        { ...chargeChild, OrganizeId: 'org-1' },
      ]).success,
    ).toBe(false);
    expect(
      ChargeCategoryTreeGridPagedSchema.safeParse([
        chargeRoot,
        { ...chargeChild, dlCode: ' ntp01 ' },
      ]).success,
    ).toBe(false);
    expect(
      ChargeCategoryTreeGridPagedSchema.safeParse([
        chargeRoot,
        { ...chargeRoot, dlCode: 'NTP99' },
      ]).success,
    ).toBe(false);
  });
});
