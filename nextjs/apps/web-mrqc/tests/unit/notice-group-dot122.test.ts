import { describe, expect, it, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import { filterNoticeGroups, groupYwlxLabel, normalizeNoticeGroups } from '@/lib/notice-group';
import { GET } from '@/app/api/qc/thong-bao/nhom/route';

// Vòng 59 S1: route đi qua requireApiOperator nên mock session
// phải có withSessionRefresh passthrough — thiếu nó fixture đỏ
// sẵn trên nền (31 FAIL/6 file) thay vì kiểm nghiệp vụ. Giữ nguyên
// assertion cũ, khóa thêm số lần bọc gia hạn: 401 không bọc,
// mỗi response sau guard bọc đúng 1 lần.
// Vòng 64 S1: guard tổ chức vòng 62 gọi normalizedUserOrganizeId
// (user-token) import isBlankIdentityText từ session — mock
// trần thiếu export đó (cùng lớp dot532). Mock một phần qua
// importOriginal, chỉ thay getSession/withSessionRefresh.
vi.mock('@/lib/session', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/session')>();
  return {
    ...actual,
    SESSION_COOKIE: 'ohis_next_session_mrqc',
    getSession: vi.fn(),
    withSessionRefresh: vi.fn((_req: unknown, res: unknown) => res),
  };
});
vi.mock('@/lib/manage-api', () => ({
  DEMO_ORGANIZE_ID: '6d5752a7-234a-403e-aa1c-df8b45d3469f',
  getNoticeGroups: vi.fn(),
}));
import { getSession, withSessionRefresh } from '@/lib/session';
import { getNoticeGroups } from '@/lib/manage-api';
const mockedSession = vi.mocked(getSession);
const mockedGroups = vi.mocked(getNoticeGroups);
const OPERATOR = { userId: 'x', userCode: '000000', topOrganizeId: '6d5752a7-234a-403e-aa1c-df8b45d3469f' } as never;
// 3 nhóm thật probe-gate dot-122 (giá trị nguyên văn hệ thống)
const GROUPS = [
  { GroupTag: 'ZKNoticeBl000000', GroupName: 'Tin nhan to kiem soat van ban benh an', GroupYwlx: 0, NoticeRange: 2, AppId: 'MRQC', zt: '1' },
  { GroupTag: 'ZKNotice01', GroupName: 'Tin nhan to kiem soat benh an', GroupYwlx: 0, NoticeRange: 2, AppId: 'MRQC', zt: '1' },
  { GroupTag: 'ZKNotice02', GroupName: 'Tin nhan van ban benh an', GroupYwlx: 0, NoticeRange: 2, AppId: 'MRQC', zt: '1' },
];

describe('notice-group thuần', () => {
  it('normalize: sắp theo GroupTag, loại zt=0', () => {
    const out = normalizeNoticeGroups([...GROUPS, { GroupTag: 'AAA', zt: '0' }]);
    expect(out.map((g) => g.GroupTag)).toEqual(['ZKNotice01', 'ZKNotice02', 'ZKNoticeBl000000']);
  });
  it('filter: theo mã/tên không phân biệt hoa thường', () => {
    expect(filterNoticeGroups(GROUPS, 'zknoticebl')).toHaveLength(1);
    expect(filterNoticeGroups(GROUPS, 'van ban')).toHaveLength(2);
    expect(filterNoticeGroups(GROUPS, '')).toHaveLength(3);
  });
  it('groupYwlxLabel: enum đã biết, mã lạ giữ thô', () => {
    expect(groupYwlxLabel(0)).toBe('Chung');
    expect(groupYwlxLabel(2)).toBe('Nằm viện');
    expect(groupYwlxLabel(9)).toBe('9');
    expect(groupYwlxLabel(null)).toBe('—');
  });
});

describe('BFF GET /api/qc/thong-bao/nhom', () => {
  beforeEach(() => { vi.clearAllMocks(); mockedSession.mockReturnValue(OPERATOR); mockedGroups.mockResolvedValue(GROUPS as never); });
  const req = () => new NextRequest('http://127.0.0.1:3522/api/qc/thong-bao/nhom');
  it('401 khi chưa login', async () => {
    mockedSession.mockReturnValue(null as never);
    expect((await GET(req())).status).toBe(401);
    expect(withSessionRefresh).toHaveBeenCalledTimes(0);

  });
  it('200 đúng 3 nhóm đã sắp xếp, không token', async () => {
    const res = await GET(req());
    expect(withSessionRefresh).toHaveBeenCalledTimes(1);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.count).toBe(3);
    expect(body.data[0].GroupTag).toBe('ZKNotice01');
    expect(JSON.stringify(body)).not.toContain('eyJ');
  });
  it('502 khi upstream lỗi', async () => {
    mockedGroups.mockRejectedValue(new Error('upstream down'));
    expect((await GET(req())).status).toBe(502);
    expect(withSessionRefresh).toHaveBeenCalledTimes(1);

  });
});
