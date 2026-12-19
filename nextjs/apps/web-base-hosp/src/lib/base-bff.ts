import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { BASE_READ_ACTIONS, BASE_WRITE_ACTIONS, sanitizeBasePayload } from './base-actions';
import { callBase, identityFromOperator, type BaseCallContext } from './base-api';
import { getSession, SESSION_COOKIE } from './session';

/**
 * Khung BFF Base dot-147: GET /api/base?action=<đọc>&... , POST /api/base
 * {action:<ghi>,...}. Session 401, action ngoài allowlist 403, upstream 502,
 * trả {ok:true,data,count}. Identity + OrganizeId từ operator session —
 * client không khai được (sanitize bỏ trường cấm, envelope ghi đè).
 */

export const DEMO_ORGANIZE_ID = '6d5752a7-234a-403e-aa1c-df8b45d3469f';

export function baseContextFromSession(req: NextRequest): BaseCallContext | null {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) return null;
  return {
    identity: identityFromOperator(operator),
    organizeId: operator.topOrganizeId ?? operator.organizeId ?? DEMO_ORGANIZE_ID,
  };
}

export function baseResultCount(data: unknown): number {
  if (Array.isArray(data)) return data.length;
  if (data && typeof data === 'object') {
    const rows = (data as Record<string, unknown>).rows;
    if (Array.isArray(rows)) return rows.length;
    return 1;
  }
  return data == null ? 0 : 1;
}

/** dot-1470: lưới thư viện chung gốc đọc organizeId="*" (tab Thuốc/Vật tư
 * cơ bản, CommonLibrary/Index.cshtml gridList1/3) nên BFF tự truyền
 * orgScope="*" cho riêng CommonLibrary_GetGridJson — client không khai
 * được (sanitize bỏ orgscope). CommonLibrary_Sync KHÔNG nhận orgScope:
 * đích đồng bộ là tổ chức session như backend Org(r). */
export function withBaseOrgScope(
  action: string,
  payload: Record<string, unknown>,
): Record<string, unknown> {
  return action === 'CommonLibrary_GetGridJson' ? { ...payload, orgScope: '*' } : payload;
}

async function dispatch(
  req: NextRequest,
  allowlist: Record<string, 'paged' | 'rows' | 'row' | 'ack' | 'any'>,
  action: string,
  rawInput: Record<string, unknown>,
): Promise<NextResponse> {
  const ctx = baseContextFromSession(req);
  if (!ctx) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const kind = allowlist[action];
  if (!kind) {
    return NextResponse.json(
      { ok: false, error: `Thao tác không nằm trong allowlist: ${action || '(thiếu action)'}` },
      { status: 403 },
    );
  }
  try {
    const payload = withBaseOrgScope(action, sanitizeBasePayload(rawInput));
    // page/rows từ query là chuỗi — ép số cho backend Pagination.
    for (const k of ['page', 'rows']) {
      if (typeof payload[k] === 'string') {
        const n = Number(payload[k]);
        payload[k] = Number.isFinite(n) && n > 0 ? Math.trunc(n) : k === 'page' ? 1 : 20;
      }
    }
    const data = await callBase(action, payload, ctx, kind);
    return NextResponse.json({ ok: true, data, count: baseResultCount(data) });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Không gọi được API gốc') },
      { status: 502 },
    );
  }
}

export async function baseBffGet(req: NextRequest): Promise<NextResponse> {
  const params = Object.fromEntries(req.nextUrl.searchParams.entries());
  const { action, ...rest } = params;
  return dispatch(req, BASE_READ_ACTIONS, action ?? '', rest);
}

export async function baseBffPost(req: NextRequest): Promise<NextResponse> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    if (!baseContextFromSession(req)) {
      return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
    }
    return NextResponse.json({ ok: false, error: 'Tham số không hợp lệ (dữ liệu gửi lên không đúng định dạng)' }, { status: 400 });
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    if (!baseContextFromSession(req)) {
      return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
    }
    return NextResponse.json({ ok: false, error: 'Tham số không hợp lệ (dữ liệu gửi lên phải là đối tượng)' }, { status: 400 });
  }
  const { action, ...rest } = body as Record<string, unknown>;
  return dispatch(req, BASE_WRITE_ACTIONS, typeof action === 'string' ? action : '', rest);
}
