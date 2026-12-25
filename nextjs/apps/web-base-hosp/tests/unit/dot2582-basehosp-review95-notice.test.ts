import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  NoticeGroupSchema,
  NoticeItemSchema,
  projectNoticeGroupsForClient,
  projectNoticeItemsForClient,
} from '@/lib/notice';
import { noticeCenterState } from '@/lib/notice-center';
import { isRetryableNoticeStatus } from '@/lib/notice-client';

/**
 * dot-2582 review95 slice1 Notice A081/A114/A115 (+X-16 residual).
 * Goc: Home/Notice chi dua UserCode/OrganizeId vao qs hub;
 * Notice/Get broadcast showMessage; SendNoticeToUser gui
 * sendToUser toi dung connection cua user. Next doc nhom/hop tin
 * qua Manage MsgQueue (MsgNoticeGroupVO/MsgNoticeQueueQueryRspoVO
 * ke thua entity: DefaultContentData/DefaultOpenPathPara/
 * ContentData/OpenPathPara co the chua tham so lien ket benh an
 * (zyh={0},id={1}), CreatorCode/LastModifierCode audit,
 * Recipient danh sach ma nhan, ExecCron...). Truoc dot nay schema
 * .passthrough() + BFF tra nguyen dong + client cast nguyen dong
 * -> moi field upstream (ke ca field vendor them sau nay) deu ra
 * browser du UI chi hien 5 cot nhom / 5 cot hop tin. Nay strip
 * o schema + project display-only o BFF va client.
 * Kem: isRetryableNoticeStatus truoc day retry moi status tru
 * 401/403 (400/404/405/429 deu hammer negotiate 12 lan) trai
 * spec comment dot-2474 chi retry upstream/mang.
 */

const groupRow = {
  Id: 'g1',
  GroupTag: 'ZKNotice01',
  GroupName: 'Nhom 1',
  GroupDesc: 'Mo ta',
  GroupYwlx: 0,
  NoticeRange: 2,
  DefaultTitle: 'Tieu de',
  AppId: 'MRQC',
  OrganizeId: 'org-1',
  CreateTime: '2023-11-30 21:33:46.497',
  zt: '1',
};

const itemRow = {
  Id: 'n1',
  NoticeId: 'notice-1',
  GroupTag: 'ZKNotice01',
  GroupName: 'Nhom 1',
  Title: 'Tieu de tin',
  Content: 'Noi dung',
  SendFrom: '000000',
  SendFromName: 'Quan tri',
  Recipient: '000001,000002',
  RecipientName: 'Nguoi nhan',
  NoticeStu: 0,
  AppId: 'MRQC',
  AppName: 'MRQC app',
  CreateTime: '2023-11-30 21:33:46.497',
  zt: '1',
};

describe('dot-2582 review95 notice projection', () => {
  it('schema strip field ngoai spec: du lieu lien ket/audit khong qua BFF', () => {
    const group = NoticeGroupSchema.parse({
      ...groupRow,
      DefaultContent: 'template {0}',
      DefaultContentData: '{"zyh":"BN001"}',
      DefaultOpenPath: '/benh-an',
      DefaultOpenPathPara: 'zyh={0},id={1}',
      CreatorCode: '000000',
      LastModifierCode: '000001',
      LastModifyTime: '2023-12-01 00:00:00',
    });
    expect(group).toEqual(groupRow);

    const item = NoticeItemSchema.parse({
      ...itemRow,
      ContentData: '{"zyh":"BN001"}',
      OpenPath: '/benh-an',
      OpenPathPara: 'zyh=BN001',
      ExecCron: '0 0 * * *',
      CreatorCode: '000000',
      LastModifierCode: '000001',
    });
    expect(item).toEqual(itemRow);
  });

  it('project display-only: bo identity/audit/noi bo khoi response client', () => {
    expect(projectNoticeGroupsForClient([groupRow])).toEqual([
      {
        GroupTag: 'ZKNotice01',
        GroupName: 'Nhom 1',
        GroupDesc: 'Mo ta',
        DefaultTitle: 'Tieu de',
        AppId: 'MRQC',
      },
    ]);
    expect(projectNoticeItemsForClient([itemRow])).toEqual([
      {
        GroupTag: 'ZKNotice01',
        GroupName: 'Nhom 1',
        Title: 'Tieu de tin',
        Content: 'Noi dung',
        SendFrom: '000000',
        SendFromName: 'Quan tri',
        CreateTime: '2023-11-30 21:33:46.497',
      },
    ]);
    expect(projectNoticeGroupsForClient([])).toEqual([]);
    expect(projectNoticeItemsForClient([])).toEqual([]);
  });

  it('route GET dung projection, khong tra nguyen dong upstream', () => {
    const route = readFileSync('src/app/api/thong-bao/route.ts', 'utf8');
    expect(route).toContain('projectNoticeGroupsForClient(groups)');
    expect(route).toContain('projectNoticeItemsForClient(inbox)');
    expect(route).not.toMatch(/^\s+groups,\s*$/m);
    expect(route).not.toMatch(/^\s+inbox,\s*$/m);
  });

  it('client noticeCenterState project lai, field thua khong vao state', () => {
    const state = noticeCenterState({
      ok: true,
      groups: [{ ...groupRow, DefaultContentData: '{"zyh":"BN001"}', CreatorCode: 'x' }],
      inbox: [{ ...itemRow, ContentData: '{"zyh":"BN001"}', OpenPathPara: 'zyh=BN001' }],
      groupCount: 1,
      inboxCount: 1,
      groupAppIds: ['MRQC'],
    });
    expect(state).not.toBeNull();
    expect(Object.keys(state?.groups[0] ?? {}).sort()).toEqual(
      ['AppId', 'DefaultTitle', 'GroupDesc', 'GroupName', 'GroupTag'].sort(),
    );
    expect(Object.keys(state?.inbox[0] ?? {}).sort()).toEqual(
      ['Content', 'CreateTime', 'GroupName', 'GroupTag', 'SendFrom', 'SendFromName', 'Title'].sort(),
    );
    expect(JSON.stringify(state)).not.toContain('BN001');
    expect(JSON.stringify(state)).not.toContain('000001,000002');
  });

  it('negotiate chi retry upstream/mang, 4xx terminal khong hammer', () => {
    for (const status of [400, 401, 403, 404, 405, 409, 422, 429]) {
      expect(isRetryableNoticeStatus(status), String(status)).toBe(false);
    }
    for (const status of [500, 502, 503, 504]) {
      expect(isRetryableNoticeStatus(status), String(status)).toBe(true);
    }
    expect(isRetryableNoticeStatus(null)).toBe(true);
  });
});
