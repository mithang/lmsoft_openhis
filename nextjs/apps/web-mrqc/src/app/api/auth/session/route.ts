import { NextRequest, NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE, withNoStore, withSessionRefresh } from '@/lib/session';
import { hasInvalidQueryParams } from '@/lib/query-param';
import { hasUnexpectedBody } from '@/lib/request-body';

export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  // Vòng 4 S1: 401 chưa xác thực KHÔNG bọc withSessionRefresh —
  // không gia hạn cookie chết/giả và không làm sai trạng thái 401.
  // Các nhánh sau guard (200, 400 tham số lạ) thì bọc: getSession
  // đã trượt mốc phía server nên cookie trình duyệt phải đồng bộ
  // theo (throttle 60 giây, kẹp trần tuyệt đối 12 giờ ở helper).
  // Vòng 74 S1: nhánh 401 cũng no-store như mọi response auth
  // (các nhánh sau guard đã no-store qua withSessionRefresh).
  if (!operator) return withNoStore(NextResponse.json({ ok: false, user: null }, { status: 401 }));
  // dot-1688: route không nhận query — khóa lạ (vd organizeId=...,
  // dryRun=1 ở POST ghi) trước đây bị bỏ qua im lặng, trả/ghi dữ liệu
  // của phiên như đã lọc/chạy thử đúng ý người gọi (dot-1681 mới chặn
  // route có param). Client thật không gửi query; 401 giữ trước 400.
  if (hasInvalidQueryParams(req.nextUrl.searchParams, [])) {
    return withSessionRefresh(
      req,
      NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 }),
    );
  }
  // dot-1729: body GET lạ trước đây bị bỏ qua, trả dữ liệu phiên như
  // đã lọc theo body (xem lib/request-body); client thật GET không body.
  if (await hasUnexpectedBody(req)) {
    return withSessionRefresh(
      req,
      NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 }),
    );
  }
  return withSessionRefresh(
    req,
    NextResponse.json({ ok: true, user: { userCode: operator.userCode, userName: operator.userName, userId: operator.userId } }),
  );
}
