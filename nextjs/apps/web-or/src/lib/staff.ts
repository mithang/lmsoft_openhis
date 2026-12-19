import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { ApiError } from '@his-next/api-client';
import type { OperatorModel } from '@his-next/shared-types';
import { getHisDoctor, type HisDoctor } from './manage-api';
import { getSession, SESSION_COOKIE } from './session';

/**
 * Nhân viên OR chỉ-đọc — dot-125 (#137). Nguồn: API.Manage 8016
 * `POST /api/lis/HisDoctorQuery` app-token His.NextJS→API.Manage (mẫu EMR
 * dot-120). Probe-gate dot-125: code 10000, 14 dòng / 6 người duy nhất
 * (000000 ×8 chức vụ, xzadmin ×2, bacsi/dieuduong/duocsi/thungan ×1),
 * field RYDM/RYXM/RYGW/RYDM_HIS/RYLXDH(null)/RYKSJS/RYZC.
 *
 * GIỚI HẠN TRUNG THỰC: đây là danh sách nhân viên/bác sĩ LIS theo chức vụ,
 * KHÔNG phải danh mục nhân viên phòng mổ OPStaff/GetFloatStaffList của OR
 * Web 5231 (vẫn BLOCKED-NO-API). Chỉ đọc; thêm/sửa chờ quyết ghi #1.
 * Tên/chức vụ nguyên văn upstream, không tự dịch.
 */

export interface StaffRow {
  /** RYDM — mã nhân viên. */
  code: string | null;
  /** RYXM — họ tên. */
  name: string | null;
  /** RYGW — chức vụ / vị trí. */
  position: string | null;
  /** RYZC — chức danh. */
  title: string | null;
  /** RYKSJS — vai trò khoa (LIS). */
  deptRole: string | null;
  /** RYDM_HIS — mã HIS. */
  hisCode: string | null;
  /** RYLXDH — điện thoại (probe: toàn null). */
  phone: string | null;
}

function clean(v: string | null | undefined): string | null {
  const s = typeof v === 'string' ? v.trim() : '';
  return s ? s : null;
}

/** Chuẩn hóa 1 dòng HisDoctor → StaffRow (field lạ bị loại, rỗng → null). */
export function normalizeStaff(raw: HisDoctor): StaffRow {
  return {
    code: clean(raw.RYDM),
    name: clean(raw.RYXM),
    position: clean(raw.RYGW),
    title: clean(raw.RYZC),
    deptRole: clean(raw.RYKSJS),
    hisCode: clean(raw.RYDM_HIS),
    phone: clean(raw.RYLXDH),
  };
}

/** dot-1788: bỏ dấu như workspaceOf dot-1776 — tên/chức vụ đã dịch có
 * dấu ('Bác sĩ', 'Điều dưỡng') không khớp keyword gõ không dấu và ngược
 * lại (dữ liệu vendor không dấu, keyword có dấu). */
function foldText(v: string): string {
  return v.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
}

/** Lọc keyword contains không phân biệt hoa/thường/dấu trên mã/tên/chức vụ/chức danh/vai trò khoa/mã HIS. */
export function filterStaff(rows: StaffRow[], keyword: string): StaffRow[] {
  const kw = foldText(keyword.trim());
  if (!kw) return rows;
  return rows.filter((r) =>
    [r.code, r.name, r.position, r.title, r.deptRole, r.hisCode].some(
      (v) => v !== null && foldText(v).includes(kw),
    ),
  );
}

/** Số người duy nhất theo mã (dòng không mã không tính). */
export function countDistinctPeople(rows: StaffRow[]): number {
  // dot-1788: mã trùng khác hoa/thường/khoảng trắng là cùng người
  // (nhất quán dedupe mã dot-1776), mã rỗng không tính.
  return new Set(
    rows.map((r) => r.code?.trim().toLowerCase()).filter((c): c is string => !!c),
  ).size;
}

/** OrganizeId gửi upstream: org của user trong session (trim, top trước).
 * dot-1750: thiếu org -> '' fail-closed như dictionary dot-1418/1556,
 * KHÔNG fallback org demo (đọc nhân viên cơ sở khác khi session thiếu org);
 * ?? cũ cũng để org toàn khoảng trắng che organizeId thật. */
export function resolveStaffOrganizeId(operator: OperatorModel): string {
  if (operator.topOrganizeId?.trim()) return operator.topOrganizeId.trim();
  return operator.organizeId?.trim() ?? '';
}

export interface StaffListResult {
  rows: StaffRow[];
  total: number;
  distinctPeople: number;
  upstreamTotal: number;
}

/** Lấy + normalize + lọc keyword. KHÔNG trả token ra ngoài, KHÔNG log token. */
export async function fetchStaffList(
  operator: OperatorModel,
  keyword: string,
): Promise<StaffListResult> {
  const organizeId = resolveStaffOrganizeId(operator);
  if (!organizeId) throw new Error('Phiên đăng nhập thiếu mã tổ chức');
  const raw = await getHisDoctor(organizeId);
  const all = raw.map(normalizeStaff);
  const rows = filterStaff(all, keyword);
  return {
    rows,
    total: rows.length,
    distinctPeople: countDistinctPeople(rows),
    upstreamTotal: all.length,
  };
}

/* ---- Response chuẩn {ok,data,total,source} như lib/users.ts ---- */

export function getStaffOperator(req: NextRequest): OperatorModel | null {
  return getSession(req.cookies.get(SESSION_COOKIE)?.value);
}

export function staffUnauthorized(): NextResponse {
  return NextResponse.json(
    { ok: false, error: 'Phiên đăng nhập không hợp lệ', kind: 'AUTH' },
    { status: 401 },
  );
}

export function staffOk(result: StaffListResult): NextResponse {
  return NextResponse.json({
    ok: true,
    data: result.rows,
    total: result.total,
    distinctPeople: result.distinctPeople,
    upstreamTotal: result.upstreamTotal,
    source: { endpoint: 'api/lis/HisDoctorQuery' },
  });
}

export function staffError(e: unknown): NextResponse {
  if (e instanceof ApiError && (e.status === 401 || e.code === 40000 || e.code === 40001)) {
    return NextResponse.json(
      { ok: false, error: 'Phiên đăng nhập không hợp lệ, vui lòng đăng nhập lại', kind: 'AUTH' },
      { status: 401 },
    );
  }
  const detail = friendlyErrorMessage(e, 'Lỗi máy chủ');
  return NextResponse.json(
    { ok: false, error: 'Không tải được danh sách nhân viên', kind: 'UPSTREAM', detail },
    { status: 502 },
  );
}
