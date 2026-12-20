import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { stripServerConfigArgs } from '@/lib/cis-sensitive';
import { CIS_WORKSPACES } from '@/lib/cis-workspaces';
import { resolveTemperatureSheetOrgName } from '@/lib/temperature-sheet';

/**
 * dot-1499: residual dot-1465 — header phiếu nhiệt độ gốc
 * (TemperatureChartIndex/FullScreenTemperatureChartIndex ->
 * _TemperatureChartForCQ dòng tên cơ sở trên "Phiếu theo dõi 3 chỉ
 * số") chưa chuyển đổi. FE lấy tên từ OrgList DB khớp tổ chức phiên,
 * không đọc/bịa cấu hình tên cơ sở backend, không fallback tổ chức
 * đầu danh sách; thiếu nguồn thật = blocked tường minh.
 * Payload workspace sinh-hieu và BFF strip giữ nguyên.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), 'src', rel), 'utf8');
const ORGS = [
  { organizeId: 'ORG-A', topOrganizeId: 'ORG-A', name: 'Cơ sở A' },
  { organizeId: 'ORG-B', topOrganizeId: 'ORG-A', name: '  Cơ sở B  ' },
];

describe('dot-1499 resolve tên cơ sở đầu phiếu nhiệt độ từ OrgList/phiên', () => {
  it('khớp topOrganizeId phiên (không phân biệt hoa thường), trim tên', () => {
    expect(resolveTemperatureSheetOrgName(ORGS, { topOrganizeId: 'org-b' })).toEqual({
      status: 'ok',
      name: 'Cơ sở B',
    });
  });

  it('thiếu topOrganizeId phiên thì khớp organizeId; khớp cả topOrganizeId của org', () => {
    expect(resolveTemperatureSheetOrgName(ORGS, { organizeId: 'ORG-A' })).toEqual({
      status: 'ok',
      name: 'Cơ sở A',
    });
    expect(
      resolveTemperatureSheetOrgName(
        [{ organizeId: 'X', topOrganizeId: 'ROOT', name: 'Cơ sở gốc' }],
        { topOrganizeId: 'root' },
      ),
    ).toEqual({ status: 'ok', name: 'Cơ sở gốc' });
  });

  it('KHÔNG fallback org đầu danh sách khi phiên không khớp tổ chức nào', () => {
    expect(resolveTemperatureSheetOrgName(ORGS, { topOrganizeId: 'ORG-Z' })).toEqual({
      status: 'blocked',
      reason: 'org-not-found',
    });
  });

  it('thiếu nguồn thật -> blocked tường minh từng lý do, không bịa tên', () => {
    expect(resolveTemperatureSheetOrgName(null, { topOrganizeId: 'ORG-A' })).toEqual({
      status: 'blocked',
      reason: 'orglist-unavailable',
    });
    expect(resolveTemperatureSheetOrgName(ORGS, {})).toEqual({
      status: 'blocked',
      reason: 'no-session-org',
    });
    expect(resolveTemperatureSheetOrgName(ORGS, null)).toEqual({
      status: 'blocked',
      reason: 'no-session-org',
    });
    expect(
      resolveTemperatureSheetOrgName([{ organizeId: 'ORG-A', name: '   ' }], {
        topOrganizeId: 'ORG-A',
      }),
    ).toEqual({ status: 'blocked', reason: 'org-name-empty' });
    expect(resolveTemperatureSheetOrgName([], { topOrganizeId: 'ORG-A' })).toEqual({
      status: 'blocked',
      reason: 'org-not-found',
    });
  });
});

describe('dot-1499 trang sinh-hieu + khóa không nới dot-1465', () => {
  it('trang lấy OrgList theo phiên, hiện header phiếu hoặc BlockedPanel', () => {
    const page = read('app/sinh-hieu/page.tsx');
    expect(page).toContain('getOrgList(operator)');
    expect(page).toContain('resolveTemperatureSheetOrgName(orgs, operator)');
    expect(page).toContain('temperature-sheet-header');
    expect(page).toContain('Phiếu theo dõi 3 chỉ số');
    expect(page).toContain('BlockedPanel');
    expect(page).toContain('<CisWorkspace slug="sinh-hieu" />');
    expect(page).toContain('<CisWriteForm slug="sinh-hieu" />');
  });

  it('src mới không chứa khóa cấu hình tên cơ sở backend', () => {
    for (const f of ['app/sinh-hieu/page.tsx', 'lib/temperature-sheet.ts']) {
      expect(read(f)).not.toMatch(/HospitalName|OrganizeCodeSd|AppConfig/);
    }
  });

  it('BFF strip param cấu hình giữ nguyên (dot-1465)', () => {
    expect(
      stripServerConfigArgs({ zyh: '01000', HospitalName: 'TIEM', hospitalcode: 'TIEM' }),
    ).toEqual({ zyh: '01000' });
  });

  it('payload workspace sinh-hieu nguyên vẹn', () => {
    const w = CIS_WORKSPACES['sinh-hieu'];
    expect(w.service).toBe('IInpatientVitalSignsRepo');
    expect(w.method).toBe('GetPaginationList');
    expect(w.fields.map((f) => f.name)).toEqual(['zyh', 'kssj', 'jssj']);
  });
});
