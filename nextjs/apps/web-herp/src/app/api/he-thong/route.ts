import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
  getHerpSysConfigList,
  getHerpSysLogGrid,
  getHerpSysRoleGrid,
  sanitizeHerpSysLogGrid,
  submitHerpSysConfig,
} from '@/lib/herp-api';
import { herpContextFromSession, herpResultCount } from '@/lib/herp-bff';
import { withSessionRefresh } from '@/lib/session';
import { intParamOf } from '@/lib/int-param';

/**
 * /api/he-thong — hệ thống Herp SysConfig/SysLog/SysRole (dot-163, mẫu
 * web-emr cau-hinh/nhat-ky/vai-tro dot-162 nhưng endpoint Herp.API
 * api/Default/* trên HerpDb).
 * GET ?action=config|log|role&keyword=&page=&rows=
 * POST {code,value} → SysConfigSubmit (chỉ sửa Value dòng đã có).
 * Identity/OrganizeId từ session server-side; client không khai được.
 */
export async function GET(req: NextRequest) {
  const ctx = herpContextFromSession(req);
  if (!ctx) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const action = req.nextUrl.searchParams.get('action') ?? '';
  // dot-2047: keyword >200 truoc day bi slice cat cut im lang thanh tu
  // khoa khac (mau MRQC dot-1681); POST cung route da max(200) cho code.
  const keyword = (req.nextUrl.searchParams.get('keyword') ?? '').trim();
  if (keyword.length > 200) {
    return withSessionRefresh(
      req,
      NextResponse.json({ ok: false, error: 'Từ khóa tìm kiếm quá dài' }, { status: 400 }),
    );
  }
  const page = Math.min(10000, Math.max(1, intParamOf(req.nextUrl.searchParams.get('page'), 1) || 1));
  const rows = Math.min(100, Math.max(1, intParamOf(req.nextUrl.searchParams.get('rows'), 20) || 20));
  try {
    let data: unknown;
    if (action === 'config') data = await getHerpSysConfigList(keyword, ctx);
    else if (action === 'log') data = sanitizeHerpSysLogGrid(await getHerpSysLogGrid(keyword, page, rows, ctx));
    else if (action === 'role') data = await getHerpSysRoleGrid(keyword, page, rows, ctx);
    else {
      return withSessionRefresh(
        req,
        NextResponse.json(
          { ok: false, error: `Thao tác không hợp lệ: ${action || '(thiếu action)'}` },
          { status: 400 },
        ),
      );
    }
    return withSessionRefresh(req, NextResponse.json({ ok: true, data, count: herpResultCount(data) }));
  } catch (e) {
    return withSessionRefresh(
      req,
      NextResponse.json(
        { ok: false, error: friendlyErrorMessage(e, 'Không gọi được API gốc') },
        { status: 502 },
      ),
    );
  }
}

const SubmitSchema = z.object({
  code: z.string().trim().min(1).max(200),
  value: z.string().max(4000),
});

export async function POST(req: NextRequest) {
  const ctx = herpContextFromSession(req);
  if (!ctx) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const parsed = SubmitSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return withSessionRefresh(req, NextResponse.json({ ok: false, error: 'Thiếu mã/giá trị cấu hình' }, { status: 400 }));
  }
  try {
    const data = await submitHerpSysConfig(parsed.data.code, parsed.data.value, ctx);
    return withSessionRefresh(req, NextResponse.json({ ok: true, data, message: 'Đã cập nhật cấu hình hệ thống' }));
  } catch (e) {
    return withSessionRefresh(
      req,
      NextResponse.json(
        { ok: false, error: friendlyErrorMessage(e, 'Không lưu được cấu hình hệ thống') },
        { status: 502 },
      ),
    );
  }
}
