import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSysConfigList, submitSysConfig } from '@/lib/emr-api';
import { emrContextFromSession } from '@/lib/emr-bff';

/**
 * /api/cau-hinh — cấu hình hệ thống EMR Sys_Config (dot-162).
 * GET ?keyword= → EMR.API api/Default/SysConfigList;
 * POST {code,value} → api/Default/SysConfigSubmit (chỉ sửa Value dòng đã có).
 * Identity/OrganizeId từ session server-side; 401/400/502 như các BFF EMR.
 */
export async function GET(req: NextRequest) {
  const ctx = emrContextFromSession(req);
  if (!ctx) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const keyword = (req.nextUrl.searchParams.get('keyword') ?? '').trim().slice(0, 200);
  try {
    const data = await getSysConfigList(keyword, ctx);
    return NextResponse.json({ ok: true, data, count: data.length });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Không tải được cấu hình hệ thống') },
      { status: 502 },
    );
  }
}

const SubmitSchema = z.object({
  code: z.string().trim().min(1).max(200),
  value: z.string().max(4000),
});

export async function POST(req: NextRequest) {
  const ctx = emrContextFromSession(req);
  if (!ctx) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  // dot-459: đường ghi trực tiếp ngoài emrBffPost; backend SysConfigSubmit
  // dùng req.userCode trực tiếp (không fallback rygh) nên đòi riêng userCode
  // non-blank, chặn trước khi gọi backend.
  if (ctx.identity.userCode.trim() === '') {
    return NextResponse.json(
      { ok: false, error: 'Phiên đăng nhập thiếu mã người dùng (CreatorCode), vui lòng đăng nhập lại' },
      { status: 401 },
    );
  }
  const parsed = SubmitSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'Thiếu mã/giá trị cấu hình' }, { status: 400 });
  }
  try {
    const data = await submitSysConfig(parsed.data.code, parsed.data.value, ctx);
    return NextResponse.json({ ok: true, data, message: 'Đã cập nhật cấu hình hệ thống' });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Không lưu được cấu hình hệ thống') },
      { status: 502 },
    );
  }
}
