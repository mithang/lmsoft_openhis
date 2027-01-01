import { describe, expect, it, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';

/**
 * dot-1402 — rà write-action params web-mrqc đối chiếu backend + gốc .NET.
 * Lỗi chắc chắn duy nhất: phê duyệt đơn xin với session login trực tiếp
 * (CheckPwd, không departmentCode) gửi ApproveDept='' xuống Manage
 * ModifyApplyApprove, trong khi MedicalApplyApproveVo.ApproveDept là
 * [Required] → backend từ chối validation, phê duyệt không bao giờ chạy.
 * BFF phải lấy khoa thật qua BuildLoginStatusOpr (resolveOperatorDepartmentCode)
 * và chặn rõ trước mọi ghi khi vẫn thiếu khoa/mã người phê duyệt.
 */
// Vòng 58 S1: route đi qua requireApiOperator (vòng 5 S1) nên
// mock session phải có withSessionRefresh — thiếu nó, mọi
// response sau guard ném lỗi mock thay vì kiểm nghiệp vụ phê
// duyệt (fixture đỏ sẵn 4/4 ở nền, residual vòng 56/57). Mock
// passthrough giữ nguyên response để assertion nghiệp vụ cũ
// không đổi, đồng thời đếm lần bọc để chứng minh route vẫn bọc
// gia hạn cookie phiên như hành vi hiện tại.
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
  modifyApplyApprove: vi.fn(),
}));
vi.mock('@/lib/mrqc-api', () => ({
  updateApplyStatus: vi.fn(),
}));
vi.mock('@/lib/baseapi', () => ({
  resolveOperatorDepartmentCode: vi.fn(),
}));

import { getSession, withSessionRefresh } from '@/lib/session';
import { modifyApplyApprove } from '@/lib/manage-api';
import { updateApplyStatus } from '@/lib/mrqc-api';
import { resolveOperatorDepartmentCode } from '@/lib/baseapi';
import { POST as pheDuyetPOST } from '@/app/api/qc/don-xin/phe-duyet/route';

const ORG = '6d5752a7-234a-403e-aa1c-df8b45d3469f';
/** Session login trực tiếp: có userCode/topOrganizeId, KHÔNG departmentCode. */
const DIRECT_LOGIN = {
  userId: 'u1',
  userCode: '000000',
  userName: 'Quan tri vien',
  topOrganizeId: ORG,
} as never;

function postReq() {
  return new NextRequest('http://127.0.0.1:3020/api/qc/don-xin/phe-duyet', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ shbhlist: 'DON-001,DON-002' }),
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getSession).mockReturnValue(DIRECT_LOGIN);
  vi.mocked(modifyApplyApprove).mockResolvedValue(true);
  vi.mocked(updateApplyStatus).mockResolvedValue(true);
});

describe('dot-1402 phe-duyet ApproveDept/UserCode Required', () => {
  it('session thiếu khoa → dùng khoa thật resolve được cho cả 2 bước ghi (không gửi ApproveDept rỗng)', async () => {
    vi.mocked(resolveOperatorDepartmentCode).mockResolvedValue('K02');
    const res = await pheDuyetPOST(postReq());
    const json = await res.json();
    expect(withSessionRefresh).toHaveBeenCalledTimes(1);
    expect(res.status).toBe(200);
    expect(json).toEqual({ ok: true, message: 'Phê duyệt thành công' });
    // Đúng thứ tự/tên param gốc: ApplyNos=shbhlist, ApprovePerson=userCode,
    // ApproveDept=khoa thật; cục bộ shbhlist/deptCode/userCode.
    expect(modifyApplyApprove).toHaveBeenCalledWith('DON-001,DON-002', '000000', 'K02', ORG);
    expect(updateApplyStatus).toHaveBeenCalledWith('DON-001,DON-002', 'K02', '000000', ORG);
  });

  it('không resolve được khoa → 409 rõ, KHÔNG ghi central lẫn cục bộ', async () => {
    vi.mocked(resolveOperatorDepartmentCode).mockResolvedValue(null);
    const res = await pheDuyetPOST(postReq());
    const json = await res.json();
    expect(withSessionRefresh).toHaveBeenCalledTimes(1);
    expect(res.status).toBe(409);
    expect(json.ok).toBe(false);
    expect(json.error).toContain('thiếu khoa phê duyệt');
    expect(modifyApplyApprove).not.toHaveBeenCalled();
    expect(updateApplyStatus).not.toHaveBeenCalled();
  });

  it('resolve khoa ném lỗi → 502 rõ, KHÔNG ghi', async () => {
    vi.mocked(resolveOperatorDepartmentCode).mockRejectedValue(new Error('HTTP 500'));
    const res = await pheDuyetPOST(postReq());
    const json = await res.json();
    expect(withSessionRefresh).toHaveBeenCalledTimes(1);
    expect(res.status).toBe(502);
    expect(json.ok).toBe(false);
    expect(json.error).toContain('không lấy được khoa phê duyệt');
    expect(json.error).not.toContain('HTTP 500');
    expect(modifyApplyApprove).not.toHaveBeenCalled();
    expect(updateApplyStatus).not.toHaveBeenCalled();
  });

  it('session thiếu mã người phê duyệt → 409 rõ, KHÔNG ghi (ApprovePerson/userCode Required)', async () => {
    vi.mocked(getSession).mockReturnValue({ userId: 'u1', topOrganizeId: ORG } as never);
    const res = await pheDuyetPOST(postReq());
    const json = await res.json();
    expect(withSessionRefresh).toHaveBeenCalledTimes(1);
    expect(res.status).toBe(409);
    expect(json.ok).toBe(false);
    expect(json.error).toContain('thiếu mã người phê duyệt');
    expect(modifyApplyApprove).not.toHaveBeenCalled();
    expect(updateApplyStatus).not.toHaveBeenCalled();
  });
});
