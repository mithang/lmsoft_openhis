import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import {
  DepartSchema,
  NationSchema,
  NationalitySchema,
  PatiAreaSchema,
  StaffDutySchema,
  fetchCatalog,
  filterByOrg,
  resolveOrganizeId,
} from '@/lib/catalog';
import { CATALOG_CONFIG, parseCatalogQuery, type CatalogKind } from '@/lib/common-catalog';
import {
  DEMO_ORGANIZE_ID,
  filterByKeyword,
  getBllxRecord,
  getBllxTreeRecord,
  getCachedFullList,
  getHisDiagnose,
  getHisDoctor,
  getHisOperation,
  paginateRows,
} from '@/lib/manage-api';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import type { OperatorModel } from '@his-next/shared-types';

/**
 * GET /api/danh-muc?kind=&keyword=&page=&pageSize= — danh mục dùng chung EMR
 * chỉ-đọc thật (dot-120 #132). kind whitelist 9 loại (common-catalog):
 * BaseAPI catalog app-token (khoa/khu/dân tộc/quốc tịch/chức vụ) +
 * API.Manage 8016 (bác sĩ/loại bệnh án/chẩn đoán/phẫu thuật).
 * Session bắt buộc 401, tham số sai 400, upstream lỗi 502. Lọc keyword +
 * phân trang server-side; bảng lớn cache full list 60s ở BFF, browser nhận
 * tối đa 100 dòng. Khoa lọc theo org của user (upstream trả mọi org).
 */

type Row = Record<string, unknown>;

async function loadRows(
  kind: CatalogKind,
  operator: OperatorModel,
): Promise<{ rows: Row[]; extra: Record<string, unknown> }> {
  const organizeId = resolveOrganizeId(operator) || DEMO_ORGANIZE_ID;
  switch (kind) {
    case 'khoa': {
      const rows = await fetchCatalog(
        operator,
        { path: 'api/organize/GetsysDepartList', name: 'GetsysDepartList', withOrganizeId: true },
        DepartSchema,
      );
      const filtered = filterByOrg(rows as Row[], resolveOrganizeId(operator));
      return { rows: filtered, extra: { orgFiltered: true, upstreamTotal: rows.length } };
    }
    case 'khu-benh': {
      const rows = await fetchCatalog(
        operator,
        { path: 'api/organize/GetsysPatiAreaList', name: 'GetsysPatiAreaList', withOrganizeId: true },
        PatiAreaSchema,
      );
      return { rows: rows as Row[], extra: {} };
    }
    case 'dan-toc': {
      const rows = await fetchCatalog(
        operator,
        { path: 'api/system/GetsysNationList', name: 'GetsysNationList', withOrganizeId: false },
        NationSchema,
      );
      return { rows: rows as Row[], extra: {} };
    }
    case 'quoc-tich': {
      const rows = await fetchCatalog(
        operator,
        { path: 'api/system/GetsysNationalityList', name: 'GetsysNationalityList', withOrganizeId: false },
        NationalitySchema,
      );
      return { rows: rows as Row[], extra: {} };
    }
    case 'chuc-vu': {
      const rows = await fetchCatalog(
        operator,
        { path: 'api/organize/GetsysStaffDutyList', name: 'GetsysStaffDutyList', withOrganizeId: true },
        StaffDutySchema,
      );
      return { rows: rows as Row[], extra: {} };
    }
    case 'bac-si': {
      const rows = await getHisDoctor(organizeId);
      return { rows: rows as Row[], extra: {} };
    }
    case 'loai-benh-an': {
      const [records, tree] = await Promise.all([getBllxRecord(organizeId), getBllxTreeRecord(organizeId)]);
      return { rows: records as Row[], extra: { treeTotal: tree.length } };
    }
    case 'chan-doan': {
      const rows = await getCachedFullList(`his-diagnose:${organizeId}`, () => getHisDiagnose(organizeId));
      return { rows: rows as Row[], extra: { cachedSeconds: 60 } };
    }
    case 'phau-thuat': {
      const rows = await getCachedFullList(`his-operation:${organizeId}`, () => getHisOperation(organizeId));
      return { rows: rows as Row[], extra: { cachedSeconds: 60 } };
    }
  }
}

export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ', kind: 'AUTH' }, { status: 401 });
  }
  const query = parseCatalogQuery(req.nextUrl.searchParams);
  if (!query) {
    return NextResponse.json(
      { ok: false, error: 'Tham số không hợp lệ (kind/keyword/page/pageSize)', kind: 'BAD_REQUEST' },
      { status: 400 },
    );
  }
  const config = CATALOG_CONFIG[query.kind];
  try {
    const { rows, extra } = await loadRows(query.kind, operator);
    const filtered = filterByKeyword(rows, query.keyword, config.searchFields);
    const page = paginateRows(filtered, query.page, query.pageSize);
    return NextResponse.json({
      ok: true,
      kind: query.kind,
      data: page.data,
      total: page.total,
      count: page.count,
      page: query.page,
      pageSize: query.pageSize,
      source: { endpoint: config.source },
      ...extra,
    });
  } catch (e) {
    return NextResponse.json(
      {
        ok: false,
        error: `Không tải được danh mục ${config.label}`,
        kind: 'UPSTREAM',
        detail: friendlyErrorMessage(e, 'Lỗi máy chủ'),
      },
      { status: 502 },
    );
  }
}
