import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { DEMO_ORGANIZE_ID, getNoticeWaitProc } from '@/lib/manage-api';

/**
 * GET /api/qc/thong-bao/cho-xu-ly — Tin chờ xử lý (dot-104 #101).
 * BFF gọi WebAPI.Manage 8016 `POST api/NoticeJob/NoticeImmediatelyWaitProc`
 * (NoticeStu=Wait=9, QueueExecType=Immediately; [AllowAnonymous] nhưng BFF
 * vẫn đi app-token chuẩn như mọi hàm manage-api). Chỉ đọc, yêu cầu đã login.
 * Demo 0 tin (Msg_NoticeQueue = 0 dòng toàn bảng) → data=[] là dữ liệu thật,
 * không phải lỗi.
 */
export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  try {
    const data = await getNoticeWaitProc(operator.topOrganizeId ?? DEMO_ORGANIZE_ID);
    return NextResponse.json({ ok: true, data, count: data.length });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Không tải được danh sách tin chờ xử lý') },
      { status: 502 },
    );
  }
}
