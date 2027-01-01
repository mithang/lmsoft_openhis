import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireApiOperator } from '@/lib/require-operator';
import { normalizedUserOrganizeId } from '@/lib/user-token';
import {
  callSsoAdmin, isSsoAdminReadAction, normalizeGrid, normalizeRole, normalizeSysLog,
} from '@/lib/sso-admin';
import { parseHeldRoles } from '@/lib/user-roles';
import { normalizeSelectorTree } from '@/lib/user-selector';
import { stripPayload } from '@/lib/strip-payload';
import { hasInvalidQueryParams } from '@/lib/query-param';
import { hasJsonContentType } from '@/lib/content-type';
import { parseJsonBody } from '@/lib/json-body';

/**
 * POST /api/sso-admin {action, keyword?, page?, rows?} — BFF dot-162 chỉ
 * action ĐỌC của BaseAPI api/ssoadmin (GetSysLogGridJson nhật ký +
 * GetRoleGridJson vai trò chỉ-đọc + GetRoleList vai trò đang giữ +
 * GetSysUserSelectorTree cây chọn người dùng vòng 18). Danh tính/topOrganizeId từ session
 * server-side (lib/sso-admin), browser không khai được. 401 chưa login,
 * 400 tham số sai, 403 action ngoài allowlist, 502 upstream lỗi.
 */
const BodySchema = z.object({
  action: z.string(),
  keyword: z.string().trim().max(200).optional().default(''),
  page: z.number().int().min(1).max(10000).optional().default(1),
  rows: z.number().int().min(1).max(100).optional().default(20),
  // dot-2026: chỉ GetRoleList — mã người dùng đích.
  targetUserId: z.string().trim().min(1).max(100).optional(),
  // Vòng 18 S1: chỉ GetSysUserSelectorTree — mã vai trò đánh dấu
  // checkstate + cờ hiển thị cây gốc; tổ chức lấy từ phiên.
  keyValue: z.string().trim().min(1).max(100).optional(),
  isShowEmpty: z.boolean().optional(),
  isExpand: z.boolean().optional(),
  isContansChildOrg: z.boolean().optional(),
// dot-1695: .strict() — khóa lạ (vd organizeId) bị strip im lặng,
// đọc dữ liệu tổ chức phiên như đã lọc; client gửi đúng 4 khóa.
}).strict();

export async function POST(req: NextRequest) {
  const guard = requireApiOperator(req);
  if (!guard) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const { operator, withRefresh } = guard;
  // Vòng 63 S1 (residual vòng 62): tổ chức phiên chuẩn hóa
  // như menu/qc route vòng 61/62 — topOrganizeId thật thắng,
  // trắng/vô hình/bẩn lùi organizeId sạch; cả hai thiếu ->
  // 401 fail-closed trước 400/upstream, không gia hạn cookie,
  // không đọc dữ liệu dưới tổ chức demo.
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
  // dot-1715: body JSON nhưng Content-Type không kiểm — text/plain
  // (simple request, không preflight) vẫn parse+ghi thật; client thật
  // gửi application/json. 415 trước parse/ghi, 401/query guard vẫn trước.
  if (!hasJsonContentType(req)) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Định dạng nội dung yêu cầu không được hỗ trợ' }, { status: 415 }));
  }
  const parsed = BodySchema.safeParse(await parseJsonBody(req));
  if (!parsed.success) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Tham số không hợp lệ' }, { status: 400 }));
  }
  if (!isSsoAdminReadAction(parsed.data.action)) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Thao tác không nằm trong danh sách cho phép' }, { status: 403 }));
  }
  const {
    action, keyword, page, rows, targetUserId,
    keyValue, isShowEmpty, isExpand, isContansChildOrg,
  } = parsed.data;
  if (action === 'GetRoleList' && !targetUserId) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Thiếu mã người dùng đích' }, { status: 400 }));
  }
  // Vòng 19 S3: tham số của action khác trước đây bị bỏ qua im
  // lặng (vd keyValue đánh dấu vai trò gửi kèm lưới nhật ký, hay
  // keyword/page/rows gửi kèm cây chọn người dùng tưởng đã lọc/
  // phân trang) — trả dữ liệu không lọc như đã lọc đúng ý người
  // gọi. Client thật chỉ gửi đúng tham số của action của mình;
  // giá trị mặc định keyword=''/page=1/rows=20 vẫn qua.
  const selectorOnly = keyValue !== undefined || isShowEmpty !== undefined ||
    isExpand !== undefined || isContansChildOrg !== undefined;
  const gridOnly = keyword !== '' || page !== 1 || rows !== 20;
  if (
    (action !== 'GetSysUserSelectorTree' && selectorOnly) ||
    (action !== 'GetRoleList' && targetUserId !== undefined) ||
    ((action === 'GetRoleList' || action === 'GetSysUserSelectorTree') && gridOnly)
  ) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Tham số không hợp lệ' }, { status: 400 }));
  }
  try {
    const raw = await callSsoAdmin(operator, action, {
      keyword, page, rows, targetUserId,
      keyValue, isShowEmpty, isExpand, isContansChildOrg,
    });
    if (action === 'GetSysUserSelectorTree') {
      // Lệch shape TreeViewModel -> ném lỗi, route trả 502 tường
      // minh thay vì cây rỗng giả (normalizeSelectorTree fail-closed).
      const nodes = normalizeSelectorTree(raw);
      return withRefresh(NextResponse.json({ ok: true, data: nodes, count: nodes.length }));
    }
    if (action === 'GetRoleList') {
      const roles = parseHeldRoles(raw);
      // dot-2160: upstream lệch shape List<RoleTreeNode> → 502 tường
      // minh, không ok:true + [] ("chưa được gán vai trò nào" giả).
      if (!roles) throw new Error('Dữ liệu vai trò trả về không đúng định dạng');
      return withRefresh(NextResponse.json({ ok: true, data: roles, count: roles.length }));
    }
    const data =
      action === 'GetSysLogGridJson'
        ? normalizeGrid(raw, normalizeSysLog)
        : normalizeGrid(raw, normalizeRole);
    // normalize* đã pick field tường minh; strip thêm để khóa ranh giới payload.
    return withRefresh(NextResponse.json({ ok: true, data: stripPayload(data), count: data.rows.length }));
  } catch (e) {
    return withRefresh(NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Không gọi được hệ thống gốc') },
      { status: 502 },
    ));
  }
}
