import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { callParity, ParityError } from '@/lib/pds-parity';
import { findParityEndpoint } from '@/lib/pds-parity-allowlist';
import { SSO_COOKIE } from '@/lib/cookies';

/**
 * POST /api/pds/parity { endpoint, params } — dot-150.
 * BFF proxy có allowlist tới các endpoint parity của PDS.API (bọc controller
 * gốc PDS Web). Yêu cầu session đăng nhập; OrganizeId/UserCode lấy từ session,
 * client không lái được tổ chức (params không được ghi đè các field envelope).
 */
const BodySchema = z.object({
  endpoint: z.string().min(1),
  params: z.record(z.string(), z.unknown()).optional().default({}),
});

export async function POST(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const parsed = BodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'Tham số không hợp lệ' }, { status: 400 });
  }
  const { endpoint, params } = parsed.data;
  if (!findParityEndpoint(endpoint)) {
    return NextResponse.json({ ok: false, error: 'Không thuộc danh sách' }, { status: 403 });
  }
  try {
    const data = await callParity(
      {
        organizeId: operator.organizeId ?? operator.topOrganizeId,
        topOrganizeId: operator.topOrganizeId,
        userCode: operator.userCode,
        userId: operator.userId,
      },
      endpoint,
      params,
      req.cookies.get(SSO_COOKIE)?.value,
    );
    return NextResponse.json({ ok: true, data });
  } catch (e) {
    const status = e instanceof ParityError ? 422 : 502;
    return NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Không gọi được API gốc') },
      { status },
    );
  }
}
