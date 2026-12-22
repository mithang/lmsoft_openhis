import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { callBase } from '@/lib/base-api';
import { baseContextFromSession } from '@/lib/base-bff';
import { validatePersonalPassword } from '@/lib/personal-password';
import { withSessionRefresh } from '@/lib/session';

/**
 * POST /api/doi-mat-khau { newpwd, renewpwd } — dot-2396 (X-26/A350),
 * đúng PersonalInfo.cshtml gốc: chỉ mật khẩu mới + nhập lại, gốc
 * không hỏi mật khẩu cũ. Chỉ nhận đúng 2 field; field lạ (userCode/
 * keyValue/organizeId...) bị bỏ — tài khoản lấy từ session, backend
 * HOSP.API User_SubmitPersonalPassword chỉ đổi mật khẩu của chính
 * userCode trong envelope. Khớp + độ phức tạp ép phía server trước
 * upstream (backend không ép). Không log mật khẩu; lỗi upstream 502
 * trung thực, không báo thành công giả.
 */
export async function POST(req: NextRequest): Promise<NextResponse> {
  const ctx = baseContextFromSession(req);
  if (!ctx) {
    return NextResponse.json(
      { ok: false, error: 'Phiên đăng nhập không hợp lệ' },
      { status: 401 },
    );
  }
  const body: unknown = await req.json().catch(() => null);
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return withSessionRefresh(
      req,
      NextResponse.json(
        { ok: false, error: 'Tham số không hợp lệ (dữ liệu gửi lên phải là đối tượng)' },
        { status: 400 },
      ),
    );
  }
  const { newpwd, renewpwd } = body as Record<string, unknown>;
  const invalid = validatePersonalPassword(newpwd, renewpwd);
  if (invalid) {
    return withSessionRefresh(
      req,
      NextResponse.json({ ok: false, error: invalid }, { status: 400 }),
    );
  }
  try {
    const data = await callBase(
      'User_SubmitPersonalPassword',
      { newpwd: (newpwd as string).trim() },
      ctx,
      'ack',
    );
    return withSessionRefresh(req, NextResponse.json({ ok: true, data }));
  } catch (e) {
    return withSessionRefresh(
      req,
      NextResponse.json(
        { ok: false, error: friendlyErrorMessage(e, 'Không gọi được API gốc') },
        { status: 502 },
      ),
    );
  }
}
