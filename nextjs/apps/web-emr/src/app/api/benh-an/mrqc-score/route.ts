import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { DEMO_ORGANIZE_ID, getMrqcScore } from '@/lib/manage-api';
import { getSession, SESSION_COOKIE } from '@/lib/session';

/**
 * GET /api/benh-an/mrqc-score?zyh=&bllxId= — điểm QC bệnh án (dot-162) qua
 * WebAPI.Manage api/MRQCScore/GetMrqcScore, đúng đường gốc EMR Web
 * PatInfoController.GetMrqcScore. OrganizeId từ session; cần zyh hoặc
 * bllxId (backend FAIL rõ nếu thiếu cả hai). 401/400/502.
 */
const QuerySchema = z
  .object({
    zyh: z.string().trim().max(64).default(''),
    bllxId: z.string().trim().max(64).default(''),
  })
  .refine((q) => q.zyh !== '' || q.bllxId !== '', 'Cần số nhập viện (zyh) hoặc loại bệnh án (bllxId)');

export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const parsed = QuerySchema.safeParse({
    zyh: req.nextUrl.searchParams.get('zyh') ?? '',
    bllxId: req.nextUrl.searchParams.get('bllxId') ?? '',
  });
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: 'Tham số không hợp lệ (cần zyh hoặc bllxId)' },
      { status: 400 },
    );
  }
  try {
    const data = await getMrqcScore(
      parsed.data.zyh,
      parsed.data.bllxId,
      operator.topOrganizeId ?? operator.organizeId ?? DEMO_ORGANIZE_ID,
    );
    return NextResponse.json({ ok: true, data, count: data.length });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Không tải được điểm QC bệnh án') },
      { status: 502 },
    );
  }
}
