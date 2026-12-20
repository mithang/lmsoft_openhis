import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { callParity, ParityError } from '@/lib/mrms-api';
import { SSO_COOKIE } from '@/lib/cookies';
import { intParamOf } from '@/lib/int-param';

/** dot-153: dữ liệu thật qua MRMS.API parity /api/MainRecord/GetGridList (bọc controller gốc). */
export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  const sp = req.nextUrl.searchParams;
  const params: Record<string, unknown> = {
    ksrq: sp.get('ksrq') ?? undefined,
    jsrq: sp.get('jsrq') ?? undefined,
    bazt: sp.get('bazt') ?? undefined,
    keyword: sp.get('keyword') ?? undefined,
    sfzh: sp.get('sfzh') ?? undefined,
    cykb: sp.get('cykb') ?? undefined,
    page: Math.max(1, intParamOf(sp.get('page'), 1) || 1),
    rows: Math.min(500, Math.max(1, intParamOf(sp.get('rows'), 20) || 20)),
  };
  try {
    const data = await callParity(
      { organizeId: operator.organizeId ?? operator.topOrganizeId, topOrganizeId: operator.topOrganizeId,
        userCode: operator.userCode ?? operator.rygh },
      '/api/MainRecord/GetGridList', params, req.cookies.get(SSO_COOKIE)?.value,
    );
    return NextResponse.json({ ok: true, data });
  } catch (e) {
    const status = e instanceof ParityError ? 422 : 502;
    return NextResponse.json({ ok: false, error: friendlyErrorMessage(e, 'Không gọi được API gốc') }, { status });
  }
}
