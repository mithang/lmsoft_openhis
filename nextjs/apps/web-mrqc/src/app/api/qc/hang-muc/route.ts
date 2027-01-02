import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireApiOperator } from '@/lib/require-operator';
import { normalizedUserOrganizeId, resolveWriteActorCode } from '@/lib/user-token';
import { isCanonicalPositiveId } from '@/lib/int-param';
import { hasInvalidQueryParams } from '@/lib/query-param';
import { hasUnexpectedBody } from '@/lib/request-body';
import { hasJsonContentType } from '@/lib/content-type';
import { parseJsonBody } from '@/lib/json-body';
import { deleteQcItem, getItemMxData, getZkxmList, submitQcItem } from '@/lib/mrqc-api';

/**
 * /api/qc/hang-muc — hạng mục kiểm soát chất lượng (SysItem gốc, dot-143).
 * GET ?blmbId= → GetZkxmList; GET ?id= → GetItemMXData;
 * POST {item} → SubmitForm (czlx insert/update); DELETE ?id= → ZkDetailDel.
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
  if (hasInvalidQueryParams(sp, ['id', 'blmbId'])) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 }));
  }
  // dot-1729: body GET lạ trước đây bị bỏ qua, trả dữ liệu phiên như
  // đã lọc theo body (xem lib/request-body); client thật GET không body.
  if (await hasUnexpectedBody(req)) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 }));
  }
  // dot-1681: id (chi tiết) và blmbId (danh sách theo loại mẫu) loại
  // trừ nhau; gửi cả hai trước đây id thắng, blmbId bị bỏ qua im lặng.
  if (sp.get('id') !== null && sp.get('blmbId') !== null) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 }));
  }
  const id = sp.get('id');
  // dot-1642: id=abc/1.5/-2 trước đây gửi NaN/số lẻ/âm lên gốc thành
  // 502 khó hiểu; DELETE cùng route đã chặn integer > 0 — GET chặn như vậy.
  // dot-1676: Number() còn nhận '0x9'=9/'1e2'=100/' 9'/'+9' và id vượt
  // miền an toàn mất chính xác (9007199254740993 -> ...992); chỉ nhận
  // thập phân chuẩn, id rỗng vẫn giữ danh sách như dot-1642.
  if (id && !isCanonicalPositiveId(id)) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Mã hạng mục không hợp lệ' }, { status: 400 }));
  }
  try {
    const data = id
      ? await getItemMxData(Number(id), organizeId)
      // dot-1840: blmbId đệm khoảng trắng (ô nhập tay mã loại mẫu
      // HangMucClient) trước đây gửi nguyên văn làm keyword gốc
      // lọc BlmbId exact nên trả rỗng như loại mẫu chưa có hạng
      // mục; nay trim như bllx cham-diem dot-1827, rỗng thành ''
      // như vắng param.
      : await getZkxmList((sp.get('blmbId') ?? '').trim(), organizeId);
    return withRefresh(NextResponse.json({ ok: true, data, count: data.length }));
  } catch (e) {
    return withRefresh(NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Không tải được hạng mục QC') },
      { status: 502 },
    ));
  }
}

// dot-1646: POST trước đây nhận Score/Px âm, Id lẻ/âm và czlx=update
// không Id gửi thẳng lên gốc (client đã chặn số âm, GET/DELETE cùng
// route đã đòi Id integer > 0) — chặn 400 tại BFF, payload hợp lệ giữ nguyên.
// dot-1659: Bllmbmc/Name/Remark là trường bắt buộc (*) ở form gốc
// SysItem/Form và client (dot-289) nhưng BFF vẫn nhận thiếu/rỗng ghi
// hạng mục trống (update còn ghi đè tên/ghi chú thành rỗng); zklx gốc
// chỉ Type 1=Loại bệnh án/2=Mẫu bệnh án (ô chọn client cũng chỉ 1/2)
// nhưng BFF nhận mọi chuỗi; insert thiếu BlmbId tạo hạng mục mồ côi
// không thuộc loại mẫu nào (GetZkxmList lọc theo BlmbId nên không bao
// giờ hiện). Nay chặn 400 tại BFF; update backend bỏ qua BlmbId nên
// chỉ đòi BlmbId khi insert, payload hợp lệ giữ nguyên văn.
const ItemSchema = z.object({
  // dot-1681: Id JSON 9007199254740993 parse thành ...992 (vẫn
  // integer) — update nhầm dòng kề như DELETE dot-1676; đòi miền
  // an toàn. Px là thứ tự hiển thị (ô client step=1) nhưng 1.5 vẫn
  // qua finite>=0; nay số nguyên miền an toàn, null/vắng giữ nguyên.
  Id: z.number().int().positive().refine(Number.isSafeInteger).nullable().optional(),
  // dot-1840: BlmbId insert đệm khoảng trắng (loadedFor từ ô
  // nhập tay) trước đây ghi hạng mục mồ côi không khớp BlmbId
  // nào khi GetZkxmList lọc exact; nay trim trước refine insert
  // không rỗng dưới đây, update gốc bỏ qua BlmbId giữ nguyên.
  BlmbId: z.string().trim().optional(),
  Bllmbmc: z.string().refine((v) => v.trim().length > 0),
  zklx: z.enum(['1', '2']),
  // dot-1847: Code hạng mục (carry dot-1840) là khóa JOIN chấm
  // điểm a.Code=b.ScoreCode exact (dot-1840 đã trim phía entity
  // cham-diem) — payload cũ kèm Code đệm khoảng trắng trước đây
  // ghi nguyên văn thành hạng mục mà điểm chấm theo Code chuẩn
  // không bao giờ khớp; nay trim như BlmbId cùng schema, client
  // thật không gửi Code nên vắng vẫn undefined, rỗng vẫn '' như
  // cũ, không thêm 400.
  Code: z.string().trim().optional(),
  Name: z.string().refine((v) => v.trim().length > 0),
  Remark: z.string().refine((v) => v.trim().length > 0),
  Score: z.number().finite().min(0),
  Px: z.number().int().min(0).refine(Number.isSafeInteger).nullable().optional(),
  czlx: z.enum(['insert', 'update']),
// dot-1695: item .strict() — khóa lạ trong item bị strip im lặng;
// client thật gửi đúng các khóa form (không Code), schema giữ Code
// optional cho payload hợp lệ cũ.
}).strict().refine((item) => item.czlx !== 'update' || (item.Id !== null && item.Id !== undefined))
  .refine((item) => item.czlx !== 'insert' || (item.BlmbId !== undefined && item.BlmbId.trim().length > 0))
  // dot-1688: insert kèm Id (client thật suy czlx từ Id nên insert
  // luôn Id=null) — gốc bỏ qua Id thì tạo dòng mới, dùng Id thì ghi
  // đè hạng mục cũ, hai nghĩa trong một payload. Nay 400.
  .refine((item) => item.czlx !== 'insert' || item.Id === null || item.Id === undefined)
  // dot-1804: miền an toàn JS vẫn rộng hơn kiểu gốc ZkxmEntityVo
  // (Id int?, Px int?, Score decimal) — Id/Px 2147483648.. hay
  // Score 1e100 qua schema rồi tràn binding int/decimal ở gốc
  // thành 502 thay vì 400 dữ liệu không hợp lệ. Nay trần đúng miền
  // gốc (Score trần 7.9e28 dưới decimal.MaxValue ~7.9228e28);
  // client thật Id/Px/Score từ dữ liệu/form thật không gần trần,
  // null/vắng giữ nguyên.
  .refine(
    (item) =>
      (item.Id === null || item.Id === undefined || item.Id <= 2147483647) &&
      (item.Px === null || item.Px === undefined || item.Px <= 2147483647) &&
      item.Score <= 7.9e28,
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
  const parsed = z.object({ item: ItemSchema }).strict().safeParse(await parseJsonBody(req));
  if (!parsed.success) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Dữ liệu hạng mục không hợp lệ' }, { status: 400 }));
  }
  try {
    await submitQcItem(
      parsed.data.item,
      resolveWriteActorCode(operator),
      organizeId,
    );
    return withRefresh(NextResponse.json({ ok: true, message: 'Đã lưu hạng mục kiểm soát chất lượng' }));
  } catch (e) {
    return withRefresh(NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Lưu hạng mục thất bại') },
      { status: 502 },
    ));
  }
}

export async function DELETE(req: NextRequest) {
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
  // dot-1676: như GET — '0x9'/'1e2' trước đây xóa hạng mục 9/100,
  // id vượt miền an toàn xóa nhầm dòng kề; chỉ thập phân chuẩn.
  const sp = req.nextUrl.searchParams;
  // dot-1681: khóa query trùng/lạ bị bỏ qua im lặng + rơi mặc định.
  if (hasInvalidQueryParams(sp, ['id'])) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 }));
  }
  // dot-1709: body DELETE trước đây không bao giờ được đọc — gửi kèm
  // {dryRun:true} hoặc {id:<khác>} vẫn xóa thật hạng mục ở query như
  // đã chạy thử/đã chọn id trong body (mặt còn lại sau dot-1703 logout
  // body; đây là route ghi phá hủy duy nhất không có body schema).
  // Client thật fetch DELETE ?id= không body; nay body không rỗng là
  // 400 trước deleteQcItem, request sạch giữ nguyên.
  // dot-1738: như logout — đọc body lỗi trước đây catch rỗng
  // (fail-open) nên vẫn xóa thật dù body không đọc được; nay dùng
  // chung hasUnexpectedBody dot-1729, lỗi đọc cũng 400 trước xóa.
  if (await hasUnexpectedBody(req)) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 }));
  }
  const idRaw = sp.get('id') ?? '';
  if (!isCanonicalPositiveId(idRaw)) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Thiếu mã hạng mục cần xóa' }, { status: 400 }));
  }
  try {
    await deleteQcItem(Number(idRaw), organizeId);
    return withRefresh(NextResponse.json({ ok: true, message: 'Đã xóa hạng mục kiểm soát chất lượng' }));
  } catch (e) {
    return withRefresh(NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Xóa hạng mục thất bại') },
      { status: 502 },
    ));
  }
}
