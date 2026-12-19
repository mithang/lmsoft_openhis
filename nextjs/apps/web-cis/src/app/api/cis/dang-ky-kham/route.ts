import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { sessionOrgCode } from '@/lib/session-org';
import { DEMO_ORGANIZE_ID, getOutpReg } from '@/lib/manage-api';
import { sortOutpReg, validateOutpRegInput } from '@/lib/outp-reg';
import { stripCisSensitive } from '@/lib/cis-sensitive';
import { conflictingQueryParams } from '@/lib/text-normalize';

/**
 * GET /api/cis/dang-ky-kham?kh=&mzh= — tra cứu đăng ký khám thật
 * (dot-126 #139). BFF gọi WebAPI.Manage 8016
 * `POST api/Outpatient/OutpRegQuery` bằng app-token AuthCenter
 * (xem lib/manage-api.ts). Chỉ đọc, yêu cầu đã login; bắt buộc ít nhất
 * 1 trong kh/mzh (đúng ràng buộc controller vendor).
 */
export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const sp = req.nextUrl.searchParams;
  // dot-1690: param lặp mâu thuẫn từng bị sp.get() bỏ giá trị sau
  // im lặng (tra nhầm bệnh nhân/trang) — 400 tường minh.
  const conflicting = conflictingQueryParams(sp, ['kh', 'mzh']);
  if (conflicting.length > 0) {
    return NextResponse.json(
      { ok: false, error: `Tham số truy vấn bị lặp với giá trị khác nhau: ${conflicting.join(', ')}` },
      { status: 400 },
    );
  }
  const validated = validateOutpRegInput(sp.get('kh'), sp.get('mzh'));
  if (!validated.ok) {
    return NextResponse.json({ ok: false, error: validated.error }, { status: 400 });
  }
  try {
    const rows = await getOutpReg(validated.query, sessionOrgCode(operator) || DEMO_ORGANIZE_ID);
    // dot-1376: strip passthrough nhạy cảm; kh giữ (OutpRegSearch hiện Số thẻ).
    const data = stripCisSensitive(sortOutpReg(rows));
    return NextResponse.json({ ok: true, data, total: data.length, count: data.length });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Không tra cứu được đăng ký khám') },
      { status: 502 },
    );
  }
}
