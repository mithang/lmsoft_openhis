import { describe, expect, it } from 'vitest';
import { PARITY_ENDPOINTS, findParityEndpoint } from '@/lib/mrms-parity-allowlist';
import { parityEnvelope, stripSensitive, normalizeGrid } from '@/lib/mrms-api';

describe('dot-153 MRMS parity allowlist', () => {
  it('có endpoint lõi MainRecord/Record/danh mục/báo cáo', () => {
    for (const p of [
      '/api/MainRecord/GetGridList', '/api/MainRecord/SubmitMR', '/api/Record/PatList',
      '/api/MrDept/GetPagintionList', '/api/MrFee/GetFeeOne', '/api/MrFeeItem/getFeeTree',
      '/api/MrFeeRel/GetFeeSel', '/api/PatientHistory/GetPagintionHospitalList',
      '/api/Common/GetStaffListByDutyCode', '/api/ReportStats/Query', '/api/Mrbasy/GetFormJson',
    ]) expect(findParityEndpoint(p), p).toBeTruthy();
  });
  it('không có MedicalRecordExportQuery (hard-ban) và endpoint lạ bị chặn', () => {
    expect(findParityEndpoint('/api/MainRecord/MedicalRecordExportQuery')).toBeUndefined();
    expect(findParityEndpoint('/api/Auth/GetToken')).toBeUndefined();
    expect(PARITY_ENDPOINTS.length).toBeGreaterThanOrEqual(70);
  });
  it('envelope mang OrganizeId/UserCode từ session, TokenType MR', () => {
    const env = parityEnvelope({ organizeId: 'org1', userCode: '000000' }, 'tok', { keyword: 'a' });
    expect(env.OrganizeId).toBe('org1');
    expect(env.TokenType).toBe('MR');
    expect(env.keyword).toBe('a');
  });
  it('strip field nhạy cảm mọi cấp, normalizeGrid', () => {
    expect(stripSensitive({ SFZH: 'x', xm: 'A', nested: { cardno: '1', bah: 'B' } }))
      .toEqual({ xm: 'A', nested: { bah: 'B' } });
    expect(normalizeGrid({ rows: [{ a: 1 }], total: 5, page: 2, records: 9 }).records).toBe(9);
  });
});

describe('dot-160 Sys_Config MRMS', () => {
  it('allowlist có SysConfigList (đọc) + SysConfigSubmit (ghi), vẫn không có export hard-ban', () => {
    expect(findParityEndpoint('/api/Default/SysConfigList')?.write).toBeFalsy();
    expect(findParityEndpoint('/api/Default/SysConfigSubmit')?.write).toBe(true);
    expect(findParityEndpoint('/api/Default/Query')).toBeUndefined();
    expect(PARITY_ENDPOINTS.some((e) => e.path.includes('MedicalRecordExportQuery'))).toBe(false);
  });
});
