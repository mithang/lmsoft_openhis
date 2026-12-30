import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { checkPwd } from '@/lib/baseapi';
import { createSession, sessionCookieHeader } from '@/lib/session';

/**
 * POST /api/auth/login — BFF login.
 * Verify duy nhất qua BaseAPI CheckPwd (AllowAnonymous, đã verify live).
 * BuildLoginStatusOpr (lấy OperatorModel đầy đủ: vai trò/khoa) CẦN JWT nên
 * BLOCKED ở Phase 0 — session BFF chỉ chứa danh tính đã verify từ CheckPwd
 * (Id/Account/TopOrganizeId), không bịa thêm vai trò/khoa. Xem baseapi.ts.
 */
const BodySchema = z.object({ username: z.string().min(1), password: z.string().min(1) });

// Vòng 27 S5: mọi response đăng nhập đều no-store — response
// thành công mang Set-Cookie phiên, response lỗi cũng không để
// cache trung gian giữ/phát lại kết quả xác thực.
const NO_STORE = { 'Cache-Control': 'no-store' };

export async function POST(req: NextRequest) {
  const parsed = BodySchema.safeParse(await req.json().catch(() => null));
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
    const session = createSession({
      userId,
      userCode: account,
      userName: account,
      topOrganizeId: user.topOrganizeId?.trim() ?? '',
    });
    const res = NextResponse.json(
      { ok: true, user: { userCode: account, userId } },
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
