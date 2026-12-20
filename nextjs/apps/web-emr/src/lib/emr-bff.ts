import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { intParamOf } from './int-param';
import { hasEmrIdentityCode, identityFromOperator, type EmrCallContext } from './emr-api';
import { sanitizeEmrValue } from './emr-sanitize';
import { DEMO_ORGANIZE_ID } from './manage-api';
import { getSession, SESSION_COOKIE } from './session';

/**
 * Khung BFF EMR dot-145 dùng chung cho src/app/api/emr/<nhóm>/route.ts,
 * theo mẫu api/benh-an/* (dot-144): session 401, zod 400, upstream 502,
 * trả {ok:true,data,count}. Identity (userCode/rygh/userName/dept) và
 * OrganizeId lấy từ operator session đã kiểm chứng — body/query của client
 * KHÔNG khai được identity (schema không nhận các trường đó, envelope ghi đè).
 *
 * Quy ước: GET ?action=<đọc>&... cho endpoint đọc; POST {action:<ghi>,...}
 * cho endpoint ghi. Action không thuộc nhóm → 403.
 */

export const emrStr = z.string().trim().max(512).optional().default('');
export const emrReqStr = z.string().trim().min(1).max(512);
// Ngày rỗng → undefined để JSON.stringify BỎ field khỏi payload: backend
// khai DateTime? (GetNursingGrid kssj/jsrq, GetAdvice kssj/jssj) binding
// chuỗi '' fail và bị mask thành lỗi token 40004 (dot-145 reverify).
export const emrDate = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}([ T]\d{2}:\d{2}(:\d{2})?)?$/, 'Ngày phải dạng yyyy-MM-dd')
  .optional()
  .or(z.literal(''))
  .transform((v) => (v ? v : undefined));
// dot-2088: z.coerce.number nhan hex/exponent/rong (0x10->16, 1e2->100, ''->0)
// thanh phan trang gia (mau sett dot-1683/cis dot-1756) — chi nguyen thap
// phan thuan qua intParamOf, dang hong -> NaN -> 400 nhu gia tri am/0 cu.
export const emrPage = z.union([z.string(), z.number()]).transform((v) => (typeof v === 'number' ? v : intParamOf(v, NaN))).pipe(z.number().int().min(1).max(10000)).default(1);
export const emrRows = z.union([z.string(), z.number()]).transform((v) => (typeof v === 'number' ? v : intParamOf(v, NaN))).pipe(z.number().int().min(1).max(500)).default(50);
// dot-521: entity/list/docData là payload tự do từ client nên phải strip đệ
// quy identity/envelope lồng object/mảng-lồng-mảng (mọi biến thể hoa-thường)
// trước khi run/upstream; identity thật chỉ lấy từ session ở envelope.
export const emrEntity = z
  .record(z.string(), z.unknown())
  .transform((v) => sanitizeEmrValue(v));
export const emrEntityList = z.array(emrEntity).max(500);
/**
 * dot-1463 Hljl empty: gốc HljlGraph.BtnSubmit chặn từng dòng thiếu
 * jlwzsj/jlrq ("Ghi chú ngày và giờ ghi không được để trống") và không
 * POST khi không có dòng chờ nộp. Backend SubmitHljl chỉ Require zyh +
 * data.Count>0 nên data={} vẫn insert dòng bl_hljldata rỗng (jlwzsj null,
 * không bao giờ hiện lại qua HljlLoadData between ngày) — chặn tại BFF
 * đúng điều kiện gốc, khóa không phân biệt hoa/thường như helper UI.
 */
export const emrHljlEntity = emrEntity.refine((data) => {
  const has = (name: string) => Object.entries(data).some(
    ([k, v]) => k.toLowerCase() === name && v !== null && v !== undefined && String(v).trim() !== '',
  );
  return has('jlwzsj') && has('jlrq');
}, 'Ghi chú ngày và giờ ghi không được để trống');
export const emrHtml = z.string().max(2_000_000);
export const emrDocData = z
  .array(z.unknown())
  .max(1000)
  .transform((v) => sanitizeEmrValue(v))
  .optional()
  .default([]);

export interface EmrActionHandler<T> {
  // dot-2084: input unknown — T la OUTPUT sau transform/default (vd emrDocData), khong phai input.
  schema: z.ZodType<T, z.ZodTypeDef, unknown>;
  run: (input: T, ctx: EmrCallContext) => Promise<unknown>;
}

export type EmrActionMap = Record<string, EmrActionHandler<unknown>>;

/** Khai 1 action với schema + hàm chạy typed; dispatch kiểm zod trước khi chạy. */
export function emrAction<S extends z.ZodTypeAny>(
  schema: S,
  run: (input: z.output<S>, ctx: EmrCallContext) => Promise<unknown>,
): EmrActionHandler<unknown> {
  return {
    schema,
    run: run as (input: unknown, ctx: EmrCallContext) => Promise<unknown>,
  };
}

/** Dựng ngữ cảnh gọi EMR.API từ session; organizeId thiếu thì fallback demo như dot-144. */
export function emrContextFromSession(req: NextRequest): EmrCallContext | null {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) return null;
  return {
    identity: identityFromOperator(operator),
    organizeId: operator.topOrganizeId ?? operator.organizeId ?? DEMO_ORGANIZE_ID,
  };
}

/** count cho {ok,data,count}: rows của paged / độ dài mảng / 1 cho object. */
export function emrResultCount(data: unknown): number {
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
  handlers: EmrActionMap,
  action: string,
  rawInput: Record<string, unknown>,
  isWrite: boolean,
): Promise<NextResponse> {
  const ctx = emrContextFromSession(req);
  if (!ctx) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  // dot-459: chặn ghi khi identity session thiếu mã người dùng (cả userCode
  // lẫn rygh trống/whitespace) — backend suy CreatorCode từ identity này,
  // trống sẽ thành bản ghi CreatorCode rỗng hoặc lỗi cột NOT NULL. Chặn
  // trước khi chạy handler, không gọi backend; đọc (GET) giữ nguyên.
  if (isWrite && !hasEmrIdentityCode(ctx.identity)) {
    return NextResponse.json(
      { ok: false, error: 'Phiên đăng nhập thiếu mã người dùng (CreatorCode), vui lòng đăng nhập lại' },
      { status: 401 },
    );
  }
  // dot-521: chỉ action khai trực tiếp trong map mới hợp lệ; lookup thẳng
  // handlers[action] sẽ lấy thành viên prototype (constructor/toString/
  // __proto__...) rồi crash ở handler.schema thay vì trả 403.
  const handler = Object.hasOwn(handlers, action) ? handlers[action] : undefined;
  if (!handler) {
    return NextResponse.json(
      { ok: false, error: `Thao tác không nằm trong allowlist: ${action || '(thiếu action)'}` },
      { status: 403 },
    );
  }
  const parsed = handler.schema.safeParse(rawInput);
  if (!parsed.success) {
    const detail = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    return NextResponse.json({ ok: false, error: `Tham số không hợp lệ (${detail})` }, { status: 400 });
  }
  try {
    const data = await handler.run(parsed.data, ctx);
    return NextResponse.json({ ok: true, data, count: emrResultCount(data) });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Không gọi được API gốc') },
      { status: 502 },
    );
  }
}

/** GET /api/emr/<nhóm>?action=... — chỉ action đọc khai trong map. */
export function emrBffGet(handlers: EmrActionMap) {
  return async (req: NextRequest): Promise<NextResponse> => {
    const params = Object.fromEntries(req.nextUrl.searchParams.entries());
    const { action, ...rest } = params;
    return dispatch(req, handlers, action ?? '', rest, false);
  };
}

/** POST /api/emr/<nhóm> {action,...} — chỉ action ghi khai trong map. */
export function emrBffPost(handlers: EmrActionMap) {
  return async (req: NextRequest): Promise<NextResponse> => {
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      // Session kiểm trước ở dispatch; body hỏng vẫn cần 401 nếu chưa đăng nhập.
      if (!emrContextFromSession(req)) {
        return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
      }
      return NextResponse.json({ ok: false, error: 'Tham số không hợp lệ (dữ liệu gửi lên không đúng định dạng)' }, { status: 400 });
    }
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      if (!emrContextFromSession(req)) {
        return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
      }
      return NextResponse.json({ ok: false, error: 'Tham số không hợp lệ (dữ liệu gửi lên phải là đối tượng)' }, { status: 400 });
    }
    const { action, ...rest } = body as Record<string, unknown>;
    return dispatch(req, handlers, typeof action === 'string' ? action : '', rest, true);
  };
}
