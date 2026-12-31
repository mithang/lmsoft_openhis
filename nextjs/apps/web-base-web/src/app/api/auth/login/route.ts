import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { checkPwd, resolveMustChangePasswordFlag } from '@/lib/baseapi';
import { AUTH_JSON_MAX_BYTES, readJsonBody } from '@/lib/json-body';
import { withMustChangePassword } from '@/lib/must-change-password';
import {
  SESSION_COOKIE,
  createSession,
  destroySession,
  sessionCookieHeader,
} from '@/lib/session';

/**
 * POST /api/auth/login — BFF login.
 * Verify duy nhất qua BaseAPI CheckPwd (AllowAnonymous, đã verify live).
 * BuildLoginStatusOpr (lấy OperatorModel đầy đủ: vai trò/khoa) CẦN JWT nên
 * BLOCKED ở Phase 0 — session BFF chỉ chứa danh tính đã verify từ CheckPwd
 * (Id/Account/TopOrganizeId), không bịa thêm vai trò/khoa. Xem baseapi.ts.
 */
// Vòng 45 S2: tên đăng nhập cắt khoảng trắng bao trước khi
// kiểm trống và gửi CheckPwd — LoginForm chỉ chặn trống sau
// trim nhưng gửi nguyên văn, nên " 000000 " (dán/autofill) bị
// BFF chuyển thẳng lên upstream tra tài khoản nguyên văn rồi
// báo sai mật khẩu, còn tên toàn khoảng trắng lọt min(1) thành
// một lần thử đăng nhập upstream thay vì 400 tại BFF (mẫu
// web-base-hosp dot-2475, web-cis/web-sett/web-mrqc trim ở
// schema). Mật khẩu giữ nguyên không trim: khoảng trắng có
// thể là một phần mật khẩu thật, CheckPwd quyết.
const BodySchema = z.object({
  username: z.string().trim().min(1),
  password: z.string().min(1),
});

// Vòng 27 S5: mọi response đăng nhập đều no-store — response
// thành công mang Set-Cookie phiên, response lỗi cũng không để
// cache trung gian giữ/phát lại kết quả xác thực.
const NO_STORE = { 'Cache-Control': 'no-store' };

export async function POST(req: NextRequest) {
  // Vòng 47 S4: body JSON kẹp trần 16KiB trước khi parse/gửi
  // CheckPwd — đường chưa xác thực không được đệm body vô hạn
  // (lib/json-body.ts). Quá trần 413 tường minh, JSON hỏng giữ
  // 400 cũ qua BodySchema.
  const body = await readJsonBody(req, AUTH_JSON_MAX_BYTES);
  if (!body.ok && body.reason === 'too-large') {
    return NextResponse.json({ ok: false, error: 'Dữ liệu gửi lên quá lớn' }, { status: 413, headers: NO_STORE });
  }
  const parsed = BodySchema.safeParse(body.ok ? body.value : null);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'Tên đăng nhập và mật khẩu là bắt buộc' }, { status: 400, headers: NO_STORE });
  }
  try {
    const user = await checkPwd(parsed.data.username, parsed.data.password);
    // Vòng 27 S5: id/account khoảng trắng vẫn truthy nên kiểm
    // `!user?.id` cũ mint phiên danh tính trắng khi CheckPwd
    // lệch đặc tả; nay cả hai mã phải thật sau trim (hợp đồng
    // CheckPwd trả đủ Id/Account) và danh tính vào phiên đã
    // cắt khoảng trắng bao để khớp identity ký/gửi upstream.
    const userId = user?.id?.trim() ?? '';
    const account = user?.account?.trim() ?? '';
    if (!userId || !account) {
      return NextResponse.json({ ok: false, error: 'Tên đăng nhập hoặc mật khẩu không đúng' }, { status: 401, headers: NO_STORE });
    }
    // Vòng 28 S2 (MustChangePassword, mẫu hosp dot-2865/2887): cờ
    // từ CheckPwd (đọc DB phía BaseAPI) hợp nhất với enrich
    // authoritative BuildLoginStatusOpr — một trong hai true là
    // phiên hạn chế; enrich lỗi/thiếu cờ trả undefined nên không
    // khóa đăng nhập vì hạ tầng, chỉ không nới cờ CheckPwd đã bật.
    const identity = {
      userId,
      userCode: account,
      userName: account,
      topOrganizeId: user.topOrganizeId?.trim() ?? '',
    };
    let authoritative: boolean | undefined;
    try {
      authoritative = await resolveMustChangePasswordFlag(identity);
    } catch {
      authoritative = undefined;
    }
    const mustChangePassword =
      user.mustChangePassword === true || authoritative === true;
    // Vòng 30 S5: đăng nhập thành công là đổi danh tính — hủy
    // phiên BFF cũ trình kèm trước khi mint phiên mới. Trước
    // đây id cũ vẫn sống trong store tới hết hạn trượt/trần 12
    // giờ nên đổi tài khoản trên máy dùng chung vẫn còn một
    // phiên danh tính cũ dùng song song được. Chỉ hủy khi đã
    // xác thực thành công: đăng nhập thất bại không đá phiên
    // đang sống. destroySession nhận cả id trần UUID cũ (chỉ
    // hủy được, không giả danh được) như đường đăng xuất.
    destroySession(req.cookies.get(SESSION_COOKIE)?.value);
    const session = createSession(
      withMustChangePassword(identity, mustChangePassword),
    );
    const res = NextResponse.json(
      {
        ok: true,
        user: { userCode: account, userId, mustChangePassword },
        mustChangePassword,
      },
      { headers: NO_STORE },
    );
    res.headers.set('Set-Cookie', sessionCookieHeader(session.id, session.expiresAt));
    return res;
  } catch (e) {
    const message = friendlyErrorMessage(e, 'Đăng nhập thất bại');
    const status = message.includes('không đúng') ? 401 : 502;
    return NextResponse.json({ ok: false, error: message }, { status, headers: NO_STORE });
  }
}
