import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { DEMO_ORGANIZE_ID, getDoctorAdviceRecord } from '@/lib/manage-api';

/**
 * GET /api/qc/y-lenh?zyh=01000&yzlx=cq — Y lệnh bệnh nhân trung tâm (dot-60 #4).
 * BFF gọi WebAPI.Manage 8016 `POST api/MedicalDoctorsAdvice/GetDoctorAdviceRecore`
 * bằng app-token AuthCenter (xem lib/manage-api.ts). Chỉ đọc, yêu cầu đã login.
 * Mặc định zyh=01000, yzlx=cq (y lệnh dài hạn — đã probe PASS, 4 dòng).
 * yzlx: cq=dài hạn, ls=tạm thời, dr=trong ngày, zx=đang thực hiện.
 */
const QuerySchema = z.object({ zyh: z.string().optional(), yzlx: z.string().optional() });

export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const sp = req.nextUrl.searchParams;
  const parsed = QuerySchema.safeParse({
    zyh: sp.get('zyh') ?? undefined,
    yzlx: sp.get('yzlx') ?? undefined,
  });
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 });
  }
  try {
    const data = await getDoctorAdviceRecord(
      parsed.data.zyh ?? '01000',
      parsed.data.yzlx ?? 'cq',
      operator.topOrganizeId ?? DEMO_ORGANIZE_ID,
    );
    return NextResponse.json({ ok: true, data, count: data.length });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Không tải được danh sách y lệnh') },
      { status: 502 },
    );
  }
}
