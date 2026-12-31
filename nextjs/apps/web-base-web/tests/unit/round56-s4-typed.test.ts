import { describe, expect, it } from 'vitest';
import {
  BASE_TYPED_PAGED_ACTIONS,
  BasePagedSchema,
  SysMedicineGridPagedSchema,
  ItemsDataGridPagedSchema,
  OrganizeGridPagedSchema,
  UserGridPagedSchema,
  WardGridPagedSchema,
  basePagedSchemaForAction,
} from '@/lib/base-api';

/**
 * Vòng 56 S4 — typed fail-closed bốn lưới còn qua BasePagedSchema
 * record lỏng (chi tiết mục từ điển, tổ chức cấp cao nhất, khu
 * bệnh, người dùng hệ thống), form 'row' của chúng đã typed.
 *
 * Spec gốc HOSP.API + repo:
 * - ItemsData mảng trần hai nhánh: ScopeOrg='*' entity
 *   OrganizeId='*' không lọc zt, không AllowEdit; còn lại VO
 *   zt='1', OrganizeId=@orgId/'*', AllowEdit=(OrganizeId!='*').
 *   Trùng Code chỉ lệch trong cùng ItemId.
 * - Organize luôn Paged, ParentId IS NULL, không lọc zt, repo
 *   chặn trùng Code cấp cao nhất.
 * - Ward luôn Paged, OrganizeId=@organizeId một cơ sở, tên
 *   nhân viên LEFT JOIN null giữ, không lọc zt, repo chặn trùng
 *   bqCode trong cơ sở.
 * - User luôn Paged, LEFT JOIN null giữ, không lọc zt, repo
 *   chặn trùng Account trong TopOrganizeId; dòng nhân do join
 *   cùng Id+Account vẫn qua.
 * Trước sửa dòng {}/sai kiểu/thiếu trường, trùng khóa/mã, lẫn
 * cơ sở và mảng thưa có lỗ đều qua thành lưới giả.
 */

const audit = {
  CreatorCode: '000000',
  CreateTime: '2026-01-01T00:00:00',
  LastModifyTime: null,
  LastModifierCode: null,
  zt: '1',
  px: 0,
};

const itemsCommonRow = {
  Id: 'item-detail-1',
  TopOrganizeId: null,
  OrganizeId: '*',
  ItemId: 'item-1',
  ParentId: null,
  Name: 'Mục mẫu',
  Code: 'M01',
  Description: null,
  ...audit,
};
const itemsOrgRow = {
  ...itemsCommonRow,
  Id: 'item-detail-2',
  OrganizeId: 'org-1',
  Code: 'M02',
  AllowEdit: true,
};
const organizeRow = {
  Id: 'org-top-1',
  ParentId: null,
  TopOrganizeId: 'org-top-1',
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
};
const wardRow = {
  bqId: 1,
  bqCode: 'BQ01',
  bqmc: 'Khu bệnh mẫu',
  OrganizeId: 'org-1',
  py: 'KB',
  ...audit,
  kzr_gh: null,
  hsz_gh: 'Điều dưỡng mẫu',
  kfzlsz_gh: null,
};
const userRow = {
  Id: 'user-1',
  TopOrganizeId: null,
  Account: 'bacsi01',
  LanguageType: null,
  ...audit,
  gh: 'BS01',
  Name: 'Bác sĩ mẫu',
  DepartmentCode: null,
  DepartmentName: 'Khoa mẫu',
  OrganizeId: 'org-1',
  OrganizeName: 'Bệnh viện mẫu',
  Description: null,
  Locked: false,
};

const paged = (rows: unknown[], records = rows.length) => ({
  rows,
  total: records === 0 ? 0 : 1,
  page: 1,
  records,
});

describe('vòng 56 S4 lưới typed fail-closed', () => {
  it('định tuyến theo action, khóa 25/25, action khác giữ schema chung', () => {
    expect(basePagedSchemaForAction('ItemsData_GetGridJson')).toBe(
      ItemsDataGridPagedSchema,
    );
    expect(basePagedSchemaForAction('Organize_GetGridJson')).toBe(
      OrganizeGridPagedSchema,
    );
    expect(basePagedSchemaForAction('Ward_GetGridJson')).toBe(
      WardGridPagedSchema,
    );
    expect(basePagedSchemaForAction('User_GetGridJson')).toBe(
      UserGridPagedSchema,
    );
    expect(BASE_TYPED_PAGED_ACTIONS).toHaveLength(25);
    // Vòng 58 S4 typed hai lưới cuối: 23 -> 25/25, không còn
    // action paged nào giữ schema chung (vòng 77 S4 sửa stale).
    expect(basePagedSchemaForAction('SysMedicine_GetGridJson')).toBe(
      SysMedicineGridPagedSchema,
    );
    expect(basePagedSchemaForAction('constructor')).toBe(BasePagedSchema);
  });

  it('dữ liệu thật/[]/0/null/passthrough giữ, lệch họ mảng-trần/phân-trang bị chặn', () => {
    // ItemsData cả hai nhánh; zt '0' nhánh chung, mã trùng khác
    // ItemId và ItemId trắng lặp mã vẫn qua.
    const items = ItemsDataGridPagedSchema.parse([
      { ...itemsCommonRow, zt: '0', truongLa: 'giữ nguyên' },
      itemsOrgRow,
      { ...itemsCommonRow, Id: 'item-detail-3', ItemId: 'item-2' },
      { ...itemsCommonRow, Id: 'item-detail-4', ItemId: null },
      { ...itemsCommonRow, Id: 'item-detail-5', ItemId: '  ' },
    ]) as { rows: Array<Record<string, unknown>>; records: number };
    expect(items.records).toBe(5);
    expect(items.rows[0]?.zt).toBe('0');
    expect(items.rows[0]?.truongLa).toBe('giữ nguyên');
    expect(items.rows[1]?.AllowEdit).toBe(true);
    expect(ItemsDataGridPagedSchema.parse([])).toEqual({
      rows: [],
      total: 0,
      page: 1,
      records: 0,
    });
    expect(
      ItemsDataGridPagedSchema.safeParse(paged([itemsCommonRow])).success,
    ).toBe(false);

    for (const [schema, row] of [
      [OrganizeGridPagedSchema, organizeRow],
      [WardGridPagedSchema, wardRow],
      [UserGridPagedSchema, userRow],
    ] as const) {
      expect(schema.parse(paged([], 0))).toEqual({
        rows: [],
        total: 0,
        page: 1,
        records: 0,
      });
      // Trang vượt cuối: rows rỗng, records > 0 giữ nguyên.
      expect(schema.safeParse({ rows: [], total: 2, page: 3, records: 15 }).success).toBe(true);
      const parsed = schema.parse(
        paged([{ ...row, zt: '0', truongLa: 1 }]),
      ) as { rows: Array<Record<string, unknown>> };
      expect(parsed.rows[0]?.zt).toBe('0');
      expect(parsed.rows[0]?.truongLa).toBe(1);
      // Mảng trần là lệch spec cho họ luôn Paged.
      expect(schema.safeParse([row]).success).toBe(false);
    }
    // px 0, join-miss null, Locked false/null là giá trị thật.
    const ward = WardGridPagedSchema.parse(paged([wardRow])) as {
      rows: Array<Record<string, unknown>>;
    };
    expect(ward.rows[0]?.px).toBe(0);
    expect(ward.rows[0]?.kzr_gh).toBeNull();
    const users = UserGridPagedSchema.parse(
      paged([
        userRow,
        // Dòng nhân do LEFT JOIN: cùng Id + Account vẫn qua.
        { ...userRow, DepartmentName: 'Khoa khác' },
        {
          ...userRow,
          Id: 'user-2',
          Account: null,
          gh: null,
          Name: null,
          OrganizeId: null,
          Locked: null,
          zt: null,
        },
      ]),
    ) as { rows: Array<Record<string, unknown>> };
    expect(users.rows).toHaveLength(3);
    expect(users.rows[2]?.Locked).toBeNull();
  });

  it('dòng rác/sai kiểu/thiếu trường/lệch lọc gốc fail-closed', () => {
    const badItems: unknown[][] = [
      [{}],
      [null],
      [{ ...itemsCommonRow, Id: '  ' }],
      [{ ...itemsCommonRow, OrganizeId: 'org-1' }], // thiếu AllowEdit mà không phải '*'
      [{ ...itemsOrgRow, AllowEdit: false }],
      [{ ...itemsOrgRow, zt: '0' }], // nhánh cơ sở lọc zt='1'
      [{ ...itemsOrgRow, AllowEdit: 'true' }],
      [{ ...itemsCommonRow, CreateTime: '  ' }],
    ];
    for (const rows of badItems) {
      expect(ItemsDataGridPagedSchema.safeParse(rows).success).toBe(false);
    }
    // AllowEdit=false đúng cho dòng '*' ở nhánh cơ sở.
    expect(
      ItemsDataGridPagedSchema.safeParse([
        { ...itemsCommonRow, AllowEdit: false },
      ]).success,
    ).toBe(true);

    const { CreateTime: _dropped, ...organizeMissing } = organizeRow;
    void _dropped;
    for (const rows of [
      [{}],
      [{ ...organizeRow, ParentId: 'org-cha' }],
      [{ ...organizeRow, ParentId: '  ' }],
      [{ ...organizeRow, Id: 'Infinity' }],
      [organizeMissing],
    ]) {
      expect(OrganizeGridPagedSchema.safeParse(paged(rows)).success).toBe(false);
    }
    for (const rows of [
      [{}],
      [{ ...wardRow, bqId: '1' }],
      [{ ...wardRow, bqId: 1.5 }],
      [{ ...wardRow, OrganizeId: null }],
      [{ ...wardRow, OrganizeId: '  ' }],
      [{ ...wardRow, zt: 1 }],
    ]) {
      expect(WardGridPagedSchema.safeParse(paged(rows)).success).toBe(false);
    }
    for (const rows of [
      [{}],
      [{ ...userRow, Id: 7 }],
      [{ ...userRow, Id: '  ' }],
      [{ ...userRow, Locked: 'false' }],
      [{ ...userRow, px: '0' }],
    ]) {
      expect(UserGridPagedSchema.safeParse(paged(rows)).success).toBe(false);
    }
  });

  it('trùng khóa chính/mã, lẫn cơ sở, mảng thưa có lỗ fail-closed', () => {
    // ItemsData: trùng Id; trùng (ItemId, Code) khác hoa-thường.
    expect(
      ItemsDataGridPagedSchema.safeParse([
        itemsCommonRow,
        { ...itemsCommonRow, Code: 'M99' },
      ]).success,
    ).toBe(false);
    expect(
      ItemsDataGridPagedSchema.safeParse([
        itemsCommonRow,
        { ...itemsCommonRow, Id: 'item-detail-9', Code: ' m01 ' },
      ]).success,
    ).toBe(false);
    const sparseItems: unknown[] = [itemsCommonRow];
    sparseItems.length = 2;
    expect(ItemsDataGridPagedSchema.safeParse(sparseItems).success).toBe(false);

    expect(
      OrganizeGridPagedSchema.safeParse(
        paged([organizeRow, { ...organizeRow, Id: 'org-top-2', Code: ' bv01 ' }]),
      ).success,
    ).toBe(false);
    expect(
      OrganizeGridPagedSchema.safeParse(
        paged([organizeRow, { ...organizeRow, Code: 'BV02' }]),
      ).success,
    ).toBe(false);

    expect(
      WardGridPagedSchema.safeParse(
        paged([wardRow, { ...wardRow, bqId: 2, bqCode: ' bq01 ' }]),
      ).success,
    ).toBe(false);
    // Lẫn cơ sở khác; cùng cơ sở khác hoa-thường vẫn qua.
    expect(
      WardGridPagedSchema.safeParse(
        paged([wardRow, { ...wardRow, bqId: 2, bqCode: 'BQ02', OrganizeId: 'org-2' }]),
      ).success,
    ).toBe(false);
    expect(
      WardGridPagedSchema.safeParse(
        paged([wardRow, { ...wardRow, bqId: 2, bqCode: 'BQ02', OrganizeId: ' ORG-1 ' }]),
      ).success,
    ).toBe(true);
    const sparseWard: unknown[] = [wardRow];
    sparseWard.length = 2;
    expect(WardGridPagedSchema.safeParse(paged(sparseWard)).success).toBe(false);

    // User: trùng Account giữa hai Id khác nhau bị chặn; mã
    // null/trắng lặp lại vẫn qua.
    expect(
      UserGridPagedSchema.safeParse(
        paged([userRow, { ...userRow, Id: 'user-9', Account: ' BACSI01 ' }]),
      ).success,
    ).toBe(false);
    expect(
      UserGridPagedSchema.safeParse(
        paged([
          { ...userRow, Account: null },
          { ...userRow, Id: 'user-9', Account: '  ' },
        ]),
      ).success,
    ).toBe(true);
  });
});
