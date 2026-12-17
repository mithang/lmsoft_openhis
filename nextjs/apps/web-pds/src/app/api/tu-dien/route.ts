import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { fetchSysItems, resolveOrganizeId } from '@/lib/catalog';
import { DEMO_ORGANIZE_ID } from '@/lib/pds-api';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import {
  filterGroups,
  findGroup,
  groupSummaries,
  normalizeGroups,
  paginateRows,
  parseDictionaryQuery,
  summarizeGroups,
} from '@/lib/sys-dictionary';

/**
 * GET /api/tu-dien?keyword=&type=&page=&pageSize= — từ điển dùng chung THẬT
 * qua BaseAPI `POST api/system/GetItemDetailsList` (app-token His.NextJS →
 * HIS.BaseAPI, dot-121 #133; probe-gate 2026-12-14: 72 loại / 388 mục,
 * OrganizeType 7, XT_YP_TSSX 5, DoctorTitle 9).
 * - Không `type`: danh sách loại phân trang {type, itemCount} (keyword lọc
 *   theo type hoặc name/code mục), kèm typeCount/itemCount tổng thật.
 * - Có `type` (khớp chính xác nguyên văn): mục của loại đó {name, code, zt}
 *   phân trang; type không tồn tại → found:false, total 0 (không bịa).
 * Session bắt buộc 401, tham số sai 400, upstream lỗi 502. OrganizeId chỉ
 * từ session (fallback org demo như /api/danh-muc/thuoc). Token chỉ ở server.
 */
export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json(
      { ok: false, error: 'Phiên đăng nhập không hợp lệ', kind: 'AUTH' },
      { status: 401 },
    );
  }
  let query;
  try {
    query = parseDictionaryQuery(req.nextUrl.searchParams);
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Tham số không hợp lệ'), kind: 'BAD_REQUEST' },
      { status: 400 },
    );
  }
  try {
    const organizeId = resolveOrganizeId(operator) || DEMO_ORGANIZE_ID;
    const groups = normalizeGroups(await fetchSysItems(organizeId));
    const totals = summarizeGroups(groups);
    if (query.type) {
      const group = findGroup(groups, query.type);
      const items = group?.items ?? [];
      const page = paginateRows(items, query.page, query.pageSize);
      return NextResponse.json({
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
      });
    }
    const filtered = filterGroups(groups, query.keyword);
    const page = paginateRows(groupSummaries(filtered), query.page, query.pageSize);
    return NextResponse.json({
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
    });
  } catch (e) {
    return NextResponse.json(
      {
        ok: false,
        error: 'Không tải được từ điển dùng chung',
        kind: 'UPSTREAM',
        detail: friendlyErrorMessage(e, 'Lỗi máy chủ'),
      },
      { status: 502 },
    );
  }
}
