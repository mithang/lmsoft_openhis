import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import {
  callOutpatientPharmacy,
  isOutpatientPharmacyAction,
  OutpatientPharmacyError,
} from '@/lib/outpatient-pharmacy';

/**
 * POST /api/pds/outpatient-pharmacy { action, params } — dot-163.
 * BFF proxy có allowlist tới Sett.API api/OutpatientPharmacy/{action}
 * (đọc thật phát thuốc ngoại trú; Updatefyzt backend trả FAIL
 * OUTPATIENT_PHARMACY_WRITE_NOT_APPROVED chờ quyết token/F-API-01).
 * Yêu cầu session; OrganizeId/user lấy từ session, client không lái được
 * tổ chức (lib strip các key identity khỏi params).
 */
const BodySchema = z.object({
  action: z.string().min(1),
  params: z.record(z.string(), z.unknown()).optional().default({}),
});

export async function POST(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const parsed = BodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'Tham số không hợp lệ' }, { status: 400 });
  }
  const { action, params } = parsed.data;
  if (!isOutpatientPharmacyAction(action)) {
    return NextResponse.json(
      { ok: false, error: 'Không thuộc danh sách' },
      { status: 403 },
    );
  }
  try {
    const data = await callOutpatientPharmacy(
      {
        organizeId: operator.organizeId ?? operator.topOrganizeId,
        topOrganizeId: operator.topOrganizeId,
        userCode: operator.userCode,
      },
      action,
      params,
    );
    return NextResponse.json({
      ok: true,
      data,
      count: Array.isArray(data) ? data.length : data == null ? 0 : 1,
    });
  } catch (e) {
    const status = e instanceof OutpatientPharmacyError ? 422 : 502;
    return NextResponse.json(
      {
        ok: false,
        error: friendlyErrorMessage(e, 'Không gọi được Sett.API'),
        code: e instanceof OutpatientPharmacyError ? e.code : undefined,
      },
      { status },
    );
  }
}
