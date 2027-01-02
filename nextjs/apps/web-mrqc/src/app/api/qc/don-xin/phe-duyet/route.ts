import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireApiOperator } from '@/lib/require-operator';
import { normalizedUserOrganizeId, resolveWriteActorCode } from '@/lib/user-token';
import { modifyApplyApprove } from '@/lib/manage-api';
import { updateApplyStatus } from '@/lib/mrqc-api';
import { resolveOperatorDepartmentCode } from '@/lib/baseapi';
import { hasInvalidQueryParams } from '@/lib/query-param';
import { hasJsonContentType } from '@/lib/content-type';
import { parseJsonBody } from '@/lib/json-body';

/**
 * POST /api/qc/don-xin/phe-duyet — phê duyệt đơn xin bệnh án
 * (Apply/ApprovalApply gốc, dot-143). Đúng thứ tự gốc: Manage
 * ModifyApplyApprove trước; data=false → lỗi như gốc; sau đó cập nhật
 * trạng thái cục bộ Mr_Apply qua MRQC.API. Không transaction xuyên hệ
 * thống (giống gốc) — lỗi bước 2 được báo rõ kèm trạng thái bước 1.
 */
// dot-1646: shbhlist toàn khoảng trắng/dấu phẩy (vd ' ', ',,') trước
// đây qua min(1) rồi mới tra khoa + ghi phê duyệt lên gốc; đòi ít
// nhất một mã đơn không trống, chuỗi hợp lệ giữ nguyên văn.
const BodySchema = z.object({
  // dot-1681: dot-1646 chỉ đòi ít nhất một mã không trống — 'A,,B',
  // ' A ' và 'A,A' vẫn qua, gửi nguyên văn cho cả hai hệ thống (một
  // bên trim/bỏ đoạn rỗng, bên kia không thì trạng thái phê duyệt
  // lệch nhau; trùng mã phê duyệt hai lần). Client thật join(',') từ
  // tập mã đã chọn nên luôn chuẩn: mọi đoạn không rỗng, không khoảng
  // trắng đệm, không trùng.
  shbhlist: z.string().refine((v) => {
    const ids = v.split(',');
    return (
      ids.every((id) => id.length > 0 && id === id.trim()) &&
      new Set(ids).size === ids.length
    );
  }),
// dot-1695: .strict() — {shbhlist,dryRun:true} trước đây bị strip
// khóa lạ rồi vẫn phê duyệt thật; client thật chỉ gửi {shbhlist}.
}).strict();

export async function POST(req: NextRequest) {
  const guard = requireApiOperator(req);
  if (!guard) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const { operator, withRefresh } = guard;
  // Vòng 62 S1 (residual vòng 61): tổ chức phiên chuẩn hóa như
  // menu route — topOrganizeId thật -> organizeId thật, mã cấp
  // trên trắng/vô hình/bẩn lùi organizeId sạch; cả hai thiếu là
  // phiên không dùng được -> 401 fail-closed trước 400/upstream,
  // không gia hạn cookie, thay vì đọc/ghi dưới tổ chức demo.
  const organizeId = normalizedUserOrganizeId(operator);
  if (!organizeId) {
    return NextResponse.json(
      { ok: false, error: 'Phiên đăng nhập thiếu mã tổ chức, vui lòng đăng nhập lại', kind: 'AUTH' },
      { status: 401 },
    );
  }
  // dot-1688: route không nhận query — khóa lạ (vd organizeId=...,
  // dryRun=1 ở POST ghi) trước đây bị bỏ qua im lặng, trả/ghi dữ liệu
  // của phiên như đã lọc/chạy thử đúng ý người gọi (dot-1681 mới chặn
  // route có param). Client thật không gửi query; 401 giữ trước 400.
  if (hasInvalidQueryParams(req.nextUrl.searchParams, [])) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 }));
  }
  // dot-1715: body JSON nhưng Content-Type không kiểm — text/plain
  // (simple request, không preflight) vẫn parse+ghi thật; client thật
  // gửi application/json. 415 trước parse/ghi, 401/query guard vẫn trước.
  if (!hasJsonContentType(req)) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Định dạng nội dung yêu cầu không được hỗ trợ' }, { status: 415 }));
  }
  const parsed = BodySchema.safeParse(await parseJsonBody(req));
  if (!parsed.success) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Thiếu danh sách đơn cần phê duyệt' }, { status: 400 }));
  }
  // Vòng 71 S1: userCode trắng/bẩn lùi rygh sạch
  // (resolveWriteActorCode), cả hai không dùng được thì 409 rõ
  // như dot-1402 trước mọi upstream kể cả tra khoa.
  // dot-1402: ApprovePerson/ApproveDept đều [Required] trên
  // MedicalApplyApproveVo (Manage) và userCode [Required] trên
  // UpdateApplyStatusRequest (MRQC.API) — session login trực tiếp không có
  // departmentCode nên trước đây ApproveDept='' luôn bị backend từ chối.
  // Lấy khoa thật qua BuildLoginStatusOpr (lib/baseapi); thiếu hẳn thì chặn
  // rõ TRƯỚC mọi ghi, không gửi param rỗng xuống backend, không bịa khoa.
  let userCode: string;
  try {
    userCode = resolveWriteActorCode(operator);
  } catch {
    return withRefresh(NextResponse.json(
      { ok: false, error: 'Phê duyệt thất bại, phiên đăng nhập thiếu mã người phê duyệt, vui lòng đăng nhập lại' },
      { status: 409 },
    ));
  }
  let deptCode: string;
  try {
    deptCode = (await resolveOperatorDepartmentCode(operator)) ?? '';
  } catch {
    return withRefresh(NextResponse.json(
      { ok: false, error: 'Phê duyệt thất bại, không lấy được khoa phê duyệt từ phiên đăng nhập, vui lòng đăng nhập lại' },
      { status: 502 },
    ));
  }
  if (!deptCode) {
    return withRefresh(NextResponse.json(
      { ok: false, error: 'Phê duyệt thất bại, phiên đăng nhập thiếu khoa phê duyệt, vui lòng đăng nhập lại hoặc liên hệ quản trị' },
      { status: 409 },
    ));
  }
  try {
    const central = await modifyApplyApprove(parsed.data.shbhlist, userCode, deptCode, organizeId);
    if (!central) {
      return withRefresh(NextResponse.json(
        { ok: false, error: 'Phê duyệt thất bại, vui lòng làm mới danh sách chờ phê duyệt' },
        { status: 409 },
      ));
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
      return withRefresh(NextResponse.json({ ok: false, error: localError }, { status: 502 }));
    }
    if (!local) {
      return withRefresh(NextResponse.json({ ok: false, error: localError }, { status: 409 }));
    }
    return withRefresh(NextResponse.json({ ok: true, message: 'Phê duyệt thành công' }));
  } catch (e) {
    // ApiClient ném "HTTP <mã>" thô khi backend lỗi transport — không đưa
    // nguyên văn ra UI, thay bằng thông báo tiếng Việt rõ (dot-460).
    const msg = friendlyErrorMessage(e, 'Phê duyệt thất bại');
    return withRefresh(NextResponse.json(
      { ok: false, error: /^HTTP \d+$/.test(msg) ? 'Phê duyệt thất bại, máy chủ không phản hồi đúng, vui lòng thử lại' : msg },
      { status: 502 },
    ));
  }
}
