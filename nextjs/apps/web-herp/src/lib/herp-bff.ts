import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { HERP_READ_ACTIONS, HERP_WRITE_ACTIONS, sanitizeHerpPayload } from './herp-actions';
import { callHerp, identityFromOperator, type HerpCallContext } from './herp-api';
import { getSession, refreshSessionCookieHeader, SESSION_COOKIE } from './session';

/**
 * Khung BFF Herp dot-146: GET /api/herp?action=<đọc>&... , POST /api/herp
 * {action:<ghi>,...}. Session 401, action ngoài allowlist 403, upstream 502,
 * trả {ok:true,data,count}. Identity + OrganizeId từ operator session —
 * client không khai được (sanitize bỏ trường cấm, envelope ghi đè).
 */

export const DEMO_ORGANIZE_ID = '6d5752a7-234a-403e-aa1c-df8b45d3469f';

export function herpContextFromSession(req: NextRequest): HerpCallContext | null {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) return null;
  return {
    identity: identityFromOperator(operator),
    organizeId: operator.topOrganizeId ?? operator.organizeId ?? DEMO_ORGANIZE_ID,
  };
}

export function herpResultCount(data: unknown): number {
  if (Array.isArray(data)) return data.length;
  if (data && typeof data === 'object') {
    const rows = (data as Record<string, unknown>).rows;
    if (Array.isArray(rows)) return rows.length;
    return 1;
  }
  return data == null ? 0 : 1;
}

/**
 * dot-1282 (residual dot-533/dot-511 #7b): gắn Set-Cookie refresh Max-Age
 * vào response SAU khi session đã qua guard. getSession trong
 * herpContextFromSession đã slide expiry phía server ở mọi request có
 * session sống (kể cả 403/502/400) — header này chỉ đồng bộ cookie browser
 * theo đúng mốc slide đó, không kéo dài phiên hơn server, không mint/hồi
 * sinh: refreshSessionCookieHeader trả null nếu session không còn sống
 * (lạ/hết hạn/đã destroy) thì response giữ nguyên, không Set-Cookie.
 * KHÔNG gắn ở middleware: edge không đọc được store in-memory, refresh mù
 * theo sự hiện diện của cookie sẽ gia hạn cả cookie chết/giả và chặn
 * sso-adopt (middleware chỉ adopt khi KHÔNG có cookie session).
 */
function withSessionRefresh(req: NextRequest, res: NextResponse): NextResponse {
  const header = refreshSessionCookieHeader(req.cookies.get(SESSION_COOKIE)?.value);
  if (header) res.headers.set('Set-Cookie', header);
  return res;
}

async function dispatch(
  req: NextRequest,
  allowlist: Record<string, 'paged' | 'rows' | 'row' | 'ack' | 'any'>,
  action: string,
  rawInput: Record<string, unknown>,
): Promise<NextResponse> {
  const ctx = herpContextFromSession(req);
  if (!ctx) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const kind = allowlist[action];
  if (!kind) {
    return withSessionRefresh(
      req,
      NextResponse.json(
        { ok: false, error: `Thao tác không nằm trong allowlist: ${action || '(thiếu action)'}` },
        { status: 403 },
      ),
    );
  }
  try {
    const payload = sanitizeHerpPayload(rawInput);
    // ReceiptMain (dot-160): điều kiện tìm kiếm gốc nằm trong
    // CrkdjSearchParamDTO lồng dưới `param`; BFF nhận phẳng từ query rồi
    // bọc lại đúng contract, nếu không kssj/jssj/pdh bị backend bỏ qua.
    if (action === 'ReceiptMain' && !payload.param) {
      const param: Record<string, unknown> = {};
      for (const k of ['shzt', 'kssj', 'jssj', 'fph', 'pdh', 'djlx', 'deliveryNo']) {
        if (payload[k] !== undefined && payload[k] !== '') param[k] = payload[k];
        delete payload[k];
      }
      if (Object.keys(param).length) payload.param = param;
    }
    // page/rows từ query là chuỗi — ép số cho backend Pagination.
    for (const k of ['page', 'rows']) {
      if (typeof payload[k] === 'string') {
        const n = Number(payload[k]);
        payload[k] = Number.isFinite(n) && n > 0 ? Math.trunc(n) : k === 'page' ? 1 : 20;
      }
    }
    const data = await callHerp(action, payload, ctx, kind);
    return withSessionRefresh(
      req,
      NextResponse.json({ ok: true, data, count: herpResultCount(data) }),
    );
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

export async function herpBffGet(req: NextRequest): Promise<NextResponse> {
  const params = Object.fromEntries(req.nextUrl.searchParams.entries());
  const { action, ...rest } = params;
  return dispatch(req, HERP_READ_ACTIONS, action ?? '', rest);
}

export async function herpBffPost(req: NextRequest): Promise<NextResponse> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    if (!herpContextFromSession(req)) {
      return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
    }
    return withSessionRefresh(req, NextResponse.json({ ok: false, error: 'Tham số không hợp lệ (dữ liệu gửi lên không đúng định dạng)' }, { status: 400 }));
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    if (!herpContextFromSession(req)) {
      return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
    }
    return withSessionRefresh(req, NextResponse.json({ ok: false, error: 'Tham số không hợp lệ (dữ liệu gửi lên phải là đối tượng)' }, { status: 400 }));
  }
  const { action, ...rest } = body as Record<string, unknown>;
  return dispatch(req, HERP_WRITE_ACTIONS, typeof action === 'string' ? action : '', rest);
}
