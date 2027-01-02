import { NextRequest, NextResponse } from 'next/server';
import { hasJsonContentType } from '@/lib/content-type';
import { hasInvalidQueryParams } from '@/lib/query-param';
import { hasUnexpectedBody } from '@/lib/request-body';
import {
  clearSessionCookieHeader,
  clearSsoCookieHeader,
  destroySession,
  destroySessionsByOperatorIdentity,
  getSession,
  SESSION_COOKIE,
  withNoStore,
} from '@/lib/session';
import { SSO_COOKIE } from '@/lib/cookies';
import {
  blockKnownSsoTokensByIdentity,
  revokeSsoToken,
} from '@/lib/sso-adopt';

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
  // Vòng 78 S1 (residual vòng 49/50): quét phiên anh em cùng
  // người mới đi qua danh tính đọc từ token SSO trong
  // revokeSsoToken — đăng nhập trực tiếp không có cookie SSO
  // (hoặc cookie SSO đã mất/không chứng minh được danh tính)
  // thì phiên trực tiếp anh em của cùng người sống tiếp theo
  // trượt tới trần tuyệt đối 12 giờ sau đăng xuất. Phiên trình
  // kèm còn sống tự nó đã chứng minh danh tính (getSession
  // kiểm chữ ký/hạn như mọi guard) nên quét mọi phiên của
  // đúng người đó bằng cùng luật cùng-người vòng 32/49, đồng
  // bộ trước khi await thu hồi token SSO. Cookie phiên chết/
  // rác hay id trần khi signed-only không chứng minh được
  // danh tính thì không quét phiên nào khác (fail-closed, id
  // trần vẫn chỉ hủy đúng phiên trình kèm như vòng 1); guard
  // 400/415 phía trên không chạm tới đây.
  const presentedSessionId = req.cookies.get(SESSION_COOKIE)?.value;
  const operator = getSession(presentedSessionId);
  if (operator) {
    destroySessionsByOperatorIdentity(operator);
    // Vòng 80 S1 (residual họ vòng 45/49/50/78): quét phiên
    // anh em chưa đủ khi cùng người còn token SSO khác đã
    // từng validate ở cổng này mà không trình kèm lúc đăng
    // xuất (đăng nhập trực tiếp không cookie SSO, hay cookie
    // SSO đã mất) — cookie token đó còn sống trong Redis nên
    // điều hướng kế tiếp adopt mint lại phiên người vừa đăng
    // xuất. Danh tính phiên trình kèm đã chứng minh nên chặn
    // mọi token đã biết của đúng người đó trong cổng này
    // (vân tay, không giữ token thô nên không DEL khóa Redis
    // của token khác); token chưa từng validate ở cổng này
    // bị chặn theo mốc đăng xuất vòng 81, cổng khác vẫn là
    // residual liên cổng. Guard 400/415 phía trên không
    // chạm tới đây. Vòng 82 S1: await ghi mốc bền vững vào
    // Redis (best-effort, lỗi ghi không kẹt đăng xuất) để
    // khởi động lại tiến trình không mất mốc; phiên đã chết
    // không chứng minh được danh tính thì nhánh này không
    // chạy, đăng xuất chỉ xóa cookie như cũ.
    await blockKnownSsoTokensByIdentity(operator);
  }
  destroySession(presentedSessionId);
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
