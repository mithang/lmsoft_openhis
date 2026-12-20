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

export async function POST(req: NextRequest) {
  const parsed = BodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'Tên đăng nhập và mật khẩu là bắt buộc' }, { status: 400 });
  }
  // dot-1867: LoginForm đã trim tên đăng nhập (dot-1852) nhưng BFF
  // nhận nguyên văn — gọi API trực tiếp với tên đệm khoảng trắng qua
  // min(1) rồi CheckPwd trần hỏng oan, tên toàn khoảng trắng còn gọi
  // upstream vô ích. Trim ở BFF, trắng = thiếu; mật khẩu nguyên văn.
  const username = parsed.data.username.trim();
  if (!username) {
    return NextResponse.json({ ok: false, error: 'Tên đăng nhập và mật khẩu là bắt buộc' }, { status: 400 });
  }
  try {
    const user = await checkPwd(username, parsed.data.password);
    if (!user?.id) {
      return NextResponse.json({ ok: false, error: 'Tên đăng nhập hoặc mật khẩu không đúng' }, { status: 401 });
    }
    const session = createSession({
      userId: user.id,
      userCode: user.account,
      userName: user.account,
      topOrganizeId: user.topOrganizeId,
    });
    const res = NextResponse.json({ ok: true, user: { userCode: user.account, userId: user.id } });
    res.headers.set('Set-Cookie', sessionCookieHeader(session.id, session.expiresAt));
    return res;
  } catch (e) {
    const message = friendlyErrorMessage(e, 'Đăng nhập thất bại');
    const status = message.includes('không đúng') ? 401 : 502;
    return NextResponse.json({ ok: false, error: message }, { status });
  }
}
