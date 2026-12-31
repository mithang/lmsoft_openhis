import { z } from 'zod';
import { rejectSecretFields } from './secret-guard';

/**
 * ClientsData enum typed — mrqc vòng 2 S4 (mục 38 kiểm kê vòng 1,
 * vẫn PARTIAL: `itemDetails` cần SysItemExtendVO từ DB qua
 * GetItemDetailsList nên chưa có API; lát này chỉ đóng phần enum
 * trong phạm vi lib, không bịa itemDetails).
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
