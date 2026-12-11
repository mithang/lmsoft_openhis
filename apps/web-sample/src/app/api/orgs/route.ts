import { NextRequest, NextResponse } from 'next/server';
import { getOrgList } from '@/lib/baseapi';
import { getSession, SESSION_COOKIE } from '@/lib/session';

export async function GET(req: NextRequest) {
  if (!getSession(req.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  try {
    const orgs = await getOrgList();
    return NextResponse.json({ ok: true, data: orgs });
  } catch (e) {
    return NextResponse.json({ ok: false, error: e instanceof Error ? e.message : 'Lỗi máy chủ' }, { status: 502 });
  }
}
