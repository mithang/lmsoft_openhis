import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { checkPwd } from '@/lib/baseapi';
import { createSession, sessionCookieHeader } from '@/lib/session';
import { firstNonBlank } from '@/lib/text-normalize';

/**
 * POST /api/auth/login — BFF login.
 * Verify duy nhất qua BaseAPI CheckPwd (AllowAnonymous, đã verify live).
 * BuildLoginStatusOpr (lấy OperatorModel đầy đủ: vai trò/khoa) CẦN JWT nên
 * BLOCKED ở Phase 0 — session BFF chỉ chứa danh tính đã verify từ CheckPwd
 * (Id/Account/TopOrganizeId), không bịa thêm vai trò/khoa. Xem baseapi.ts.
 */
// dot-1578: username đệm trim, chỉ-khoảng-trắng bị chặn như rỗng
// (trước đây qua min(1) rồi gửi nguyên văn CheckPwd); mật khẩu giữ
// nguyên văn (khoảng trắng có thể là một phần mật khẩu).
const BodySchema = z.object({ username: z.string().trim().min(1), password: z.string().min(1) });

export async function POST(req: NextRequest) {
  const parsed = BodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'Tên đăng nhập và mật khẩu là bắt buộc' }, { status: 400 });
  }
  try {
    const user = await checkPwd(parsed.data.username, parsed.data.password);
    // dot-1652: id/account/topOrganizeId số từ CheckPwd từng bị
    // firstNonBlank bỏ qua thành 401 dù mật khẩu đúng.
    const idText = (v: unknown): string =>
      firstNonBlank(
        typeof v === 'number' && Number.isFinite(v) ? String(v) : (v as string),
      );
    const userId = idText(user?.id);
    const account = idText(user?.account);
    if (!userId || !account) {
      return NextResponse.json({ ok: false, error: 'Tên đăng nhập hoặc mật khẩu không đúng' }, { status: 401 });
    }
    const session = createSession({
      userId,
      userCode: account,
      userName: account,
      topOrganizeId: idText(user?.topOrganizeId) || null,
    });
    const res = NextResponse.json({ ok: true, user: { userCode: account, userId } });
    res.headers.set('Set-Cookie', sessionCookieHeader(session.id, session.expiresAt));
    return res;
  } catch (e) {
    const message = friendlyErrorMessage(e, 'Đăng nhập thất bại');
    const status = message.includes('không đúng') ? 401 : 502;
    return NextResponse.json({ ok: false, error: message }, { status });
  }
}
