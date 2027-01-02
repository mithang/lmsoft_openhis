import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireApiOperator } from '@/lib/require-operator';
import { normalizedUserOrganizeId, resolveWriteActorCode } from '@/lib/user-token';
import { getSysConfigList, submitSysConfig } from '@/lib/mrqc-api';
import { hasInvalidQueryParams } from '@/lib/query-param';
import { hasUnexpectedBody } from '@/lib/request-body';
import { hasJsonContentType } from '@/lib/content-type';
import { parseJsonBody } from '@/lib/json-body';

/**
 * /api/qc/cai-dat — cấu hình hệ thống MRQC (Sys_Config, dot-160).
 * GET ?keyword= → Default/SysConfigList; POST {code,value} → Default/SysConfigSubmit.
 * Allowlist cố định 2 endpoint này (không proxy tự do); OrganizeId/userCode từ phiên thật.
 * DB demo MRQC có 0 dòng Sys_Config nên GET trả [] là đúng, không phải lỗi.
 */
export async function GET(req: NextRequest) {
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
  const sp = req.nextUrl.searchParams;
  // dot-1681: khóa query trùng/lạ bị bỏ qua im lặng + rơi mặc định.
  if (hasInvalidQueryParams(sp, ['keyword'])) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 }));
  }
  // dot-1729: body GET lạ trước đây bị bỏ qua, trả dữ liệu phiên như
  // đã lọc theo body (xem lib/request-body); client thật GET không body.
  if (await hasUnexpectedBody(req)) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 }));
  }
  // dot-1681: keyword >200 trước đây bị slice cắt cụt im lặng thành
  // từ khóa khác (kết quả như đã tìm đúng chuỗi dài); POST cùng route
  // đã max(200) cho code. Nay 400, keyword hợp lệ giữ nguyên trim cũ.
  const keyword = (sp.get('keyword') ?? '').trim();
  if (keyword.length > 200) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Từ khóa tìm kiếm quá dài' }, { status: 400 }));
  }
  try {
    const data = await getSysConfigList(
      keyword,
      organizeId,
    );
    return withRefresh(NextResponse.json({ ok: true, data, count: data.length }));
  } catch (e) {
    return withRefresh(NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Không tải được cấu hình hệ thống') },
      { status: 502 },
    ));
  }
}

const SubmitSchema = z.object({
  code: z.string().trim().min(1).max(200),
  // dot-1646: client đòi Giá trị mới không trống (dot-321) nhưng BFF
  // vẫn nhận ''/toàn khoảng trắng ghi xuống Sys_Config; chặn 400 tại
  // BFF, giá trị hợp lệ giữ nguyên văn (không trim payload).
  value: z.string().max(4000).refine((v) => v.trim().length > 0),
// dot-1695: .strict() — khóa lạ trong body (vd organizeId tổ chức
// khác, dryRun) trước đây bị zod strip im lặng rồi vẫn ghi tổ chức
// của phiên như đã lọc/chạy thử (song song query dot-1688); client
// thật chỉ gửi {code,value}. Áp cho mọi POST body MRQC vòng này.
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
  const parsed = SubmitSchema.safeParse(await parseJsonBody(req));
  if (!parsed.success) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Thiếu mã/giá trị cấu hình' }, { status: 400 }));
  }
  try {
    const data = await submitSysConfig(
      parsed.data.code,
      parsed.data.value,
      resolveWriteActorCode(operator),
      organizeId,
    );
    return withRefresh(NextResponse.json({ ok: true, data, message: 'Đã cập nhật cấu hình hệ thống' }));
  } catch (e) {
    return withRefresh(NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Không lưu được cấu hình hệ thống') },
      { status: 502 },
    ));
  }
}
