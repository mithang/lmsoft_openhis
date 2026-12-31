import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { requireApiOperator } from '@/lib/require-operator';
import { DEMO_ORGANIZE_ID, getNoticeGroups } from '@/lib/manage-api';
import { normalizeNoticeGroups } from '@/lib/notice-group';
import { hasInvalidQueryParams } from '@/lib/query-param';
import { hasUnexpectedBody } from '@/lib/request-body';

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
    const rows = await getNoticeGroups(operator.topOrganizeId ?? DEMO_ORGANIZE_ID);
    const data = normalizeNoticeGroups(rows);
    return withRefresh(NextResponse.json({ ok: true, data, count: data.length }));
  } catch (e) {
    return withRefresh(NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Không tải được danh sách nhóm thông báo') },
      { status: 502 },
    ));
  }
}
