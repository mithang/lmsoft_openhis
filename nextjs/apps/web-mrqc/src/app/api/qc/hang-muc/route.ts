import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { DEMO_ORGANIZE_ID } from '@/lib/manage-api';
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
  if (id && (!Number.isInteger(Number(id)) || Number(id) <= 0)) {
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
const ItemSchema = z.object({
  Id: z.number().int().positive().nullable().optional(),
  BlmbId: z.string().optional(),
  Bllmbmc: z.string().optional(),
  zklx: z.string().optional(),
  Code: z.string().optional(),
  Name: z.string().optional(),
  Remark: z.string().optional(),
  Score: z.number().finite().min(0),
  Px: z.number().finite().min(0).nullable().optional(),
  czlx: z.enum(['insert', 'update']),
}).refine((item) => item.czlx !== 'update' || (item.Id !== null && item.Id !== undefined));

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
  const id = Number(req.nextUrl.searchParams.get('id'));
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ ok: false, error: 'Thiếu mã hạng mục cần xóa' }, { status: 400 });
  }
  try {
    await deleteQcItem(id, operator.topOrganizeId ?? DEMO_ORGANIZE_ID);
    return NextResponse.json({ ok: true, message: 'Đã xóa hạng mục kiểm soát chất lượng' });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Xóa hạng mục thất bại') },
      { status: 502 },
    );
  }
}
