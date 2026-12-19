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

function sessionOrganizeId(operator: OperatorModel): string {
  return operator.topOrganizeId ?? operator.organizeId ?? DEMO_ORGANIZE_ID;
}

/** Sys_Items Code→Name: node {id=Id, text=Name, value=Code}. */
export async function fetchItemsTypeNameMap(operator: OperatorModel): Promise<CodeNameMap> {
  try {
    const data = await callBase(
      'ItemsType_GetTreeJson',
      {},
      { identity: identityFromOperator(operator), organizeId: sessionOrganizeId(operator) },
      'any',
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
