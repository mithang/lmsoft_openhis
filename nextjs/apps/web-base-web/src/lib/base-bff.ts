import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { BASE_READ_ACTIONS, BASE_WRITE_ACTIONS, sanitizeBasePayload } from './base-actions';
import { callBase, identityFromOperator, type BaseCallContext } from './base-api';
import { getSession, SESSION_COOKIE } from './session';
import { intParamOf } from './int-param';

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
  // dot-523 (CARRY dot-517 #1): hasOwn — action 'constructor'/'toString'/
  // '__proto__'... không được kế thừa truthy từ Object.prototype qua cổng 403.
  const kind = Object.hasOwn(allowlist, action) ? allowlist[action] : undefined;
  if (!kind) {
    return NextResponse.json(
      { ok: false, error: `Thao tác không nằm trong allowlist: ${action || '(thiếu action)'}` },
      { status: 403 },
    );
  }
  try {
    const payload = sanitizeBasePayload(rawInput);
    // page/rows từ query là chuỗi — ép số cho backend Pagination.
    // dot-2097: Number() trần nhận page=0x10->16/1e2->100/1.5->1 và
    // chuỗi nguyên khổng lồ thành 1e20 xuống bind Pagination int?
    // gốc tràn mờ; chỉ nguyên thập phân thuần trong trần int32 mới
    // qua (intParamOf dot-2086), còn lại về mặc định cũ page 1/rows 20.
    for (const k of ['page', 'rows']) {
      if (typeof payload[k] === 'string') {
        const n = intParamOf(payload[k], NaN);
        payload[k] = n > 0 && n <= 2147483647 ? n : k === 'page' ? 1 : 20;
      }
    }
    // Base Web là bản Areas: chẩn đoán/chứng hậu/mục từ điển là danh mục
    // dùng chung OrganizeId="*" (backend BaseController.Catalog/Sys2) —
    // BFF tự truyền orgScope, client không khai được (sanitize đã bỏ).
    if (/^(SysDiagnosis|SysTCMSyndrome|ItemsData)_/.test(action)) payload.orgScope = '*';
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
  // dot-523 (CARRY dot-517 #5): guard session trước khi parse body — unauth
  // trả 401 ngay, không chạm req.json() (không lộ 400/403, không parse thừa).
  if (!baseContextFromSession(req)) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Tham số không hợp lệ (dữ liệu gửi lên không đúng định dạng)' }, { status: 400 });
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return NextResponse.json({ ok: false, error: 'Tham số không hợp lệ (dữ liệu gửi lên phải là đối tượng)' }, { status: 400 });
  }
  const { action, ...rest } = body as Record<string, unknown>;
  return dispatch(req, BASE_WRITE_ACTIONS, typeof action === 'string' ? action : '', rest);
}
