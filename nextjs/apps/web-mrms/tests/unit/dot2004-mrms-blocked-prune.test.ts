import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { findParityEndpoint } from '@/lib/mrms-parity-allowlist';

/**
 * dot-2004 — khóa bằng chứng prune catalog blocked cũ MRMS: mỗi mục đã gỡ
 * phải có endpoint/trang thật tương ứng trong code tại base a718059fa,
 * và HARD-BAN export vẫn vắng mặt trong allowlist (không mở hard-ban).
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-2004 MRMS blocked catalog prune — đối chiếu thật', () => {
  it('mục NO-API đã gỡ đều có endpoint parity thật trong allowlist', () => {
    for (const path of [
      '/api/MainRecord/GetGridList', // mrms-mainrecord
      '/api/MainRecord/guidang',
      '/api/Record/PatList', // mrms-receive
      '/api/Record/GetMedRecordTree',
      '/api/MrDept/GetPagintionList', // mrms-dict
      '/api/MrFee/GetPagintionList',
      '/api/MrFeeItem/GetPagintionItem',
      '/api/MrFeeRel/GetPagintionList',
      '/api/Common/GetDiagnosisList', // mrms-common
      '/api/Common/GetOperationList',
      '/api/Common/GetAnesList',
      '/api/Common/GetDepartment',
      '/api/Common/GetXtbrxz',
      '/api/PatientHistory/GetPagintionHospitalList', // mrms-history
      '/api/ReportStats/Query', // thống kê thay mẫu in report-server
    ]) {
      expect(findParityEndpoint(path), path).toBeDefined();
    }
  });

  it('mục JWT đã gỡ có BFF/trang thật; connection-status không còn tra catalog blocked', () => {
    expect(read('src/app/api/menu/route.ts')).toContain('getMenuListbyAppId');
    expect(read('src/app/api/danh-muc/khoa/route.ts').length).toBeGreaterThan(0);
    expect(read('src/app/api/nguoi-dung/route.ts').length).toBeGreaterThan(0);
    const status = read('src/app/api/connection-status/route.ts');
    expect(status).not.toContain('BLOCKED_INTEGRATIONS');
    expect(status).toContain("unlock: ''");
    expect(status).toContain('kiểm tra hệ thống xác thực');
  });

  it('HARD-BAN export giữ nguyên: vắng mặt trong allowlist, route export vẫn 451', () => {
    expect(findParityEndpoint('/api/MainRecord/MedicalRecordExportQuery')).toBeUndefined();
    const route = read('src/app/api/records/export/route.ts');
    expect(route).toContain("findBlocked('mrms-export')");
    expect(route).toContain('451');
  });
});
