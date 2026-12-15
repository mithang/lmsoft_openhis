import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { invokeCis } from '@/lib/cis-api';

/** POST /api/cis/invoke — BFF gọi domain gốc CIS (dot-148), session bắt buộc. */
const Body = z.object({
  service: z.string().min(1),
  method: z.string().min(1),
  args: z.record(z.unknown()).optional(),
});

export async function POST(req: NextRequest) {
  if (!getSession(req.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, error: 'Tham số không hợp lệ' }, { status: 400 });
  try {
    const data = await invokeCis(parsed.data.service, parsed.data.method, parsed.data.args ?? {});
    return NextResponse.json({ ok: true, data });
  } catch (e) {
    return NextResponse.json({ ok: false, error: e instanceof Error ? e.message : 'Lỗi CIS.API' }, { status: 502 });
  }
}
