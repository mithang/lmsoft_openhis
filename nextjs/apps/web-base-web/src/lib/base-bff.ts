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

/**
 * dot-3353: OrganizeId envelope /api/base = topOrganizeId, rồi
 * organizeId, thiếu/trắng cả hai mới dùng tổ chức demo đã probe
 * (hành vi fallback cũ). Trước đây `topOrganizeId ?? organizeId ??
 * DEMO` để lọt ''/' ' (không nullish) che organizeId thật và gửi
 * OrganizeId trắng lên HOSP.API cho mọi action ma trận dot-3343 ->
 * rỗng/lỗi giả; giá trị có khoảng trắng bao cũng gửi nguyên văn.
 * Nay trim 2 phía, trắng coi như thiếu (cùng họ dot-3348 catalog/
 * Manage, sót ở BFF chính này).
 */
export function resolveBaseOrganizeId(operator: {
  topOrganizeId?: string | null;
  organizeId?: string | null;
}): string {
  return operator.topOrganizeId?.trim() || operator.organizeId?.trim() || DEMO_ORGANIZE_ID;
}

export function baseContextFromSession(req: NextRequest): BaseCallContext | null {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) return null;
  return {
    identity: identityFromOperator(operator),
    organizeId: resolveBaseOrganizeId(operator),
  };
}

/**
 * dot-3353: page/rows có mặt mà hỏng -> lỗi 400 tường minh, không
 * nuốt thành mặc định. dot-2097 chỉ chặn chuỗi không phải nguyên
 * thập phân thuần/trần int32 rồi lùi page 1/rows 20, và số POST
 * 1.5/-1/1e20/bool/mảng đi thẳng xuống bind Pagination int? gốc
 * (tràn/mặc định mờ) — client tưởng đang ở trang mình xin, dữ
 * liệu lại là trang khác (cùng họ fail-closed dot-3348 drug-usage,
 * dot-2088 chan-doan/thuoc). Vắng mặt giữ nguyên (backend Page()
 * mặc định page 1/rows 15, trần rows 500 do backend clamp như
 * gốc); chuỗi nguyên hợp lệ ép số như cũ. `pagination` lồng
 * {page,rows} backend cũng đọc (BaseController.Page) nên kiểm
 * cùng luật; pagination không phải đối tượng -> 400 thay vì bind
 * lỗi mờ phía vendor. Trả thông điệp lỗi hoặc null khi hợp lệ;
 * payload được chuẩn hóa tại chỗ.
 */
export function validateBasePagination(payload: Record<string, unknown>): string | null {
  const check = (box: Record<string, unknown>): boolean => {
    for (const k of ['page', 'rows']) {
      if (!(k in box)) continue;
      const v = box[k];
      const n = typeof v === 'string' ? intParamOf(v, NaN) : typeof v === 'number' ? v : NaN;
      if (!Number.isSafeInteger(n) || n < 1 || n > 2147483647) return false;
      box[k] = n;
    }
    return true;
  };
  if (!check(payload)) return 'Tham số truy vấn không hợp lệ';
  if ('pagination' in payload) {
    const pagination = payload['pagination'];
    if (!pagination || typeof pagination !== 'object' || Array.isArray(pagination)) {
      return 'Tham số truy vấn không hợp lệ';
    }
    if (!check(pagination as Record<string, unknown>)) return 'Tham số truy vấn không hợp lệ';
  }
  return null;
}

export function baseResultCount(data: unknown): number {
  if (Array.isArray(data)) return data.length;
  if (data && typeof data === 'object') {
    const rows = (data as Record<string, unknown>).rows;
    if (Array.isArray(rows)) return rows.length;
    return 1;
  }
  // dot-3366: null thật (row không thấy bản ghi) count 0 giữ
  // nguyên; scalar/bool/undefined không thuộc shape nào của
  // contract typed (paged/rows/row/ack/any đều mảng/object/null)
  // nên count 1 cũ là tổng giả — ném lỗi để dispatch trả 502
  // tường minh thay vì {ok:true, count:1} cho payload lệch spec.
  if (data === null) return 0;
  throw new Error('Dữ liệu trả về không đúng định dạng');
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
    // dot-3353: page/rows/pagination hỏng -> 400, không gọi upstream
    // (validateBasePagination ở trên; sanitize đã bỏ null nên khóa có
    // mặt là giá trị thật client gửi).
    const paginationError = validateBasePagination(payload);
    if (paginationError) {
      return NextResponse.json({ ok: false, error: paginationError }, { status: 400 });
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
