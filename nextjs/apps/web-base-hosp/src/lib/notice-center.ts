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
  inbox: Array<{ Id?: string | null; GroupName: string; Title?: string | null; Content?: string | null; SendFromName?: string | null; SendFrom?: string | null; CreateTime?: string | null }>;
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
    if (!reqDisplayStr(row.GroupName)) return null;
    if (![row.Id, row.Title, row.Content, row.SendFromName, row.SendFrom, row.CreateTime].every(optDisplayStr)) return null;
  }
  return {
    groups: obj.groups as NoticeCenterState['groups'],
    inbox: obj.inbox as NoticeCenterState['inbox'],
    groupAppIds: obj.groupAppIds as string[],
  };
}
