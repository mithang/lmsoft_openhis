import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { invokeCis } from '@/lib/cis-api';
import { findCisWriteAction, validateCisWriteArgs } from '@/lib/cis-write';

/**
 * POST /api/cis/write — BFF ghi CIS theo allowlist action gốc (dot-149).
 * Browser chỉ gửi {slug, action, args}; service/method lấy từ allowlist
 * server-side, identity (account/org/userId/userName/rygh/khoa) lấy từ
 * session — không nhận identity từ client.
 */
const Body = z.object({
  slug: z.string().min(1),
  action: z.string().min(1),
  args: z.record(z.unknown()).optional(),
});

export async function POST(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, error: 'Tham số không hợp lệ' }, { status: 400 });
  const cfg = findCisWriteAction(parsed.data.slug, parsed.data.action);
  if (!cfg) {
    return NextResponse.json({ ok: false, error: `Thao tác ghi không nằm trong allowlist: ${parsed.data.slug}/${parsed.data.action}` }, { status: 403 });
  }
  // dot-454: deep-validate required/hình dạng JSON lồng nhau ở BFF trước
  // khi gọi domain gốc; args hợp lệ giữ nguyên, không mutate.
  const invalid = validateCisWriteArgs(cfg, parsed.data.args ?? {});
  if (invalid) return NextResponse.json({ ok: false, error: invalid.error }, { status: 400 });
  try {
    const data = await invokeCis(cfg.service, cfg.method, parsed.data.args ?? {}, {
      account: operator.userCode ?? undefined,
      userId: operator.userId ?? undefined,
      userName: operator.userName ?? undefined,
      rygh: operator.rygh ?? undefined,
      departmentCode: operator.departmentCode ?? undefined,
      organizeId: operator.organizeId ?? operator.topOrganizeId ?? undefined,
    });
    return NextResponse.json({ ok: true, data });
  } catch (e) {
    return NextResponse.json({ ok: false, error: friendlyErrorMessage(e, 'Lỗi API gốc') }, { status: 502 });
  }
}
