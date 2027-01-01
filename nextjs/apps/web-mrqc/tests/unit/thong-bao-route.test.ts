import { describe, expect, it, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import { GET as GET_WAIT } from '@/app/api/qc/thong-bao/cho-xu-ly/route';
import { GET as GET_UNREAD } from '@/app/api/qc/thong-bao/chua-doc/route';

/**
 * Unit dot-104 #101 — BFF GET /api/qc/thong-bao/cho-xu-ly + /chua-doc
 * (mock lib, không gọi mạng). Cover: 401 (chưa login), 502 (upstream lỗi),
 * 200 empty thật (WaitProc Data=null → [], UnReadProc Data=[]), 200 có dòng
 * (đếm đúng, giữ nguyên Title/Content tiếng Việt/Trung như API trả).
 * null → [] được chuẩn hóa trong lib/manage-api (getNoticeWaitProc /
 * getNoticeUnReadProc) nên route chỉ cần thấy [] từ lib.
 */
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
  getNoticeWaitProc: vi.fn(),
  getNoticeUnReadProc: vi.fn(),
}));

import { getSession, withSessionRefresh } from '@/lib/session';
import { getNoticeWaitProc, getNoticeUnReadProc } from '@/lib/manage-api';

const mockedGetSession = vi.mocked(getSession);
const mockedWait = vi.mocked(getNoticeWaitProc);
const mockedUnread = vi.mocked(getNoticeUnReadProc);

const OPERATOR = { userId: 'x', userCode: '000000', userName: '000000', topOrganizeId: '6d5752a7-234a-403e-aa1c-df8b45d3469f' } as never;

function req(url: string) {
  return new NextRequest(`http://127.0.0.1:3522${url}`);
}

const ROW_WAIT = {
  Id: 'q-0001',
  NoticeId: 'n-0001',
  SendFrom: '000000',
  Title: 'Tin chờ xử lý mẫu',
  Content: 'Job thông báo chưa xử lý xong.',
  Recipient: '000000',
  RecipientType: 1,
  NoticeStu: 9,
  GroupYwlx: 2,
  QueueExecType: 1,
  px: 1,
  AppId: 'MRQC',
  CreateTime: '2026-12-13 10:00:00',
  LastModifyTime: '2026-12-13 10:00:00',
};

const ROW_UNREAD = { ...ROW_WAIT, Id: 'q-0002', NoticeId: 'n-0002', Title: 'Tin chưa đọc mẫu', NoticeStu: 1 };

beforeEach(() => {
  vi.clearAllMocks();
  mockedGetSession.mockReturnValue(OPERATOR);
  mockedWait.mockResolvedValue([]);
  mockedUnread.mockResolvedValue([]);
});

describe('GET /api/qc/thong-bao/cho-xu-ly — tin chờ xử lý', () => {
  it('chưa login → 401', async () => {
    mockedGetSession.mockReturnValue(null);
    const res = await GET_WAIT(req('/api/qc/thong-bao/cho-xu-ly'));
    expect(withSessionRefresh).toHaveBeenCalledTimes(0);
    expect(res.status).toBe(401);
    expect((await res.json()).ok).toBe(false);
  });

  it('upstream lỗi → 502', async () => {
    mockedWait.mockRejectedValue(new Error('Upstream 8016 timeout'));
    const res = await GET_WAIT(req('/api/qc/thong-bao/cho-xu-ly'));
    expect(withSessionRefresh).toHaveBeenCalledTimes(1);
    expect(res.status).toBe(502);
    expect(((await res.json()) as { error: string }).error).toContain('Máy chủ phản hồi quá lâu');
  });

  it('demo 0 tin (WaitProc Data=null → []) → 200, data=[] count=0 (empty thật)', async () => {
    const res = await GET_WAIT(req('/api/qc/thong-bao/cho-xu-ly'));
    expect(withSessionRefresh).toHaveBeenCalledTimes(1);
    expect(res.status).toBe(200);
    const json = (await res.json()) as { ok: boolean; data: unknown[]; count: number };
    expect(json.ok).toBe(true);
    expect(json.data).toEqual([]);
    expect(json.count).toBe(0);
    expect(mockedWait).toHaveBeenCalledWith('6d5752a7-234a-403e-aa1c-df8b45d3469f');
  });

  it('có 1 tin chờ xử lý → 200, count=1, NoticeStu=9 giữ nguyên', async () => {
    mockedWait.mockResolvedValue([ROW_WAIT]);
    const res = await GET_WAIT(req('/api/qc/thong-bao/cho-xu-ly'));
    expect(withSessionRefresh).toHaveBeenCalledTimes(1);
    const json = (await res.json()) as { ok: boolean; data: typeof ROW_WAIT[]; count: number };
    expect(res.status).toBe(200);
    expect(json.count).toBe(1);
    expect(json.data[0]?.NoticeStu).toBe(9);
    expect(json.data[0]?.Title).toBe('Tin chờ xử lý mẫu');
  });
});

describe('GET /api/qc/thong-bao/chua-doc — tin chưa đọc (badge sidebar đọc route này)', () => {
  it('chưa login → 401', async () => {
    mockedGetSession.mockReturnValue(null);
    const res = await GET_UNREAD(req('/api/qc/thong-bao/chua-doc'));
    expect(withSessionRefresh).toHaveBeenCalledTimes(0);
    expect(res.status).toBe(401);
    expect((await res.json()).ok).toBe(false);
  });

  it('upstream lỗi → 502', async () => {
    mockedUnread.mockRejectedValue(new Error('Upstream 8016 timeout'));
    const res = await GET_UNREAD(req('/api/qc/thong-bao/chua-doc'));
    expect(withSessionRefresh).toHaveBeenCalledTimes(1);
    expect(res.status).toBe(502);
    expect(((await res.json()) as { error: string }).error).toContain('Máy chủ phản hồi quá lâu');
  });

  it('demo 0 tin (UnReadProc Data=[]) → 200, data=[] count=0 (empty thật, badge hiện 0)', async () => {
    const res = await GET_UNREAD(req('/api/qc/thong-bao/chua-doc'));
    expect(withSessionRefresh).toHaveBeenCalledTimes(1);
    expect(res.status).toBe(200);
    const json = (await res.json()) as { ok: boolean; data: unknown[]; count: number };
    expect(json.ok).toBe(true);
    expect(json.data).toEqual([]);
    expect(json.count).toBe(0);
    expect(mockedUnread).toHaveBeenCalledWith('6d5752a7-234a-403e-aa1c-df8b45d3469f');
  });

  it('có 1 tin chưa đọc → 200, count=1, NoticeStu=1 giữ nguyên', async () => {
    mockedUnread.mockResolvedValue([ROW_UNREAD]);
    const res = await GET_UNREAD(req('/api/qc/thong-bao/chua-doc'));
    expect(withSessionRefresh).toHaveBeenCalledTimes(1);
    const json = (await res.json()) as { ok: boolean; data: typeof ROW_UNREAD[]; count: number };
    expect(res.status).toBe(200);
    expect(json.count).toBe(1);
    expect(json.data[0]?.NoticeStu).toBe(1);
    expect(json.data[0]?.Title).toBe('Tin chưa đọc mẫu');
  });
});
