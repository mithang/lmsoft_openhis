import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { baseApiAppId } from '@/lib/env';
import { getMenuListbyAppId, getOrgList } from '@/lib/baseapi';
import { currentOrgOf } from '@/lib/current-org';
import { requireApiOperator } from '@/lib/require-operator';
import { normalizedUserOrganizeId } from '@/lib/user-token';
import { hasInvalidQueryParams } from '@/lib/query-param';
import { hasUnexpectedBody } from '@/lib/request-body';

/**
 * GET /api/menu — menu thật theo ứng dụng (BaseAPI
 * POST api/system/GetMenuListbyAppId).
 * ĐÃ MỞ KHÓA ở dot-54 (#59, phần admin): BFF gọi BaseAPI bằng JWT theo user
 * thật (AuthCenter GetUserToken, caller His.NextJS) — không dùng token app,
 * token chỉ giữ ở server, không trả ra client. 401 khi chưa login.
 *
 * Giới hạn thật: endpoint chỉ dùng được với user HospAdmin và trả toàn bộ
 * Sys_Module zt=1, KHÔNG lọc theo role (xem getMenuListbyAppId) — route này
 * trả menu thật cho admin; user thường vẫn dùng menu tĩnh tới khi #62 xong.
 */
export async function GET(req: NextRequest) {
  const guard = requireApiOperator(req);
  if (!guard) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const { operator, withRefresh } = guard;
  // Vòng 61 S1 (residual vòng 60): tổ chức phiên trước đây lấy
  // thẳng `topOrganizeId ?? null` nên phiên thiếu mã cấp trên
  // (nhưng có organizeId thật) hiện tổ chức null trên Shell,
  // lệch envelope/JWT user đã lùi organizeId
  // (normalizedUserOrganizeId vòng 12); mã cấp trên
  // trắng/vô hình/bẩn giữa chuỗi chặn mất organizeId sạch, mã
  // kẹp khoảng trắng trả nguyên văn. Nay dùng chung luật
  // chuẩn hóa/lùi cấp đó: topOrganizeId thật -> organizeId
  // thật. Cả hai thiếu/trắng là phiên không dùng được -> 401
  // fail-closed trước 400/upstream, không gia hạn cookie (mẫu
  // vai-tro vòng 56), thay vì trả menu dưới tổ chức demo của
  // envelope dịch vụ kèm tổ chức null.
  const organizeId = normalizedUserOrganizeId(operator);
  if (!organizeId) {
    return NextResponse.json(
      { ok: false, error: 'Phiên đăng nhập thiếu mã tổ chức, vui lòng đăng nhập lại', kind: 'AUTH' },
      { status: 401 },
    );
  }
  // dot-1688: route không nhận query — khóa lạ (vd organizeId=...,
  // dryRun=1 ở POST ghi) trước đây bị bỏ qua im lặng, trả/ghi dữ liệu
  // của phiên như đã lọc/chạy thử đúng ý người gọi (dot-1681 mới chặn
  // route có param). Client thật không gửi query; 401 giữ trước 400.
  if (hasInvalidQueryParams(req.nextUrl.searchParams, [])) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 }));
  }
  // dot-1729: body GET lạ trước đây bị bỏ qua, trả dữ liệu phiên như
  // đã lọc theo body (xem lib/request-body); client thật GET không body.
  if (await hasUnexpectedBody(req)) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 }));
  }
  try {
    const [nodes, orgs] = await Promise.all([
      getMenuListbyAppId(operator),
      // Tên cơ sở thật thay GUID thô (dot-179); OrgList lỗi thì menu vẫn trả.
      getOrgList(operator).catch(() => []),
    ]);
    // dot-1851: mặt còn lại dot-1592 (chon-co-so đã bỏ fallback cơ
    // sở đầu danh sách) — route này vẫn lấy tên cơ sở đầu tiên khi không
    // cơ sở nào khớp phiên (kể cả organizeId phiên null) nên Shell
    // hiện tên cơ sở khác như cơ sở hiện tại; đồng thời chỉ khớp
    // organizeId, thiếu topOrganizeId như chon-co-so nên dòng cơ sở
    // con có topOrganizeId = phiên vẫn trượt khớp rồi rơi fallback.
    // Nay chỉ nhận dòng khớp organizeId/topOrganizeId (không phân
    // biệt hoa/thường như cũ), không khớp/lỗi OrgList (catch [] ở
    // trên) thì organizeName null trung thực; tên rỗng/toàn khoảng
    // trắng cũng null như dot-1451 thay vì chuỗi trắng Shell hiện
    // trống. Menu nodes/guard/wording giữ nguyên.
    // Vòng 19 S4: khớp organizeId đúng cơ sở phiên trước
    // topOrganizeId — OrgList gồm cả cơ sở con (topOrganizeId =
    // phiên) đứng trước cơ sở phiên trong thứ tự DB nên khớp
    // một lượt hiện tên cơ sở con (ZZFAKE137) như cơ sở hiện
    // tại; xem lib/current-org.
    const matchedOrg = currentOrgOf(orgs, organizeId);
    const matchedName = matchedOrg?.name;
    const organizeName = matchedName?.trim() ? matchedName : null;
    return withRefresh(NextResponse.json({
      ok: true,
      data: {
        nodes,
        total: nodes.length,
        appId: baseApiAppId(),
        organization: { organizeId, organizeName },
      },
    }));
  } catch (e) {
    const detail = friendlyErrorMessage(e, 'Lỗi máy chủ');
    return withRefresh(NextResponse.json(
      { ok: false, error: 'Không tải được menu hệ thống (chỉ dành cho quản trị viên)', detail },
      { status: 502 },
    ));
  }
}
