import { z } from 'zod';
import { settApiUrl } from './env';
import { errorText, firstNonBlank } from './text-normalize';

/**
 * BFF client gọi Sett.API .NET THẬT (http://127.0.0.1:7002) — portal CIS.
 *
 * Chỉ 1 endpoint trong vòng dot-110 (#121): `POST
 * api/PatientAnon/InHosPatientQuery` — danh sách bệnh nhân nội trú, KHÔNG
 * cần JWT/token (Sett.API không có auth middleware; controller
 * PatientAnon chỉ dispatch theo action, service chỉ dùng OrganizeId +
 * lọc kh/zjh/xm/zyh — AppId không được đọc ở endpoint này, đã xác minh
 * bằng code gốc Newtouch.Sett.API/Controllers/SettApiControllers.cs +
 * Services/PatientAnonService.cs).
 *
 * KHÔNG dùng BFF stub `cis/sett-query` (trả 503 — stub đó chỉ chặn 5
 * action cần token Sett.API, còn PatientAnon là tokenless). Mẫu copy từ
 * web-sett `src/lib/settapi.ts` (#49, cùng endpoint đã wire).
 *
 * Envelope Sett.API: {code, msg, data, sub_code, sub_msg} — code 10000 =
 * OK, 40004 = không tìm thấy / thiếu tham số (kết quả đúng, không phải
 * lỗi kết nối — BFF chuyển thành danh sách rỗng). LUÔN HTTP 200.
 *
 * Cột thật (SQL gốc PatientAnonService.InHosPatientQuery — zy_brjbxx
 * join xt_brxz/xt_cw/xt_bq): zyh, xm, xb, zybz, brxzmc, kh, nl (nlshow),
 * cw (cwmc — MÃ khu/buồng thô, KHÔNG phải số giường thật), ryrq, cyrq,
 * bqmc, zyts = datediff(day, ryrq, cyrq || hôm nay).
 */

export const SettApiCode = { OK: 10000, NOT_FOUND: 40004, ERROR: 20000 } as const;

const SettResponseSchema = z.object({
  code: z.number(),
  msg: z.string().nullable().optional(),
  data: z.unknown().nullable().optional(),
  sub_code: z.string().nullable().optional(),
  sub_msg: z.string().nullable().optional(),
});

export class SettApiError extends Error {
  constructor(
    public code: number,
    message: string,
  ) {
    super(message);
    this.name = 'SettApiError';
  }
}

async function postSett<T>(path: string, body: unknown, dataSchema: z.ZodType<T>): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${settApiUrl()}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(30000),
    });
  } catch {
    throw new SettApiError(0, 'Không kết nối được hệ thống viện phí (mất kết nối hoặc quá thời gian chờ), vui lòng thử lại');
  }
  if (!res.ok) throw new SettApiError(res.status, `Hệ thống viện phí trả lỗi HTTP ${res.status}`);
  const json = (await res.json()) as unknown;
  const env = SettResponseSchema.parse(json);
  if (env.code !== SettApiCode.OK) {
    // dot-1607: msg trắng lùi sub_msg thật thay vì mã lỗi chung chung.
    throw new SettApiError(env.code, errorText(`Hệ thống viện phí trả mã ${env.code}`, env.msg, env.sub_msg));
  }
  return dataSchema.parse(env.data);
}

/** 1 dòng bệnh nhân nội trú — đúng cột SQL gốc trả về (passthrough cho field lạ). */
export const InHosPatientRowSchema = z
  .object({
    zyh: z.string().nullable().optional(),
    xm: z.string().nullable().optional(),
    xb: z.string().nullable().optional(),
    zybz: z.string().nullable().optional(),
    brxzmc: z.string().nullable().optional(),
    kh: z.string().nullable().optional(),
    nl: z.string().nullable().optional(),
    cw: z.string().nullable().optional(),
    ryrq: z.string().nullable().optional(),
    cyrq: z.string().nullable().optional(),
    bqmc: z.string().nullable().optional(),
    zyts: z.number().nullable().optional(),
  })
  .passthrough();

export type InHosPatientRow = z.infer<typeof InHosPatientRowSchema>;

/**
 * Bệnh nhân nội trú — POST api/PatientAnon/InHosPatientQuery.
 * Không tham số -> toàn bộ danh sách (demo: 1 dòng thật, zyh 01000).
 * AppId 'CIS' (portal gọi) — endpoint không đọc AppId nên giá trị này
 * không ảnh hưởng kết quả; probe 12e dùng AppId 'Sett' cho cùng 1 dòng.
 */
export async function getInHosPatientQuery(
  organizeId: string,
  params: { kh?: string; zjh?: string; xm?: string; zyh?: string } = {},
) {
  // dot-1607: mã lọc đệm trim, trắng bỏ như thiếu; OrganizeId đệm trim.
  const paradata: Record<string, string> = {};
  for (const [k, v] of Object.entries(params)) {
    const s = firstNonBlank(v);
    if (s) paradata[k] = s;
  }
  return postSett(
    '/api/PatientAnon/InHosPatientQuery',
    { AppId: 'CIS', OrganizeId: organizeId.trim(), methodcode: 'InHosPatientQuery', paradata },
    z.array(InHosPatientRowSchema),
  );
}
