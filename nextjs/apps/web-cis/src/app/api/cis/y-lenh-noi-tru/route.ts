import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { sessionOrgCode } from '@/lib/session-org';
import {
  DEMO_ORGANIZE_ID,
  DOCTOR_ADVICE_YZLX,
  filterByYzzt,
  getDoctorAdvice,
  normalizeDoctorAdviceYzlb,
  paginateRows,
  type DoctorAdviceYzlx,
} from '@/lib/manage-api';
import { cleanQueryParam, conflictingQueryParams, parseDecimalIntParam } from '@/lib/text-normalize';

/**
 * GET /api/cis/y-lenh-noi-tru?zyh=&yzlx=cq|ls|dr|zx&yzzt=&page=&pageSize=
 * — y lệnh nội trú thật (dot-101 #96). BFF gọi WebAPI.Manage 8016
 * `POST api/MedicalDoctorsAdvice/GetDoctorAdviceRecore` bằng app-token
 * AuthCenter (xem lib/manage-api.ts). Chỉ đọc, yêu cầu đã login.
 * yzlx: cq = Dài hạn, ls = Tạm thời, dr = Hôm nay, zx = Đã thực hiện
 * (đúng 4 giá trị service chấp nhận). yzzt lọc theo trạng thái BFF-side
 * (0 Chờ duyệt, 1 Duyệt, 2 Thực hiện, 3 DC, 4 Dừng — EnumYzzt vendor).
 */
const QuerySchema = z.object({
  zyh: z.string().trim().min(1),
  yzlx: z.enum(DOCTOR_ADVICE_YZLX).default('cq'),
  yzzt: z.union([z.string(), z.number()]).transform((v) => parseDecimalIntParam(v)).pipe(z.number().int().min(0).max(4)).optional(),
  page: z.union([z.string(), z.number()]).transform((v) => parseDecimalIntParam(v)).pipe(z.number().int().min(1)).default(1),
  pageSize: z.union([z.string(), z.number()]).transform((v) => parseDecimalIntParam(v)).pipe(z.number().int().min(1).max(100)).default(50),
});

export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const sp = req.nextUrl.searchParams;
  // dot-1690: param lặp mâu thuẫn từng bị sp.get() bỏ giá trị sau
  // im lặng (tra nhầm bệnh nhân/trang) — 400 tường minh.
  const conflicting = conflictingQueryParams(sp, ['zyh', 'yzlx', 'yzzt', 'page', 'pageSize']);
  if (conflicting.length > 0) {
    return NextResponse.json(
      { ok: false, error: `Tham số truy vấn bị lặp với giá trị khác nhau: ${conflicting.join(', ')}` },
      { status: 400 },
    );
  }
  const parsed = QuerySchema.safeParse({
    zyh: cleanQueryParam(sp.get('zyh')),
    yzlx: cleanQueryParam(sp.get('yzlx')),
    yzzt: cleanQueryParam(sp.get('yzzt')),
    page: cleanQueryParam(sp.get('page')),
    pageSize: cleanQueryParam(sp.get('pageSize')),
  });
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 });
  }
  try {
    const rows = await getDoctorAdvice(
      parsed.data.zyh,
      parsed.data.yzlx as DoctorAdviceYzlx,
      sessionOrgCode(operator) || DEMO_ORGANIZE_ID,
    );
    // Yzlb service trả bị lỗi mã hóa ('Dài h?n') — sửa mojibake theo giá
    // trị gốc từng dòng, không ghi đè nhãn tab (dr/zx chứa cả dài hạn +
    // tạm thời, xem lib/manage-api.ts dot-1491).
    const normalized = normalizeDoctorAdviceYzlb(rows, parsed.data.yzlx as DoctorAdviceYzlx);
    const filtered = filterByYzzt(normalized, parsed.data.yzzt ?? null);
    const page = paginateRows(filtered, parsed.data.page, parsed.data.pageSize);
    return NextResponse.json({ ok: true, yzlx: parsed.data.yzlx, ...page });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Không tải được y lệnh nội trú') },
      { status: 502 },
    );
  }
}
