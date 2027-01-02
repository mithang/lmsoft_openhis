import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireApiOperator } from '@/lib/require-operator';
import { normalizedUserOrganizeId, resolveWriteActorCode } from '@/lib/user-token';
import { getScoreData, getTyzkxm, saveScoreDate } from '@/lib/mrqc-api';
import { hasInvalidQueryParams } from '@/lib/query-param';
import { hasUnexpectedBody } from '@/lib/request-body';
import { hasJsonContentType } from '@/lib/content-type';
import { parseJsonBody } from '@/lib/json-body';

/**
 * /api/qc/cham-diem — chấm điểm hồ sơ (MedicalCenter gốc, dot-143).
 * GET ?bllx=&zyh= → Getybbxbldata (hạng mục + điểm đã chấm);
 * GET ?bllx=&keyword=&tyzkxm=1 → GetTyzkxm (hạng mục theo loại + từ khóa);
 * POST {entity,bllx,blmc,zyh} → SaveScoreDate.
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
  if (hasInvalidQueryParams(sp, ['bllx', 'zyh', 'keyword', 'tyzkxm'])) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 }));
  }
  // dot-1729: body GET lạ trước đây bị bỏ qua, trả dữ liệu phiên như
  // đã lọc theo body (xem lib/request-body); client thật GET không body.
  if (await hasUnexpectedBody(req)) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 }));
  }
  // dot-1668: tyzkxm chỉ '1' (GetTyzkxm) hoặc vắng (bảng chấm); giá trị
  // lạ trước đây lặng lẽ rơi về bảng chấm như đã chọn đúng nguồn dữ liệu.
  const tyzkxm = sp.get('tyzkxm');
  if (tyzkxm !== null && tyzkxm !== '1') {
    return withRefresh(NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 }));
  }
  // dot-1681: hai nhánh loại trừ nhau nhưng param của nhánh kia bị bỏ
  // qua im lặng (như batch+zyh dot-1676): tyzkxm=1 kèm zyh, hoặc
  // keyword ở nhánh bảng chấm — người gọi tưởng đã lọc theo hồ sơ/từ
  // khóa. Client thật chỉ gửi bllx+zyh (bảng chấm) hoặc bllx+keyword+
  // tyzkxm=1 (hạng mục theo loại).
  if ((tyzkxm === '1' && sp.get('zyh') !== null) || (tyzkxm === null && sp.get('keyword') !== null)) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 }));
  }
  // dot-1676: bllx vắng/rỗng (cả hai nhánh) và zyh vắng/rỗng (bảng
  // chấm) trước đây gửi mã trống lên gốc trả bảng rỗng như loại mẫu
  // chưa có hạng mục — client mặc định chưa chọn loại mẫu vẫn bấm
  // Tải được, loadedFor rỗng rồi Lưu mới 400 (POST cùng route đã đòi
  // bllx/zyh không trống từ dot-1646). Nay 400 ngay tại GET.
  // dot-1827: bllx/zyh/keyword đệm khoảng trắng (ô nhập tay/dán mã
  // ở ChamDiemClient, kiểm trim phía client vẫn qua) trước đây gửi
  // nguyên văn lên gốc so khớp exact — BlmbId=' MB1' trả bảng rỗng
  // như loại mẫu chưa có hạng mục, Zyh=' 01000' trượt LEFT JOIN
  // Mr_Qc_Score nên qxs toàn 0 như hồ sơ chưa chấm, rồi POST cùng
  // mã đệm ghi dòng điểm mồ côi thay vì cập nhật điểm thật. Nay
  // trim mã/từ khóa như dutyCode/keyword nhan-vien (dot-1681) và
  // keyword cai-dat; mã không đệm giữ nguyên, rỗng vẫn 400 cũ.
  const bllx = (sp.get('bllx') ?? '').trim();
  const zyh = (sp.get('zyh') ?? '').trim();
  if (!bllx || (tyzkxm !== '1' && !zyh)) {
    return withRefresh(NextResponse.json(
      { ok: false, error: 'Thiếu mã loại mẫu bệnh án hoặc số nhập viện' },
      { status: 400 },
    ));
  }
  try {
    const data =
      tyzkxm === '1'
        ? await getTyzkxm(bllx, (sp.get('keyword') ?? '').trim(), organizeId)
        : await getScoreData(bllx, zyh, organizeId);
    return withRefresh(NextResponse.json({ ok: true, data, count: data.length }));
  } catch (e) {
    return withRefresh(NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Không tải được dữ liệu chấm điểm') },
      { status: 502 },
    ));
  }
}

// dot-1646: POST trước đây nhận entity=[] (báo lưu thành công giả),
// qxs thiếu/âm/vượt 20 và bllx/zyh toàn khoảng trắng gửi lên gốc —
// client đã chặn qxs 0..20 (dot-321) và ẩn nút Lưu khi bảng trống;
// chặn 400 tại BFF, payload hợp lệ giữ nguyên.
const BodySchema = z.object({
  entity: z.array(
    z.object({
      // dot-1840 (fix-forward verify dot-1827): Code đệm khoảng
      // trắng trước đây ghi ScoreCode đệm, JOIN a.Code=b.ScoreCode
      // exact ở gốc trượt nên điểm không hiện, kiểm trùng Code
      // nguyên văn cũng để ' 1'/'1' lọt hai dòng cùng hạng mục;
      // nay trim trước refine rỗng + kiểm trùng dot-1688.
      Code: z.string().trim().refine((v) => v.length > 0),
      Name: z.string().optional(),
      Remark: z.string().optional(),
      // dot-1668: Score gốc decimal? là điểm trừ mỗi lỗi (hang-muc POST
      // đã chặn âm dot-1646) nhưng ở đây âm/Infinity (JSON 1e999) vẫn
      // ghi ScoreMcValue âm/null; qxs/ysc gốc int? (ô Số lỗi step=1)
      // nhưng 1.5 vẫn qua BFF lên binding int gốc. Nay Score finite
      // >= 0, qxs số nguyên 0..20, ysc số nguyên; null/vắng giữ nguyên.
      Score: z.number().finite().min(0).nullable().optional(),
      qxs: z.number().int().min(0).max(20),
      ysc: z.number().int().nullable().optional(),
      // dot-1827: trim mã đích ghi như bllx/zyh cấp ngoài dưới đây
      // để refine khớp đích (dot-1688) so trên mã đã trim và payload
      // gửi gốc không còn mã đệm tạo dòng điểm mồ côi.
      BlmbId: z.string().trim().optional(),
      Zyh: z.string().trim().optional(),
    // dot-1695: entity .strict() — khóa lạ trong dòng (vd Id hạng
    // mục khác) bị strip im lặng; client dựng đúng 7 khóa/dòng.
    }).strict(),
  ).min(1),
  // dot-1827: trim trước refine rỗng — SaveScoreDate gốc xóa/ghi
  // theo Zyh/BllxId exact nên mã đệm khoảng trắng ghi điểm sang
  // hồ sơ/loại mẫu mồ côi mà vẫn báo lưu thành công.
  bllx: z.string().trim().refine((v) => v.length > 0),
  blmc: z.string().optional(),
  zyh: z.string().trim().refine((v) => v.length > 0),
  // dot-1688: entity trùng Code (hai dòng qxs khác nhau cho cùng hạng
  // mục — thứ tự thắng mơ hồ) hoặc Zyh/BlmbId trong entity lệch
  // zyh/bllx cấp ngoài (đích ghi hai nghĩa: gốc có thể chấm nhầm hồ
  // sơ/loại mẫu khác) trước đây qua nguyên văn. Client thật dựng
  // entity từ bảng đã tải với Zyh=zyh, BlmbId=bllx và Code duy nhất
  // (ô qxs khóa theo Code); Zyh/BlmbId vắng/rỗng giữ nguyên.
  // dot-1695: cấp ngoài .strict() — khóa lạ (vd organizeId/dryRun)
  // bị strip rồi vẫn lưu điểm tổ chức phiên; client đúng 4 khóa.
}).strict().refine(
  (body) =>
    new Set(body.entity.map((e) => e.Code)).size === body.entity.length &&
    body.entity.every(
      (e) =>
        (!e.Zyh?.trim() || e.Zyh === body.zyh) &&
        (!e.BlmbId?.trim() || e.BlmbId === body.bllx),
    ),
)
  // dot-1804: ysc/Score qua schema số nguyên/finite nhưng vẫn rộng
  // hơn kiểu gốc ScoreEntity (ysc int?, Score decimal?) — ysc
  // ngoài [-2147483648, 2147483647] hay Score 1e100 tràn binding
  // int/decimal ở gốc thành 502 thay vì 400. Nay trần đúng miền gốc
  // (Score trần 7.9e28 dưới decimal.MaxValue ~7.9228e28; qxs đã
  // trần 20); client thật ysc/Score từ bảng đã tải, null/vắng giữ.
  .refine((body) =>
    body.entity.every(
      (e) =>
        (e.ysc === null ||
          e.ysc === undefined ||
          (e.ysc >= -2147483648 && e.ysc <= 2147483647)) &&
        (e.Score === null || e.Score === undefined || e.Score <= 7.9e28),
    ),
  );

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
    return withRefresh(NextResponse.json({ ok: false, error: 'Dữ liệu chấm điểm không hợp lệ' }, { status: 400 }));
  }
  try {
    await saveScoreDate(
      parsed.data.entity,
      parsed.data.bllx,
      parsed.data.blmc ?? '',
      parsed.data.zyh,
      resolveWriteActorCode(operator),
      organizeId,
    );
    return withRefresh(NextResponse.json({ ok: true, message: 'Đã lưu điểm chấm' }));
  } catch (e) {
    return withRefresh(NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Lưu điểm chấm thất bại') },
      { status: 502 },
    ));
  }
}
