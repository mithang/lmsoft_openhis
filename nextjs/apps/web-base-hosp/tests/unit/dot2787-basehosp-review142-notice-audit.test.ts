import { describe, expect, it } from 'vitest';
import {
  NoticeGroupSchema,
  NoticeItemSchema,
  projectNoticeGroupsForClient,
  projectNoticeItemsForClient,
} from '@/lib/notice';

/**
 * dot-2787 (review142 slice6, Notice X-16/A081 + audit X-22/X-23):
 * doi chieu goc MsgNoticeGroupVO/MsgNoticeQueueQueryRspoVO
 * (ke thua IEntity: CreatorCode [Required] StringLength(50),
 * LastModifierCode StringLength(50) nullable, LastModifyTime
 * DateTime? nullable) + BaseEnum (GroupYwlxEnum 0/1/2,
 * MsgNoticeRangeEnum 0/1/2/10/20/21/30/31, NoticeStuEnum
 * 0/1/2/9). Truoc day schema BFF strip lang audit (CreatorCode
 * object/so/10k ky tu/an, LastModifyTime rac deu qua 200) va
 * reqInt nhan enum ngoai mien (GroupYwlx/NoticeRange/
 * NoticeStu = 999/-5) thanh nhom/hop tin binh thuong gia.
 * Nay: audit vang/null giu hop le (NoticeQuery SQL khong
 * select audit, seed legacy co the null CreatorCode — khong
 * 502 oan ca trang), nhung audit CO MAT thi phai dung spec
 * IEntity fail-closed; enum ngoai mien fail-closed nhu
 * zt='2' dot-2777. Audit van khong ra client (projection
 * display-only dot-2582).
 */
const group = {
  Id: 'g1',
  GroupTag: 'ZKNotice01',
  GroupName: 'Nhom thong bao',
  GroupDesc: null,
  GroupYwlx: 0,
  NoticeRange: 2,
  DefaultTitle: null,
  AppId: 'MRQC',
  OrganizeId: 'org-1',
  CreateTime: '2023-11-30 21:33:46.497',
  zt: '1',
};
const item = {
  Id: null,
  NoticeId: null,
  GroupTag: 'ZKNotice01',
  GroupName: 'Nhom thong bao',
  Title: 'Tieu de',
  Content: 'Noi dung',
  SendFrom: '000000',
  SendFromName: null,
  Recipient: '000001',
  NoticeStu: 0,
  AppId: null,
  CreateTime: '2023-11-30 21:33:46.497',
  zt: null,
};

describe('dot2787 notice audit X-23 + enum X-22', () => {
  it('audit dung spec IEntity qua, vang/null/trang legacy van qua', () => {
    const ok = NoticeGroupSchema.parse({
      ...group,
      CreatorCode: '000000',
      LastModifierCode: '0376',
      LastModifyTime: '2024-01-02 03:04:05',
    });
    // Kiem xong cat bo nhu khoa dot-2582: audit khong o lai dong.
    expect(ok.CreatorCode).toBeUndefined();
    expect(ok.LastModifierCode).toBeUndefined();
    expect(ok.LastModifyTime).toBeUndefined();
    expect(NoticeGroupSchema.safeParse(group).success).toBe(true);
    expect(
      NoticeGroupSchema.safeParse({
        ...group,
        CreatorCode: null,
        LastModifierCode: '',
        LastModifyTime: null,
      }).success,
    ).toBe(true);
    expect(NoticeItemSchema.safeParse(item).success).toBe(true);
    expect(
      NoticeItemSchema.safeParse({ ...item, CreatorCode: '000000' }).success,
    ).toBe(true);
  });

  it('audit co mat nhung rac -> fail-closed ca nhom lan hop tin', () => {
    for (const bad of [
      { CreatorCode: { code: '000000' } },
      { CreatorCode: 123 },
      { CreatorCode: 'x'.repeat(51) },
      { CreatorCode: '000\u200b000' },
      { CreatorCode: ' 000000 ' },
      { LastModifierCode: ['0376'] },
      { LastModifierCode: 'y'.repeat(51) },
      { LastModifyTime: 'hom qua' },
      { LastModifyTime: '2023-02-30 10:00:00' },
      { LastModifyTime: 1700000000 },
    ]) {
      expect(NoticeGroupSchema.safeParse({ ...group, ...bad }).success).toBe(false);
      expect(NoticeItemSchema.safeParse({ ...item, ...bad }).success).toBe(false);
    }
  });

  it('enum ngoai mien BaseEnum -> fail-closed, trong mien qua het', () => {
    for (const v of [0, 1, 2]) {
      expect(NoticeGroupSchema.safeParse({ ...group, GroupYwlx: v }).success).toBe(true);
    }
    for (const v of [0, 1, 2, 10, 20, 21, 30, 31]) {
      expect(NoticeGroupSchema.safeParse({ ...group, NoticeRange: v }).success).toBe(true);
    }
    for (const v of [0, 1, 2, 9]) {
      expect(NoticeItemSchema.safeParse({ ...item, NoticeStu: v }).success).toBe(true);
    }
    for (const bad of [
      { GroupYwlx: 3 },
      { GroupYwlx: -1 },
      { GroupYwlx: 999 },
      { NoticeRange: 3 },
      { NoticeRange: 11 },
      { NoticeRange: -5 },
    ]) {
      expect(NoticeGroupSchema.safeParse({ ...group, ...bad }).success).toBe(false);
    }
    for (const v of [3, 8, 10, -1, 999]) {
      expect(NoticeItemSchema.safeParse({ ...item, NoticeStu: v }).success).toBe(false);
    }
  });

  it('audit khong ra client qua projection display-only', () => {
    const g = NoticeGroupSchema.parse({
      ...group,
      CreatorCode: '000000',
      LastModifierCode: '0376',
      LastModifyTime: '2024-01-02 03:04:05',
    });
    const projectedGroup = projectNoticeGroupsForClient([g])[0] as Record<string, unknown>;
    expect(projectedGroup.CreatorCode).toBeUndefined();
    expect(projectedGroup.LastModifierCode).toBeUndefined();
    expect(projectedGroup.LastModifyTime).toBeUndefined();
    const n = NoticeItemSchema.parse({ ...item, CreatorCode: '000000' });
    const projectedItem = projectNoticeItemsForClient([n])[0] as Record<string, unknown>;
    expect(projectedItem.CreatorCode).toBeUndefined();
  });
});
