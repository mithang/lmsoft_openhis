import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { checkPwd } from '@/lib/baseapi';
import { hasInvalidQueryParams } from '@/lib/query-param';
import { hasJsonContentType } from '@/lib/content-type';
import { parseJsonBody } from '@/lib/json-body';
import {
  createSession,
  destroySession,
  hasInvisibleIdentityCharMidString,
  isBlankIdentityText,
  SESSION_COOKIE,
  sessionCookieHeader,
} from '@/lib/session';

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
    return NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 });
  }
  // dot-1715: body JSON nhưng Content-Type không kiểm — text/plain
  // (simple request, không preflight) vẫn parse+ghi thật; client thật
  // gửi application/json. 415 trước parse/ghi, 401/query guard vẫn trước.
  if (!hasJsonContentType(req)) {
    return NextResponse.json({ ok: false, error: 'Định dạng nội dung yêu cầu không được hỗ trợ' }, { status: 415 });
  }
  const parsed = BodySchema.safeParse(await parseJsonBody(req));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'Tên đăng nhập và mật khẩu là bắt buộc' }, { status: 400 });
  }
  try {
    const user = await checkPwd(parsed.data.username, parsed.data.password);
    if (!user?.id) {
      return NextResponse.json({ ok: false, error: 'Tên đăng nhập hoặc mật khẩu không đúng' }, { status: 401 });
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
      return NextResponse.json({ ok: false, error: 'Tên đăng nhập hoặc mật khẩu không đúng' }, { status: 401 });
    }
    const session = createSession({
      userId: user.id,
      userCode: user.account,
      userName: user.account,
      topOrganizeId: user.topOrganizeId,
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
    const res = NextResponse.json({ ok: true, user: { userCode: user.account, userId: user.id } });
    res.headers.set('Set-Cookie', sessionCookieHeader(session.id, session.expiresAt));
    return res;
  } catch (e) {
    const message = friendlyErrorMessage(e, 'Đăng nhập thất bại');
    const status = message.includes('không đúng') ? 401 : 502;
    return NextResponse.json({ ok: false, error: message }, { status });
  }
}
