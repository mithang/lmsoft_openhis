import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2777 review141 slice2 (Notice A081/A114/A115, nguon
 * MsgQueue; khong gui notice that, 0 POST/DB/login):
 *
 * Doi chieu goc MsgQueue (WebAPI.Manage):
 * - MsgQueueController.GetNoticeGroup chi gan
 *   request.Data.OrganizeId = request.OrganizeId roi
 *   NoticeGroupQuery dung AssembledWhereEqual tren
 *   MsgNoticeGroupBasicVO (chi field khac null/trang moi vao
 *   where). BFF cu gui Data={} nen where chi co OrganizeId:
 *   nhom da xoa mem (IEntity.ModifiedEntity(isDel) -> zt='0';
 *   NewEntity -> zt='1', zt StringLength(1)) van duoc tra ve
 *   va /thong-bao hien nhu nhom dang cau hinh, dem vao
 *   groupCount/groupAppIds. Trong khi NoticeQuery SQL loc
 *   a.ZT='1' va AddNotice tu choi group zt != '1' — mau HIS
 *   la chi zt='1' moi con hieu luc.
 * - Schema BFF chi kiem zt la dinh danh strict (ke ca '2'/
 *   'abc' dai hon StringLength(1) cua IEntity) va
 *   normalizeNoticeGroups khong loc/kiem zt.
 *
 * Nay: BFF xin dung zt='1' ngay o nguon (BasicVO.zt vao
 * where vendor) + normalize phong thu hai lop: bo dong
 * zt='0' neu vendor cu khong loc, zt khac '0'/'1' la du
 * lieu hong -> throw tuong minh (BFF 502) thay hien nhom
 * gia. Toan bo nhom da xoa -> [] trung thuc nhu 40004.
 * Hop tin giu nguyen (SQL vendor da loc a.ZT='1'; b.zt cua
 * nhom khong duoc select nen khong suy doan o BFF).
 */

const mocks = vi.hoisted(() => ({
  post: vi.fn(),
}));

vi.mock('@his-next/api-client', () => ({
  ApiClient: class {
    post = mocks.post;
  },
  ApiError: class extends Error {
    code?: number;
  },
}));

vi.mock('@/lib/env', () => ({
  manageApiUrl: () => 'http://127.0.0.1:8016',
}));

vi.mock('@/lib/manage-api', () => ({
  getAppToken: vi.fn(async () => 'token-test'),
  manageEnvelope: (data: unknown, organizeId: string) => ({
    Data: data,
    OrganizeId: organizeId,
  }),
  typedRows: (schema: unknown) => schema,
}));

import {
  getNoticeGroups,
  normalizeNoticeGroups,
  summarizeNotice,
  type NoticeGroup,
} from '@/lib/notice';

const base: Omit<NoticeGroup, 'Id' | 'GroupTag' | 'GroupName' | 'zt'> = {
  GroupDesc: null,
  GroupYwlx: 0,
  NoticeRange: 2,
  DefaultTitle: null,
  AppId: 'MRQC',
  OrganizeId: 'org-1',
  CreateTime: '2023-11-30 21:33:46.497',
};

const active: NoticeGroup = {
  ...base,
  Id: 'g1',
  GroupTag: 'ZKNotice01',
  GroupName: 'Nhom dang dung',
  zt: '1',
};
const deleted: NoticeGroup = {
  ...base,
  Id: 'g2',
  GroupTag: 'ZKNotice02',
  GroupName: 'Nhom da xoa',
  AppId: 'OLDAPP',
  zt: '0',
};

beforeEach(() => {
  mocks.post.mockReset();
});

describe('dot2777 A081 nhom thong bao zt (MsgQueue)', () => {
  it('normalize bo nhom zt=0, giu nhom zt=1 nguyen van + thu tu', () => {
    const rows = normalizeNoticeGroups([deleted, active]);
    expect(rows).toEqual([active]);
    // groupCount/groupAppIds tinh tren danh sach da loc o route.
    expect(summarizeNotice(rows, [])).toEqual({
      groupCount: 1,
      inboxCount: 0,
      groupAppIds: ['MRQC'],
    });
  });

  it('toan bo nhom da xoa mem -> [] trung thuc, khong dem nhom gia', () => {
    expect(normalizeNoticeGroups([deleted])).toEqual([]);
  });

  it('zt ngoai 0/1 (ke ca dai hon StringLength(1)) -> throw tuong minh', () => {
    for (const zt of ['2', 'abc', '', ' 1']) {
      expect(() => normalizeNoticeGroups([{ ...active, zt }])).toThrow(/zt/);
    }
  });

  it('getNoticeGroups xin zt=1 ngay o nguon GetNoticeGroup', async () => {
    mocks.post.mockResolvedValue([active]);
    await expect(getNoticeGroups('org-1')).resolves.toEqual([active]);
    expect(mocks.post).toHaveBeenCalledTimes(1);
    const [path, envelope] = mocks.post.mock.calls[0] as [
      string,
      { Data: unknown; OrganizeId: string },
    ];
    expect(path).toBe('/api/MsgQueue/GetNoticeGroup');
    expect(envelope.OrganizeId).toBe('org-1');
    expect(envelope.Data).toEqual({ zt: '1' });
  });

  it('vendor cu khong loc zt: getNoticeGroups van khong tra nhom da xoa', async () => {
    mocks.post.mockResolvedValue([active, deleted]);
    await expect(getNoticeGroups('org-1')).resolves.toEqual([active]);
  });
});
