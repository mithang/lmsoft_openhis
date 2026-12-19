import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { DEMO_ORGANIZE_ID, getMedicineList, queryPharmacyDepartments } from '@/lib/pds-api';

/**
 * GET /api/pds/pharmacy-departments?ypId=980 — bộ phận nhà thuốc theo thuốc
 * (dot-73 #82, mở lại #39 đợt 4).
 * BFF gọi PDS.API 5337 `PharmacyDepartment/EmpowermentPharmacyDepartmentQuery`
 * (không [DefaultAuthorize] — gọi không token, đã probe ep6/ep9: ypId 980 → 2 dòng).
 * Chỉ đọc, yêu cầu đã login. ypId phải là số (ypId "x" → vendor trả 20000, BFF trả 502).
 */
const QuerySchema = z.object({
  ypId: z.string().regex(/^\d+$/, 'Mã thuốc nội bộ phải là số'),
});

export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const sp = req.nextUrl.searchParams;
  const parsed = QuerySchema.safeParse({ ypId: sp.get('ypId') ?? undefined });
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ (mã thuốc nội bộ phải là số)' }, { status: 400 });
  }
  const { ypId } = parsed.data;
  const organizeId = operator.topOrganizeId ?? DEMO_ORGANIZE_ID;
  try {
    const [departments, medicines] = await Promise.all([
      queryPharmacyDepartments(organizeId, ypId),
      getMedicineList(organizeId),
    ]);
    const drug = medicines.find((m) => String(m.ypId ?? '') === ypId);
    return NextResponse.json({
      ok: true,
      ypId,
      drug: drug
        ? { ypId: drug.ypId, ypCode: drug.ypCode, ypmc: drug.ypmc, ypgg: drug.ypgg, zxdw: drug.zxdw }
        : null,
      rows: departments,
      total: departments.length,
      notes: [
        'Danh sách là các dược (nhà thuốc/kho thuốc) đã được ủy quyền cho thuốc này.',
        'Mã thuốc nội bộ không tồn tại trả danh sách rỗng — không phải lỗi.',
      ],
    });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Không tải được bộ phận nhà thuốc') },
      { status: 502 },
    );
  }
}
