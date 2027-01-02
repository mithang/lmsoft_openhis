import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { checkPwd } from '@/lib/baseapi';
import { hasInvalidQueryParams } from '@/lib/query-param';
import { hasJsonContentType } from '@/lib/content-type';
import { parseJsonBody } from '@/lib/json-body';
import { SSO_COOKIE } from '@/lib/cookies';
import {
  clearSsoCookieHeader,
  createSession,
  destroySession,
  hasInvisibleIdentityCharMidString,
  isBlankIdentityText,
  SESSION_COOKIE,
  sessionCookieHeader,
  withNoStore,
} from '@/lib/session';
import {
  revokeSsoToken,
  sameSsoIdentity,
  validateSsoToken,
} from '@/lib/sso-adopt';
import {
  edgeTrimmedIdentityFieldOrNull,
  normalizedIdentityFieldOrNull,
  normalizedIdentityText,
} from '@/lib/user-token';

/**
 * POST /api/auth/login — BFF login.
 * Verify duy nhất qua BaseAPI CheckPwd (AllowAnonymous, đã verify live).
 * BuildLoginStatusOpr (lấy OperatorModel đầy đủ: vai trò/khoa) CẦN JWT nên
 * BLOCKED ở Phase 0 — session BFF chỉ chứa danh tính đã verify từ CheckPwd
 * (Id/Account/TopOrganizeId), không bịa thêm vai trò/khoa. Xem baseapi.ts.
 */
// dot-1646: username toàn khoảng trắng chặn 400 trước CheckPwd (client
// đã chặn nhưng BFF trực tiếp vẫn gửi lên gốc, tính là lần đăng nhập
// sai); khoảng trắng quanh username cắt bỏ như ô nhập, password giữ nguyên.
// dot-1695: .strict() — khóa lạ trong body bị strip im lặng;
// client thật chỉ gửi {username,password}, chặn trước CheckPwd.
const BodySchema = z.object({ username: z.string().trim().min(1), password: z.string().min(1) }).strict();

export async function POST(req: NextRequest) {
  // dot-1703: query lạ (vd ?organizeId=...) trước đây bị bỏ qua im
  // lặng rồi vẫn gọi CheckPwd như đã chọn đúng tổ chức; client thật
  // fetch '/api/auth/login' không query. Chặn 400 trước CheckPwd để
  // request sai dạng không tính là lần đăng nhập.
  if (hasInvalidQueryParams(req.nextUrl.searchParams, [])) {
    return withNoStore(NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 }));
  }
  // dot-1715: body JSON nhưng Content-Type không kiểm — text/plain
  // (simple request, không preflight) vẫn parse+ghi thật; client thật
  // gửi application/json. 415 trước parse/ghi, 401/query guard vẫn trước.
  if (!hasJsonContentType(req)) {
    return withNoStore(NextResponse.json({ ok: false, error: 'Định dạng nội dung yêu cầu không được hỗ trợ' }, { status: 415 }));
  }
  const parsed = BodySchema.safeParse(await parseJsonBody(req));
  if (!parsed.success) {
    return withNoStore(NextResponse.json({ ok: false, error: 'Tên đăng nhập và mật khẩu là bắt buộc' }, { status: 400 }));
  }
  // Vòng 77 S1 (residual vòng 73): kết quả CheckPwd đã chuẩn
  // hóa trước khi nạp phiên nhưng tên đăng nhập đầu vào còn
  // thô — trim của schema chỉ bỏ khoảng trắng thường nên tên
  // dán kèm ký tự vô hình hai đầu (ZWSP, bidi override) hay
  // bẩn giữa chuỗi đi thẳng vào CheckPwd thành tài khoản
  // lookalike, mỗi lần gửi tính là một lần đăng nhập sai phía
  // máy chủ và dán lại vài lần là khóa tài khoản thật dù mật
  // khẩu đúng; tên toàn ký tự vô hình cũng qua min(1) chạm
  // upstream. Chuẩn hóa bằng đúng luật danh tính dùng chung
  // normalizedIdentityText (vòng 13–14) trước CheckPwd: đệm
  // hai đầu bị bỏ, bẩn giữa chuỗi/trắng toàn bộ -> 400
  // fail-closed không chạm upstream, không strip giữa chuỗi
  // gộp lookalike thành tài khoản thật. Mật khẩu nguyên văn.
  const username = normalizedIdentityText(parsed.data.username);
  if (!username) {
    return withNoStore(NextResponse.json({ ok: false, error: 'Tên đăng nhập và mật khẩu là bắt buộc' }, { status: 400 }));
  }
  try {
    const user = await checkPwd(username, parsed.data.password);
    if (!user?.id) {
      return withNoStore(NextResponse.json({ ok: false, error: 'Tên đăng nhập hoặc mật khẩu không đúng' }, { status: 401 }));
    }
    // Vòng 8 S1: id/account toàn khoảng trắng/ký tự vô hình là
    // danh tính hỏng, không phải phiên hợp lệ — trước đây id
    // trắng + account thật vẫn mint phiên userId trắng (chốt
    // vòng 7 chỉ cần một trường thật), cả hai trắng thì
    // createSession throw thành 502 như lỗi upstream. Fail-closed
    // 401 cùng thông điệp sai mật khẩu, không mint, không cookie.
    // Vòng 16 S1 (residual vòng 15): id/account chứa ký tự vô
    // hình/điều khiển GIỮA chuỗi cũng vậy — chốt mint vòng 15
    // chặn nhưng kiểm trắng ở đây cho qua nên throw thành 502
    // sai mã. Kiểm cùng luật trước mint, vẫn 401 không lộ chi
    // tiết, không strip-gộp lookalike thành tài khoản thật.
    if (
      isBlankIdentityText(user.id) ||
      isBlankIdentityText(user.account) ||
      hasInvisibleIdentityCharMidString(user.id) ||
      hasInvisibleIdentityCharMidString(user.account)
    ) {
      return withNoStore(NextResponse.json({ ok: false, error: 'Tên đăng nhập hoặc mật khẩu không đúng' }, { status: 401 }));
    }
    // Vòng 73 S1 (residual vòng 72): cửa đăng nhập trực tiếp
    // còn nạp thô id/account/topOrganizeId của CheckPwd vào
    // snapshot phiên trong khi adopt SSO + switch-org đã chuẩn
    // hóa vòng 72 — đệm hai đầu làm consumer chỉ trim() khớp
    // trượt hồ sơ/cơ sở thật, topOrganizeId trắng/bẩn giữa
    // chuỗi nằm trong snapshot như mã tổ chức lookalike. Cùng
    // luật vòng 72 bằng helper dùng chung: trường chính
    // userId/userCode chỉ bỏ đệm hai đầu (bẩn giữa chuỗi giữ
    // nguyên nên chốt 401 ở trên + hasOperatorIdentity vẫn từ
    // chối cả phiên, không làm yếu fail-closed), trường phụ
    // userName/topOrganizeId trắng/bẩn giữa chuỗi thành null.
    const userId = edgeTrimmedIdentityFieldOrNull(user.id);
    const userCode = edgeTrimmedIdentityFieldOrNull(user.account);
    const session = createSession({
      userId,
      userCode,
      userName: normalizedIdentityFieldOrNull(user.account),
      topOrganizeId: normalizedIdentityFieldOrNull(user.topOrganizeId),
    });
    // Vòng 44 S1: đăng nhập thành công là đổi danh tính — hủy
    // phiên BFF cũ trình kèm trong cookie, kể cả khi đăng nhập
    // lại cùng người (xoay id phiên). Trước đây id cũ vẫn sống
    // trong store tới hết hạn trượt/trần tuyệt đối 12 giờ nên
    // đổi tài khoản trên máy trạm dùng chung vẫn còn một phiên
    // danh tính cũ dùng song song được (bản sao cookie cũ nơi
    // khác cũng vậy), trong khi sso-adopt vòng 32 đã hủy phiên
    // cũ khi SSO đổi người. Chỉ hủy sau khi CheckPwd xác thực
    // thành công, danh tính hợp lệ và phiên mới đã mint xong:
    // đăng nhập thất bại hay mint lỗi không đá phiên đang sống.
    // destroySession nhận cả id trần dạng UUID cũ (chỉ hủy
    // được, không giả danh được) như đường đăng xuất.
    destroySession(req.cookies.get(SESSION_COOKIE)?.value);
    // Vòng 79 S1 (residual họ vòng 32/39/44/78): hủy phiên
    // BFF cũ chưa đủ trên máy trạm dùng chung — cookie SSO
    // của người trước chưa đăng xuất còn nằm trong trình
    // duyệt thì khi phiên BFF mới chết (hết trượt/trần 12
    // giờ/khởi động lại), middleware/requireOperator thấy
    // cookie SSO còn sống và sso-adopt mint lại phiên người
    // trước không cần mật khẩu. Nay đăng nhập trực tiếp
    // thành công đối chiếu cookie SSO trình kèm bằng chính
    // validateSsoToken/sameSsoIdentity vòng 32: cùng người
    // giữ nguyên cookie (không phá SSO cổng khác cùng trình
    // duyệt); khác người đã chứng minh bằng token còn sống
    // thì thu hồi token như đăng xuất vòng 41/45/49 (DEL
    // Redis + quét phiên người trước trong cổng — phiên mới
    // khác userId nên không bị quét) và xóa cookie SSO;
    // token chết/rác/không chứng minh được chỉ xóa cookie,
    // không thu hồi mù. Chỉ chạy sau CheckPwd thành công +
    // mint xong nên đăng nhập thất bại không chạm SSO người
    // trước; validate/revoke best-effort không ném (timeout
    // 5 giây như adopt/logout) nên không biến đăng nhập
    // thành công thành 502. Không cookie SSO thì không chạm
    // Redis như cũ.
    const ssoToken = req.cookies.get(SSO_COOKIE)?.value;
    let clearSsoCookie = false;
    if (ssoToken) {
      const ssoOperator = await validateSsoToken(ssoToken);
      if (!ssoOperator) {
        clearSsoCookie = true;
      } else if (!sameSsoIdentity({ userId, userCode }, ssoOperator)) {
        await revokeSsoToken(ssoToken);
        clearSsoCookie = true;
      }
    }
    // Thân phản hồi trả danh tính đã chuẩn hóa khớp snapshot,
    // không trả id/account thô kẹp đệm hai đầu.
    const res = NextResponse.json({ ok: true, user: { userCode, userId } });
    res.headers.set('Set-Cookie', sessionCookieHeader(session.id, session.expiresAt));
    if (clearSsoCookie) {
      res.headers.append('Set-Cookie', clearSsoCookieHeader());
    }
    // Vòng 74 S1: response mint phiên + danh tính luôn no-store.
    return withNoStore(res);
  } catch (e) {
    const message = friendlyErrorMessage(e, 'Đăng nhập thất bại');
    const status = message.includes('không đúng') ? 401 : 502;
    return withNoStore(NextResponse.json({ ok: false, error: message }, { status }));
  }
}
