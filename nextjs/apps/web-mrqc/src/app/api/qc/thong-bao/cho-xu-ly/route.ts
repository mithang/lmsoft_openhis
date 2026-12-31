import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { requireApiOperator } from '@/lib/require-operator';
import { DEMO_ORGANIZE_ID, getNoticeWaitProc } from '@/lib/manage-api';
import { hasInvalidQueryParams } from '@/lib/query-param';
import { hasUnexpectedBody } from '@/lib/request-body';

/**
 * GET /api/qc/thong-bao/cho-xu-ly — Tin chờ xử lý (dot-104 #101).
 * BFF gọi WebAPI.Manage 8016 `POST api/NoticeJob/NoticeImmediatelyWaitProc`
 * (NoticeStu=Wait=9, QueueExecType=Immediately; [AllowAnonymous] nhưng BFF
 * vẫn đi app-token chuẩn như mọi hàm manage-api). Chỉ đọc, yêu cầu đã login.
 * Demo 0 tin (Msg_NoticeQueue = 0 dòng toàn bảng) → data=[] là dữ liệu thật,
 * không phải lỗi.
 */
export async function GET(req: NextRequest) {
  const guard = requireApiOperator(req);
  if (!guard) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const { operator, withRefresh } = guard;
  // dot-1688: route không nhận query — khóa lạ (vd organizeId=...,
  // dryRun=1 ở POST ghi) trước đây bị bỏ qua im lặng, trả/ghi dữ liệu
  // của phiên như đã lọc/chạy thử đúng ý người gọi (dot-1681 mới chặn
  // route có param). Client thật không gửi query; 401 giữ trước 400.
  if (hasInvalidQueryParams(req.nextUrl.searchParams, [])) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 }));
  }
  // dot-1729: body GET lạ trước đây bị bỏ qua, trả dữ liệu phiên như
  // đã lọc theo body (xem lib/request-body); client thật GET không body.
  if (await hasUnexpectedBody(req)) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 }));
  }
  try {
    const data = await getNoticeWaitProc(operator.topOrganizeId ?? DEMO_ORGANIZE_ID);
    return withRefresh(NextResponse.json({ ok: true, data, count: data.length }));
  } catch (e) {
    return withRefresh(NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Không tải được danh sách tin chờ xử lý') },
      { status: 502 },
    ));
  }
}
