import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { callSsoAdmin, isSsoAdminAction, normalizeSysLogGrid } from '@/lib/sso-admin';
import { addApplication, delApplication } from '@/lib/manage-api';

/**
 * POST /api/quan-tri/sso-admin {action, params} — dispatch quản trị SSO
 * (dot-142). Action thuộc whitelist SSO_ADMIN_ACTIONS → BaseAPI
 * api/ssoadmin/<action> (JWT user thật, danh tính từ session server-side);
 * AddApplication/DelApplication → WebAPI.Manage AppManage (app-token).
 * 401 khi chưa login; 403 khi action ngoài whitelist.
 */
export async function POST(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  let body: { action?: unknown; params?: Record<string, unknown> };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, error: 'Dữ liệu gửi lên không đúng định dạng' }, { status: 400 });
  }
  const params = body.params ?? {};
  try {
    if (body.action === 'AddApplication' || body.action === 'DelApplication') {
      const app = {
        appId: String(params.appId ?? ''),
        appName: String(params.appName ?? ''),
        domain: params.domain ? String(params.domain) : undefined,
        host: params.host ? String(params.host) : undefined,
        authType: typeof params.authType === 'number' ? params.authType : 1,
        authId: params.authId ? String(params.authId) : undefined,
      };
      const data =
        body.action === 'AddApplication'
          ? await addApplication(app, operator)
          : await delApplication(app, operator);
      return NextResponse.json({ ok: true, data });
    }
    if (!isSsoAdminAction(body.action)) {
      return NextResponse.json({ ok: false, error: 'Thao tác không được phép' }, { status: 403 });
    }
    const raw = await callSsoAdmin(operator, body.action, params);
    const data = body.action === 'GetSysLogGridJson' ? normalizeSysLogGrid(raw) : raw;
    return NextResponse.json({ ok: true, data });
  } catch (e) {
    const detail = friendlyErrorMessage(e, 'Lỗi máy chủ');
    return NextResponse.json({ ok: false, error: detail }, { status: 502 });
  }
}
