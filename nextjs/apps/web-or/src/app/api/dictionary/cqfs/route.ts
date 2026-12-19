import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getCqfsDictionary } from '@/lib/baseapi';
import { getSession, SESSION_COOKIE } from '@/lib/session';

/**
 * GET /api/dictionary/cqfs — dot-1418: mục dictionary SysItem Type='cqfs'
 * thật ({code, name}[]) để FE join cyfs Code -> Name (residual dot-1403).
 * Nguồn BaseAPI `POST api/system/GetItemDetailsList` (đã có sẵn, zt='1',
 * OrganizeId in {'*', orgId}); OrganizeId CHỈ lấy từ session server-side
 * (topOrganizeId ?? organizeId), client không lái được tổ chức, không
 * fallback org demo. Session thiếu -> 401; session thiếu org/upstream lỗi
 * -> 502 để FE giữ mã cyfs gốc. Chỉ trả nhóm cqfs, không toàn bộ dictionary.
 */
export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  // dot-1750: trim-pick, topOrganizeId toàn khoảng trắng không che organizeId thật.
  const organizeId = operator.topOrganizeId?.trim()
    ? operator.topOrganizeId.trim()
    : (operator.organizeId?.trim() ?? '');
  if (!organizeId.trim()) {
    return NextResponse.json(
      { ok: false, error: 'Phiên đăng nhập thiếu mã tổ chức' },
      { status: 502 },
    );
  }
  try {
    const data = await getCqfsDictionary(organizeId);
    return NextResponse.json({ ok: true, data, source: { endpoint: 'GetItemDetailsList', type: 'cqfs' } });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Không tải được từ điển phương thức ra khu') },
      { status: 502 },
    );
  }
}
