import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { OrgSwitchRejectedError, switchOrgOperator } from '@/lib/baseapi';
import { hasJsonContentType } from '@/lib/content-type';
import { parseJsonBody } from '@/lib/json-body';
import { hasInvalidQueryParams } from '@/lib/query-param';
import { requireApiOperator } from '@/lib/require-operator';
import { SESSION_COOKIE, updateSessionOperator, withNoStore } from '@/lib/session';

/**
 * POST /api/auth/switch-org — chuyển cơ sở y tế (Home/SwithOrg
 * gốc, mục 45; trang chọn cơ sở mục 44 ở /chon-co-so).
 *
 * Trình duyệt chỉ gửi {dstnOrgId} (cơ sở đích đã chọn trong
 * danh sách backend trả theo liên kết nhân viên của tài khoản);
 * UserId luôn lấy từ phiên server-side. Backend
 * (api/login/SwithOrg) kiểm staff thuộc cơ sở đích và dựng lại
 * operator theo cơ sở đích (vai trò/khoa); BFF cập nhật
 * operator đó vào chính phiên hiện tại — không mint phiên mới,
 * không đụng cookie/Redis SSO nên SSO không bị phá (sso-adopt
 * thấy phiên BFF còn sống thì giữ nguyên). Backend từ chối
 * (chưa liên kết nhân viên tại cơ sở đích, gồm tài khoản admin
 * không liên kết nhân viên như gốc) -> 403, phiên giữ cơ sở
 * cũ; lỗi upstream khác -> 502.
 */
const BodySchema = z
  .object({
    dstnOrgId: z.string().trim().min(1).max(100),
  })
  .strict();

export async function POST(req: NextRequest) {
  const guard = requireApiOperator(req);
  if (!guard) {
    // Vòng 74 S1: nhánh 401 guard cũng no-store như mọi response
    // auth (các nhánh sau guard đã no-store qua withRefresh).
    return withNoStore(NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 }));
  }
  const { operator, withRefresh } = guard;
  if (hasInvalidQueryParams(req.nextUrl.searchParams, [])) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 }));
  }
  if (!hasJsonContentType(req)) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Định dạng nội dung yêu cầu không được hỗ trợ' }, { status: 415 }));
  }
  const parsed = BodySchema.safeParse(await parseJsonBody(req));
  if (!parsed.success) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Thiếu cơ sở y tế đích' }, { status: 400 }));
  }
  try {
    const next = await switchOrgOperator(operator, parsed.data.dstnOrgId);
    const updated = updateSessionOperator(req.cookies.get(SESSION_COOKIE)?.value, next);
    if (!updated) {
      return withRefresh(
        NextResponse.json(
          { ok: false, error: 'Phiên đăng nhập không còn hợp lệ, vui lòng đăng nhập lại' },
          { status: 401 },
        ),
      );
    }
    return withRefresh(
      NextResponse.json({
        ok: true,
        data: {
          organizeId: next.organizeId,
          departmentCode: next.departmentCode ?? null,
          departmentName:
            (next as Record<string, unknown>).departmentName ?? null,
        },
        message: 'Đã chuyển cơ sở y tế',
      }),
    );
  } catch (e) {
    if (e instanceof OrgSwitchRejectedError) {
      return withRefresh(NextResponse.json({ ok: false, error: e.message }, { status: 403 }));
    }
    const message = friendlyErrorMessage(e, 'Không chuyển được cơ sở y tế');
    // Backend FAIL nghiệp vụ (chưa liên kết nhân viên tại cơ sở
    // đích) là từ chối chuyển, không phải lỗi máy chủ.
    const rejected = message.includes('Chuyển đổi cơ sở y tế thất bại');
    return withRefresh(
      NextResponse.json({ ok: false, error: message }, { status: rejected ? 403 : 502 }),
    );
  }
}
