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
  // dot-2821: echo danh tinh phien BFF da doc (user/orgId
  // canonical) de component doi chieu tai khoan dang hien thi.
  user?: string;
  orgId?: string;
}

// dot-2611: đồng bộ NOTICE_GROUP_MAX_ROWS/NOTICE_INBOX_DISPLAY_
// LIMIT ở lib/notice (không import để tránh kéo ApiClient/env
// server vào bundle client, như trần 500 ở notice-client).
const NOTICE_CENTER_MAX_ROWS = 500;

// dot-2826 (review149 A081): tran body response hop tin phia
// client truoc JSON.parse — negotiate/send da co tran nho
// dot-2816, hop tin duoc mien tru nen r.json() parse khong
// tran. Spec toi da hop le: 500 nhom x (256+2000+20000+2000+
// 256) + 500 tin x (256+2000+2000+20000+2000+256+35) ~= 25,5M
// ky tu field, escape JSON (dau nhay/gach cheo/tab/xuong
// dong) toi da gap doi phan field + khoa/groupAppIds — 64Mi
// ky tu du cho moi payload dung spec, van chan parse vo han.
export const NOTICE_CENTER_RESPONSE_MAX_LENGTH = 67_108_864;

/**
 * dot-2826: ten nguoi gui trang ASCII/rong/null (DB nullable,
 * optDisplayStr cho qua) tung che ma nguoi gui vi component
 * dung ?? (chi null/undefined moi fallback) — cot Nguoi gui
 * thanh gach ngang du SendFrom co ma that. Co ten that thi
 * giu nguyen van.
 */
export function noticeSenderDisplay(row: {
  SendFrom: string;
  SendFromName?: string | null;
}): string {
  return typeof row.SendFromName === 'string' && row.SendFromName.trim()
    ? row.SendFromName
    : row.SendFrom;
}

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
// dot-2729: ban sao tap gia mao/hong hasBadNoticeIdentityChars
// o notice-realtime (khong import de giu client center doc lap
// nhu INVISIBLE_ONLY_CHARS): fullwidth/FFFD/noncharacter/phay
// + '&nbsp;' nguyen van trong dinh danh strict la ma gia.
const BAD_IDENTITY_CHARS =
  /[,\uff01-\uff65\uffe0-\uffef\ufffd\ufdd0-\ufdef\ufffe\uffff\u{1fffe}\u{1ffff}\u{2fffe}\u{2ffff}\u{3fffe}\u{3ffff}\u{4fffe}\u{4ffff}\u{5fffe}\u{5ffff}\u{6fffe}\u{6ffff}\u{7fffe}\u{7ffff}\u{8fffe}\u{8ffff}\u{9fffe}\u{9ffff}\u{afffe}\u{affff}\u{bfffe}\u{bffff}\u{cfffe}\u{cffff}\u{dfffe}\u{dffff}\u{efffe}\u{effff}\u{ffffe}\u{fffff}\u{10fffe}\u{10ffff}]/u;
const hasBadIdentityChars = (v: string): boolean =>
  v.toLowerCase() === '&nbsp;' || BAD_IDENTITY_CHARS.test(v);

// dot-2703: lone surrogate la ky tu hong (server reqStr chan
// qua hasInvisibleNoticeChars dot-2686, client con sot) —
// render thay the, dinh danh hong trong nhu ma that.
const hasLoneSurrogate = (v: string): boolean => {
  for (let i = 0; i < v.length; i += 1) {
    const code = v.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdbff) {
      const next = v.charCodeAt(i + 1);
      if (!(next >= 0xdc00 && next <= 0xdfff)) return true;
      i += 1;
    } else if (code >= 0xdc00 && code <= 0xdfff) {
      return true;
    }
  }
  return false;
};

const optDisplayStr = (v: unknown, maxLength: number): boolean =>
  v === undefined ||
  v === null ||
  (typeof v === 'string' &&
    v.length <= maxLength &&
    !DANGEROUS_DISPLAY_CHARS.test(v) &&
    !hasLoneSurrogate(v) &&
    // dot-2703: field tuy chon chi gom ky tu an (ZWSP/hangul
    // filler/BOM...) tung qua thanh dong trong gia; trang
    // that/rong (DB nullable) van hop le, text that kem ZWJ
    // emoji van hop le. Trang hop le chi whitespace ASCII —
    // trim()/\s cua JS nuot ca BOM U+FEFF.
    (/^[ \t\r\n]*$/.test(v) ||
      v.replace(INVISIBLE_ONLY_CHARS, '').trim().length > 0));

// dot-2703: AppId la dinh danh tuy chon — truoc day di duong
// optDisplayStr nen "MR QC"/"MR\u200bQC"/" MRQC" qua, trong
// khi summarizeNotice BFF trim+dedupe nen groupAppIds lech
// gia tri render. Rong/trang (nullable DB) hop le; co gia
// tri thi strict nhu GroupTag/SendFrom.
const optIdentityStr = (v: unknown, maxLength: number): boolean =>
  v === undefined ||
  v === null ||
  (typeof v === 'string' &&
    (/^[ \t\r\n]*$/.test(v) ||
      (v.length <= maxLength &&
        !/\s/.test(v) &&
        !DANGEROUS_DISPLAY_CHARS.test(v) &&
        !hasLoneSurrogate(v) &&
        !hasBadIdentityChars(v) &&
        v.replace(INVISIBLE_ONLY_CHARS, '') === v)));
const reqDisplayStr = (
  v: unknown,
  maxLength: number,
  strictIdentity = false,
): boolean =>
  typeof v === 'string' &&
  v.trim().length > 0 &&
  v.length <= maxLength &&
  !DANGEROUS_DISPLAY_CHARS.test(v) &&
  !hasLoneSurrogate(v) &&
  // dot-2703: dinh danh strict chua khoang trang bat ky vi
  // tri ("000 000", " ZKNotice01 ") la ma gia — duong gui da
  // chan trang trong ma nhan/msgid (dot-2596), client center
  // con nhan. Ten hien thi (khong strict) giu khoang trang.
  (!strictIdentity || !/\s/.test(v)) &&
  // dot-2729: dinh danh strict gia mao/hong fail-closed;
  // ten hien thi (khong strict) fullwidth/FFFD giu nguyen.
  (!strictIdentity || !hasBadIdentityChars(v)) &&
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
  // dot-2716: bo trim lang dong bo reqDateTime server —
  // CreateTime bao quanh khoang trang la lech spec.
  const m =
    /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})(\.\d{1,7})?(Z|[+-](\d{2}):?(\d{2}))?$/.exec(
      v,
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

/**
 * dot-2798 (review144): text loi BFF render o NoticeCenter —
 * truoc day component render nguyen van err.trim() khong
 * tran/bidi/dieu khien (duong realtime da sanitize dot-2681).
 * Go ky tu an/gia mao nhu DANGEROUS/INVISIBLE o tren, cat
 * 500 ky tu khong che doi cap surrogate, con lai trang/sai
 * kieu thi thong bao chung — khong echo payload la.
 */
export function noticeCenterErrorText(json: unknown): string {
  const fallback = 'Không tải được thông báo hệ thống';
  if (!json || typeof json !== 'object' || Array.isArray(json)) return fallback;
  const err = (json as Record<string, unknown>).error;
  if (typeof err !== 'string') return fallback;
  const cleaned = err
    .replace(
      // eslint-disable-next-line no-misleading-character-class -- co y go combining/format an
      /[\u00ad\u034f\u061c\u115f\u1160\u17b4\u17b5\u180e\u200b-\u200f\u202a-\u202e\u2060-\u206f\u3164\ufe00-\ufe0f\ufeff\uffa0\ufff9-\ufffb\u{e0000}-\u{e007f}\u{e0100}-\u{e01ef}]/gu,
      '',
    )
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]/g, '')
    .trim();
  if (!cleaned || hasLoneSurrogate(cleaned)) return fallback;
  if (cleaned.length <= 500) return cleaned;
  let end = 500;
  const lastCode = cleaned.charCodeAt(end - 1);
  if (lastCode >= 0xd800 && lastCode <= 0xdbff) end -= 1;
  return `${cleaned.slice(0, end)}…`;
}

export function noticeCenterState(json: unknown): NoticeCenterState | null {
  if (!json || typeof json !== 'object' || Array.isArray(json)) return null;
  const obj = json as Record<string, unknown>;
  if (obj.ok !== true || !Array.isArray(obj.groups) || !Array.isArray(obj.inbox)) return null;
  // dot-2821: echo user/orgId di cung cap — co mot thieu mot,
  // sai kieu, chua trang/ky tu an/gia mao/':' (thanh phan khoa
  // hub orgId:usercode) la payload lech spec fail-closed.
  // Thieu ca cap (payload cu) van hop le o tang validator;
  // component xu ly thieu echo nhu lech danh tinh.
  const hasUserEcho = obj.user !== undefined;
  const hasOrgEcho = obj.orgId !== undefined;
  if (hasUserEcho !== hasOrgEcho) return null;
  if (
    hasUserEcho &&
    (!reqDisplayStr(obj.user, NOTICE_CENTER_MAX_ID_LENGTH, true) ||
      !reqDisplayStr(obj.orgId, NOTICE_CENTER_MAX_ID_LENGTH, true) ||
      (obj.user as string).includes(':') ||
      (obj.orgId as string).includes(':'))
  ) {
    return null;
  }
  if (obj.groupCount !== obj.groups.length) return null;
  if (obj.groups.length > NOTICE_CENTER_MAX_ROWS || obj.inbox.length > NOTICE_CENTER_MAX_ROWS) {
    return null;
  }
  // dot-2611: inboxCount là tổng thật >= số dòng hiển thị; cắt
  // hiển thị chỉ hợp lệ khi chạm trần 500 + cờ inboxTruncated
  // đúng true, ngược lại cờ true là lệch spec. Payload cũ
  // count == số dòng, không cờ, vẫn hợp lệ.
  const inboxCount = obj.inboxCount;
  // dot-2703: tran tren int32 (dong bo reqInt server) — truoc
  // day so nguyen khong lo + co truncated van qua, UI hien
  // tong hop tin gia. Hop tin that khong the vuot int32 dong.
  if (
    typeof inboxCount !== 'number' ||
    !Number.isInteger(inboxCount) ||
    inboxCount < obj.inbox.length ||
    inboxCount > 2_147_483_647
  ) {
    return null;
  }
  // dot-2703: co truncated co mat thi phai boolean (route
  // luon cap boolean); "yes"/1/null tung qua khi khong cat.
  if (
    obj.inboxTruncated !== undefined &&
    typeof obj.inboxTruncated !== 'boolean'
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
      !optIdentityStr(row.AppId, NOTICE_CENTER_MAX_ID_LENGTH)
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
  // dot-2798: BFF loc hop tin theo nhom hieu luc (dot-2791/
  // 2798) nen inbox thuoc tag ngoai groups la payload lech
  // spec (tin nhom da xoa mem lot qua), trung tag nhom la
  // du lieu hong AddNoticeGroup chan o goc — fail-closed
  // phia client nhu projection phong thu dot-2582.
  const groupTags = new Set<string>();
  for (const g of obj.groups as Array<Record<string, unknown>>) {
    const tag = g.GroupTag as string;
    if (groupTags.has(tag)) return null;
    groupTags.add(tag);
  }
  for (const n of obj.inbox as Array<Record<string, unknown>>) {
    if (!groupTags.has(n.GroupTag as string)) return null;
  }
  // dot-2514: groupAppIds phai dung summarizeNotice o BFF —
  // lech tung hien ung dung gia o text hop tin rong.
  // dot-2716: bo trim lang dong bo summarizeNotice strict
  // nguyen van (AppId da qua optIdentityStr o tren: strict
  // hoac trang ASCII/rong; trang khong vao groupAppIds).
  const expectedAppIds: string[] = [];
  for (const g of obj.groups as Array<Record<string, unknown>>) {
    const app = typeof g.AppId === 'string' ? g.AppId : '';
    if (app && !/\s/.test(app) && !expectedAppIds.includes(app)) {
      expectedAppIds.push(app);
    }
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
    ...(hasUserEcho
      ? { user: obj.user as string, orgId: obj.orgId as string }
      : {}),
  };
}
