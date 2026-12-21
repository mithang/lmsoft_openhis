import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import {
  callSsoAdmin, isSsoAdminAction, normalizeRoleGrid, normalizeSysLogGrid, ROLE_PAGE_SIZE,
} from '@/lib/sso-admin';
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
  // dot-530: body null/mảng/không-object và params không phải plain
  // object phải 400, không ném TypeError ngoài try (500).
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return NextResponse.json({ ok: false, error: 'Dữ liệu gửi lên không đúng định dạng' }, { status: 400 });
  }
  if (
    body.params !== undefined &&
    (body.params === null || typeof body.params !== 'object' || Array.isArray(body.params))
  ) {
    return NextResponse.json({ ok: false, error: 'Dữ liệu gửi lên không đúng định dạng' }, { status: 400 });
  }
  const params = body.params ?? {};
  try {
    if (body.action === 'AddApplication' || body.action === 'DelApplication') {
      // dot-530: field manage chỉ nhận string — mảng lồng/object/number
      // không được String() ép thành 'x'/'[object Object]' gửi Manage.
      const strField = (v: unknown): string | undefined =>
        typeof v === 'string' ? v : undefined;
      const badField = [params.appId, params.appName, params.domain, params.host, params.authId]
        .some((v) => v !== undefined && v !== null && typeof v !== 'string');
      if (badField) {
        return NextResponse.json({ ok: false, error: 'Dữ liệu gửi lên không đúng định dạng' }, { status: 400 });
      }
      const app = {
        appId: strField(params.appId) ?? '',
        appName: strField(params.appName) ?? '',
        domain: strField(params.domain) || undefined,
        host: strField(params.host) || undefined,
        authType:
          typeof params.authType === 'number' && Number.isFinite(params.authType)
            ? params.authType
            : 1,
        authId: strField(params.authId) || undefined,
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
    // dot-2164: GetRoleGridJson page echo = q.page nullable, total
    // theo q.rows — chốt page/rows hợp lệ như BodySchema mrqc/emr
    // (thiếu -> mặc định 1/ROLE_PAGE_SIZE, sai -> 400) để
    // normalizeRoleGrid fail-closed không 502 oan request thiếu
    // trang; RoleClient luôn gửi page >= 1, rows = ROLE_PAGE_SIZE.
    let gridParams = params;
    if (body.action === 'GetRoleGridJson') {
      const pageOk = params.page === undefined
        || (typeof params.page === 'number' && Number.isSafeInteger(params.page)
          && params.page >= 1 && params.page <= 10000);
      const rowsOk = params.rows === undefined
        || (typeof params.rows === 'number' && Number.isSafeInteger(params.rows)
          && params.rows >= 1 && params.rows <= ROLE_PAGE_SIZE);
      if (!pageOk || !rowsOk) {
        return NextResponse.json({ ok: false, error: 'Tham số không hợp lệ' }, { status: 400 });
      }
      gridParams = { ...params, page: params.page ?? 1, rows: params.rows ?? ROLE_PAGE_SIZE };
    }
    const raw = await callSsoAdmin(operator, body.action, gridParams);
    const data = body.action === 'GetSysLogGridJson'
      ? normalizeSysLogGrid(raw)
      : body.action === 'GetRoleGridJson'
        ? normalizeRoleGrid(raw)
        : raw;
    return NextResponse.json({ ok: true, data });
  } catch (e) {
    const detail = friendlyErrorMessage(e, 'Lỗi máy chủ');
    return NextResponse.json({ ok: false, error: detail }, { status: 502 });
  }
}
