import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { callParity, ParityError } from '@/lib/or-api';
import { findParityEndpoint } from '@/lib/or-parity-allowlist';
import { SSO_COOKIE } from '@/lib/cookies';

/**
 * POST /api/or/parity { endpoint, params } — dot-152.
 * BFF proxy có allowlist tới endpoint parity OR.API (bọc controller gốc
 * OR Web). Yêu cầu session; OrganizeId/UserCode/rygh lấy từ session,
 * client không lái được tổ chức/user.
 */
const BodySchema = z.object({
  endpoint: z.string().min(1),
  params: z.record(z.string(), z.unknown()).optional().default({}),
});

export async function POST(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const parsed = BodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'Tham số không hợp lệ' }, { status: 400 });
  }
  const { params } = parsed.data;
  // dot-1873: endpoint dem khoang trang qua min(1) roi khop allowlist
  // tran (findParityEndpoint so exact) -> 403 oan du endpoint that nam
  // trong danh sach; endpoint toan khoang trang cung 403 thay vi 400
  // tham so. Ban sao sot trim username login BFF dot-1867. Trim tai
  // BFF, trang = thieu (400 nhu schema fail); params nguyen van.
  const endpoint = parsed.data.endpoint.trim();
  if (!endpoint) {
    return NextResponse.json({ ok: false, error: 'Tham số không hợp lệ' }, { status: 400 });
  }
  if (!findParityEndpoint(endpoint)) {
    return NextResponse.json({ ok: false, error: 'Không thuộc danh sách' }, { status: 403 });
  }
  try {
    const data = await callParity(
      {
        // dot-1750: trim-pick, org toàn khoảng trắng không che org thật
        // (or-api fallback demo giữ nguyên residual union, không chạm).
        organizeId: operator.organizeId?.trim() || operator.topOrganizeId?.trim() || undefined,
        topOrganizeId: operator.topOrganizeId?.trim() || operator.organizeId?.trim() || undefined,
        // dot-1833: userCode đệm khoảng trắng lọt UserCode/rygh trần
        // upstream (bản sao sót org trim dot-1750) -> trim định danh.
        userCode: operator.userCode?.trim() || undefined,
      },
      endpoint,
      params,
      // dot-1867: trim token SSO chuyển tiếp như dashboard (token đệm
      // tra trượt phía .NET, token trắng gửi cookie rác).
      req.cookies.get(SSO_COOKIE)?.value?.trim() || undefined,
    );
    return NextResponse.json({ ok: true, data });
  } catch (e) {
    const status = e instanceof ParityError ? 422 : 502;
    return NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Không gọi được API gốc') },
      { status },
    );
  }
}
