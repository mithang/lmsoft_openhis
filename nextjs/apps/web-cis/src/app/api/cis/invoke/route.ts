import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { DEMO_ORGANIZE_ID, invokeCis } from '@/lib/cis-api';
import { CIS_WORKSPACES, pickInvokeArgs } from '@/lib/cis-workspaces';
import { stripServerConfigArgs } from '@/lib/cis-sensitive';
import { cleanOperatorIdentity } from '@/lib/operator-identity';
import { firstNonBlank } from '@/lib/text-normalize';

/** POST /api/cis/invoke — BFF gọi domain gốc CIS (dot-148), session bắt buộc.
 * dot-183: chỉ cặp service/method khai trong CIS_WORKSPACES (đọc) mới được
 * gọi; ngoài allowlist 403 — trước đây client khai tùy ý service/method
 * trong 147 service domain gốc. Ghi đi qua /api/cis/write allowlist riêng. */
const INVOKE_ALLOWLIST = new Set(
  Object.values(CIS_WORKSPACES).map((w) => `${w.service}.${w.method}`),
);
const Body = z.object({
  // dot-1597: đệm trim để khớp allowlist, trắng -> 400 (trước qua min(1) rồi 403).
  service: z.string().trim().min(1),
  method: z.string().trim().min(1),
  args: z.record(z.unknown()).optional(),
});

export async function POST(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, error: 'Tham số không hợp lệ' }, { status: 400 });
  if (!INVOKE_ALLOWLIST.has(`${parsed.data.service}.${parsed.data.method}`)) {
    return NextResponse.json({ ok: false, error: 'Method không nằm trong danh sách cho phép invoke' }, { status: 403 });
  }
  // dot-1690: args không còn tự do — chỉ field workspace khai báo +
  // rows/page kẹp trần được qua (organizeId/param lạ client gửi kèm
  // từng forward thẳng xuống domain gốc); field sai kiểu/ngoài
  // options 400 tường minh thay 502 binder.
  const picked = pickInvokeArgs(
    parsed.data.service,
    parsed.data.method,
    parsed.data.args ?? {},
  );
  if (!picked) {
    return NextResponse.json({ ok: false, error: 'Method không nằm trong danh sách cho phép invoke' }, { status: 403 });
  }
  if (!picked.ok) {
    return NextResponse.json({ ok: false, error: picked.error }, { status: 400 });
  }
  try {
    // dot-1465: không forward param cấu hình server (mã/tên bệnh viện,
    // cờ liên kết OR) client gửi kèm — backend tự điền từ cấu hình
    // (dot-1416/1421), nhất quán pick allowlist phía write dot-1406.
    const args = stripServerConfigArgs(picked.args);
    // dot-161 Rehab: interface GetSfxmZxksSelectJson(string zyh, string kspy)
    // nhưng zyh thực chất là orgId (impl DoctorserviceDmnService + RehabController
    // truyền OrganizeId) — BFF tiêm OrganizeId của session, không tin client gửi.
    if (parsed.data.service === 'IDoctorserviceDmnService' && parsed.data.method === 'GetSfxmZxksSelectJson') {
      // dot-1578: giữ thứ tự organizeId trước top, trắng lùi fallback/demo.
      args.zyh = firstNonBlank(operator.organizeId, operator.topOrganizeId) || DEMO_ORGANIZE_ID;
    }
    // dot-2006: SelectSysBespeakregister lọc `LIKE '%'+@keyword+'%'` —
    // keyword null (tải tự động không nhập) cho 0 dòng im lặng, trong
    // khi lưới gốc luôn gửi keyword='' để hiện toàn bộ lịch. BFF tiêm
    // '' khi client không gửi, đúng hành vi lưới gốc; keyword thật
    // client gửi vẫn qua pickInvokeArgs như cũ.
    if (parsed.data.service === 'ISysBespeakRegisterDmnService' && parsed.data.method === 'SelectSysBespeakregister' && args.keyword === undefined) {
      args.keyword = '';
    }
    // dot-149 identity người dùng thật (route trước đây chưa truyền — dot-161 nối):
    // backend dùng thay identity svc-nextjs cho OrganizeId/UserCode gốc.
    const data = await invokeCis(parsed.data.service, parsed.data.method, args, cleanOperatorIdentity(operator));
    return NextResponse.json({ ok: true, data });
  } catch (e) {
    return NextResponse.json({ ok: false, error: friendlyErrorMessage(e, 'Lỗi API gốc') }, { status: 502 });
  }
}
