import { NextRequest, NextResponse } from 'next/server';
import { getDepartList } from '@/lib/baseapi';
import { getSession, SESSION_COOKIE } from '@/lib/session';

export async function GET(req: NextRequest) {
  if (!getSession(req.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  try {
    const depts = await getDepartList();
    return NextResponse.json({ ok: true, data: depts });
  } catch (e) {
    return NextResponse.json({ ok: false, error: e instanceof Error ? e.message : 'Lỗi máy chủ' }, { status: 502 });
  }
}
