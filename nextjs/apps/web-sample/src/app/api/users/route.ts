import { NextRequest, NextResponse } from 'next/server';
import { getSysUserPage } from '@/lib/baseapi';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { intParamOf } from '@/lib/int-param';

export async function GET(req: NextRequest) {
  if (!getSession(req.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const sp = req.nextUrl.searchParams;
  // dot-2089: hex/scientific/Infinity không thành trang giả.
  const page = Math.max(1, intParamOf(sp.get('page'), 1) || 1);
  const rows = Math.min(50, Math.max(1, intParamOf(sp.get('rows'), 10) || 10));
  const keyword = sp.get('q') ?? '';
  try {
    const data = await getSysUserPage(page, rows, keyword);
    // dot-2285: rows luôn mảng đúng slice (SysUserSvcPageSchema
    // fail-closed khi null/thiếu/lệch) — không còn fallback rỗng giả.
    return NextResponse.json({ ok: true, data: { rows: data.rows, total: data.total, page, records: data.total } });
  } catch (e) {
    return NextResponse.json({ ok: false, error: e instanceof Error ? e.message : 'Lỗi máy chủ' }, { status: 502 });
  }
}
