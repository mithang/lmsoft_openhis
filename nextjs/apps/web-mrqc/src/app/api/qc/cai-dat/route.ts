import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { DEMO_ORGANIZE_ID } from '@/lib/manage-api';
import { getSysConfigList, submitSysConfig } from '@/lib/mrqc-api';

/**
 * /api/qc/cai-dat — cấu hình hệ thống MRQC (Sys_Config, dot-160).
 * GET ?keyword= → Default/SysConfigList; POST {code,value} → Default/SysConfigSubmit.
 * Allowlist cố định 2 endpoint này (không proxy tự do); OrganizeId/userCode từ phiên thật.
 * DB demo MRQC có 0 dòng Sys_Config nên GET trả [] là đúng, không phải lỗi.
 */
export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  try {
    const data = await getSysConfigList(
      (req.nextUrl.searchParams.get('keyword') ?? '').trim().slice(0, 200),
      operator.topOrganizeId ?? DEMO_ORGANIZE_ID,
    );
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
  // dot-1646: client đòi Giá trị mới không trống (dot-321) nhưng BFF
  // vẫn nhận ''/toàn khoảng trắng ghi xuống Sys_Config; chặn 400 tại
  // BFF, giá trị hợp lệ giữ nguyên văn (không trim payload).
  value: z.string().max(4000).refine((v) => v.trim().length > 0),
});

export async function POST(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const parsed = SubmitSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'Thiếu mã/giá trị cấu hình' }, { status: 400 });
  }
  try {
    const data = await submitSysConfig(
      parsed.data.code,
      parsed.data.value,
      operator.userCode ?? operator.rygh ?? '',
      operator.topOrganizeId ?? DEMO_ORGANIZE_ID,
    );
    return NextResponse.json({ ok: true, data, message: 'Đã cập nhật cấu hình hệ thống' });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Không lưu được cấu hình hệ thống') },
      { status: 502 },
    );
  }
}
