import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { callParity, ParityError } from '@/lib/or-api';
import { SSO_COOKIE } from '@/lib/cookies';

/**
 * GET /api/or/patients — danh sách đăng ký mổ của bệnh nhân (OR_Registration)
 * qua OR.API `POST api/ORPatient/ORPatList` thật (dot-152: token svc-nextjs
 * qua Auth/GetToken kiểm credential thật, không còn BLOCKED-NO-API).
 * Tham số đúng QueryRequest gốc: zyh, ksrq/jsrq, djzt
 * (1 chờ đăng ký, 2 đã đăng ký, 3 đăng ký đã hủy).
 */
const QuerySchema = z.object({
  zyh: z.string().optional(),
  ksrq: z.string().optional(),
  jsrq: z.string().optional(),
  djzt: z.string().optional(),
});

export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const sp = req.nextUrl.searchParams;
  const q = QuerySchema.parse({
    zyh: sp.get('zyh') ?? undefined,
    ksrq: sp.get('ksrq') ?? undefined,
    jsrq: sp.get('jsrq') ?? undefined,
    djzt: sp.get('djzt') ?? undefined,
  });
  try {
    const data = await callParity(
      {
        // dot-1750: trim-pick, org toàn khoảng trắng không che org thật
        // (or-api fallback demo giữ nguyên residual union, không chạm).
        organizeId: operator.organizeId?.trim() || operator.topOrganizeId?.trim() || undefined,
        topOrganizeId: operator.topOrganizeId?.trim() || operator.organizeId?.trim() || undefined,
        // dot-1833: userCode đệm khoảng trắng lọt UserCode/rygh trần
        // upstream (bản sao sót org trim dot-1750) -> trim định danh.
        userCode: operator.userCode?.trim() || undefined,
      },
      '/api/ORPatient/ORPatList',
      // dot-1802: zyh/djzt/ngày bao khoảng trắng gửi trần upstream ->
      // lọc mã ' 1 '/zyh đệm không khớp 0 dòng oan (cùng lớp yplx
      // dot-1797); trim, rỗng giữ '' như cũ, key/endpoint nguyên.
      {
        zyh: (q.zyh ?? '').trim(),
        ksrq: (q.ksrq ?? '').trim(),
        jsrq: (q.jsrq ?? '').trim(),
        djzt: (q.djzt ?? '').trim(),
      },
      // dot-1867: trim token SSO chuyển tiếp như dashboard (token đệm
      // tra trượt phía .NET, token trắng gửi cookie rác).
      req.cookies.get(SSO_COOKIE)?.value?.trim() || undefined,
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
