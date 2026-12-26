import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getMenuList } from '@/lib/baseapi';
import { fetchSysItems } from '@/lib/catalog';
import {
  buildAuthorizeMenu,
  buildDataItems,
  normalizeMenuRows,
  parseMenuPreloadParam,
} from '@/lib/clients-data';
import { isNoOrganizeError, organizeIdMissingResponse, sessionOrganizeId } from '@/lib/org-scope';
import { applySessionCookie, getOrAdoptSession } from '@/lib/session-adopt';

/**
 * GET /api/menu — menu theo vai trò thật (BaseAPI POST api/system/GetMenuList).
 * dot-160: BFF gọi bằng JWT dịch vụ His.NextJS qua AuthCenter
 * (`getServiceToken`, env SVC_NEXTJS_*), enrich vai trò người dùng đã đăng
 * nhập qua BuildLoginStatusOpr trước khi xin menu — không menu giả, không
 * còn 503 BLOCKED-JWT. Session bắt buộc (401 khi chưa đăng nhập); upstream
 * lỗi trả 502 kèm lỗi thật. Vendor có thể trả node trùng 2× (dot-63) nên
 * BFF dedupe theo `id` khi có.
 * dot-2516 (A020 ClientsData/GetClientsDataJson + X-03): data phẳng nay
 * sort px + dedupe fail-closed khi trùng id khác danh tính
 * (lib/clients-data, thay first-wins lặng), kèm authorizeMenu cây
 * ChildNodes như gốc (root -> null) + orphanCount. `?preload=1` trả thêm
 * dataItems từ điển (GetItemDetailsList) để đủ payload preload gốc
 * {dataItems, authorizeMenu} — không hồi sinh route clients-data đã
 * prune dot-1998. Preload: OrganizeId chỉ từ session (thiếu -> 403
 * NO_ORGANIZE, không fallback org demo), admin/root gốc chỉ mục chung
 * "*" nên truyền "*"; không preload thì không chạm từ điển (menu điều
 * hướng không phụ thuộc preload, mặc định giữ nguyên hợp đồng cũ).
 * dot-2540 (X-08): menu thường cũng fail-closed khi session thiếu org
 * (getMenuList/svcOrganizeId throw NO_ORGANIZE) -> 403, không 502 và
 * không menu của cơ sở demo.
 * dot-2803 review145 slice2 (X-03/A020): echo `userCode` của operator
 * phiên trong payload 200 — client chỉ nhận menu khi khớp danh tính
 * Shell đang hiển thị, cookie đổi giữa chừng thì fallback tối thiểu
 * thay vì hiện menu tài khoản khác.
 * dot-2809 review146 slice2 (X-03/A020): operator thiếu userCode
 * -> 401, không trả menu kèm echo rỗng (client dot-2809 cũng loại
 * expected rỗng về fallback; chặn ở BFF để dữ liệu menu không rời
 * máy chủ khi phiên không có danh tính).
 * dot-2784 review142 slice3 (X-03/A020): ép Cache-Control no-store
 * MỌI response — applySessionCookie chỉ ép khi thật gắn cookie
 * (throttle refresh thì không), nên menu authorized từng có thể bị
 * browser/proxy cache và phát lại cho phiên/tài khoản sau khi
 * /api/menu bị chặn. Menu theo quyền không bao giờ được cache.
 */
function noStore<T extends { headers: Headers }>(res: T): T {
  res.headers.set('Cache-Control', 'no-store');
  return res;
}

export async function GET(req: NextRequest) {
  // dot-2418: guard adopt/sliding như base dispatch (dot-2416/2390) —
  // BFF hết hạn + SSO còn sống thì mint session mới, SSO chết/thiếu 401 trần;
  // mọi response sau guard bọc applySessionCookie (refresh Max-Age).
  const resolution = await getOrAdoptSession(req);
  if (!resolution) {
    return noStore(NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 }));
  }
  const operator = resolution.operator;
  if (!operator.userCode?.trim()) {
    return noStore(NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 }));
  }
  // dot-2595 review99 A020: preload rác/trùng lệch = 400 tường minh,
  // không nuốt thành không-preload 200 thiếu dataItems lặng.
  const preload = parseMenuPreloadParam(req.nextUrl.searchParams);
  if (preload === null) {
    return noStore(applySessionCookie(
      req,
      resolution,
      NextResponse.json(
        { ok: false, error: 'Tham số preload không hợp lệ (chỉ nhận 0 hoặc 1)' },
        { status: 400 },
      ),
    ));
  }
  let dictionaryOrgId: string | null = null;
  if (preload) {
    const organizeId = sessionOrganizeId(operator, 'organize');
    if (!organizeId) {
      return noStore(applySessionCookie(req, resolution, organizeIdMissingResponse()));
    }
    dictionaryOrgId = operator.isRoot || operator.isAdministrator ? '*' : organizeId;
  }
  try {
    const [menu, groups] = await Promise.all([
      getMenuList(operator),
      dictionaryOrgId ? fetchSysItems(dictionaryOrgId) : Promise.resolve(null),
    ]);
    // dot-2610 review104 A020: khóa phạm vi tổ chức menu theo cùng
    // org envelope svc (top-prefer như svcOrganizeId/getMenuList) —
    // dòng cơ sở khác/'*'/trắng là upstream lệch spec -> 502, không
    // hiện menu cơ sở khác; field ngoài VO bị chiếu bỏ ở lib.
    const data = normalizeMenuRows(menu, sessionOrganizeId(operator));
    const { tree, orphanCount } = buildAuthorizeMenu(data);
    return noStore(applySessionCookie(
      req,
      resolution,
      NextResponse.json({
        ok: true,
        userCode: operator.userCode,
        data,
        authorizeMenu: operator.isRoot ? null : tree,
        orphanCount,
        ...(groups ? { dataItems: buildDataItems(groups) } : {}),
      }),
    ));
  } catch (e) {
    if (isNoOrganizeError(e)) {
      return noStore(applySessionCookie(req, resolution, organizeIdMissingResponse()));
    }
    return noStore(applySessionCookie(req, resolution, NextResponse.json(
      {
        ok: false,
        kind: 'UPSTREAM',
        error: 'Không lấy được menu theo vai trò từ BaseAPI',
        detail: friendlyErrorMessage(e, 'Lỗi máy chủ'),
      },
      { status: 502 },
    )));
  }
}
