import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { callParity, ParityError } from '@/lib/mrms-api';
import { SSO_COOKIE } from '@/lib/cookies';

/** dot-153: dữ liệu thật qua MRMS.API parity /api/Record/PatList (bọc controller gốc). */
export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  const sp = req.nextUrl.searchParams;
  const params: Record<string, unknown> = {
    keyword: sp.get('keyword') ?? undefined,
    zyh: sp.get('zyh') ?? undefined,
    type: sp.get('type') ?? undefined,
    cyts: sp.get('cyts') ?? undefined,
    blzt: sp.get('blzt') ?? undefined,
    kssj: sp.get('kssj') ?? undefined,
    jssj: sp.get('jssj') ?? undefined,
    page: Number(sp.get('page') ?? 1), rows: Number(sp.get('rows') ?? 20),
  };
  try {
    const data = await callParity(
      { organizeId: operator.organizeId ?? operator.topOrganizeId, topOrganizeId: operator.topOrganizeId,
        userCode: operator.userCode ?? operator.rygh },
      '/api/Record/PatList', params, req.cookies.get(SSO_COOKIE)?.value,
    );
    return NextResponse.json({ ok: true, data });
  } catch (e) {
    const status = e instanceof ParityError ? 422 : 502;
    return NextResponse.json({ ok: false, error: friendlyErrorMessage(e, 'Không gọi được MRMS.API') }, { status });
  }
}
