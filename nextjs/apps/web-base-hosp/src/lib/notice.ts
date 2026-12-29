import { z } from 'zod';
import { ApiClient, ApiError } from '@his-next/api-client';
import { manageApiUrl } from './env';
import { getAppToken, manageEnvelope, typedRows } from './manage-api';
import {
  hasBadNoticeIdentityChars,
  hasInvisibleNoticeChars,
  hasLoneSurrogate,
} from './notice-realtime';

/**
 * Thông báo hệ thống chỉ-đọc — dot-130 #143 (research-17 mục 2).
 * Nguồn thật: WebAPI.Manage 8016 `MsgQueue` qua app-token His.NextJS
 * (manage-api.ts getAppToken/manageEnvelope, token chỉ ở server/RAM):
 * - `POST /api/MsgQueue/GetNoticeGroup` Data={zt:'1'} (dot-2777,
 *   chi nhom dang hiệu lực) → code 10000, 3 nhóm
 *   (ZKNotice01/02/Bl000000, AppId MRQC — probe-gate 2026-12-14 khớp
 *   research-17 17f). Tên nhóm/mô tả nguyên văn API (không dấu), không tự dịch.
 * - `POST /api/MsgQueue/NoticeQuery` Data={ksrq,jsrq,Recipient}
 *   (dot-2791: Data={} cu làm ksrq/jsrq null, SQL so sanh NULL
 *   -> rỗng vinh viễn). Vendor lọc org + AppId request
 *   ("His.NextJS") + cua so ngay, không lọc Recipient/NoticeStu
 *   -> BFF lọc dung người nhan + da gửi/da doc + nhom hiệu lực.
 * Field theo VO vendor (chỉ đọc): MsgNoticeGroupVO / MsgNoticeQueueQueryRspoVO.
 * Không hiện DefaultContent (template placeholder {0}…) như nội dung thật.
 */

// dot-2716 (review131, respawn kế hoạch dot-2711): schema
// server dong bo strict với client notice-center dot-2703.
// Trước đây optStr ep so huu hạn thanh chuỗi gia (AppId:123
// -> '123', Title:0 -> '0') trai spec string? nullable, va
// chuỗi tùy chọn chua bidi/điều khiển/chi-ky-tu-an/lone-
// surrogate/dài không tran qua BFF rồi client tu chối ca
// payload. Nay tách optDisplayStr/optIdentityStr: chi chuỗi
// that trong tran (ma 256, tên/tieu de 2000, mô tả/noi dung
// 20000 — dong bo NOTICE_CENTER_MAX_* phía client), trang
// ASCII/rỗng/null hop lệ, lệch spec -> null nhu sai kiểu
// khác (dot-2075); so/bool/object -> null.
const NOTICE_MAX_ID_LENGTH = 256;
const NOTICE_MAX_NAME_LENGTH = 2000;
const NOTICE_MAX_CONTENT_LENGTH = 20000;
// Dong bo DANGEROUS_DISPLAY_CHARS/INVISIBLE_ONLY_CHARS o
// notice-center (không import de giữ hai phía doc lập nhu
// tran 500 dong dot-2611): điều khiển C0/C1 + bidi/format
// gia mạo + tag-char; text dài giữ tab/xuống dong, ZWJ/ZWNJ/
// variation selector trong text that (emoji) không bi chan.
const DANGEROUS_DISPLAY_CHARS =
  // eslint-disable-next-line no-control-regex
  /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u061c\u200e\u200f\u202a-\u202e\u2066-\u206f\ufff9-\ufffb\u{e0000}-\u{e007f}]/u;
const INVISIBLE_ONLY_CHARS =
  // eslint-disable-next-line no-misleading-character-class -- co y kiểm combining/format an
  /[\u00ad\u034f\u061c\u115f\u1160\u17b4\u17b5\u180e\u200b-\u200f\u202a-\u202e\u2060-\u206f\u3164\ufe00-\ufe0f\ufeff\uffa0\ufff9-\ufffb\u{e0000}-\u{e007f}\u{e0100}-\u{e01ef}]/gu;
const isAsciiBlank = (v: string): boolean => /^[ \t\r\n]*$/.test(v);
// Định danh strict nguyên van: không khoảng trang bất ky vi
// tri, không ky tu an/bidi/điều khiển/lone-surrogate
// (hasInvisibleNoticeChars dot-2686), tran 256.
// dot-2729: + tap gia mạo/hong isBadKeyText (fullwidth/FFFD/
// noncharacter/phẩy/'&nbsp;') — GroupTag/SendFrom/AppId/zt
// gia từng qua BFF thanh định danh không khớp ma that nào.
const isStrictIdentity = (v: string): boolean =>
  v.length > 0 &&
  v.length <= NOTICE_MAX_ID_LENGTH &&
  !/\s/.test(v) &&
  !hasInvisibleNoticeChars(v) &&
  !hasBadNoticeIdentityChars(v);
const optDisplayStr = (maxLength: number) =>
  z
    .unknown()
    .optional()
    .transform((v): string | null | undefined =>
      v === null || v === undefined
        ? v
        : typeof v === 'string' &&
            v.length <= maxLength &&
            !DANGEROUS_DISPLAY_CHARS.test(v) &&
            !hasLoneSurrogate(v) &&
            (isAsciiBlank(v) ||
              v.replace(INVISIBLE_ONLY_CHARS, '').trim().length > 0)
          ? v
          : null,
    );
const optIdentityStr = z
  .unknown()
  .optional()
  .transform((v): string | null | undefined =>
    v === null || v === undefined
      ? v
      : typeof v === 'string' &&
          ((isAsciiBlank(v) && v.length <= NOTICE_MAX_ID_LENGTH) ||
            isStrictIdentity(v))
        ? v
        : null,
  );
// dot-2221 (verify213 partial-fix173, đóng residual field-level
// optStr/optNum của cụm notice): đối chiếu spec .NET trực tiếp —
// - GetNoticeGroup -> List<MsgNoticeGroupVO> (MsgQueueController.cs),
//   NoticeGroupQuery = GetByWhereWithAttr(MsgNoticeGroupEntity) ->
//   Adapt<List<VO>>. MsgNoticeGroupVO: [Required] string Id (PK)/
//   GroupTag/GroupName, [Required] int GroupYwlx/NoticeRange;
//   kế thừa IEntity: [Required] string OrganizeId/zt, [Required]
//   DateTime CreateTime (JSON luôn chuỗi không trắng). GroupDesc/
//   DefaultTitle/AppId là string? nullable -> giữ optStr (null hợp
//   lệ, sai kiểu thành null như dot-2075).
// - NoticeQuery -> List<MsgNoticeQueueQueryRspoVO> qua SQL select
//   tường minh (MsgQueueDmnService.cs:514-515): b.GroupTag/
//   b.GroupName ([Required] ở group entity), SendFrom/Recipient
//   ([Required] string ở MsgNoticeQueueEntity), NoticeStu (int
//   non-nullable), b.CreateTime (DateTime IEntity). Title/Content
//   string? nullable; Id/NoticeId/SendFromName/RecipientName/
//   AppId/AppName/zt KHÔNG được select nên null/thiếu là hợp lệ
//   -> giữ optStr/looseStr cho các field đó.
// Trước đây field [Required]/non-nullable qua optStr/optNum/
// looseStr: thiếu/null/trắng/sai kiểu (bool/object/mảng/Infinity/
// NaN/chuỗi-số) bị nuốt thành null, số ở field string bị ép thành
// chuỗi giả, số lẻ ở field int lọt qua — BFF trả 200 dòng thiếu
// định danh/trạng thái giả. Nay reqStr/reqInt fail-closed ở schema
// (ApiClient ném -> route /api/thong-bao trả 502 tường minh);
// rỗng thật vẫn là FAIL 40004 -> [] ở getNoticeGroups/Inbox,
// không qua schema dòng. CreateTime format đóng ở dot-2514
// (reqDateTime dưới đây, residual ghi ở vòng này).
// dot-2716: reqStr cu chi kiểm trim().length>0 + ky tu an
// nen định danh chua khoảng trang (" ZKNotice01 ",
// "000 000") qua BFF — client center dot-2703 chan strict
// GroupTag/SendFrom nen ca NoticeCenter loi vi 1 dong lẻ ra
// BFF 502 tường minh, con Id/OrganizeId/Recipient/zt trang
// không ai chan. Nay reqIdentityStr strict nhu client
// (tran 256), reqDisplayStr tran 2000 cho GroupName (tên
// hiển thi giữ khoảng trang trong, dot-2686 van chan ky tu
// an/bidi/điều khiển).
const reqIdentityStr = z
  .string()
  .refine(isStrictIdentity, 'định danh bắt buộc phải strict nguyên văn');
// dot-2729: Recipient o MsgNoticeQueue la DANH SACH ma nhan
// csv (fixture dot-2582 '000001,000002') nen phẩy ASCII la
// dấu tách that, không chan nhu ma don; từng segment phải
// strict (segment rỗng/fullwidth/hong/'&nbsp;' fail-closed),
// tổng van tran 256 nhu reqIdentityStr trước đây.
// dot-2791: entity ghi Recipient danh sach ma, dài hon 1000
// moi tách nhiều lan gửi — tran tổng 256 cu làm dong that
// nhiều người nhan 502 ca hop tin. Tran 4096 van chan flood.
const NOTICE_MAX_RECIPIENT_LENGTH = 4096;
const reqRecipientStr = z.string().refine(
  (v) =>
    v.length > 0 &&
    v.length <= NOTICE_MAX_RECIPIENT_LENGTH &&
    v.split(',').every((part) => isStrictIdentity(part)),
  'danh sách người nhận phải strict nguyên văn từng mã',
);
const reqDisplayStr = (maxLength: number) =>
  z
    .string()
    .refine(
      (v) =>
        v.trim().length > 0 &&
        v.length <= maxLength &&
        // dot-2826: dong bo optDisplayStr/client center —
        // trước đây hasInvisibleNoticeChars chan ca ZWJ/ZWNJ/
        // variation selector/soft-hyphen trong text that nen
        // 1 GroupName emoji ghep/script làm 502 ca hop tin,
        // trong khi Title/Content tùy chọn va đường gửi
        // (dot-2681/2703) chap nhan. Chi chan điều khiển/bidi
        // gia mạo, lone surrogate va chuỗi chi gom ky tu an.
        !DANGEROUS_DISPLAY_CHARS.test(v) &&
        !hasLoneSurrogate(v) &&
        v.replace(INVISIBLE_ONLY_CHARS, '').trim().length > 0,
      'chuỗi bắt buộc không được trắng/ẩn/vượt trần',
    );
const reqInt = z.number().int().min(-2147483648).max(2147483647);
// dot-2514 (review72 A081): CreateTime là DateTime [Required]
// (IEntity/group + SQL b.CreateTime ở hộp tin); probe thật
// vendor serialize "yyyy-MM-dd HH:mm:ss.fff". Trước đây chỉ
// kiểm không trắng nên "hôm qua"/2023-02-30/25:00 hiện như
// thời gian thật ở cột Thời gian. Nay nhận đúng họ format
// DateTime JSON (dấu cách hoặc T, fractional tùy chọn, offset
// tùy chọn) và ngày-giờ phải tồn tại thật; lệch -> 502 tường
// minh ở BFF thay vì thời gian giả.
const reqDateTime = z.string().refine((v) => {
  // dot-2716: bo trim lang — CreateTime bao quanh khoảng
  // trang la lệch spec DateTime JSON, fail-closed.
  const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})(\.\d{1,7})?(Z|[+-](\d{2}):?(\d{2}))?$/.exec(
    v,
  );
  if (!m) return false;
  const [, y, mo, d, h, mi, s] = m.map(Number);
  if (h > 23 || mi > 59 || s > 59) return false;
  // dot-2686: offset phải la mui giờ that (tối da +-14:00 nhu
  // DateTimeOffset .NET) — +99:99 từng qua thanh thời gian gia.
  if (m[8] && m[8] !== 'Z') {
    const offH = Number(m[9]);
    const offM = Number(m[10]);
    if (offM > 59 || offH > 14 || (offH === 14 && offM > 0)) return false;
  }
  // dot-2686: Date.UTC map nam 0-99 thanh 1900-1999 nen
  // 0001-01-01 (DateTime min .NET) bi loại oan; nam 0000
  // không tồn tai trong DateTime .NET.
  if (y < 1) return false;
  const date = new Date(Date.UTC(2000, mo - 1, d));
  date.setUTCFullYear(y);
  return date.getUTCFullYear() === y && date.getUTCMonth() === mo - 1 && date.getUTCDate() === d;
}, 'CreateTime phải là ngày giờ hợp lệ');
// dot-2075: zt/yjbz vô hướng giữ nguyên (chuỗi/số hữu hạn/bool .NET
// thật — fixture yjbz bool, zt '1'/1/bool), nhưng Infinity/NaN từng
// hiện thô và object/mảng ném vỡ cả danh sách; sai kiểu thành null.
// dot-2716: zt chuỗi phải identity-strict — trước đây chuỗi
// bất ky (trang/ky tu an/không tran) thanh trang thai gia
// trong dong server; lệch -> null, so huu hạn/bool giữ
// nguyên theo fixture .NET dot-2075.
const looseStr = z
  .unknown()
  .optional()
  .transform(
    (v): string | number | boolean | null | undefined =>
      v === undefined ||
      v === null ||
      typeof v === 'boolean' ||
      (typeof v === 'number' && Number.isFinite(v)) ||
      (typeof v === 'string' && isStrictIdentity(v))
        ? (v as string | number | boolean | null | undefined)
        : null,
  );

// dot-2787 (review142, X-22/X-23): mien enum BaseEnum goc —
// GroupYwlxEnum 0/1/2, MsgNoticeRangeEnum 0/1/2/10/20/21/30/31,
// NoticeStuEnum 0/1/2/9. reqInt trước đây nhan 999/-5 thanh
// nhom/hop tin binh thường gia (nhu zt='2' trước dot-2777).
const reqEnumInt = (values: readonly number[]) =>
  reqInt.refine((v) => values.includes(v), 'giá trị enum ngoài miền gốc');
// dot-2787 (X-23 audit): MsgNoticeGroupVO/MsgNoticeQueue-
// QueryRspoVO kế thừa IEntity (CreatorCode StringLength(50),
// LastModifierCode StringLength(50) nullable, LastModifyTime
// DateTime? nullable) nhưng schema cu strip lang ca ba —
// audit object/so/vượt 50/ky tu an, LastModifyTime rác đều
// qua BFF 200. Vắng/null giữ hop lệ (NoticeQuery SQL không
// select audit; seed legacy CreatorCode co the null, bắt
// buộc se 502 oan ca trang), audit CO MẶT thi dung spec
// fail-closed; trang ASCII <=50 la legacy rỗng. Audit van
// không ra client (projection dot-2582 chi field hiển thi).
// Kiểm xong cắt bo (transform undefined) giữ khoa dot-2582:
// audit không o lai dong server/client, chi chan rác o biên.
const optAuditCode = z
  .union([
    z.null(),
    z
      .string()
      .refine(
        (v) =>
          v.length <= 50 &&
          (isAsciiBlank(v) || isStrictIdentity(v)),
        'mã audit phải strict nguyên văn tối đa 50 ký tự',
      ),
  ])
  .optional()
  .transform((): undefined => undefined);
const optAuditTime = z
  .union([z.null(), reqDateTime])
  .optional()
  .transform((): undefined => undefined);
// dot-2791 (X-22/X-23): field VO/SQL select nhưng không hiển
// thi (DefaultContent template {0}, ContentData/OpenPathPara
// chua tham so bệnh an zyh=..., ExecCron) trước đây strip lang
// không kiểm: object/so/chuỗi không tran/ky tu an đều qua BFF.
// Vắng/null hop lệ (SQL/VO nullable), co mặt thi dung spec
// optDisplay/optIdentity rồi cắt bo nhu audit dot-2787 —
// không o lai dong server/client (khoa dot-2582).
// Không dung optDisplayStr/optIdentityStr o đây: hai ham do
// biến gia tri lệch spec thanh null (field hiển thi tùy chọn),
// con field an co mặt rác phải fail-closed nhu audit.
const optStrippedDisplay = (maxLength: number) =>
  z
    .union([
      z.null(),
      z.string().refine(
        (v) =>
          v.length <= maxLength &&
          !DANGEROUS_DISPLAY_CHARS.test(v) &&
          !hasLoneSurrogate(v) &&
          (isAsciiBlank(v) ||
            v.replace(INVISIBLE_ONLY_CHARS, '').trim().length > 0),
        'chuỗi ẩn phải đúng spec hiển thị',
      ),
    ])
    .optional()
    .transform((): undefined => undefined);
const optStrippedEnum = (values: readonly number[]) =>
  reqEnumInt(values)
    .optional()
    .transform((): undefined => undefined);
// dot-2798 (review144): NoticeGroupId giữ lai o dong server
// (không project ra client) de lọc nhom hiệu lực theo Id —
// SQL join b.Id=a.NoticeGroupId. Co mặt rác van fail-closed
// nhu ban stripped dot-2791; vắng/null/trang ASCII
// la legacy không co Id, lọc fallback GroupTag.
const optKeptIdentity = z
  .union([
    z.null(),
    z
      .string()
      .refine(
        (v) =>
          (isAsciiBlank(v) && v.length <= NOTICE_MAX_ID_LENGTH) ||
          isStrictIdentity(v),
        'định danh nhóm phải strict nguyên văn',
      ),
  ])
  .optional();

export const NoticeGroupSchema = z
  .object({
    Id: reqIdentityStr,
    GroupTag: reqIdentityStr,
    GroupName: reqDisplayStr(NOTICE_MAX_NAME_LENGTH),
    GroupDesc: optDisplayStr(NOTICE_MAX_CONTENT_LENGTH),
    GroupYwlx: reqEnumInt([0, 1, 2]),
    NoticeRange: reqEnumInt([0, 1, 2, 10, 20, 21, 30, 31]),
    DefaultTitle: optDisplayStr(NOTICE_MAX_NAME_LENGTH),
    // dot-2791: template/đường dan mặc định không hiển thi.
    DefaultContent: optStrippedDisplay(NOTICE_MAX_CONTENT_LENGTH),
    DefaultContentData: optStrippedDisplay(NOTICE_MAX_CONTENT_LENGTH),
    DefaultOpenPath: optStrippedDisplay(NOTICE_MAX_NAME_LENGTH),
    DefaultOpenPathPara: optStrippedDisplay(NOTICE_MAX_NAME_LENGTH),
    AppId: optIdentityStr,
    OrganizeId: reqIdentityStr,
    CreateTime: reqDateTime,
    CreatorCode: optAuditCode,
    LastModifyTime: optAuditTime,
    LastModifierCode: optAuditCode,
    zt: reqIdentityStr,
  })
  // dot-2582: strip (mặc định zod) thay passthrough — field
  // ngoài spec (DefaultContentData/OpenPathPara/ContentData/
  // audit CreatorCode...) không được ra khỏi BFF.
  .strip();
export type NoticeGroup = z.infer<typeof NoticeGroupSchema>;

export const NoticeItemSchema = z
  .object({
    Id: optIdentityStr,
    NoticeId: optIdentityStr,
    GroupTag: reqIdentityStr,
    GroupName: reqDisplayStr(NOTICE_MAX_NAME_LENGTH),
    Title: optDisplayStr(NOTICE_MAX_NAME_LENGTH),
    Content: optDisplayStr(NOTICE_MAX_CONTENT_LENGTH),
    SendFrom: reqIdentityStr,
    SendFromName: optDisplayStr(NOTICE_MAX_NAME_LENGTH),
    // dot-2798: MsgNoticeQueueEntity ghi RecipientType=
    // usergroup (2) thi Recipient rỗng — bắt strict không
    // rỗng làm 1 dong nhom người dung that 502 ca hop tin
    // du normalize se an dong do. Rỗng/null chuẩn hoa ''
    // rồi superRefine dưới đây chi cho qua khi type=2;
    // type user/vắng mặt ma rỗng van fail-closed.
    Recipient: z
      .union([reqRecipientStr, z.null(), z.literal('')])
      .transform((v): string => v ?? ''),
    RecipientName: optDisplayStr(NOTICE_MAX_NAME_LENGTH),
    NoticeStu: reqEnumInt([0, 1, 2, 9]),
    // dot-2791: SQL NoticeQuery select thêm GroupDesc/
    // ContentData/OpenPath/OpenPathPara/NoticeGroupId/
    // GroupYwlx/NoticeRange/QueueExecType/ExecCron/
    // RecipientType — kiểm spec fail-closed; chi
    // NoticeRange/RecipientType/NoticeGroupId (dot-2798) o
    // lai dong server de lọc pham vi/nhom, con lai cắt.
    // Vắng mặt hop lệ (fixture/vendor cu không select).
    GroupDesc: optStrippedDisplay(NOTICE_MAX_CONTENT_LENGTH),
    ContentData: optStrippedDisplay(NOTICE_MAX_CONTENT_LENGTH),
    OpenPath: optStrippedDisplay(NOTICE_MAX_NAME_LENGTH),
    OpenPathPara: optStrippedDisplay(NOTICE_MAX_NAME_LENGTH),
    NoticeGroupId: optKeptIdentity,
    GroupYwlx: optStrippedEnum([0, 1, 2]),
    NoticeRange: reqEnumInt([0, 1, 2, 10, 20, 21, 30, 31]).optional(),
    RecipientType: reqEnumInt([1, 2]).optional(),
    QueueExecType: optStrippedEnum([1, 2, 3]),
    ExecCron: optStrippedDisplay(NOTICE_MAX_NAME_LENGTH),
    AppId: optIdentityStr,
    AppName: optDisplayStr(NOTICE_MAX_NAME_LENGTH),
    CreateTime: reqDateTime,
    // dot-2787: audit IEntity nhu nhom — SQL không select
    // nen vắng/null hop lệ, co mặt rác thi fail-closed.
    CreatorCode: optAuditCode,
    LastModifyTime: optAuditTime,
    LastModifierCode: optAuditCode,
    zt: looseStr,
  })
  // dot-2582: strip (mặc định zod) thay passthrough — field
  // ngoài spec (DefaultContentData/OpenPathPara/ContentData/
  // audit CreatorCode...) không được ra khỏi BFF.
  .strip()
  // dot-2798: Recipient rỗng chi hop lệ o dong nhom người
  // dung (RecipientType=2, entity ghi trường rỗng); dong
  // user/vắng type ma rỗng la du liệu hong fail-closed.
  .superRefine((row, ctx) => {
    if (row.Recipient === '' && row.RecipientType !== 2) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['Recipient'],
        message: 'người nhận rỗng chỉ hợp lệ với nhóm người dùng',
      });
    }
  });
export type NoticeItem = z.infer<typeof NoticeItemSchema>;

/**
 * dot-2458 (review54 Home A081): chuẩn hoa người nhan thông bao đẩy
 * theo NoticeModel goc — backend NoticeController.SendNoticeToUser
 * tách req.user bằng Split(',') rồi FindUser(orgid, u) khớp nguyên
 * van từng segment, không tìm thay ai van tra SUCCESS. Trước đây
 * BFF chi trim ca chuỗi: " , ,", "000000,,0376" (segment rỗng) va
 * "000000, 0376" (segment dính khoảng trang) đều qua, backend gửi
 * cho 0 người ma UI bao "da gửi" gia. Nay: phải la chuỗi, moi
 * segment trim xong không rỗng, bo trung giữ thu tu, noi lai bằng
 * dấu phẩy; sai -> null de route tra 400, không gọi upstream.
 */
export function parseNoticeRecipients(user: unknown): string | null {
  if (typeof user !== 'string') return null;
  // dot-2755: dong bo parseNoticeSendBody — chuẩn hoa NFC
  // segment trước validate/dedupe (khoa hub ordinal).
  const parts = user.split(',').map((part) => part.trim().normalize('NFC'));
  // dot-2596 (review99 A115): đồng bộ parseNoticeSendBody —
  // segment chứa khoảng trắng/điều khiển bên trong không bao
  // giờ khớp FindUser nguyên văn của gốc.
  // dot-2599 (review100 A115): đồng bộ cap đường chính
  // parseNoticeSendBody (500 segment thô/mã sau dedupe, mỗi mã
  // 128 ký tự) — bản này trước đây không trần nào.
  if (
    parts.length === 0 ||
    parts.length > 500 ||
    parts.some(
      (part) =>
        part === '' ||
        part.length > 128 ||
        // eslint-disable-next-line no-control-regex
        /[\s\u0000-\u001f\u007f]/.test(part) ||
        // dot-2681: dong bo parseNoticeSendBody — ma chua ky
        // tu an không dedupe thanh ma that được.
        hasInvisibleNoticeChars(part) ||
        // dot-2729: segment fullwidth/FFFD/noncharacter/
        // '&nbsp;' cung không khớp FindUser nguyên van.
        hasBadNoticeIdentityChars(part) ||
        // dot-2755: ":" phân cach khoa hub orgId:usercode
        // (dot-2743/notice-send) — segment chua ":" trung
        // khoa cap danh tính khác.
        part.includes(':'),
    )
  ) {
    return null;
  }
  return [...new Set(parts)].join(',');
}

/** Code vendor "không có dữ liệu" — MsgQueueController trả FAIL khi Count==0. */
export const NO_DATA_CODE = 40004;

export function isNoDataError(e: unknown): boolean {
  return e instanceof ApiError && e.code === NO_DATA_CODE;
}

// dot-2194 (verify187, thay lọc lặng): spec .NET chứng minh dòng
// thiếu định danh nhóm bất khả thi hợp lệ — MsgNoticeGroupEntity +
// MsgNoticeGroupVO đều [Required] string non-nullable GroupTag và
// GroupName; NoticeGroupQuery trả entity qua GetByWhereWithAttr rồi
// Adapt sang VO, controller Count==0 → FAIL 40004 (đã map [] ở
// getNoticeGroups). NoticeQuery SQL inner-join Msg_NoticeGroup b và
// select b.GroupTag/b.GroupName, trong khi Id/NoticeId KHÔNG được
// select (luôn null) và Title là string? nullable ở
// MsgNoticeQueueEntity — lọc cũ theo Id/NoticeId/Title vừa lọc lặng
// dòng hỏng, vừa bỏ oan dòng thật Title null. Nay dòng thiếu
// GroupTag/GroupName (trắng/null/thiếu) là upstream hỏng → ném lỗi
// tường minh cho BFF trả 502 thay danh sách thiếu dòng giả; rỗng
// thật [] (40004) và Title null hợp lệ giữ nguyên.
function requireNoticeGroupIdentity(
  row: { GroupTag?: string | null; GroupName?: string | null } | null | undefined,
  kind: string,
): void {
  if (!row?.GroupTag?.trim() || !row?.GroupName?.trim()) {
    throw new Error(`Dữ liệu ${kind} không hợp lệ: thiếu GroupTag/GroupName`);
  }
}

// dot-2196 (verify189, siết residual dot-2194): MsgQueueController
// GetNoticeGroup/NoticeQuery chỉ trả SUCCESS khi data.Count > 0 với
// Data = List đó (NoticeGroupQuery Adapt<List<VO>>, NoticeQuery
// GetListBySqlQuery — đều List non-null); Count==0 → FAIL 40004 và
// getNoticeGroups/getNoticeInbox map thẳng [] ở catch, KHÔNG qua
// normalize. Nên payload SUCCESS mà null/undefined/không-phải-mảng/
// mảng rỗng là upstream lệch spec — trước đây typedRows().nullable()
// + normalize null→[] nuốt thành "rỗng trung thực" giả. Nay throw
// tường minh cho BFF trả 502; rỗng thật duy nhất là đường 40004.
function requireNoticeRows<T>(rows: T[] | null | undefined, kind: string): T[] {
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new Error(`Dữ liệu ${kind} không hợp lệ: SUCCESS phải có ít nhất 1 dòng`);
  }
  return rows;
}

// dot-2611 (review104 A081): trần dòng hiển thị — MsgQueue
// không phân trang, trước đây upstream trả bao nhiêu BFF/client
// render bấy nhiêu. Nhóm là cấu hình (thật: 3 nhóm) nên vượt
// 500 là lệch spec -> 502 tường minh. Hộp tin lớn dần theo thời
// gian thật nên không 502 vĩnh viễn: BFF cắt hiển thị 500 dòng
// đầu + cờ inboxTruncated công bố ở UI (route thong-bao).
export const NOTICE_GROUP_MAX_ROWS = 500;
export const NOTICE_INBOX_DISPLAY_LIMIT = 500;

/**
 * Nhóm thông báo: mọi dòng phải có GroupTag+GroupName theo spec, giữ nguyên văn.
 * dot-2777 (review141 A081): chi nhom zt='1' moi con hiệu lực
 * (IEntity.NewEntity zt='1', ModifiedEntity(isDel) zt='0',
 * StringLength(1); NoticeQuery SQL lọc a.ZT='1', AddNotice tu
 * chối group zt != '1'). GetNoticeGroup vendor chi lắp where
 * tu field Data khác null (AssembledWhereEqual) nen Data={}
 * cu tra ca nhom da xóa mem hiện nhu dang cấu hình. Nay
 * getNoticeGroups xin zt='1' o nguon; normalize phong thu
 * lop hai: bo zt='0' nếu vendor cu không lọc, zt ngoài
 * '0'/'1' la du liệu hong -> throw tường minh (BFF 502).
 * Toàn bo nhom da xóa -> [] trung thực nhu đường 40004.
 */
export function normalizeNoticeGroups(
  rows: NoticeGroup[] | null | undefined,
  organizeId?: string,
): NoticeGroup[] {
  const list = requireNoticeRows(rows, 'nhóm thông báo');
  if (list.length > NOTICE_GROUP_MAX_ROWS) {
    throw new Error(`Dữ liệu nhóm thông báo không hợp lệ: vượt ${NOTICE_GROUP_MAX_ROWS} dòng`);
  }
  for (const r of list) requireNoticeGroupIdentity(r, 'nhóm thông báo');
  // dot-2791: vendor where OrganizeId+zt nhưng BFF không kiểm
  // dong tra về — nhom co so khác (vendor cu/loi) hiện nhu
  // cấu hình cua co so session. Lệch co so -> 502 tường minh,
  // không lọc lang (lọc lang che loi scope upstream). Trung
  // khoa chính Id cung la du liệu hong (PK Msg_NoticeGroup).
  const seenIds = new Set<string>();
  for (const r of list) {
    if (organizeId !== undefined && r.OrganizeId !== organizeId) {
      throw new Error('Dữ liệu nhóm thông báo không hợp lệ: OrganizeId khác tổ chức phiên');
    }
    if (seenIds.has(r.Id)) {
      throw new Error('Dữ liệu nhóm thông báo không hợp lệ: trùng Id nhóm');
    }
    seenIds.add(r.Id);
  }
  for (const r of list) {
    if (r.zt !== '0' && r.zt !== '1') {
      throw new Error('Dữ liệu nhóm thông báo không hợp lệ: zt phải là 0 hoặc 1');
    }
  }
  // dot-2798: AddNoticeGroup chan trung GroupTag zt='1'
  // cung co so — trung tag hiệu lực la du liệu hong, lọc
  // hop tin/client theo tag se mơ hồ giữa hai nhom. Tag
  // trung với nhom da xóa mem (zt='0') la tai dung hop lệ.
  const seenActiveTags = new Set<string>();
  for (const r of list) {
    if (r.zt !== '1') continue;
    if (seenActiveTags.has(r.GroupTag)) {
      throw new Error('Dữ liệu nhóm thông báo không hợp lệ: trùng GroupTag đang hiệu lực');
    }
    seenActiveTags.add(r.GroupTag);
  }
  return list.filter((r) => r.zt === '1');
}

/** Hộp tin: định danh theo nhóm join (GroupTag+GroupName), Title null vẫn là dòng thật. */
export function normalizeNoticeItems(
  rows: NoticeItem[] | null | undefined,
  userCode?: string,
): NoticeItem[] {
  const list = requireNoticeRows(rows, 'hộp tin thông báo');
  for (const r of list) requireNoticeGroupIdentity(r, 'hộp tin thông báo');
  // dot-2826 (A081): SQL NoticeQuery lọc a.ZT='1' nhưng không
  // select a.zt — vắng/null zt la dong song hop lệ; vendor cu/
  // loi tra zt da xóa mem ('0'/0/false) từng hiện nhu tin song
  // (nhom zt='0' da lọc dot-2777, dong hop tin con sót). An
  // dong da xóa, zt ngoài mien 0/1 la du liệu hong throw nhu
  // nhom, không hiện gia. Ap dung ca đường không scope.
  const active = list.filter((r) => {
    if (r.zt === undefined || r.zt === null || r.zt === '1' || r.zt === 1 || r.zt === true) {
      return true;
    }
    if (r.zt === '0' || r.zt === 0 || r.zt === false) return false;
    throw new Error('Dữ liệu hộp tin thông báo không hợp lệ: zt phải là 0 hoặc 1');
  });
  if (userCode === undefined) return [...active];
  // dot-2791 (A081/A114, least-privilege decisions-vn-group34):
  // SQL NoticeQuery không lọc Recipient/NoticeStu — chi lọc
  // org/AppId/cua so ngay. Mở cua so ngay (getNoticeInbox)
  // ma tra nguyên danh sach thi moi user doc thông bao cua
  // người khác (Content mẫu MRQC chua thông tin bệnh an) +
  // tin chua gửi. Lọc o BFF: chi NoticeStu da gửi/da doc
  // (1/2), RecipientType user (2 = nhom người dung, session
  // không co ma nhom de chung minh thanh viên -> an, residual
  // ghi report), va dung ma người nhan segment csv nguyên van
  // NFC hoặc NoticeRange toàn viện (1).
  // Pham vi khoa/khu/nhom (10/20/21/30/31) không suy doan
  // thanh viên tu session -> chi qua khi dung ma người nhan.
  // dot-2804 (review145): bo bypass NoticeRange=0 dot-2791 —
  // MsgNoticeRangeEnum.None=0 la pham vi nhom mặc định/không
  // gioi hạn (AddNotice copy tu nhom), không phải phat cho
  // moi người; Recipient [Required] ghi ro ma nhan nen tin
  // range0 cua người khác từng lộ sang hop tin moi user.
  // Chi Org=1 ("Toan vien") moi bypass Recipient.
  const user = userCode.normalize('NFC');
  if (!isStrictIdentity(user) || user.includes(':')) {
    throw new Error('Mã người dùng phiên không hợp lệ cho hộp tin thông báo');
  }
  const scoped = active.filter(
    (r) =>
      (r.NoticeStu === 1 || r.NoticeStu === 2) &&
      r.RecipientType !== 2 &&
      (r.NoticeRange === 1 ||
        r.Recipient.split(',').some((part) => part.normalize('NFC') === user)),
  );
  // dot-2804: dedupe dong trung Id/NoticeId khi co định danh
  // strict — AddNotice tách nhiều ban copy cung NoticeId khi
  // Recipient dài (entity ghi "duy nhat trong lan nay, de gui
  // nhiều lan"), join/upstream trung dong cung vay: hiện/dem
  // trung inboxCount la gia. Vắng/trang Id (SQL hiện không
  // select Id/NoticeId) không dedupe theo noi dung — hai tin
  // giong nhau that van la hai tin.
  const seenIds = new Set<string>();
  const seenNoticeIds = new Set<string>();
  return scoped.filter((r) => {
    const id = typeof r.Id === 'string' && isStrictIdentity(r.Id) ? r.Id : null;
    const noticeId =
      typeof r.NoticeId === 'string' && isStrictIdentity(r.NoticeId) ? r.NoticeId : null;
    if ((id && seenIds.has(id)) || (noticeId && seenNoticeIds.has(noticeId))) {
      return false;
    }
    if (id) seenIds.add(id);
    if (noticeId) seenNoticeIds.add(noticeId);
    return true;
  });
}

/**
 * dot-2791: SQL NoticeQuery join nhom nhưng không select/lọc
 * b.zt — tin cua nhom da xóa mem (zt='0', dot-2777) van hiện
 * trong hop tin du nhom không con hiệu lực/AddNotice tu chối.
 * Doi chiếu GroupTag với nhom zt='1' da lọc o BFF; nhom không
 * con hiệu lực thi tin an (không phải loi upstream -> không
 * 502 ca trang). Route ap dung trước summarize/projection.
 * dot-2798: doi chiếu NoticeGroupId khi co (tag tai dung).
 */
export function filterNoticeInboxToActiveGroups(
  inbox: NoticeItem[],
  groups: NoticeGroup[],
): NoticeItem[] {
  const activeTags = new Set(groups.map((g) => g.GroupTag));
  const tagById = new Map(groups.map((g) => [g.Id, g.GroupTag]));
  return inbox.filter((r) => {
    // dot-2798: co NoticeGroupId thi doi chiếu Id nhom hiệu
    // lực + tag cua chính nhom do (SQL join b.Id=
    // a.NoticeGroupId, select b.GroupTag) — tag bi tai dung
    // sau khi nhom cu xóa mem không kéo tin cu hiện lai.
    // dot-2804: chi VẮNG mặt (undefined, vendor cu không
    // select) moi fallback GroupTag; co mặt nhưng null/trang
    // la dong không join được b.Id nào (NoticeGroupId
    // [Required] o entity) — fallback tag kéo tin nhom da
    // xóa/tai dung tag hiện lai, nen an fail-closed.
    if (r.NoticeGroupId === undefined) {
      return activeTags.has(r.GroupTag);
    }
    const groupId = typeof r.NoticeGroupId === 'string' ? r.NoticeGroupId : '';
    return tagById.get(groupId) === r.GroupTag;
  });
}

export interface NoticeSummary {
  groupCount: number;
  inboxCount: number;
  /** AppId phân biệt của các nhóm, nguyên văn API, thứ tự xuất hiện. */
  groupAppIds: string[];
}

// dot-2221: chỉ đọc AppId + độ dài mảng — Pick thay vì cả row
// (field bắt buộc của schema không liên quan tới tóm tắt này).
export function summarizeNotice(
  groups: Array<Pick<NoticeGroup, 'AppId'>>,
  inbox: Array<Pick<NoticeItem, 'AppId'>>,
): NoticeSummary {
  const appIds: string[] = [];
  for (const g of groups) {
    // dot-2716: chi AppId strict nguyên van, dedupe exact —
    // trước đây trim+dedupe lang gộp ' MRQC'/'MRQC' trong khi
    // dong groups render AppId nguyên van.
    const app = g.AppId;
    if (app && isStrictIdentity(app) && !appIds.includes(app)) {
      appIds.push(app);
    }
  }
  return { groupCount: groups.length, inboxCount: inbox.length, groupAppIds: appIds };
}


/**
 * dot-2582 (review95 A081): projection display-only cho browser.
 * Schema van validate đầy du field [Required] o server, nhưng
 * response BFF trước đây tra nguyên dong: OrganizeId/Id/zt/
 * GroupYwlx/NoticeRange (nhom) va Recipient/RecipientName/
 * NoticeStu/AppId/AppName/NoticeId (hop tin) đều ra client du
 * UI chi hiện GroupTag/GroupName/GroupDesc/DefaultTitle/AppId
 * va Title/Content/GroupName/SendFrom(Name)/CreateTime. Nay chi
 * field hiển thi moi qua biên BFF; summarizeNotice van tính trên
 * dong đầy du o server trước khi project.
 */
export interface NoticeGroupForClient {
  GroupTag: string;
  GroupName: string;
  GroupDesc?: string | null;
  DefaultTitle?: string | null;
  AppId?: string | null;
}

export interface NoticeItemForClient {
  GroupTag: string;
  GroupName: string;
  Title?: string | null;
  Content?: string | null;
  SendFrom: string;
  SendFromName?: string | null;
  CreateTime: string;
}

export function projectNoticeGroupsForClient(
  groups: NoticeGroup[],
): NoticeGroupForClient[] {
  return groups.map((g) => ({
    GroupTag: g.GroupTag,
    GroupName: g.GroupName,
    GroupDesc: g.GroupDesc,
    DefaultTitle: g.DefaultTitle,
    AppId: g.AppId,
  }));
}

export function projectNoticeItemsForClient(
  inbox: NoticeItem[],
): NoticeItemForClient[] {
  // dot-2611: projection hiển thị tự trần 500 dòng đầu (route
  // công bố inboxTruncated + inboxCount tổng thật).
  return inbox.slice(0, NOTICE_INBOX_DISPLAY_LIMIT).map((n) => ({
    GroupTag: n.GroupTag,
    GroupName: n.GroupName,
    Title: n.Title,
    Content: n.Content,
    SendFrom: n.SendFrom,
    SendFromName: n.SendFromName,
    CreateTime: n.CreateTime,
  }));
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
  data: Record<string, unknown> = {},
): Promise<T> {
  const token = await getAppToken();
  return manageClient().post(`/api/MsgQueue/${action}`, manageEnvelope(data, organizeId), schema, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

/**
 * Nhóm thông báo thật đang hiệu lực; vendor trả 40004 khi 0 nhóm
 * → danh sách rỗng trung thực. dot-2777: Data={zt:'1'} de
 * AssembledWhereEqual vendor lọc nhom da xóa mem ngay o nguon
 * (MsgNoticeGroupBasicVO.zt), không chi lọc phong thu o BFF.
 */
export async function getNoticeGroups(organizeId: string): Promise<NoticeGroup[]> {
  try {
    const rows = await postMsgQueue('GetNoticeGroup', typedRows(NoticeGroupSchema), organizeId, {
      zt: '1',
    });
    return normalizeNoticeGroups(rows, organizeId);
  } catch (e) {
    if (isNoDataError(e)) return [];
    throw e;
  }
}

/**
 * dot-2791: cua so ngay NoticeQuery. SQL vendor lọc
 * a.CreateTime>=@ksrq AND <=@jsrq (MsgQueueDmnService), caller
 * goc MRQC gửi ksrq/jsrq tu form; BFF cu gửi Data={} nen hai
 * tham so null -> so sanh với NULL không bao giờ dung -> hop
 * tin rỗng vinh viễn kể cả khi AppId khớp (residual A081 ghi
 * nham chi do AppId MRQC/His.NextJS). Nay gửi cua so rỗng
 * 2000 -> ngay mai (lệch dong ho vendor/BFF) + Recipient ma
 * session (field MsgNoticeQueueQueryVO, vendor hiện bo qua
 * nhưng dung spec; lọc that o normalizeNoticeItems).
 */
export function noticeInboxQueryData(
  userCode: string,
  now: Date = new Date(),
): { ksrq: string; jsrq: string; Recipient: string } {
  const fmt = (d: Date): string => {
    const pad = (n: number): string => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  };
  return {
    ksrq: '2000-01-01 00:00:00',
    jsrq: fmt(new Date(now.getTime() + 24 * 60 * 60 * 1000)),
    Recipient: userCode,
  };
}

/** Hộp tin thật của đúng người nhận; 40004 (rỗng) → [] trung thực. */
export async function getNoticeInbox(
  organizeId: string,
  userCode: string,
): Promise<NoticeItem[]> {
  try {
    const rows = await postMsgQueue(
      'NoticeQuery',
      typedRows(NoticeItemSchema),
      organizeId,
      noticeInboxQueryData(userCode),
    );
    return normalizeNoticeItems(rows, userCode);
  } catch (e) {
    if (isNoDataError(e)) return [];
    throw e;
  }
}
