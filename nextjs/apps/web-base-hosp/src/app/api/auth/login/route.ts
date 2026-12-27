import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { checkPwd } from '@/lib/baseapi';
import { resolveMustChangePasswordFlag } from '@/lib/authority';
import { withMustChangePassword } from '@/lib/must-change-password';
import { SESSION_COOKIE, createSessionPersisted, destroySessionPersisted, hydrateSession, sessionAncestors, sessionCookieHeader } from '@/lib/session';

/**
 * POST /api/auth/login — BFF login.
 * Verify duy nhất qua BaseAPI CheckPwd (AllowAnonymous, đã verify live).
 * BuildLoginStatusOpr (lấy OperatorModel đầy đủ: vai trò/khoa) CẦN JWT nên
 * BLOCKED ở Phase 0 — session BFF chỉ chứa danh tính đã verify từ CheckPwd
 * (Id/Account/TopOrganizeId), không bịa thêm vai trò/khoa. Xem baseapi.ts.
 */
// dot-2475: username toàn khoảng trắng là trống (LoginForm đã chặn
// trim phía client, BFF không được lỏng hơn); password giữ nguyên
// min(1) — khoảng trắng có thể là mật khẩu thật, CheckPwd quyết.
const BodySchema = z.object({
  username: z.string().refine((v) => v.trim().length > 0),
  password: z.string().min(1),
});

export async function POST(req: NextRequest) {
  const parsed = BodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'Tên đăng nhập và mật khẩu là bắt buộc' }, { status: 400, headers: { 'Cache-Control': 'no-store' } });
  }
  try {
    const user = await checkPwd(parsed.data.username, parsed.data.password);
    // dot-2475: danh tính CheckPwd whitespace = bất thường như gốc
    // (CheckLogin: logResult.Id / userOpr.UserCode IsNullOrWhiteSpace
    // -> error) — không mint session userId/account/topOrganizeId
    // toàn khoảng trắng (topOrganizeId trắng lọt envelope OrganizeId).
    if (!user?.id?.trim() || !user.account?.trim() || !user.topOrganizeId?.trim()) {
      return NextResponse.json({ ok: false, error: 'Tên đăng nhập hoặc mật khẩu không đúng' }, { status: 401, headers: { 'Cache-Control': 'no-store' } });
    }
    // A095 OprBeforeSave: override HOSP + base LoginBaseController đều
    // rỗng (hook enrich trước AddCurrent, HOSP không enrich gì) nên
    // session tạo thẳng từ danh tính CheckPwd là đúng gốc, không hook
    // giả. UALogin/sso-adopt gốc cũng không gọi OprBeforeSave.
    // dot-2701: rotation khi xác thực — login thành công hủy session
    // BFF cũ đang trình (người khác trên cùng browser, hoặc session
    // gốc-SSO) thay vì để nó sống song song tới hết sliding dù cookie
    // browser đã bị ghi đè id mới. Chỉ hủy SAU khi CheckPwd thành
    // công: login thất bại không đá người đang dùng. Cùng danh tính
    // login lại cũng rotation id mới như sso-adopt đổi người.
    // dot-2732: tombstone id cũ để adopt đang bay trình id đó
    // không mint phiên SSO ghi đè cookie direct vừa cấp.
    const presentedId = req.cookies?.get(SESSION_COOKIE)?.value;
    // dot-2767: hydrate predecessor từ Redis (restart/instance khác)
    // để ancestors/tombstone họ đúng, destroy + mint qua bản
    // persisted fail-closed: Redis lỗi thì 502 không cấp cookie,
    // không fail-open session in-memory ở production.
    await hydrateSession(presentedId);
    const ancestors = sessionAncestors(presentedId);
    if (
      presentedId &&
      !(await destroySessionPersisted(presentedId, { tombstone: true }))
    ) {
      return NextResponse.json({ ok: false, error: 'Đăng nhập thất bại, vui lòng thử lại' }, { status: 502, headers: { 'Cache-Control': 'no-store' } });
    }
    // dot-2750: lineage id đã trình như adopt/rotation SSO — destroy
    // tường minh id tổ tiên sau đó hủy cả phiên direct này, và
    // destroy ở trên hủy adopt hậu duệ đang bay của id cũ.
    // dot-2767: CheckPwd là xác thực mới, reset absolute cap 12h.
    // dot-2887 (review158 X-26 propagation): CheckPwd thiếu cờ
    // (backend chưa deploy dot-2865) thì enrich authoritative
    // BuildLoginStatusOpr; một trong hai nguồn true là phiên hạn
    // chế, enrich undefined giữ kết quả CheckPwd.
    const identity = {
      userId: user.id,
      userCode: user.account,
      userName: user.account,
      topOrganizeId: user.topOrganizeId,
    };
    const authoritative = await resolveMustChangePasswordFlag(identity);
    const mustChangePassword =
      user.mustChangePassword === true || authoritative === true;
    const session = await createSessionPersisted(
      // dot-2865 (X-26): phiên hạn chế buộc đổi mật khẩu khi
      // CheckPwd báo cờ (admin vừa đặt lại mật khẩu tạm).
      withMustChangePassword(identity, mustChangePassword),
      'direct',
      { predecessorId: presentedId, ancestors, resetAbsoluteCap: true },
    );
    if (!session) {
      return NextResponse.json({ ok: false, error: 'Đăng nhập thất bại, vui lòng thử lại' }, { status: 502, headers: { 'Cache-Control': 'no-store' } });
    }
    // dot-2684: response login mang Set-Cookie phiên + danh tính —
    // no-store, cache trung gian không được giữ lại.
    const res = NextResponse.json(
      {
        ok: true,
        user: { userCode: user.account, userId: user.id },
        // dot-2865: LoginForm chuyển thẳng trang đổi mật khẩu.
        mustChangePassword,
      },
      { headers: { 'Cache-Control': 'no-store' } },
    );
    res.headers.set('Set-Cookie', sessionCookieHeader(session.id, session.expiresAt));
    return res;
  } catch (e) {
    const message = friendlyErrorMessage(e, 'Đăng nhập thất bại');
    const status = message.includes('không đúng') ? 401 : 502;
    return NextResponse.json({ ok: false, error: message }, { status, headers: { 'Cache-Control': 'no-store' } });
  }
}
