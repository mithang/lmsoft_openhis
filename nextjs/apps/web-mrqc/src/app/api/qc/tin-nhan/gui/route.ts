import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireApiOperator } from '@/lib/require-operator';
import { normalizedUserOrganizeId, resolveWriteActorCode } from '@/lib/user-token';
import { sendQcNotice } from '@/lib/manage-api';
import { bodyDateParam } from '@/lib/date-param';
import { hasInvalidQueryParams } from '@/lib/query-param';
import { hasJsonContentType } from '@/lib/content-type';
import { parseJsonBody } from '@/lib/json-body';

/**
 * POST /api/qc/tin-nhan/gui — gửi tin QC cho bác sĩ điều trị
 * (MedicalCenter/SendMsg gốc, dot-143). Body {sendvo, zyysgh} đúng
 * MsgSendVo gốc; BFF chạy nguyên luồng nhóm ZKNoticeBl + NewNotice.
 */
const BodySchema = z.object({
  sendvo: z.object({
    xm: z.string().default(''),
    // dot-1847: jzh (số nhập viện, carry dot-1840) đệm khoảng
    // trắng — ô nhập tay/URL ?jzh= dán mã, client không kiểm jzh —
    // trước đây ghi nguyên văn vào ContentData tin (mẫu tin thay
    // {jzh} nguyên văn, bản parsed ở da-gui cũng đệm) nên số nhập
    // viện trong tin QC lệch mã hồ sơ chuẩn; nay trim như jzh
    // can-lam-sang dot-1840, vắng/toàn khoảng trắng vẫn '' như
    // mặc định cũ, không thêm 400. xm/ks/ch/zyys/fknr là text tự
    // do, giữ nguyên văn.
    jzh: z.string().trim().default(''),
    ks: z.string().default(''),
    ch: z.string().default(''),
    // dot-1646: zyys/fknr client bắt buộc (dot-321) — BFF default ''
    // trước đây vẫn gửi tin trống lên gốc; đòi không toàn khoảng trắng.
    zyys: z.string().default('').refine((v) => v.trim().length > 0),
    zklx: z.string().default(''),
    hzwd: z.string().default(''),
    fknr: z.string().default('').refine((v) => v.trim().length > 0),
    // dot-1659: wtdj ô chọn gốc QcMessageManage + client chỉ 0..3
    // (mặc định 0 Bình thường); BFF trước đây nhận mọi chuỗi/rỗng ghi
    // thẳng vào nội dung tin ('mức độ vấn đề:9'/trống).
    wtdj: z.enum(['0', '1', '2', '3']).default('0'),
    // dot-1668: qxclsj/zkrq gốc MsgSendVo là DateTime (qxclsj form gốc
    // điền sẵn thời điểm hiện tại, zkrq server gốc tự gán DateTime.Now);
    // BFF trước đây default ''/nhận mọi chuỗi ghi thẳng vào ContentData
    // tin ('thời hạn xử lý:' trống/'abc', ngày kiểm soát không tồn tại).
    // Nay bắt buộc ngày/giờ có thật; client điền sẵn hôm nay ICT cả hai.
    qxclsj: bodyDateParam,
    zkrq: bodyDateParam,
  // dot-1695: sendvo .strict() — khóa lạ bị strip im lặng; form
  // client đúng 11 khóa MsgSendVo.
  }).strict(),
  // dot-1847: cùng lớp, cùng route — zyysgh mã người nhận nhập
  // tay đệm khoảng trắng (kiểm trim client vẫn qua) trước đây gửi
  // nguyên văn thành Recipient gốc so khớp exact nên tin tới mã
  // không tồn tại mà vẫn báo gửi thành công; nay trim trước
  // refine rỗng như bllx/zyh cham-diem dot-1827, mã chuẩn/toàn
  // khoảng trắng 400 wording cũ giữ nguyên.
  zyysgh: z.string().trim().refine((v) => v.length > 0),
// dot-1695: cấp ngoài .strict() — khóa lạ (vd organizeId/dryRun) bị
// strip rồi vẫn gửi tin thật; client chỉ gửi {sendvo,zyysgh}.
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
    return withRefresh(NextResponse.json({ ok: false, error: 'Thiếu người nhận, nội dung tin hoặc ngày kiểm soát/thời hạn xử lý không hợp lệ' }, { status: 400 }));
  }
  try {
    const ids = await sendQcNotice(
      parsed.data.sendvo,
      parsed.data.zyysgh,
      resolveWriteActorCode(operator),
      organizeId,
    );
    return withRefresh(NextResponse.json({ ok: true, message: 'Gửi tin nhắn kiểm soát chất lượng thành công', data: ids, count: ids.length }));
  } catch (e) {
    return withRefresh(NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Gửi tin nhắn thất bại') },
      { status: 502 },
    ));
  }
}
