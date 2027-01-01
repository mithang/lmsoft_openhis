import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireApiOperator } from '@/lib/require-operator';
import { hasInvalidQueryParams } from '@/lib/query-param';
import { hasUnexpectedBody } from '@/lib/request-body';
import { normalizedUserOrganizeId } from '@/lib/user-token';
import {
  getRecordContent,
  normalizeRecordContentQuery,
  recordContentErrorMessage,
  recordMetaDateText,
  recordMetaText,
  resolveRecordContentIdentity,
  sanitizeRecordHtml,
} from '@/lib/emr-record-content';

/**
 * GET /api/qc/toan-van-ho-so?blid=..&bllx=..&zyh=.. — toàn văn một
 * văn bản hồ sơ (MedicalCenter/PreView gốc, vòng 18 S5).
 * BFF gọi EMR.API GetRecordContent bằng tài khoản dịch vụ
 * (TokenType=EMR) kèm identity/tổ chức từ phiên đã kiểm chứng;
 * backend kiểm tra quan hệ hồ sơ theo tổ chức + số nhập viện nên
 * blid của tổ chức/hồ sơ khác không đọc được. Chỉ đọc, không ghi.
 * HTML được làm sạch phía server; meta chỉ trả subset hiển thị
 * (không trả đường dẫn file trên đĩa).
 */
const QuerySchema = z.object({
  blid: z.string().trim().refine((v) => v.length > 0),
  bllx: z.string().trim().optional().default(''),
  zyh: z.string().trim().refine((v) => v.length > 0),
});

export async function GET(req: NextRequest) {
  const guard = requireApiOperator(req);
  if (!guard) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const { operator, withRefresh } = guard;
  // Vòng 63 S1 (residual vòng 62): tổ chức phiên chuẩn hóa
  // như menu/qc route vòng 61/62 — topOrganizeId thật thắng,
  // trắng/vô hình/bẩn lùi organizeId sạch; cả hai thiếu ->
  // 401 fail-closed trước 400/upstream, không gia hạn cookie,
  // không đọc dữ liệu dưới tổ chức demo.
  const organizeId = normalizedUserOrganizeId(operator);
  if (!organizeId) {
    return NextResponse.json(
      { ok: false, error: 'Phiên đăng nhập thiếu mã tổ chức, vui lòng đăng nhập lại', kind: 'AUTH' },
      { status: 401 },
    );
  }
  const sp = req.nextUrl.searchParams;
  if (hasInvalidQueryParams(sp, ['blid', 'bllx', 'zyh'])) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 }));
  }
  if (await hasUnexpectedBody(req)) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 }));
  }
  const parsed = QuerySchema.safeParse({
    blid: sp.get('blid') ?? undefined,
    bllx: sp.get('bllx') ?? undefined,
    zyh: sp.get('zyh') ?? undefined,
  });
  if (!parsed.success) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 }));
  }
  // Vòng 21 S1: chuẩn hóa tham số cùng luật danh tính (gỡ kẹp vô
  // hình hai đầu, bẩn giữa chuỗi thành rỗng) — blid/zyh rỗng sau
  // chuẩn hóa là 400 rõ, không gửi mã lookalike xuống EMR.API để
  // nhận "Không tìm thấy bệnh án." giả; bllx rỗng để backend lùi
  // loại mẫu thật của quan hệ hồ sơ.
  const query = normalizeRecordContentQuery(parsed.data);
  if (!query.blid || !query.zyh) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 }));
  }
  try {
    // Vòng 20 S1: thiếu mã người dùng trong phiên là lỗi rõ, không
    // gửi identity rỗng xuống EMR.API để nhận lỗi khó hiểu.
    // Vòng 21 S1: identity chuẩn hóa + fallback hai chiều như tổ
    // chức (userCode trắng không chặn rygh thật, rygh trắng lùi
    // userCode, không gửi mã kẹp/bẩn ký tự vô hình).
    const identity = resolveRecordContentIdentity(operator);
    if (!identity) throw new Error('Phiên đăng nhập thiếu mã người dùng');
    // Vòng 19 S2 + vòng 63 S1: tổ chức từ phiên đã guard 401 ở
    // trên (normalizedUserOrganizeId) — không fallback lặng sang
    // tổ chức demo để đọc hồ sơ của tổ chức khác.
    const data = await getRecordContent(query, identity, organizeId);
    const meta = data.meta as Record<string, unknown>;
    // Vòng 20 S1: meta rỗng/toàn khoảng trắng thành null (giao diện
    // fallback thay vì ô trống); ngày lập ISO hiện dd/MM/yyyy HH:mm.
    return withRefresh(
      NextResponse.json({
        ok: true,
        data: {
          html: sanitizeRecordHtml(data.html),
          meta: {
            blmc: recordMetaText(meta.blmc),
            zyh: recordMetaText(meta.zyh),
            bllx: recordMetaText(meta.bllx),
            ysxm: recordMetaText(meta.ysxm),
            blrq: recordMetaDateText(meta.blrq),
          },
        },
      }),
    );
  } catch (e) {
    return withRefresh(
      NextResponse.json(
        { ok: false, error: recordContentErrorMessage(e) },
        { status: 502 },
      ),
    );
  }
}
