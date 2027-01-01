import { z } from 'zod';
import { rejectSecretFields } from './secret-guard';

/**
 * ClientsData typed — mrqc vòng 2 S4 (enum) + vòng 18 S4
 * (itemDetails, đóng mục 38 kiểm kê vòng 1).
 *
 * itemDetails vòng 18: ClientsDataController MRQC gốc gọi
 * this.GetItemDetailsList() nhưng bản base
 * ClientsDataBaseController là stub `return null` nên payload gốc
 * luôn itemDetails=null. Logic thật của họ nằm ở HIS.BaseAPI
 * SystemController POST api/system/GetItemDetailsList ->
 * SysConfigDmnService.GetItemDetailsList(orgId): nhóm Sys_Items
 * zt='1' {Type=Code, Items=[{Name,Code,zt}]} từ Sys_ItemsDetail
 * zt='1' + OrganizeId in {'*',orgId}. BFF (lib/baseapi
 * getItemDetailsList, JWT dịch vụ, org phiên) gọi đúng endpoint
 * đó; schema dưới đây khóa wire SysItemExtendVO fail-closed và
 * chuẩn hóa về shape Pascal của GetAsyncClientsDataJson gốc.
 *
 * Gốc: ClientsDataController.GetAsyncClientsDataJson trả
 * `{itemDetails, enums:[{Type, Items:[{Name, Value, Desc}]}]}`
 * với hai enum ApplyTypeEnum/ApplyStatusEnum; giá trị + [Description]
 * lấy nguyên văn EnumDB.cs (Newtouch.MRQC.Infrastructure).
 * Trước đây Next.js chỉ viết cứng nhãn ApplyStatus 0/1 ở
 * DonXinClient, thiếu th=2 "Trả lại" và không có nguồn enum dùng
 * chung — nay lib là nguồn typed duy nhất, UI/route dùng lại sau.
 */

export interface ClientsDataEnumItem {
  Name: string;
  Value: number;
  Desc: string;
}

/** ApplyTypeEnum — EnumDB.cs: xjbl=0, xgbl=1. */
export const APPLY_TYPE_ENUM: readonly ClientsDataEnumItem[] = [
  { Name: 'xjbl', Value: 0, Desc: 'Hồ sơ mới' },
  { Name: 'xgbl', Value: 1, Desc: 'Sửa hồ sơ' },
];

/** ApplyStatusEnum — EnumDB.cs: wpz=0, ysp=1, th=2. */
export const APPLY_STATUS_ENUM: readonly ClientsDataEnumItem[] = [
  { Name: 'wpz', Value: 0, Desc: 'Chưa phê duyệt' },
  { Name: 'ysp', Value: 1, Desc: 'Đã phê duyệt' },
  { Name: 'th', Value: 2, Desc: 'Trả lại' },
];

const nonBlank = z
  .string()
  .refine((v) => v.trim().length > 0, 'field enum không được trắng');

export const ClientsDataEnumItemSchema = rejectSecretFields(
  z
  .object({
    // mrqc r6 s4: Name là tên thành viên enum gốc (xjbl/xgbl/wpz/
    // ysp/th) — đệm khoảng trắng là lệch spec, không trim lặng.
    Name: nonBlank.refine((v) => v === v.trim(), 'tên enum không được đệm khoảng trắng'),
    // Value là Convert.ToInt32(enum) ở gốc — int thật, không lẻ/chuỗi;
    // hai enum gốc đều >= 0 (0 thật giữ nguyên).
    Value: z.number().int().nonnegative().refine(Number.isSafeInteger),
    Desc: nonBlank,
  })
  .passthrough()
);

/**
 * Shape `enums` của GetAsyncClientsDataJson — fail-closed lệch spec.
 * mrqc r6 s4: [] trước đây thành enums rỗng giả, trùng Type và
 * trùng Name/Value trong nhóm thành nhãn mơ hồ. Nay mảng không
 * rỗng, không trùng Type (gốc chỉ có ApplyTypeEnum/ApplyStatusEnum,
 * clientsDataEnums() luôn trả đủ hai nhóm), mỗi nhóm không trùng
 * Name/Value; extra lành tính passthrough và bí mật null giữ.
 */
export const ClientsDataEnumsSchema = rejectSecretFields(
  z
    .array(
      z
        .object({
          Type: z.enum(['ApplyTypeEnum', 'ApplyStatusEnum']),
          Items: z.array(ClientsDataEnumItemSchema).min(1),
        })
        .passthrough(),
    )
    .superRefine((groups, ctx) => {
      const types = groups.map((g) => g.Type);
      if (groups.length === 0 || new Set(types).size !== types.length) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'enums không được rỗng hoặc trùng Type',
        });
      }
      for (const group of groups) {
        const names = group.Items.map((i) => i.Name);
        const values = group.Items.map((i) => i.Value);
        if (new Set(names).size !== names.length || new Set(values).size !== values.length) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'enum trùng Name hoặc Value trong cùng nhóm',
          });
        }
      }
    }),
);
export interface ClientsDataEnumGroup {
  Type: 'ApplyTypeEnum' | 'ApplyStatusEnum';
  Items: ClientsDataEnumItem[];
}

/** Đúng payload `enums` gốc trả cho trang QC. */
export function clientsDataEnums(): ClientsDataEnumGroup[] {
  return [
    { Type: 'ApplyTypeEnum', Items: [...APPLY_TYPE_ENUM] },
    { Type: 'ApplyStatusEnum', Items: [...APPLY_STATUS_ENUM] },
  ];
}

function enumLabel(items: readonly ClientsDataEnumItem[], value: unknown): string | null {
  if (typeof value !== 'number' || !Number.isSafeInteger(value)) return null;
  return items.find((i) => i.Value === value)?.Desc ?? null;
}

/** Nhãn loại đơn theo ApplyType; giá trị lạ/vắng -> null, không gán giả. */
export function applyTypeLabel(value: unknown): string | null {
  return enumLabel(APPLY_TYPE_ENUM, value);
}

/** Nhãn trạng thái theo ApplyStatus (gồm th=2); lạ/vắng -> null. */
export function applyStatusLabel(value: unknown): string | null {
  return enumLabel(APPLY_STATUS_ENUM, value);
}

/**
 * itemDetails — SysItemExtendVO/SysItemDetailVO (vòng 18 S4).
 * Wire BaseAPI camelCase {type, items:[{name, code, zt}]}; entity
 * nguồn SysItemsEntity.Code + SysItemsDetailEntity Name/Code/zt
 * đều [Required] NOT NULL và service lọc zt='1' cả hai tầng nên
 * field danh tính không trắng (Code đệm cuối là khóa hệ thống,
 * giữ nguyên văn — chỉ chặn trắng toàn bộ, không trim). Service
 * luôn .ToList() nên Data=null/thiếu là lệch spec, không phải
 * rỗng thật; [] (0 nhóm) và items=[] (nhóm 0 mục) là rỗng thật
 * giữ nguyên. zt không siết literal '1' (kiểu chứa string?; lọc
 * zt là việc của itemDetailsItems như framework-ui gốc). Extra
 * lành tính passthrough, bí mật non-null mọi cấp fail-closed.
 */
const itemDetailReqStr = z
  .string()
  .refine((v) => v.trim().length > 0, 'field từ điển bắt buộc không được trắng');

export const SysItemDetailRowSchema = rejectSecretFields(
  z
    .object({
      name: itemDetailReqStr,
      code: itemDetailReqStr,
      zt: itemDetailReqStr,
    })
    .passthrough(),
);
export interface SysItemDetailRow {
  name: string;
  code: string;
  zt: string;
}

export const SysItemExtendRowsSchema = rejectSecretFields(
  z.array(
    z
      .object({
        type: itemDetailReqStr,
        items: z.array(SysItemDetailRowSchema),
      })
      .passthrough(),
  ),
);
export interface SysItemExtendRow {
  type: string;
  items: SysItemDetailRow[];
}

/** Nhóm itemDetails shape Pascal của GetAsyncClientsDataJson gốc. */
export interface ClientsDataItemDetail {
  Name: string;
  Code: string;
  zt: string;
}
export interface ClientsDataItemDetailsGroup {
  Type: string;
  Items: ClientsDataItemDetail[];
}

export const ClientsDataItemDetailsSchema = rejectSecretFields(
  z.array(
    z
      .object({
        Type: itemDetailReqStr,
        Items: z.array(
          z
            .object({
              Name: itemDetailReqStr,
              Code: itemDetailReqStr,
              zt: itemDetailReqStr,
            })
            .passthrough(),
        ),
      })
      .passthrough(),
  ),
);

/** Wire BaseAPI camelCase -> shape Pascal payload ClientsData gốc. */
export function toClientsDataItemDetails(
  rows: readonly SysItemExtendRow[],
): ClientsDataItemDetailsGroup[] {
  return rows.map((row) => ({
    Type: row.type,
    Items: row.items.map((item) => ({ Name: item.name, Code: item.code, zt: item.zt })),
  }));
}

/**
 * Payload đầy đủ GetAsyncClientsDataJson {itemDetails, enums} —
 * BFF trả và UI kiểm fail-closed trước khi hiện; thiếu một phần,
 * itemDetails=null (stub gốc) hay enums rỗng đều là lệch spec,
 * không hiện thành danh mục rỗng giả.
 */
export const ClientsDataPayloadSchema = rejectSecretFields(
  z
    .object({
      itemDetails: ClientsDataItemDetailsSchema,
      enums: ClientsDataEnumsSchema,
    })
    .passthrough(),
);
export interface ClientsDataPayload {
  itemDetails: ClientsDataItemDetailsGroup[];
  enums: ClientsDataEnumGroup[];
}

/**
 * $.itemDetails.getItems(type) gốc (framework-ui): chỉ trả mục khi
 * đúng 1 nhóm khớp Type (0 hoặc trùng Type -> []), mặc định lọc
 * zt==='1', includeInvalid=true giữ cả mục đã tắt.
 */
export function itemDetailsItems(
  groups: readonly ClientsDataItemDetailsGroup[],
  type: string,
  includeInvalid = false,
): ClientsDataItemDetail[] {
  const matched = groups.filter((g) => g.Type === type);
  if (matched.length !== 1) return [];
  const items = matched[0].Items;
  return includeInvalid ? [...items] : items.filter((i) => i.zt === '1');
}

/**
 * $.itemDetails.getNameByCode(type, code) gốc (kể cả mục đã tắt);
 * vắng/trùng Type -> null typed như enumLabel, không gán nhãn giả
 * (gốc trả '' — UI hiện '—' qua fmt như giá trị vắng khác).
 */
export function itemDetailNameByCode(
  groups: readonly ClientsDataItemDetailsGroup[],
  type: string,
  code: string,
): string | null {
  return itemDetailsItems(groups, type, true).find((i) => i.Code === code)?.Name ?? null;
}
