import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getStaffList } from '@/lib/emr-api';
import { emrContextFromSession } from '@/lib/emr-bff';

/**
 * GET /api/nhan-vien/sys-staff — nhân viên hiệu lực Sys_Staff của tổ chức
 * (dot-162, EMR.API api/Emr/GetStaffList bọc GetValidStaffListByOrganizeId
 * gốc MedRecordTemplateController.GetSysStaff). Chỉ đọc; identity/org từ
 * session. 401 chưa login, 502 upstream lỗi.
 */
export async function GET(req: NextRequest) {
  const ctx = emrContextFromSession(req);
  if (!ctx) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  try {
    const data = await getStaffList(ctx);
    return NextResponse.json({ ok: true, data, count: data.length });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Không tải được danh sách nhân viên') },
      { status: 502 },
    );
  }
}
