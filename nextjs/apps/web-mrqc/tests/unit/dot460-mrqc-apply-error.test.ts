import { describe, expect, it, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';

/**
 * dot-460 — duyệt đơn xin MRQC khi backend trả 409/false: BFF phải trả
 * ok:false + lỗi tiếng Việt rõ, không báo "Phê duyệt thành công" giả.
 * QUEUED: chưa chạy (cổng tài nguyên đóng), parent chạy khi verify.
 */
// Vòng 59 S1: route đi qua requireApiOperator nên mock session
// phải có withSessionRefresh passthrough — thiếu nó fixture đỏ
// sẵn trên nền (31 FAIL/6 file) thay vì kiểm nghiệp vụ. Giữ nguyên
// assertion cũ, khóa thêm số lần bọc gia hạn: 401 không bọc,
// mỗi response sau guard bọc đúng 1 lần.
vi.mock('@/lib/session', () => ({
  SESSION_COOKIE: 'ohis_next_session_mrqc',
  getSession: vi.fn(),
  withSessionRefresh: vi.fn((_req: unknown, res: unknown) => res),
}));
vi.mock('@/lib/manage-api', () => ({
  DEMO_ORGANIZE_ID: '6d5752a7-234a-403e-aa1c-df8b45d3469f',
  modifyApplyApprove: vi.fn(),
}));
vi.mock('@/lib/mrqc-api', () => ({
  updateApplyStatus: vi.fn(),
}));

// Vòng 59 S1 (tiếp): route phê duyệt gọi resolveOperatorDepartmentCode
// (dot-1402) — fixture cũ không mock baseapi nên lib thật kéo
// isBlankIdentityText từ session mock thiếu export, ném lỗi và route
// trả 502 thay vì kiểm nghiệp vụ. Mock như dot1402 vòng 58, trả khoa
// K01 của phiên OPERATOR để giữ nguyên assertion cũ.
vi.mock('@/lib/baseapi', () => ({
  resolveOperatorDepartmentCode: vi.fn(),
}));

import { getSession, withSessionRefresh } from '@/lib/session';
import { resolveOperatorDepartmentCode } from '@/lib/baseapi';
import { modifyApplyApprove } from '@/lib/manage-api';
import { updateApplyStatus } from '@/lib/mrqc-api';
import { POST as pheDuyetPOST } from '@/app/api/qc/don-xin/phe-duyet/route';

const OPERATOR = {
  userId: 'x',
  userCode: '000000',
  userName: 'Quan tri vien',
  departmentCode: 'K01',
  topOrganizeId: '6d5752a7-234a-403e-aa1c-df8b45d3469f',
} as never;

function postReq() {
  return new NextRequest('http://127.0.0.1:3020/api/qc/don-xin/phe-duyet', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ shbhlist: 'PILOT-DEMO-001' }),
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getSession).mockReturnValue(OPERATOR);
  vi.mocked(resolveOperatorDepartmentCode).mockResolvedValue('K01');
});

describe('dot-460 phe-duyet error mapping', () => {
  it('central false → 409 ok:false tiếng Việt, không ghi cục bộ, không success', async () => {
    vi.mocked(modifyApplyApprove).mockResolvedValue(false);
    const res = await pheDuyetPOST(postReq());
    expect(withSessionRefresh).toHaveBeenCalledTimes(1);
    expect(resolveOperatorDepartmentCode).toHaveBeenCalledWith(OPERATOR);
    const json = await res.json();
    expect(res.status).toBe(409);
    expect(json.ok).toBe(false);
    expect(json.error).toContain('Phê duyệt thất bại');
    expect(json.message).toBeUndefined();
    expect(updateApplyStatus).not.toHaveBeenCalled();
  });

  it('cục bộ false → 409 ok:false, nêu rõ central đã thành công, không success giả', async () => {
    vi.mocked(modifyApplyApprove).mockResolvedValue(true);
    vi.mocked(updateApplyStatus).mockResolvedValue(false);
    const res = await pheDuyetPOST(postReq());
    expect(withSessionRefresh).toHaveBeenCalledTimes(1);
    expect(resolveOperatorDepartmentCode).toHaveBeenCalledWith(OPERATOR);
    const json = await res.json();
    expect(res.status).toBe(409);
    expect(json.ok).toBe(false);
    expect(json.error).toContain('hệ thống trung tâm đã thành công');
    expect(json.error).toContain('cập nhật trạng thái đơn tại MRQC thất bại');
    expect(json.message).toBeUndefined();
  });

  it('cục bộ ném lỗi → 502 ok:false, nêu rõ central đã thành công', async () => {
    vi.mocked(modifyApplyApprove).mockResolvedValue(true);
    vi.mocked(updateApplyStatus).mockRejectedValue(new Error('HTTP 500'));
    const res = await pheDuyetPOST(postReq());
    expect(withSessionRefresh).toHaveBeenCalledTimes(1);
    expect(resolveOperatorDepartmentCode).toHaveBeenCalledWith(OPERATOR);
    const json = await res.json();
    expect(res.status).toBe(502);
    expect(json.ok).toBe(false);
    expect(json.error).toContain('hệ thống trung tâm đã thành công');
    expect(json.error).not.toContain('HTTP 500');
  });

  it('central ném "HTTP 500" thô → 502 lỗi tiếng Việt, không lộ mã thô', async () => {
    vi.mocked(modifyApplyApprove).mockRejectedValue(new Error('HTTP 500'));
    const res = await pheDuyetPOST(postReq());
    expect(withSessionRefresh).toHaveBeenCalledTimes(1);
    expect(resolveOperatorDepartmentCode).toHaveBeenCalledWith(OPERATOR);
    const json = await res.json();
    expect(res.status).toBe(502);
    expect(json.ok).toBe(false);
    expect(json.error).toContain('Phê duyệt thất bại');
    expect(json.error).not.toContain('HTTP 500');
    expect(updateApplyStatus).not.toHaveBeenCalled();
  });

  it('cả hai bước true → 200 success (guard không phá luồng đúng)', async () => {
    vi.mocked(modifyApplyApprove).mockResolvedValue(true);
    vi.mocked(updateApplyStatus).mockResolvedValue(true);
    const res = await pheDuyetPOST(postReq());
    expect(withSessionRefresh).toHaveBeenCalledTimes(1);
    expect(resolveOperatorDepartmentCode).toHaveBeenCalledWith(OPERATOR);
    const json = await res.json();
    expect(res.status).toBe(200);
    expect(json).toEqual({ ok: true, message: 'Phê duyệt thành công' });
  });
});
