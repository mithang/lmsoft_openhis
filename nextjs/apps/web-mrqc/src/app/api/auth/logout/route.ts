import { NextRequest, NextResponse } from 'next/server';
import { hasJsonContentType } from '@/lib/content-type';
import { hasInvalidQueryParams } from '@/lib/query-param';
import { hasUnexpectedBody } from '@/lib/request-body';
import {
  clearSessionCookieHeader,
  clearSsoCookieHeader,
  destroySession,
  SESSION_COOKIE,
  withNoStore,
} from '@/lib/session';
import { SSO_COOKIE } from '@/lib/cookies';
import { revokeSsoToken } from '@/lib/sso-adopt';

export async function POST(req: NextRequest) {
  // dot-1703: query/body lạ (vd ?dryRun=1 hoặc {dryRun:true}) trước
  // đây bị bỏ qua im lặng rồi vẫn hủy phiên thật; client thật fetch
  // '/api/auth/logout' POST không query, không body. Chặn 400 trước
  // destroySession, phiên giữ nguyên khi request sai dạng.
  // dot-1738: đọc body lỗi trước đây catch rỗng (fail-open) nên vẫn
  // hủy phiên dù body kèm theo không đọc được; nay dùng chung
  // hasUnexpectedBody dot-1729 — lỗi đọc cũng 400, phiên giữ nguyên.
  if (
    hasInvalidQueryParams(req.nextUrl.searchParams, []) ||
    (await hasUnexpectedBody(req))
  ) {
    return withNoStore(NextResponse.json({ ok: false, error: 'Tham số không hợp lệ' }, { status: 400 }));
  }
  // dot-1723: POST không body không header là simple request — form/
  // fetch no-cors từ origin khác cùng site (cookie SameSite=Lax vẫn
  // gửi kèm) hủy được phiên mà không cần preflight CORS (mặt còn lại
  // dot-1715 ghi vòng riêng). Nay đòi Content-Type application/json
  // như 7 route POST JSON: header này buộc preflight cross-origin,
  // form không đặt được; client thật LogoutButton gửi kèm header,
  // vẫn không body. Sai dạng 415 trước destroySession, phiên giữ.
  if (!hasJsonContentType(req)) {
    return withNoStore(NextResponse.json({ ok: false, error: 'Định dạng nội dung yêu cầu không được hỗ trợ' }, { status: 415 }));
  }
  destroySession(req.cookies.get(SESSION_COOKIE)?.value);
  // Vòng 41 S1: hủy luôn token SSO phía máy chủ (DEL khóa Redis
  // `OHIS:<token>`, đúng RemoveCurrent gốc .NET) — chỉ xóa cookie
  // ở trình duyệt này thì bản sao token nơi khác vẫn adopt lại
  // được người vừa đăng xuất tới hết hạn trượt. Await trước khi
  // trả 200 để token chết thật trước request kế tiếp; best-effort
  // trong revokeSsoToken (Redis lỗi vẫn đăng xuất cục bộ như cũ).
  // Guard 400/415 phía trên không chạm tới đây nên request sai
  // dạng giữ nguyên cả token SSO.
  await revokeSsoToken(req.cookies.get(SSO_COOKIE)?.value);
  const res = NextResponse.json({ ok: true });
  res.headers.set('Set-Cookie', clearSessionCookieHeader());
  // Vòng 39 S1: xóa thêm cookie SSO .NET (append, không ghi đè
  // header trên) — còn cookie SSO thì middleware tự adopt lại
  // phiên người vừa đăng xuất trên máy dùng chung, không cần mật
  // khẩu (xem clearSsoCookieHeader ở lib/session). Chỉ nhánh đăng
  // xuất thành công mới xóa; guard 400/415 phía trên giữ nguyên
  // cả hai phiên.
  res.headers.append('Set-Cookie', clearSsoCookieHeader());
  // Vòng 74 S1: response xóa cookie phiên/SSO luôn no-store.
  return withNoStore(res);
}
