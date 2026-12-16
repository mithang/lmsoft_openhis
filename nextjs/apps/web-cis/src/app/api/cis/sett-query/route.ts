import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { blockKindExplainer, findBlocked } from '@/lib/blocked';

/**
 * GET /api/cis/sett-query — các tra cứu CIS qua Sett.API (action / mzh / zyh).
 *
 * TRẠNG THÁI THẬT: BLOCKED-JWT. 5 action CIS gọi Sett.API qua SiteSettAPIHelper: PatientList.SelectNotYetTreateList, QueueInfo.CallNumber (SignInState), EntryRegistration.GetPatList, MedicalRecord.SaveMedicalRecord và pullHistoryMRApi, Infusion.SyncSettRpDetail. Token Sett.API do GetTokenFromApi cấp (F-API-01 localhost-trust — chờ user quyết). BFF trả 503 + lý do chặn thay vì dữ liệu giả. Tham số action là tên action gốc.
 */
const QuerySchema = z.object({action: z.string().optional(), mzh: z.string().optional(), zyh: z.string().optional()});

export async function GET(req: NextRequest) {
  if (!getSession(req.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const sp = req.nextUrl.searchParams;
  QuerySchema.parse({action: sp.get('action') ?? undefined, mzh: sp.get('mzh') ?? undefined, zyh: sp.get('zyh') ?? undefined});
  const blocked = findBlocked('cis-sett');
  return NextResponse.json(
    {
      ok: false,
      blocked: true,
      kind: 'BLOCKED-JWT',
      error: 'Chưa kết nối được — kiểm tra JWT dịch vụ/AuthCenter (BLOCKED-JWT)',
      detail: blockKindExplainer('BLOCKED-JWT'),
      endpoint: blocked?.endpoint ?? '',
      unlock: blocked?.unlock ?? '',
    },
    { status: 503 },
  );
}
