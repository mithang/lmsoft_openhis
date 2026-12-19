import { NextRequest, NextResponse } from 'next/server';
import type { z } from 'zod';
import {
  catalogError,
  catalogOk,
  catalogUnauthorized,
  fetchCatalog,
  filterByOrg,
  getCatalogOperator,
  resolveOrganizeId,
} from '@/lib/catalog';
import { NationSchema, NationalitySchema, PatiAreaSchema, StaffDutySchema } from '@/lib/base-catalog';

/**
 * GET /api/danh-muc/<slug> — danh mục nền CIS chỉ-đọc (dot-128 #141).
 * Slug mới: chuc-vu / dan-toc / quoc-tich / khu-benh qua BaseAPI bằng
 * app-token His.NextJS → HIS.BaseAPI (helper `fetchCatalog` dot-112).
 * Slug `khoa` có route tĩnh riêng (dot-112) thắng route động này.
 * Probe-gate 2026-12-14: chức vụ 10, dân tộc 71, quốc tịch 262, khu 3.
 * Chức vụ + khu lọc theo tổ chức phiên; dân tộc/quốc tịch là danh mục
 * dùng chung (không organizeId) nên không lọc. Slug lạ → 404 (sau auth).
 */

interface SlugConfig {
  path: string;
  name: string;
  label: string;
  schema: z.ZodType<Record<string, unknown>>;
  orgFilter: boolean;
}

const SLUGS: Record<string, SlugConfig> = {
  'chuc-vu': {
    path: 'api/organize/GetsysStaffDutyList',
    name: 'GetsysStaffDutyList',
    label: 'danh sách chức vụ nhân viên',
    schema: StaffDutySchema as z.ZodType<Record<string, unknown>>,
    orgFilter: true,
  },
  'dan-toc': {
    path: 'api/system/GetsysNationList',
    name: 'GetsysNationList',
    label: 'danh mục dân tộc',
    schema: NationSchema as z.ZodType<Record<string, unknown>>,
    orgFilter: false,
  },
  'quoc-tich': {
    path: 'api/system/GetsysNationalityList',
    name: 'GetsysNationalityList',
    label: 'danh mục quốc tịch',
    schema: NationalitySchema as z.ZodType<Record<string, unknown>>,
    orgFilter: false,
  },
  'khu-benh': {
    path: 'api/organize/GetsysPatiAreaList',
    name: 'GetsysPatiAreaList',
    label: 'danh sách khu bệnh',
    schema: PatiAreaSchema as z.ZodType<Record<string, unknown>>,
    orgFilter: true,
  },
};

export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const operator = getCatalogOperator(req);
  if (!operator) return catalogUnauthorized();
  // dot-1597: slug đệm trim trước tra bảng (trước 404 oan).
  const slug = (await params).slug.trim();
  // dot-1652: slug 'constructor'/'toString' lấy giá trị kế thừa
  // prototype thành config giả rồi 502 thay vì 404 danh mục lạ.
  const config = Object.hasOwn(SLUGS, slug) ? SLUGS[slug] : undefined;
  if (!config) {
    return NextResponse.json(
      { ok: false, error: 'Danh mục không tồn tại', kind: 'NOT_FOUND' },
      { status: 404 },
    );
  }
  try {
    const rows = await fetchCatalog(
      operator,
      { path: config.path, name: config.name, withOrganizeId: true },
      config.schema,
    );
    const data = config.orgFilter ? filterByOrg(rows, resolveOrganizeId(operator)) : rows;
    return catalogOk(data, config.name, { orgFiltered: config.orgFilter });
  } catch (e) {
    return catalogError(e, config.label);
  }
}
