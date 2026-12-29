import type { OperatorModel } from '@his-next/shared-types';
import { callBase, identityFromOperator } from './base-api';
import { DEMO_ORGANIZE_ID } from './base-bff';
import { buildCodeNameMap, type CodeNameMap } from './code-lookups';

/**
 * dot-1433 — tải map Code→Name phía BFF cho lookup hiển thị (xem bằng
 * chứng gốc ở code-lookups.ts). Cả hai action đã nằm trong allowlist
 * BASE_READ_ACTIONS (ItemsType_GetTreeJson, Department_GetTreeSelectJson)
 * và được CRUD cùng trang dùng; ở đây gọi server-side với identity/org
 * từ session đã kiểm chứng, client không khai được org.
 *
 * Fail-soft tuyệt đối: lỗi upstream/shape lạ → map rỗng, trang giữ mã
 * thô như trước, không vỡ trang vì lookup phụ.
 */

// dot-3353: trắng coi như thiếu + trim — '' từng che organizeId thật
// và gửi OrganizeId trắng lên lookup (map rỗng lặng, giữ mã thô giả
// như không có tên). Export để test khóa trực tiếp.
export function sessionOrganizeId(operator: OperatorModel): string {
  return operator.topOrganizeId?.trim() || operator.organizeId?.trim() || DEMO_ORGANIZE_ID;
}

/** Sys_Items Code→Name: node {id=Id, text=Name, value=Code}. */
export async function fetchItemsTypeNameMap(operator: OperatorModel): Promise<CodeNameMap> {
  try {
    const data = await callBase(
      'ItemsType_GetTreeJson',
      {},
      { identity: identityFromOperator(operator), organizeId: sessionOrganizeId(operator) },
      // dot-3366: đúng kind 'rows' của allowlist (trước gọi 'any'
      // passthrough, dòng rác lọt vào map lặng lẽ).
      'rows',
    );
    return buildCodeNameMap(data, ['value', 'Code', 'code'], ['text', 'Name', 'name']);
  } catch {
    return new Map();
  }
}

/**
 * Khoa Code→Name theo org của hạng mục thu phí (form gốc truyền
 * organizeId của hạng mục; thiếu thì org session). Node
 * {id=Code, text=Name, value=Code} (treeidFieldName mặc định "Code").
 */
export async function fetchDepartmentNameMap(
  operator: OperatorModel,
  organizeId?: string | null,
): Promise<CodeNameMap> {
  try {
    const org = organizeId?.trim() ? organizeId.trim() : sessionOrganizeId(operator);
    const data = await callBase(
      'Department_GetTreeSelectJson',
      {},
      { identity: identityFromOperator(operator), organizeId: org },
      'rows',
    );
    return buildCodeNameMap(data, ['id', 'value', 'Code', 'code'], ['text', 'Name', 'name']);
  } catch {
    return new Map();
  }
}

/**
 * dot-1506 — 4 lookup chi tiết thuốc/thu phí, action đều đã trong
 * BASE_READ_ACTIONS; bằng chứng gốc ở code-lookups.ts. keyword rỗng
 * = toàn bộ mục zt='1' như selector gốc khi chưa gõ.
 */

/** Dạng bào chế jxCode→jxmc (entity xt_ypjx, không lấy jxId làm khóa). */
export async function fetchFormulationNameMap(operator: OperatorModel): Promise<CodeNameMap> {
  try {
    const data = await callBase(
      'SysMedicineFormulation_GetListSelectJson',
      {},
      { identity: identityFromOperator(operator), organizeId: sessionOrganizeId(operator) },
      'rows',
    );
    return buildCodeNameMap(data, ['jxCode'], ['jxmc']);
  } catch {
    return new Map();
  }
}

/** Phân loại thuốc ypflCode→ypflmc (entity xt_ypfl). */
export async function fetchMedicineClassificationNameMap(
  operator: OperatorModel,
): Promise<CodeNameMap> {
  try {
    const data = await callBase(
      'SysMedicineClassification_GetListSelectJson',
      {},
      { identity: identityFromOperator(operator), organizeId: sessionOrganizeId(operator) },
      'rows',
    );
    return buildCodeNameMap(data, ['ypflCode'], ['ypflmc']);
  } catch {
    return new Map();
  }
}

/** Cách dùng yfCode→yfmc (xt_ypyf qua GetUsageFloat, allowlist 'rows'). */
export async function fetchMedicineUsageNameMap(operator: OperatorModel): Promise<CodeNameMap> {
  try {
    const data = await callBase(
      'SysMedicine_GetUsageFloat',
      {},
      { identity: identityFromOperator(operator), organizeId: sessionOrganizeId(operator) },
      // dot-3366: đúng kind 'rows' của allowlist như trên.
      'rows',
    );
    return buildCodeNameMap(data, ['yfCode'], ['yfmc']);
  } catch {
    return new Map();
  }
}

/**
 * Nhóm thu phí dlCode→dlmc theo org của bản ghi (dlCode thuốc /
 * sfdlCode hạng mục; form gốc bindSelect organizeId của bản ghi,
 * thiếu thì org session). Không truyền treeidFieldName → mặc định
 * "Code": node {id=dlCode, text=dlmc, value=dlCode}.
 */
export async function fetchChargeCategoryNameMap(
  operator: OperatorModel,
  organizeId?: string | null,
): Promise<CodeNameMap> {
  try {
    const org = organizeId?.trim() ? organizeId.trim() : sessionOrganizeId(operator);
    const data = await callBase(
      'ChargeCategory_GetTreeSelectJson',
      {},
      { identity: identityFromOperator(operator), organizeId: org },
      'rows',
    );
    return buildCodeNameMap(data, ['id', 'value'], ['text']);
  } catch {
    return new Map();
  }
}

/**
 * dot-1543 — mục từ điển Code→Name qua ItemsData_GetSelectJson
 * (allowlist 'rows' sẵn): node {id=Code, text=Name}, lọc zt='1' +
 * OrganizeId='*' hoặc org truyền vào (org bản ghi khi có, thiếu
 * thì org session). Dùng cho sqlx code='ExamTypeID' ở chi tiết
 * hạng mục thu phí; fail-soft map rỗng giữ mã thô.
 */
export async function fetchItemsDataNameMap(
  operator: OperatorModel,
  code: string,
  organizeId?: string | null,
): Promise<CodeNameMap> {
  try {
    const org = organizeId?.trim() ? organizeId.trim() : sessionOrganizeId(operator);
    const data = await callBase(
      'ItemsData_GetSelectJson',
      { code },
      { identity: identityFromOperator(operator), organizeId: org },
      'rows',
    );
    return buildCodeNameMap(data, ['id'], ['text']);
  } catch {
    return new Map();
  }
}
