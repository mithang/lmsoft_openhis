import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { fetchStaffList, staffError, staffOk, staffUnauthorized } from '@/lib/staff';
import { mustChangeForbidden } from '@/lib/must-change-password';
import { applySessionCookie, getOrAdoptSession } from '@/lib/session-adopt';

/**
 * GET /api/to-chuc/nhan-vien?keyword? — nhân viên chỉ-đọc (dot-131 #144).
 * Nguồn API.Manage 8016 `POST /api/lis/HisDoctorQuery` app-token
 * His.NextJS→API.Manage; OrganizeId từ session server-side, KHÔNG nhận từ
 * client. 401 chưa login, 400 keyword sai, 403 NO_ORGANIZE khi session
 * thiếu cơ sở (dot-2540 X-08 fail-closed, không org demo), 502 upstream lỗi.
 */
const QuerySchema = z.object({ keyword: z.string().trim().max(100).default('') });

export async function GET(req: NextRequest) {
  // dot-2519 (X-05): guard adopt/sliding như dot-2416/2418 — BFF hết
  // hạn/mất cookie + SSO còn sống thì mint session mới, SSO chết/thiếu
  // 401 trần; mọi response sau guard bọc applySessionCookie (refresh).
  const resolution = await getOrAdoptSession(req);
  if (!resolution) return staffUnauthorized();
  // dot-2878 (review156 X-26 residual): phiên hạn chế must-change
  // chặn 403 trước validate/upstream (lib/must-change-password).
  const mustChange = mustChangeForbidden(req, resolution);
  if (mustChange) return mustChange;
  const operator = resolution.operator;
  const parsed = QuerySchema.safeParse({ keyword: req.nextUrl.searchParams.get('keyword') ?? '' });
  if (!parsed.success) {
    return applySessionCookie(req, resolution, NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ', kind: 'VALIDATION' }, { status: 400 }));
  }
  try {
    return applySessionCookie(req, resolution, staffOk(await fetchStaffList(operator, parsed.data.keyword)));
  } catch (e) {
    return applySessionCookie(req, resolution, staffError(e));
  }
}
