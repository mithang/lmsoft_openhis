import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { DEMO_ORGANIZE_ID, invokeCis } from '@/lib/cis-api';

/** POST /api/cis/invoke — BFF gọi domain gốc CIS (dot-148), session bắt buộc. */
const Body = z.object({
  service: z.string().min(1),
  method: z.string().min(1),
  args: z.record(z.unknown()).optional(),
});

export async function POST(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, error: 'Tham số không hợp lệ' }, { status: 400 });
  try {
    const args = { ...(parsed.data.args ?? {}) };
    // dot-161 Rehab: interface GetSfxmZxksSelectJson(string zyh, string kspy)
    // nhưng zyh thực chất là orgId (impl DoctorserviceDmnService + RehabController
    // truyền OrganizeId) — BFF tiêm OrganizeId của session, không tin client gửi.
    if (parsed.data.service === 'IDoctorserviceDmnService' && parsed.data.method === 'GetSfxmZxksSelectJson') {
      args.zyh = operator.organizeId ?? operator.topOrganizeId ?? DEMO_ORGANIZE_ID;
    }
    // dot-149 identity người dùng thật (route trước đây chưa truyền — dot-161 nối):
    // backend dùng thay identity svc-nextjs cho OrganizeId/UserCode gốc.
    const data = await invokeCis(parsed.data.service, parsed.data.method, args, {
      account: operator.userCode ?? undefined,
      userId: operator.userId ?? undefined,
      userName: operator.userName ?? undefined,
      rygh: operator.rygh ?? undefined,
      departmentCode: operator.departmentCode ?? undefined,
      organizeId: operator.organizeId ?? operator.topOrganizeId ?? undefined,
    });
    return NextResponse.json({ ok: true, data });
  } catch (e) {
    return NextResponse.json({ ok: false, error: e instanceof Error ? e.message : 'Lỗi CIS.API' }, { status: 502 });
  }
}
