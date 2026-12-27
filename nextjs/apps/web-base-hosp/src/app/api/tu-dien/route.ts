import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import {
  catalogUnauthorized,
  fetchSysItems,
} from '@/lib/catalog';
import { mustChangeForbidden } from '@/lib/must-change-password';
import { applySessionCookie, getOrAdoptSession } from '@/lib/session-adopt';
import {
  filterGroups,
  findGroup,
  groupSummaries,
  normalizeGroups,
  paginateRows,
  parseDictionaryQuery,
  summarizeGroups,
} from '@/lib/sys-dictionary';
import { organizeIdMissingResponse, sessionOrganizeId } from '@/lib/org-scope';

/**
 * GET /api/tu-dien?keyword=&type=&page=&pageSize= — từ điển dùng chung THẬT
 * qua BaseAPI `POST api/system/GetItemDetailsList` (app-token His.NextJS →
 * HIS.BaseAPI, dot-127 #140 copy mẫu PDS dot-121; probe-gate 2026-12-14:
 * code 10000, 72 loại / 388 mục, OrganizeType 7, XT_YP_TSSX 5, DoctorTitle 9).
 * - Không `type`: danh sách loại phân trang {type, itemCount} (keyword lọc
 *   theo type hoặc name/code mục), kèm typeCount/itemCount tổng thật.
 * - Có `type` (khớp chính xác nguyên văn): mục của loại đó {name, code, zt}
 *   phân trang; type không tồn tại → found:false, total 0 (không bịa).
 * Session bắt buộc 401, tham số sai 400, upstream lỗi 502. OrganizeId chỉ
 * từ session; thiếu org -> 403 NO_ORGANIZE fail-closed (dot-2405 D3).
 */
export async function GET(req: NextRequest) {
  // dot-2519 (X-05): guard adopt/sliding như dot-2416/2418 — BFF hết
  // hạn/mất cookie + SSO còn sống thì mint session mới, SSO chết/thiếu
  // 401 trần; mọi response sau guard bọc applySessionCookie (refresh).
  const resolution = await getOrAdoptSession(req);
  if (!resolution) return catalogUnauthorized();
  // dot-2878 (review156 X-26 residual): phiên hạn chế must-change
  // chặn 403 trước validate/upstream (lib/must-change-password).
  const mustChange = mustChangeForbidden(req, resolution);
  if (mustChange) return mustChange;
  const operator = resolution.operator;
  let query;
  try {
    query = parseDictionaryQuery(req.nextUrl.searchParams);
  } catch (e) {
    return applySessionCookie(req, resolution, NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Tham số không hợp lệ'), kind: 'BAD_REQUEST' },
      { status: 400 },
    ));
  }
  try {
    const organizeId = sessionOrganizeId(operator, 'organize');
    if (!organizeId) return applySessionCookie(req, resolution, organizeIdMissingResponse());
    const groups = normalizeGroups(await fetchSysItems(organizeId));
    const totals = summarizeGroups(groups);
    if (query.type) {
      const group = findGroup(groups, query.type);
      const items = group?.items ?? [];
      const page = paginateRows(items, query.page, query.pageSize);
      return applySessionCookie(req, resolution, NextResponse.json({
        ok: true,
        found: Boolean(group),
        type: query.type,
        data: page.data,
        total: page.total,
        count: page.count,
        page: query.page,
        pageSize: query.pageSize,
        totalPages: page.totalPages,
        typeCount: totals.typeCount,
        itemCount: totals.itemCount,
        source: { endpoint: 'GetItemDetailsList' },
      }));
    }
    const filtered = filterGroups(groups, query.keyword);
    const page = paginateRows(groupSummaries(filtered), query.page, query.pageSize);
    return applySessionCookie(req, resolution, NextResponse.json({
      ok: true,
      data: page.data,
      total: page.total,
      count: page.count,
      page: query.page,
      pageSize: query.pageSize,
      totalPages: page.totalPages,
      typeCount: totals.typeCount,
      itemCount: totals.itemCount,
      source: { endpoint: 'GetItemDetailsList' },
    }));
  } catch (e) {
    return applySessionCookie(req, resolution, NextResponse.json(
      {
        ok: false,
        error: 'Không tải được từ điển dùng chung',
        kind: 'UPSTREAM',
        detail: friendlyErrorMessage(e, 'Lỗi máy chủ'),
      },
      { status: 502 },
    ));
  }
}
