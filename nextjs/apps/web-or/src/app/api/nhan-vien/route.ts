import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
  fetchStaffList,
  getStaffOperator,
  staffError,
  staffOk,
  staffUnauthorized,
} from '@/lib/staff';

/**
 * GET /api/nhan-vien?keyword? — nhân viên OR chỉ-đọc (dot-125 #137).
 * Nguồn API.Manage 8016 `POST /api/lis/HisDoctorQuery` app-token
 * His.NextJS→API.Manage; OrganizeId lấy từ session server-side, KHÔNG
 * nhận từ client. 401 chưa login, 400 keyword sai, 502 upstream lỗi.
 * Chuẩn {ok,data,total,source} + distinctPeople/upstreamTotal.
 */
const QuerySchema = z.object({
  keyword: z.string().trim().max(100).default(''),
});

export async function GET(req: NextRequest) {
  const operator = getStaffOperator(req);
  if (!operator) return staffUnauthorized();
  const parsed = QuerySchema.safeParse({
    keyword: req.nextUrl.searchParams.get('keyword') ?? '',
  });
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: 'Tham số truy vấn không hợp lệ', kind: 'VALIDATION' },
      { status: 400 },
    );
  }
  try {
    return staffOk(await fetchStaffList(operator, parsed.data.keyword));
  } catch (e) {
    return staffError(e);
  }
}
