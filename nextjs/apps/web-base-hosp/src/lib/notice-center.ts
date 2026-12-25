/**
 * Chot response BFF thong bao phia client — tach file thuan
 * (khong import ApiClient/env server nhu lib/notice.ts) de
 * NoticeCenter client dung duoc.
 */
/**
 * dot-2473 (review59 A081): chot response BFF /api/thong-bao phia
 * client fail-closed. Spec route: {ok:true, groups:NoticeGroup[],
 * inbox:NoticeItem[], groupCount, inboxCount, groupAppIds} voi
 * count = do dai mang (summarizeNotice) va field hien thi la
 * string|null (schema dot-2221: GroupTag/GroupName bat buoc khong
 * trang o ca hai mang). Truoc day NoticeCenter cast tran: groups/
 * inbox khong phai mang vo render, count lech hien so gia o dong
 * nguon, field object/so qua cellText thanh text gia. Nay lech
 * spec -> null de hien loi + Thu lai; rong that [] (40004 o BFF)
 * giu nguyen.
 */
export interface NoticeCenterState {
  groups: Array<{ GroupTag: string; GroupName: string; GroupDesc?: string | null; DefaultTitle?: string | null; AppId?: string | null }>;
  // dot-2514: GroupTag/SendFrom/CreateTime la reqStr o schema BFF
  // (dot-2221) nen kieu client khong con nullable cho 3 field nay.
  inbox: Array<{ GroupTag: string; GroupName: string; Title?: string | null; Content?: string | null; SendFromName?: string | null; SendFrom: string; CreateTime: string }>;
  groupAppIds: string[];
  // dot-2611: tổng hộp tin thật + cờ cắt hiển thị 500 dòng
  // (BFF route thong-bao) — UI công bố rõ, không cắt lặng.
  inboxCount: number;
  inboxTruncated: boolean;
}

// dot-2611: đồng bộ NOTICE_GROUP_MAX_ROWS/NOTICE_INBOX_DISPLAY_
// LIMIT ở lib/notice (không import để tránh kéo ApiClient/env
// server vào bundle client, như trần 500 ở notice-client).
const NOTICE_CENTER_MAX_ROWS = 500;

// dot-2686: field hien thi phia client phai doi chieu spec
// BFF (schema dot-2221/2514 o lib/notice) — truoc day chi
// kiem kieu/khong trang nen CreateTime rac, text chua bidi/
// dieu khien gia mao, dinh danh chi ky tu an va chuoi dai
// khong tran (500 dong x MB render) deu qua. Tran rong rai:
// ma/ung dung 256, ten/tieu de 2000, mo ta/noi dung 20000.
const NOTICE_CENTER_MAX_ID_LENGTH = 256;
const NOTICE_CENTER_MAX_NAME_LENGTH = 2000;
const NOTICE_CENTER_MAX_CONTENT_LENGTH = 20000;
// Dieu khien C0/C1 + bidi/format gia mao + tag-char; noi dung
// dai duoc giu tab/xuong dong. ZWJ/ZWNJ/variation selector
// trong text that (emoji) khong bi chan o day.
const DANGEROUS_DISPLAY_CHARS =
  // eslint-disable-next-line no-control-regex
  /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u061c\u200e\u200f\u202a-\u202e\u2066-\u206f\ufff9-\ufffb\u{e0000}-\u{e007f}]/u;
const INVISIBLE_ONLY_CHARS =
  // eslint-disable-next-line no-misleading-character-class -- co y kiem combining/format an
  /[\u00ad\u034f\u061c\u115f\u1160\u17b4\u17b5\u180e\u200b-\u200f\u202a-\u202e\u2060-\u206f\u3164\ufe00-\ufe0f\ufeff\uffa0\ufff9-\ufffb\u{e0000}-\u{e007f}\u{e0100}-\u{e01ef}]/gu;

const optDisplayStr = (v: unknown, maxLength: number): boolean =>
  v === undefined ||
  v === null ||
  (typeof v === 'string' &&
    v.length <= maxLength &&
    !DANGEROUS_DISPLAY_CHARS.test(v));
const reqDisplayStr = (
  v: unknown,
  maxLength: number,
  strictIdentity = false,
): boolean =>
  typeof v === 'string' &&
  v.trim().length > 0 &&
  v.length <= maxLength &&
  !DANGEROUS_DISPLAY_CHARS.test(v) &&
  // Dinh danh/ten chi gom ky tu an (ZWSP...) la gia — phai
  // con phan hien thi that sau khi go ky tu an. Ma dinh danh
  // (GroupTag/SendFrom) chua bat ky ky tu an nao cung la gia
  // mao ("000\u200b000" trong nhu ma that).
  (strictIdentity
    ? v.replace(INVISIBLE_ONLY_CHARS, '') === v
    : v.replace(INVISIBLE_ONLY_CHARS, '').trim().length > 0);

// dot-2686: CreateTime client doi chieu reqDateTime server
// (dot-2514): format DateTime JSON, ngay-gio ton tai that,
// offset mui gio hop le (toi da +-14:00).
const isNoticeDateTime = (v: unknown): boolean => {
  if (typeof v !== 'string') return false;
  const m =
    /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})(\.\d{1,7})?(Z|[+-](\d{2}):?(\d{2}))?$/.exec(
      v.trim(),
    );
  if (!m) return false;
  const [, y, mo, d, h, mi, sec] = m.map(Number);
  if (y < 1 || h > 23 || mi > 59 || sec > 59) return false;
  if (m[8] && m[8] !== 'Z') {
    const offH = Number(m[9]);
    const offM = Number(m[10]);
    if (offM > 59 || offH > 14 || (offH === 14 && offM > 0)) return false;
  }
  const date = new Date(Date.UTC(2000, mo - 1, d));
  date.setUTCFullYear(y);
  return (
    date.getUTCFullYear() === y &&
    date.getUTCMonth() === mo - 1 &&
    date.getUTCDate() === d
  );
};

export function noticeCenterState(json: unknown): NoticeCenterState | null {
  if (!json || typeof json !== 'object' || Array.isArray(json)) return null;
  const obj = json as Record<string, unknown>;
  if (obj.ok !== true || !Array.isArray(obj.groups) || !Array.isArray(obj.inbox)) return null;
  if (obj.groupCount !== obj.groups.length) return null;
  if (obj.groups.length > NOTICE_CENTER_MAX_ROWS || obj.inbox.length > NOTICE_CENTER_MAX_ROWS) {
    return null;
  }
  // dot-2611: inboxCount là tổng thật >= số dòng hiển thị; cắt
  // hiển thị chỉ hợp lệ khi chạm trần 500 + cờ inboxTruncated
  // đúng true, ngược lại cờ true là lệch spec. Payload cũ
  // count == số dòng, không cờ, vẫn hợp lệ.
  const inboxCount = obj.inboxCount;
  if (
    typeof inboxCount !== 'number' ||
    !Number.isInteger(inboxCount) ||
    inboxCount < obj.inbox.length
  ) {
    return null;
  }
  const inboxTruncated = inboxCount > obj.inbox.length;
  if (
    inboxTruncated
      ? obj.inboxTruncated !== true || obj.inbox.length !== NOTICE_CENTER_MAX_ROWS
      : obj.inboxTruncated === true
  ) {
    return null;
  }
  if (!Array.isArray(obj.groupAppIds) || obj.groupAppIds.some((a) => typeof a !== 'string')) return null;
  for (const g of obj.groups) {
    if (!g || typeof g !== 'object' || Array.isArray(g)) return null;
    const row = g as Record<string, unknown>;
    if (
      !reqDisplayStr(row.GroupTag, NOTICE_CENTER_MAX_ID_LENGTH, true) ||
      !reqDisplayStr(row.GroupName, NOTICE_CENTER_MAX_NAME_LENGTH)
    ) {
      return null;
    }
    if (
      !optDisplayStr(row.GroupDesc, NOTICE_CENTER_MAX_CONTENT_LENGTH) ||
      !optDisplayStr(row.DefaultTitle, NOTICE_CENTER_MAX_NAME_LENGTH) ||
      !optDisplayStr(row.AppId, NOTICE_CENTER_MAX_ID_LENGTH)
    ) {
      return null;
    }
  }
  for (const n of obj.inbox) {
    if (!n || typeof n !== 'object' || Array.isArray(n)) return null;
    const row = n as Record<string, unknown>;
    // dot-2514: GroupTag/SendFrom/CreateTime bat buoc o BFF
    // (reqStr dot-2221) — thieu/trang tung qua thanh dong hop
    // tin khong nguoi gui/thoi gian gia.
    if (
      !reqDisplayStr(row.GroupTag, NOTICE_CENTER_MAX_ID_LENGTH, true) ||
      !reqDisplayStr(row.GroupName, NOTICE_CENTER_MAX_NAME_LENGTH) ||
      !reqDisplayStr(row.SendFrom, NOTICE_CENTER_MAX_ID_LENGTH, true) ||
      !isNoticeDateTime(row.CreateTime)
    ) {
      return null;
    }
    if (
      !optDisplayStr(row.Title, NOTICE_CENTER_MAX_NAME_LENGTH) ||
      !optDisplayStr(row.Content, NOTICE_CENTER_MAX_CONTENT_LENGTH) ||
      !optDisplayStr(row.SendFromName, NOTICE_CENTER_MAX_NAME_LENGTH)
    ) {
      return null;
    }
  }
  // dot-2514: groupAppIds phai dung summarizeNotice o BFF
  // (AppId trim, bo trang, dedupe giu thu tu xuat hien cua
  // groups) — lech tung hien ung dung gia o text hop tin rong.
  const expectedAppIds: string[] = [];
  for (const g of obj.groups as Array<Record<string, unknown>>) {
    const app = typeof g.AppId === 'string' ? g.AppId.trim() : '';
    if (app && !expectedAppIds.includes(app)) expectedAppIds.push(app);
  }
  if (
    obj.groupAppIds.length !== expectedAppIds.length ||
    obj.groupAppIds.some((a, i) => a !== expectedAppIds[i])
  ) {
    return null;
  }
  // dot-2582: project display-only o client (phong thu sau BFF
  // dot-2582 da project o server) — truoc day cast nguyen dong
  // nen field thua (Recipient/ContentData/audit...) vao state
  // du UI khong hien. Chi field hien thi moi giu lai.
  const str = (v: unknown): string | null | undefined =>
    typeof v === 'string' || v === null ? v : undefined;
  return {
    groups: (obj.groups as Array<Record<string, unknown>>).map((g) => ({
      GroupTag: g.GroupTag as string,
      GroupName: g.GroupName as string,
      GroupDesc: str(g.GroupDesc),
      DefaultTitle: str(g.DefaultTitle),
      AppId: str(g.AppId),
    })),
    inbox: (obj.inbox as Array<Record<string, unknown>>).map((n) => ({
      GroupTag: n.GroupTag as string,
      GroupName: n.GroupName as string,
      Title: str(n.Title),
      Content: str(n.Content),
      SendFromName: str(n.SendFromName),
      SendFrom: n.SendFrom as string,
      CreateTime: n.CreateTime as string,
    })),
    groupAppIds: obj.groupAppIds as string[],
    inboxCount,
    inboxTruncated,
  };
}
