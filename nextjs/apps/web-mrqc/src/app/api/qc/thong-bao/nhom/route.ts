import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { DEMO_ORGANIZE_ID, getNoticeGroups } from '@/lib/manage-api';
import { normalizeNoticeGroups } from '@/lib/notice-group';

/**
 * GET /api/qc/thong-bao/nhom — Nhóm thông báo MRQC (dot-122 #134).
 * BFF gọi WebAPI.Manage 8016 `POST api/MsgQueue/GetNoticeGroup` qua
 * app-token His.NextJS (token chỉ ở server, không trả về browser).
 * Probe-gate dot-122: 10000, 3 nhóm thật (ZKNotice01/ZKNotice02/
 * ZKNoticeBl000000); GetNoticeInfo 40004 + Msg_NoticeQueue=0 nên hộp tin
 * rỗng trung thực — route này chỉ trả cấu hình nhóm, không bịa tin nhắn.
 * Chỉ đọc; gửi tin (NewNotice/NewNoticeGroup) là ghi #1 chờ quyết.
 */
export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  try {
    const rows = await getNoticeGroups(operator.topOrganizeId ?? DEMO_ORGANIZE_ID);
    const data = normalizeNoticeGroups(rows);
    return NextResponse.json({ ok: true, data, count: data.length });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Không tải được danh sách nhóm thông báo') },
      { status: 502 },
    );
  }
}
