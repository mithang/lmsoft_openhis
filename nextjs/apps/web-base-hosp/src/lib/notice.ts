import { z } from 'zod';
import { ApiClient, ApiError } from '@his-next/api-client';
import { manageApiUrl } from './env';
import { getAppToken, manageEnvelope } from './manage-api';

/**
 * Thông báo hệ thống chỉ-đọc — dot-130 #143 (research-17 mục 2).
 * Nguồn thật: WebAPI.Manage 8016 `MsgQueue` qua app-token His.NextJS
 * (manage-api.ts getAppToken/manageEnvelope, token chỉ ở server/RAM):
 * - `POST /api/MsgQueue/GetNoticeGroup` Data={} → code 10000, 3 nhóm
 *   (ZKNotice01/02/Bl000000, AppId MRQC — probe-gate 2026-12-14 khớp
 *   research-17 17f). Tên nhóm/mô tả nguyên văn API (không dấu), không tự dịch.
 * - `POST /api/MsgQueue/NoticeQuery` Data={} → code 40004 "Không tìm thấy
 *   dữ liệu khả dụng" (hộp tin rỗng). Vendor lọc thêm `b.AppId == AppId`
 *   của request ("His.NextJS") trong MsgQueueDmnService.NoticeQuery, trong
 *   khi 3 nhóm thuộc MRQC — hộp tin rỗng là thật, UI ghi rõ, không bịa tin.
 * Field theo VO vendor (chỉ đọc): MsgNoticeGroupVO / MsgNoticeQueueQueryRspoVO.
 * Không hiện DefaultContent (template placeholder {0}…) như nội dung thật.
 */

// dot-2075 (mẫu dot-2073/2074): chỉ chuỗi thật (nguyên văn) + số hữu
// hạn mới thành chuỗi — bool/Infinity/NaN từng thành mã/tên giả
// ('true'/'Infinity'), object/mảng từng ném vỡ cả danh sách vì 1 dòng.
// Sai kiểu thành null (thiếu), null/thiếu giữ nguyên.
const optStr = z
  .unknown()
  .optional()
  .transform((v): string | null | undefined =>
    v === null || v === undefined
      ? v
      : typeof v === 'string' || (typeof v === 'number' && Number.isFinite(v))
        ? String(v)
        : null,
  );
// dot-2075: chỉ số hữu hạn thật giữ nguyên — Infinity/NaN từng lọt
// thành giá/tỉ lệ/điểm giả (JSON hóa null lặng lẽ), chuỗi/bool/
// object/mảng từng ném vỡ cả danh sách. Sai kiểu thành null.
const optNum = z
  .unknown()
  .optional()
  .transform((v): number | null | undefined =>
    v === null || v === undefined
      ? v
      : typeof v === 'number' && Number.isFinite(v)
        ? v
        : null,
  );
// dot-2075: zt/yjbz vô hướng giữ nguyên (chuỗi/số hữu hạn/bool .NET
// thật — fixture yjbz bool, zt '1'/1/bool), nhưng Infinity/NaN từng
// hiện thô và object/mảng ném vỡ cả danh sách; sai kiểu thành null.
const looseStr = z
  .unknown()
  .optional()
  .transform(
    (v): string | number | boolean | null | undefined =>
      v === undefined ||
      v === null ||
      typeof v === 'string' ||
      typeof v === 'boolean' ||
      (typeof v === 'number' && Number.isFinite(v))
        ? (v as string | number | boolean | null | undefined)
        : null,
  );

export const NoticeGroupSchema = z
  .object({
    Id: optStr,
    GroupTag: optStr,
    GroupName: optStr,
    GroupDesc: optStr,
    GroupYwlx: optNum,
    NoticeRange: optNum,
    DefaultTitle: optStr,
    AppId: optStr,
    OrganizeId: optStr,
    CreateTime: optStr,
    zt: looseStr,
  })
  .passthrough();
export type NoticeGroup = z.infer<typeof NoticeGroupSchema>;

export const NoticeItemSchema = z
  .object({
    Id: optStr,
    NoticeId: optStr,
    GroupTag: optStr,
    GroupName: optStr,
    Title: optStr,
    Content: optStr,
    SendFrom: optStr,
    SendFromName: optStr,
    Recipient: optStr,
    RecipientName: optStr,
    NoticeStu: optNum,
    AppId: optStr,
    AppName: optStr,
    CreateTime: optStr,
    zt: looseStr,
  })
  .passthrough();
export type NoticeItem = z.infer<typeof NoticeItemSchema>;

/** Code vendor "không có dữ liệu" — MsgQueueController trả FAIL khi Count==0. */
export const NO_DATA_CODE = 40004;

export function isNoDataError(e: unknown): boolean {
  return e instanceof ApiError && e.code === NO_DATA_CODE;
}

/** Chuẩn hóa nhóm: bỏ dòng không có cả GroupTag lẫn GroupName, giữ nguyên văn còn lại. */
export function normalizeNoticeGroups(rows: NoticeGroup[] | null | undefined): NoticeGroup[] {
  if (!Array.isArray(rows)) return [];
  return rows.filter((r) => Boolean(r?.GroupTag?.trim() || r?.GroupName?.trim()));
}

export function normalizeNoticeItems(rows: NoticeItem[] | null | undefined): NoticeItem[] {
  if (!Array.isArray(rows)) return [];
  return rows.filter((r) => Boolean(r?.Id?.trim() || r?.NoticeId?.trim() || r?.Title?.trim()));
}

export interface NoticeSummary {
  groupCount: number;
  inboxCount: number;
  /** AppId phân biệt của các nhóm, nguyên văn API, thứ tự xuất hiện. */
  groupAppIds: string[];
}

export function summarizeNotice(groups: NoticeGroup[], inbox: NoticeItem[]): NoticeSummary {
  const appIds: string[] = [];
  for (const g of groups) {
    const app = g.AppId?.trim();
    if (app && !appIds.includes(app)) appIds.push(app);
  }
  return { groupCount: groups.length, inboxCount: inbox.length, groupAppIds: appIds };
}

let _client: ApiClient | null = null;
function manageClient(): ApiClient {
  _client ??= new ApiClient({ baseUrl: manageApiUrl(), timeoutMs: 30000, maxRetries: 1 });
  return _client;
}

// dot-2075: schema transform input unknown — khai rõ input unknown
// để T là kiểu output sau transform (mẫu EMR callManage).
async function postMsgQueue<T>(
  action: string,
  schema: z.ZodType<T, z.ZodTypeDef, unknown>,
  organizeId: string,
): Promise<T> {
  const token = await getAppToken();
  return manageClient().post(`/api/MsgQueue/${action}`, manageEnvelope({}, organizeId), schema as z.ZodType<T>, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

/** Nhóm thông báo thật; vendor trả 40004 khi 0 nhóm → danh sách rỗng trung thực. */
export async function getNoticeGroups(organizeId: string): Promise<NoticeGroup[]> {
  try {
    const rows = await postMsgQueue('GetNoticeGroup', z.array(NoticeGroupSchema).nullable(), organizeId);
    return normalizeNoticeGroups(rows);
  } catch (e) {
    if (isNoDataError(e)) return [];
    throw e;
  }
}

/** Hộp tin thật; 40004 (rỗng) → [] trung thực, lỗi khác ném lên cho BFF trả 502. */
export async function getNoticeInbox(organizeId: string): Promise<NoticeItem[]> {
  try {
    const rows = await postMsgQueue('NoticeQuery', z.array(NoticeItemSchema).nullable(), organizeId);
    return normalizeNoticeItems(rows);
  } catch (e) {
    if (isNoDataError(e)) return [];
    throw e;
  }
}
