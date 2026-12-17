/**
 * Probe trạng thái kết nối thật — gọi endpoint AllowAnonymous + thử endpoint
 * JWT-gated để ghi lại mã 401 thật (giống BFF `/api/connection-status` của Web).
 * Không bịa trạng thái: mục nào chưa gọi được thì ghi lỗi thật trả về.
 */
import { ApiError } from '@his-next/api-client';
import { friendlyErrorMessage } from '@his-next/i18n';
import {
  getDrugFormulationUsageList,
  getMediUsageList,
  probeDepartList,
  probeMenuList,
  probeOrgList,
  probeSysUserPage,
} from './base-api';

export type ProbeStatus = 'ok' | 'blocked' | 'error';

export interface ProbeResult {
  id: string;
  name: string;
  endpoint: string;
  status: ProbeStatus;
  /** Số dòng trả về (nếu ok) hoặc thông điệp lỗi thật (nếu blocked/error). */
  detail: string;
}

async function runProbe(
  id: string,
  name: string,
  endpoint: string,
  fn: () => Promise<unknown>,
): Promise<ProbeResult> {
  try {
    const data = await fn();
    const count = Array.isArray(data) ? data.length : 1;
    return { id, name, endpoint, status: 'ok', detail: `Trả về ${count} dòng` };
  } catch (e) {
    if (e instanceof ApiError) {
      const isAuthBlock =
        e.status === 401 || e.code === 401 || e.code === 'HTTP_401' || e.code === 40000;
      return {
        id,
        name,
        endpoint,
        status: isAuthBlock ? 'blocked' : 'error',
        detail: friendlyErrorMessage(e, 'Lỗi không xác định'),
      };
    }
    return {
      id,
      name,
      endpoint,
      status: 'error',
      detail: friendlyErrorMessage(e, 'Lỗi không xác định'),
    };
  }
}

/** Probe toàn bộ endpoint dùng trong app (2 AllowAnonymous + 4 JWT-gated). */
export async function probeConnection(): Promise<ProbeResult[]> {
  return Promise.all([
    runProbe(
      'medi-usage',
      'Cách dùng thuốc',
      'POST api/system/GetMediUsageList',
      () => getMediUsageList(),
    ),
    runProbe(
      'drug-formulation',
      'Dạng bào chế ↔ cách dùng',
      'POST api/system/GetDrugFormulationUsageList',
      () => getDrugFormulationUsageList(),
    ),
    runProbe('menu', 'Menu theo vai trò', 'POST api/system/GetMenuList', () => probeMenuList()),
    runProbe('orgs', 'Tổ chức', 'POST api/organize/OrgList', () => probeOrgList()),
    runProbe(
      'departments',
      'Khoa / Phòng',
      'POST api/organize/GetsysDepartList',
      () => probeDepartList(),
    ),
    runProbe(
      'users',
      'Người dùng',
      'POST api/sysuser/GetSysUserPage',
      () => probeSysUserPage(),
    ),
  ]);
}
