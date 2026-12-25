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
}

const optDisplayStr = (v: unknown): boolean =>
  v === undefined || v === null || typeof v === 'string';
const reqDisplayStr = (v: unknown): boolean =>
  typeof v === 'string' && v.trim().length > 0;

export function noticeCenterState(json: unknown): NoticeCenterState | null {
  if (!json || typeof json !== 'object' || Array.isArray(json)) return null;
  const obj = json as Record<string, unknown>;
  if (obj.ok !== true || !Array.isArray(obj.groups) || !Array.isArray(obj.inbox)) return null;
  if (obj.groupCount !== obj.groups.length || obj.inboxCount !== obj.inbox.length) return null;
  if (!Array.isArray(obj.groupAppIds) || obj.groupAppIds.some((a) => typeof a !== 'string')) return null;
  for (const g of obj.groups) {
    if (!g || typeof g !== 'object' || Array.isArray(g)) return null;
    const row = g as Record<string, unknown>;
    if (!reqDisplayStr(row.GroupTag) || !reqDisplayStr(row.GroupName)) return null;
    if (![row.GroupDesc, row.DefaultTitle, row.AppId].every(optDisplayStr)) return null;
  }
  for (const n of obj.inbox) {
    if (!n || typeof n !== 'object' || Array.isArray(n)) return null;
    const row = n as Record<string, unknown>;
    // dot-2514: GroupTag/SendFrom/CreateTime bat buoc o BFF
    // (reqStr dot-2221) — thieu/trang tung qua thanh dong hop
    // tin khong nguoi gui/thoi gian gia.
    if (
      !reqDisplayStr(row.GroupTag) ||
      !reqDisplayStr(row.GroupName) ||
      !reqDisplayStr(row.SendFrom) ||
      !reqDisplayStr(row.CreateTime)
    ) {
      return null;
    }
    if (![row.Title, row.Content, row.SendFromName].every(optDisplayStr)) return null;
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
  };
}
