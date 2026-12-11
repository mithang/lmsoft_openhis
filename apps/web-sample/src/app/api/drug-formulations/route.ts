import { NextRequest, NextResponse } from 'next/server';
import { getDrugFormulationUsageList } from '@/lib/baseapi';
import { getSession, SESSION_COOKIE } from '@/lib/session';

/** GET /api/drug-formulations — dạng bào chế ↔ cách dùng, dữ liệu thật từ BaseAPI. */
export async function GET(req: NextRequest) {
  if (!getSession(req.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  try {
    const all = await getDrugFormulationUsageList();
    return NextResponse.json({ ok: true, data: all });
  } catch (e) {
    return NextResponse.json({ ok: false, error: e instanceof Error ? e.message : 'Lỗi máy chủ' }, { status: 502 });
  }
}
