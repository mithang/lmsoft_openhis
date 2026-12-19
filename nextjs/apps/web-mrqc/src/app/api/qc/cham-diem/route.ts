import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { DEMO_ORGANIZE_ID } from '@/lib/manage-api';
import { getScoreData, getTyzkxm, saveScoreDate } from '@/lib/mrqc-api';

/**
 * /api/qc/cham-diem — chấm điểm hồ sơ (MedicalCenter gốc, dot-143).
 * GET ?bllx=&zyh= → Getybbxbldata (hạng mục + điểm đã chấm);
 * GET ?bllx=&keyword=&tyzkxm=1 → GetTyzkxm (hạng mục theo loại + từ khóa);
 * POST {entity,bllx,blmc,zyh} → SaveScoreDate.
 */
export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const organizeId = operator.topOrganizeId ?? DEMO_ORGANIZE_ID;
  const sp = req.nextUrl.searchParams;
  try {
    const data =
      sp.get('tyzkxm') === '1'
        ? await getTyzkxm(sp.get('bllx') ?? '', sp.get('keyword') ?? '', organizeId)
        : await getScoreData(sp.get('bllx') ?? '', sp.get('zyh') ?? '', organizeId);
    return NextResponse.json({ ok: true, data, count: data.length });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Không tải được dữ liệu chấm điểm') },
      { status: 502 },
    );
  }
}

// dot-1646: POST trước đây nhận entity=[] (báo lưu thành công giả),
// qxs thiếu/âm/vượt 20 và bllx/zyh toàn khoảng trắng gửi lên gốc —
// client đã chặn qxs 0..20 (dot-321) và ẩn nút Lưu khi bảng trống;
// chặn 400 tại BFF, payload hợp lệ giữ nguyên.
const BodySchema = z.object({
  entity: z.array(
    z.object({
      Code: z.string().refine((v) => v.trim().length > 0),
      Name: z.string().optional(),
      Remark: z.string().optional(),
      Score: z.number().nullable().optional(),
      qxs: z.number().finite().min(0).max(20),
      ysc: z.number().nullable().optional(),
      BlmbId: z.string().optional(),
      Zyh: z.string().optional(),
    }),
  ).min(1),
  bllx: z.string().refine((v) => v.trim().length > 0),
  blmc: z.string().optional(),
  zyh: z.string().refine((v) => v.trim().length > 0),
});

export async function POST(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const parsed = BodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'Dữ liệu chấm điểm không hợp lệ' }, { status: 400 });
  }
  try {
    await saveScoreDate(
      parsed.data.entity,
      parsed.data.bllx,
      parsed.data.blmc ?? '',
      parsed.data.zyh,
      operator.userCode ?? operator.rygh ?? '',
      operator.topOrganizeId ?? DEMO_ORGANIZE_ID,
    );
    return NextResponse.json({ ok: true, message: 'Đã lưu điểm chấm' });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Lưu điểm chấm thất bại') },
      { status: 502 },
    );
  }
}
