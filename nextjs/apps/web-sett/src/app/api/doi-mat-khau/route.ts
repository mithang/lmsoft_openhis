import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { submitPersonalPassword, validatePersonalPassword } from '@/lib/hosp-api';

/**
 * POST /api/doi-mat-khau { newpwd, renewpwd } — dot-162.
 * Chỉ nhận đúng 2 field của form gốc SubmitPersonalPassword; mọi field
 * khác client gửi (userCode/OrganizeId/oldPassword...) đều bị bỏ qua —
 * userCode lấy từ session, backend HOSP.API User_SubmitPersonalPassword
 * chỉ đổi mật khẩu của chính userCode trong envelope. Đối chiếu khớp +
 * độ phức tạp đúng gốc trước khi gọi upstream; lỗi upstream trả 502
 * trung thực, không báo thành công giả.
 */
export async function POST(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const newpwd = body?.newpwd;
  const renewpwd = body?.renewpwd;
  const invalid = validatePersonalPassword(newpwd, renewpwd);
  if (invalid) {
    return NextResponse.json({ ok: false, error: invalid }, { status: 400 });
  }
  try {
    const data = await submitPersonalPassword(operator, newpwd as string);
    return NextResponse.json({ ok: true, data });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Không gọi được HOSP.API') },
      { status: 502 },
    );
  }
}
