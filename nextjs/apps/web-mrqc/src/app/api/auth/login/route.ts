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
// dot-1646: username toàn khoảng trắng chặn 400 trước CheckPwd (client
// đã chặn nhưng BFF trực tiếp vẫn gửi lên gốc, tính là lần đăng nhập
// sai); khoảng trắng quanh username cắt bỏ như ô nhập, password giữ nguyên.
// dot-1695: .strict() — khóa lạ trong body bị strip im lặng;
// client thật chỉ gửi {username,password}, chặn trước CheckPwd.
const BodySchema = z.object({ username: z.string().trim().min(1), password: z.string().min(1) }).strict();

export async function POST(req: NextRequest) {
  const parsed = BodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'Tên đăng nhập và mật khẩu là bắt buộc' }, { status: 400 });
  }
  try {
    const user = await checkPwd(parsed.data.username, parsed.data.password);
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
