import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { DEMO_ORGANIZE_ID, modifyApplyApprove } from '@/lib/manage-api';
import { updateApplyStatus } from '@/lib/mrqc-api';

/**
 * POST /api/qc/don-xin/phe-duyet — phê duyệt đơn xin bệnh án
 * (Apply/ApprovalApply gốc, dot-143). Đúng thứ tự gốc: Manage
 * ModifyApplyApprove trước; data=false → lỗi như gốc; sau đó cập nhật
 * trạng thái cục bộ Mr_Apply qua MRQC.API. Không transaction xuyên hệ
 * thống (giống gốc) — lỗi bước 2 được báo rõ kèm trạng thái bước 1.
 */
const BodySchema = z.object({ shbhlist: z.string().min(1) });

export async function POST(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const parsed = BodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'Thiếu danh sách đơn cần phê duyệt' }, { status: 400 });
  }
  const organizeId = operator.topOrganizeId ?? DEMO_ORGANIZE_ID;
  const userCode = operator.userCode ?? operator.rygh ?? '';
  const deptCode = operator.departmentCode ?? '';
  try {
    const central = await modifyApplyApprove(parsed.data.shbhlist, userCode, deptCode, organizeId);
    if (!central) {
      return NextResponse.json(
        { ok: false, error: 'Phê duyệt thất bại, vui lòng làm mới danh sách chờ phê duyệt' },
        { status: 409 },
      );
    }
    // dot-460: bước 2 trả false/ném lỗi thì KHÔNG báo thành công giả và
    // không báo thất bại toàn bộ — central đã phê duyệt, chỉ cập nhật cục
    // bộ lỗi; người dùng phải làm mới/kiểm tra trước khi phê duyệt lại.
    const localError =
      'Phê duyệt trên hệ thống trung tâm đã thành công nhưng cập nhật trạng thái đơn tại MRQC thất bại, vui lòng làm mới danh sách và kiểm tra lại trước khi phê duyệt lại';
    let local: boolean;
    try {
      local = await updateApplyStatus(parsed.data.shbhlist, deptCode, userCode, organizeId);
    } catch {
      return NextResponse.json({ ok: false, error: localError }, { status: 502 });
    }
    if (!local) {
      return NextResponse.json({ ok: false, error: localError }, { status: 409 });
    }
    return NextResponse.json({ ok: true, message: 'Phê duyệt thành công' });
  } catch (e) {
    // ApiClient ném "HTTP <mã>" thô khi backend lỗi transport — không đưa
    // nguyên văn ra UI, thay bằng thông báo tiếng Việt rõ (dot-460).
    const msg = friendlyErrorMessage(e, 'Phê duyệt thất bại');
    return NextResponse.json(
      { ok: false, error: /^HTTP \d+$/.test(msg) ? 'Phê duyệt thất bại, máy chủ không phản hồi đúng, vui lòng thử lại' : msg },
      { status: 502 },
    );
  }
}
