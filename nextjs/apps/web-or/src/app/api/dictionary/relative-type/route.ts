import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getRelativeTypeDictionary } from '@/lib/baseapi';
import { getSession, SESSION_COOKIE } from '@/lib/session';

/**
 * GET /api/dictionary/relative-type — dot-1556: mục dictionary SysItem
 * Type='RelativeType' thật ({code, name}[]) để FE join lxrgx Code -> Name
 * (lxrgx là mã gốc Sett bindSelect itemDetails.getItems('RelativeType'),
 * xem lib/cyfs-dictionary.ts). Nguồn BaseAPI
 * `POST api/system/GetItemDetailsList` (đã có sẵn, zt='1',
 * OrganizeId in {'*', orgId}); OrganizeId CHỈ lấy từ session server-side
 * (topOrganizeId ?? organizeId), client không lái được tổ chức, không
 * fallback org demo. Session thiếu -> 401; session thiếu org/upstream lỗi
 * -> 502 để FE giữ mã lxrgx gốc. Chỉ trả nhóm RelativeType, không toàn bộ
 * dictionary.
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
    const data = await getRelativeTypeDictionary(organizeId);
    return NextResponse.json({ ok: true, data, source: { endpoint: 'GetItemDetailsList', type: 'RelativeType' } });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Không tải được từ điển quan hệ người liên hệ') },
      { status: 502 },
    );
  }
}
