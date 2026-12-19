import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { HERP_READ_ACTIONS, HERP_WRITE_ACTIONS, sanitizeHerpPayload } from './herp-actions';
import { callHerp, identityFromOperator, type HerpCallContext } from './herp-api';
import { getSession, SESSION_COOKIE, withSessionRefresh } from './session';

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
 * dot-1282 (residual dot-533/dot-511 #7b): mọi response dispatch SAU
 * guard đều bọc withSessionRefresh (helper chung ở session.ts, dot-1296
 * export cho 9 route ngoài dispatch) để cookie browser đồng bộ mốc
 * slide phía server; 401 của guard trả trần, không Set-Cookie. KHÔNG
 * gắn ở middleware: edge không đọc được store in-memory, refresh mù
 * theo sự hiện diện của cookie sẽ gia hạn cả cookie chết/giả và chặn
 * sso-adopt (middleware chỉ adopt khi KHÔNG có cookie session).
 */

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
    // InventoryQueryList/NoPc (dot-1314): InventorySearchDTO lồng dưới
    // `param` (InventoryQueryRequest); nhận phẳng từ query rồi bọc lại —
    // thiếu bọc thì req.param=null và backend trả lưới rỗng. pdId là đợt
    // kiểm kê (kc_pdxx.Id, từ dropdown InventoryDates), không phải mã kho;
    // pdId/kcxs ép số (long/int), pdId<=0/không phải số thì bỏ để backend
    // tự trả rỗng như gốc. warehouseId giữ top-level cho envelope seed kho.
    if ((action === 'InventoryQueryList' || action === 'InventoryQueryNoPc') && !payload.param) {
      const param: Record<string, unknown> = {};
      const pdId = Number(payload.pdId);
      if (Number.isFinite(pdId) && pdId > 0) param.pdId = Math.trunc(pdId);
      for (const k of ['pdsj', 'keyWord', 'wzzt', 'lb']) {
        if (payload[k] !== undefined && payload[k] !== '') param[k] = payload[k];
      }
      if (payload.kcxs !== undefined && payload.kcxs !== '') {
        const kcxs = Number(payload.kcxs);
        if (Number.isFinite(kcxs)) param.kcxs = Math.trunc(kcxs);
      }
      for (const k of ['pdId', 'pdsj', 'keyWord', 'wzzt', 'lb', 'kcxs']) delete payload[k];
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
