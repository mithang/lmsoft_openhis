import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { ApiError } from '@his-next/api-client';
import type { OperatorModel } from '@his-next/shared-types';
import {
  getChargeItemPage,
  mzzybzLabel,
  type CatalogPage,
  type ChargeItem,
} from './manage-api';
import { getSession, SESSION_COOKIE } from './session';

/**
 * Danh mục hạng mục phí chỉ-đọc cho OR /mau-phi — dot-133 (#146).
 * Nguồn: WebAPI.Manage 8016 `POST /api/BaseData/GetChargeItemPage`
 * app-token His.NextJS→API.Manage (mẫu HOSP dot-81/116; probe-gate
 * dot-133: code 10000, total 23949, keyword "门诊" → 72).
 *
 * GIỚI HẠN TRUNG THỰC: đây là danh mục hạng mục phí CHUNG toàn hệ
 * (trùng chức năng danh mục thu phí HOSP), KHÔNG phải mẫu phí mổ nội bộ
 * OR (SysChargeTemplate / ChargeTemplate_GetGridJson, DB OR nội bộ —
 * vẫn BLOCKED-NO-API, xem ghi chú giới hạn trên trang). Chỉ đọc; thêm/sửa
 * hạng mục phí chờ quyết ghi #1. Tên hạng mục nguyên văn upstream
 * (demo còn tiếng Trung chưa dịch), không tự dịch.
 */

export interface ChargeItemRow {
  /** sfxmId — id hạng mục. */
  id: number | null;
  /** sfxmCode — mã hạng mục. */
  code: string | null;
  /** sfxmmc — tên hạng mục (nguyên văn). */
  name: string | null;
  /** sfdlCode — mã nhóm thu phí. */
  categoryCode: string | null;
  /** dllx — tên loại thu phí (nếu upstream trả). */
  categoryName: string | null;
  /** dw — đơn vị tính (nguyên văn). */
  unit: string | null;
  /** dj — đơn giá. */
  price: number | null;
  /** zfbl — tỉ lệ tự trả. */
  selfPayRatio: number | null;
  /** zfxz — tính chất tự trả (mã gốc; nhãn hiển thị qua selfPayKindLabel dot-1497). */
  selfPayKind: string | null;
  /** mzzybz đã đổi nhãn ngoại/nội trú. */
  scopeLabel: string;
}

function clean(v: string | null | undefined): string | null {
  const s = typeof v === 'string' ? v.trim() : '';
  return s ? s : null;
}

/** dot-1768: NaN/Infinity là typeof number nhưng không phải giá/id thật. */
function finiteNum(v: number | null | undefined): number | null {
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}

/** Chuẩn hóa 1 dòng SysChargeItemVO → ChargeItemRow (field lạ bị loại, rỗng → null). */
export function normalizeChargeItem(raw: ChargeItem): ChargeItemRow {
  return {
    id: finiteNum(raw.sfxmId),
    code: clean(raw.sfxmCode),
    name: clean(raw.sfxmmc),
    categoryCode: clean(raw.sfdlCode),
    categoryName: clean(raw.dllx),
    unit: clean(raw.dw),
    price: finiteNum(raw.dj),
    selfPayRatio: finiteNum(raw.zfbl),
    selfPayKind: clean(raw.zfxz),
    scopeLabel: mzzybzLabel(clean(raw.mzzybz)),
  };
}

/** OrganizeId gửi upstream: org của user trong session (trim, top trước).
 * dot-1750: thiếu org -> '' fail-closed như dictionary dot-1418/1556,
 * KHÔNG fallback org demo (đọc hạng mục phí cơ sở khác). */
export function resolveChargeOrganizeId(operator: OperatorModel): string {
  if (operator.topOrganizeId?.trim()) return operator.topOrganizeId.trim();
  return operator.organizeId?.trim() ?? '';
}

export interface ChargeItemPageResult {
  rows: ChargeItemRow[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

/** Lấy 1 trang hạng mục phí + normalize. KHÔNG trả token ra ngoài, KHÔNG log token. */
export async function fetchChargeItemPage(
  operator: OperatorModel,
  opts: { keyword: string; page: number; pageSize: number },
): Promise<ChargeItemPageResult> {
  const organizeId = resolveChargeOrganizeId(operator);
  if (!organizeId) throw new Error('Phiên đăng nhập thiếu mã tổ chức');
  const page: CatalogPage<ChargeItem> = await getChargeItemPage(organizeId, opts);
  return {
    rows: page.rows.map(normalizeChargeItem),
    total: page.total,
    page: page.page,
    pageSize: page.pageSize,
    totalPages: page.totalPages,
  };
}

/* ---- Response chuẩn {ok,data,total,source} như lib/staff.ts ---- */

export function getChargeOperator(req: NextRequest): OperatorModel | null {
  return getSession(req.cookies.get(SESSION_COOKIE)?.value);
}

export function chargeUnauthorized(): NextResponse {
  return NextResponse.json(
    { ok: false, error: 'Phiên đăng nhập không hợp lệ', kind: 'AUTH' },
    { status: 401 },
  );
}

export function chargeOk(result: ChargeItemPageResult): NextResponse {
  return NextResponse.json({
    ok: true,
    data: result.rows,
    total: result.total,
    page: result.page,
    pageSize: result.pageSize,
    totalPages: result.totalPages,
    found: result.rows.length > 0,
    source: { endpoint: 'api/BaseData/GetChargeItemPage' },
  });
}

export function chargeError(e: unknown): NextResponse {
  if (e instanceof ApiError && (e.status === 401 || e.code === 40000 || e.code === 40001)) {
    return NextResponse.json(
      { ok: false, error: 'Phiên đăng nhập không hợp lệ, vui lòng đăng nhập lại', kind: 'AUTH' },
      { status: 401 },
    );
  }
  const detail = friendlyErrorMessage(e, 'Lỗi máy chủ');
  return NextResponse.json(
    { ok: false, error: 'Không tải được danh mục hạng mục phí', kind: 'UPSTREAM', detail },
    { status: 502 },
  );
}
