import { NextRequest, NextResponse } from 'next/server';
import {
  catalogError,
  catalogUnauthorized,
  fetchCatalog,
  getCatalogOperator,
} from '@/lib/catalog';
import { PatiAreaSchema, WardDeptRelationSchema } from '@/lib/ward-bed';
import { stripCisSensitive } from '@/lib/cis-sensitive';

/**
 * GET /api/quan-ly-giuong — khu bệnh + quan hệ khoa–khu THẬT (dot-117 #130).
 * BaseAPI `GetsysPatiAreaList` (probe 3 khu) + `GetsysWardDeptRelation`
 * (probe 4 dòng) bằng app-token His.NextJS → HIS.BaseAPI qua `fetchCatalog`.
 * Chưa login → 401; lỗi upstream → 502. CHỈ ĐỌC: không trả tổng số giường /
 * giường trống vì API không có các số đó.
 */
export async function GET(req: NextRequest) {
  const operator = getCatalogOperator(req);
  if (!operator) return catalogUnauthorized();
  try {
    const [areas, relations] = await Promise.all([
      fetchCatalog(
        operator,
        { path: 'api/organize/GetsysPatiAreaList', name: 'GetsysPatiAreaList', withOrganizeId: true },
        PatiAreaSchema,
      ),
      fetchCatalog(
        operator,
        {
          path: 'api/organize/GetsysWardDeptRelation',
          name: 'GetsysWardDeptRelation',
          withOrganizeId: true,
        },
        WardDeptRelationSchema,
      ),
    ]);
    return NextResponse.json({
      ok: true,
      // dot-1376: organizeId khu bệnh không consumer hiển thị — strip.
      data: stripCisSensitive({ areas, relations }),
      total: { areas: areas.length, relations: relations.length },
      found: areas.length > 0 || relations.length > 0,
      source: { endpoint: 'GetsysPatiAreaList+GetsysWardDeptRelation' },
    });
  } catch (e) {
    return catalogError(e, 'khu bệnh / quan hệ khoa–khu');
  }
}
