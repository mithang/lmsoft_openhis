import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { ApiError } from '@his-next/api-client';
import type { OperatorModel } from '@his-next/shared-types';
import { getHisDoctor, type HisDoctor } from './manage-api';
import { isNoOrganizeError, NO_ORGANIZE_MESSAGE, requireSessionOrganizeId } from './org-scope';
import { getSession, SESSION_COOKIE } from './session';

/**
 * Nhân viên chỉ-đọc — dot-131 (#144, research-17). Nguồn: API.Manage 8016
 * `POST /api/lis/HisDoctorQuery` app-token His.NextJS→API.Manage (mẫu OR
 * dot-125 / EMR dot-120). Probe-gate dot-131: 14 dòng / 6 người duy nhất
 * (000000 ×8 chức vụ, xzadmin ×2, bacsi/dieuduong/duocsi/thungan ×1),
 * field RYDM/RYXM/RYGW/RYDM_HIS/RYLXDH(toàn null)/RYKSJS/RYZC.
 *
 * GIỚI HẠN TRUNG THỰC: đây là danh sách bác sĩ/nhân viên LIS theo chức vụ,
 * KHÔNG phải hồ sơ SysStaff đầy đủ. Chỉ đọc; ghi/chọn nhân viên chờ quyết
 * ghi #1. Tên/chức vụ nguyên văn upstream, không tự dịch.
 */

export interface StaffRow {
  code: string | null;
  name: string | null;
  position: string | null;
  title: string | null;
  deptRole: string | null;
  hisCode: string | null;
  phone: string | null;
}

function clean(v: string | null | undefined): string | null {
  const s = typeof v === 'string' ? v.trim() : '';
  return s ? s : null;
}

/** Chuẩn hóa 1 dòng HisDoctor → StaffRow (rỗng → null). */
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

/** Bỏ dấu tiếng Việt + thường hóa để tìm kiếm không dấu. */
export function foldText(v: string): string {
  return v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
}

/** Lọc keyword contains không dấu/không phân biệt hoa-thường trên mã/tên/chức vụ/chức danh/vai trò khoa/mã HIS. */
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
  return new Set(rows.map((r) => r.code).filter((c): c is string => c !== null)).size;
}

export interface StaffPerson {
  code: string;
  name: string | null;
  positions: string[];
  rowCount: number;
}

/** Gộp dòng chức vụ theo người (mã), giữ thứ tự xuất hiện đầu tiên. */
export function groupStaffByPerson(rows: StaffRow[]): StaffPerson[] {
  const map = new Map<string, StaffPerson>();
  for (const r of rows) {
    if (!r.code) continue;
    let p = map.get(r.code);
    if (!p) { p = { code: r.code, name: r.name, positions: [], rowCount: 0 }; map.set(r.code, p); }
    p.rowCount += 1;
    if (r.position && !p.positions.includes(r.position)) p.positions.push(r.position);
    if (!p.name && r.name) p.name = r.name;
  }
  return [...map.values()];
}

/** OrganizeId gửi upstream: org của user trong session; thiếu/trắng ->
 * throw 403 NO_ORGANIZE fail-closed (dot-2540 X-08, bỏ fallback org demo
 * cứng — gốc MVC OrganizeId chỉ từ operator session). */
export function resolveStaffOrganizeId(operator: OperatorModel): string {
  return requireSessionOrganizeId(operator);
}

export interface StaffListResult {
  rows: StaffRow[];
  total: number;
  distinctPeople: number;
  upstreamTotal: number;
  people: StaffPerson[];
}

/** Lấy + normalize + lọc keyword. KHÔNG trả token ra ngoài, KHÔNG log token. */
export async function fetchStaffList(operator: OperatorModel, keyword: string): Promise<StaffListResult> {
  const raw = await getHisDoctor(resolveStaffOrganizeId(operator));
  const all = raw.map(normalizeStaff);
  const rows = filterStaff(all, keyword);
  return { rows, total: rows.length, distinctPeople: countDistinctPeople(rows), upstreamTotal: all.length, people: groupStaffByPerson(rows) };
}

export function getStaffOperator(req: NextRequest): OperatorModel | null {
  return getSession(req.cookies.get(SESSION_COOKIE)?.value);
}

export function staffUnauthorized(): NextResponse {
  return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ', kind: 'AUTH' }, { status: 401 });
}

export function staffOk(result: StaffListResult): NextResponse {
  return NextResponse.json({
    ok: true, data: result.rows, total: result.total,
    distinctPeople: result.distinctPeople, upstreamTotal: result.upstreamTotal,
    people: result.people, source: { endpoint: 'api/lis/HisDoctorQuery' },
  });
}

export function staffError(e: unknown): NextResponse {
  if (isNoOrganizeError(e)) {
    return NextResponse.json({ ok: false, error: NO_ORGANIZE_MESSAGE, kind: 'NO_ORGANIZE' }, { status: 403 });
  }
  if (e instanceof ApiError && (e.status === 401 || e.code === 40000 || e.code === 40001)) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ, vui lòng đăng nhập lại', kind: 'AUTH' }, { status: 401 });
  }
  const detail = friendlyErrorMessage(e, 'Lỗi máy chủ');
  return NextResponse.json({ ok: false, error: 'Không tải được danh sách nhân viên', kind: 'UPSTREAM', detail }, { status: 502 });
}
