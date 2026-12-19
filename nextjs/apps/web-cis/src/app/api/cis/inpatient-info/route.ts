import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { sessionOrgCode } from '@/lib/session-org';
import {
  DEMO_ORGANIZE_ID,
  getInpatientBaseInfo,
  publicInpatientBaseInfo,
} from '@/lib/cis-api';
import { conflictingQueryParams } from '@/lib/text-normalize';

/**
 * GET /api/cis/inpatient-info?zyh=...&xm=... — thông tin cơ bản nội trú (dot-76 E5).
 * BFF gọi CIS.API 5334 `POST api/PatInfo/InpatientBaseInfo` bằng GUID token
 * tài khoản dịch vụ (xem lib/cis-api.ts). Chỉ đọc, yêu cầu đã login.
 * Endpoint yêu cầu CẢ zyh VÀ xm khớp chính xác (WHERE zyh=@zyh AND xm=@xm);
 * xm sai → code 10000 + data null → `found:false` ("không tìm thấy",
 * KHÔNG phải lỗi). Số CCCD `sfzh` + số thẻ `cardno` đã strip trước khi trả browser.
 */
const QuerySchema = z.object({
  zyh: z.string().trim().min(1),
  xm: z.string().trim().min(1),
});

export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const sp = req.nextUrl.searchParams;
  // dot-1690: param lặp mâu thuẫn từng bị sp.get() bỏ giá trị sau
  // im lặng (tra nhầm bệnh nhân/trang) — 400 tường minh.
  const conflicting = conflictingQueryParams(sp, ['zyh', 'xm']);
  if (conflicting.length > 0) {
    return NextResponse.json(
      { ok: false, error: `Tham số truy vấn bị lặp với giá trị khác nhau: ${conflicting.join(', ')}` },
      { status: 400 },
    );
  }
  const parsed = QuerySchema.safeParse({ zyh: sp.get('zyh') ?? undefined, xm: sp.get('xm') ?? undefined });
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: 'Tham số zyh (số nhập viện) và xm (họ tên) đều là bắt buộc' },
      { status: 400 },
    );
  }
  try {
    const row = await getInpatientBaseInfo(
      parsed.data.zyh,
      parsed.data.xm,
      sessionOrgCode(operator) || DEMO_ORGANIZE_ID,
    );
    if (!row) {
      return NextResponse.json({ ok: true, found: false, data: null });
    }
    return NextResponse.json({ ok: true, found: true, data: publicInpatientBaseInfo(row) });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Không tải được thông tin cơ bản nội trú') },
      { status: 502 },
    );
  }
}
