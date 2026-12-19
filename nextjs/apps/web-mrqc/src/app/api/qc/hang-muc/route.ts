import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { DEMO_ORGANIZE_ID } from '@/lib/manage-api';
import { isCanonicalPositiveId } from '@/lib/int-param';
import { deleteQcItem, getItemMxData, getZkxmList, submitQcItem } from '@/lib/mrqc-api';

/**
 * /api/qc/hang-muc — hạng mục kiểm soát chất lượng (SysItem gốc, dot-143).
 * GET ?blmbId= → GetZkxmList; GET ?id= → GetItemMXData;
 * POST {item} → SubmitForm (czlx insert/update); DELETE ?id= → ZkDetailDel.
 */
export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const organizeId = operator.topOrganizeId ?? DEMO_ORGANIZE_ID;
  const id = req.nextUrl.searchParams.get('id');
  // dot-1642: id=abc/1.5/-2 trước đây gửi NaN/số lẻ/âm lên gốc thành
  // 502 khó hiểu; DELETE cùng route đã chặn integer > 0 — GET chặn như vậy.
  // dot-1676: Number() còn nhận '0x9'=9/'1e2'=100/' 9'/'+9' và id vượt
  // miền an toàn mất chính xác (9007199254740993 -> ...992); chỉ nhận
  // thập phân chuẩn, id rỗng vẫn giữ danh sách như dot-1642.
  if (id && !isCanonicalPositiveId(id)) {
    return NextResponse.json({ ok: false, error: 'Mã hạng mục không hợp lệ' }, { status: 400 });
  }
  try {
    const data = id
      ? await getItemMxData(Number(id), organizeId)
      : await getZkxmList(req.nextUrl.searchParams.get('blmbId') ?? '', organizeId);
    return NextResponse.json({ ok: true, data, count: data.length });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Không tải được hạng mục QC') },
      { status: 502 },
    );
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
  Id: z.number().int().positive().nullable().optional(),
  BlmbId: z.string().optional(),
  Bllmbmc: z.string().refine((v) => v.trim().length > 0),
  zklx: z.enum(['1', '2']),
  Code: z.string().optional(),
  Name: z.string().refine((v) => v.trim().length > 0),
  Remark: z.string().refine((v) => v.trim().length > 0),
  Score: z.number().finite().min(0),
  Px: z.number().finite().min(0).nullable().optional(),
  czlx: z.enum(['insert', 'update']),
}).refine((item) => item.czlx !== 'update' || (item.Id !== null && item.Id !== undefined))
  .refine((item) => item.czlx !== 'insert' || (item.BlmbId !== undefined && item.BlmbId.trim().length > 0));

export async function POST(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const parsed = z.object({ item: ItemSchema }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'Dữ liệu hạng mục không hợp lệ' }, { status: 400 });
  }
  try {
    await submitQcItem(
      parsed.data.item,
      operator.userCode ?? operator.rygh ?? '',
      operator.topOrganizeId ?? DEMO_ORGANIZE_ID,
    );
    return NextResponse.json({ ok: true, message: 'Đã lưu hạng mục kiểm soát chất lượng' });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Lưu hạng mục thất bại') },
      { status: 502 },
    );
  }
}

export async function DELETE(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  // dot-1676: như GET — '0x9'/'1e2' trước đây xóa hạng mục 9/100,
  // id vượt miền an toàn xóa nhầm dòng kề; chỉ thập phân chuẩn.
  const idRaw = req.nextUrl.searchParams.get('id') ?? '';
  if (!isCanonicalPositiveId(idRaw)) {
    return NextResponse.json({ ok: false, error: 'Thiếu mã hạng mục cần xóa' }, { status: 400 });
  }
  try {
    await deleteQcItem(Number(idRaw), operator.topOrganizeId ?? DEMO_ORGANIZE_ID);
    return NextResponse.json({ ok: true, message: 'Đã xóa hạng mục kiểm soát chất lượng' });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Xóa hạng mục thất bại') },
      { status: 502 },
    );
  }
}
