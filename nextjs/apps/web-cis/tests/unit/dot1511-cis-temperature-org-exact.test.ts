import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { resolveTemperatureSheetOrgName } from '@/lib/temperature-sheet';

/**
 * dot-1511: điều kiện verify dot-1499 §4 — OrgList không bảo đảm thứ
 * tự; resolver cũ find(organizeId || topOrganizeId) gặp tổ chức con
 * (topOrganizeId = mã gốc) đứng trước tổ chức gốc thì in tên tổ chức
 * con lên đầu phiếu. Nay: exact organizeId thắng trước; không exact
 * mà nhiều tổ chức cùng khớp topOrganizeId -> blocked 'org-ambiguous'
 * (lý do thứ 5); đúng một khớp top -> dùng như cũ; trim/không fallback
 * org đầu/4 lý do cũ giữ nguyên (khóa ở dot1499 test).
 */
const read = (rel: string) => readFileSync(join(process.cwd(), 'src', rel), 'utf8');

describe('dot-1511 resolver temperature-sheet ưu tiên exact organizeId', () => {
  it('con đứng trước gốc trong OrgList -> vẫn in tên gốc (logic cũ in tên con)', () => {
    const orgs = [
      { organizeId: 'ORG-B', topOrganizeId: 'ORG-A', name: 'Cơ sở con B' },
      { organizeId: 'ORG-C', topOrganizeId: 'ORG-A', name: 'Cơ sở con C' },
      { organizeId: 'ORG-A', topOrganizeId: 'ORG-A', name: '  Cơ sở gốc A  ' },
    ];
    expect(resolveTemperatureSheetOrgName(orgs, { topOrganizeId: 'org-a' })).toEqual({
      status: 'ok',
      name: 'Cơ sở gốc A',
    });
    // Đảo thứ tự gốc trước con: kết quả không đổi.
    expect(
      resolveTemperatureSheetOrgName([...orgs].reverse(), { topOrganizeId: 'ORG-A' }),
    ).toEqual({ status: 'ok', name: 'Cơ sở gốc A' });
  });

  it('nhiều con cùng topOrganizeId, không exact -> blocked org-ambiguous, không chọn theo thứ tự', () => {
    const orgs = [
      { organizeId: 'ORG-B', topOrganizeId: 'ORG-A', name: 'Cơ sở con B' },
      { organizeId: 'ORG-C', topOrganizeId: 'ORG-A', name: 'Cơ sở con C' },
    ];
    expect(resolveTemperatureSheetOrgName(orgs, { topOrganizeId: 'ORG-A' })).toEqual({
      status: 'blocked',
      reason: 'org-ambiguous',
    });
    expect(
      resolveTemperatureSheetOrgName([...orgs].reverse(), { topOrganizeId: 'ORG-A' }),
    ).toEqual({ status: 'blocked', reason: 'org-ambiguous' });
  });

  it('exact duy nhất nguyên như cũ; một khớp top duy nhất (không exact) vẫn dùng', () => {
    expect(
      resolveTemperatureSheetOrgName(
        [{ organizeId: 'ORG-A', topOrganizeId: 'ORG-A', name: 'Cơ sở A' }],
        { topOrganizeId: 'ORG-A' },
      ),
    ).toEqual({ status: 'ok', name: 'Cơ sở A' });
    expect(
      resolveTemperatureSheetOrgName(
        [
          { organizeId: 'ORG-B', topOrganizeId: 'ORG-A', name: 'Cơ sở con B' },
          { organizeId: 'ORG-Z', topOrganizeId: 'ORG-Z', name: 'Cơ sở Z' },
        ],
        { topOrganizeId: 'ORG-A' },
      ),
    ).toEqual({ status: 'ok', name: 'Cơ sở con B' });
  });

  it('exact tên trống vẫn org-name-empty, không lùi sang con khớp top', () => {
    expect(
      resolveTemperatureSheetOrgName(
        [
          { organizeId: 'ORG-B', topOrganizeId: 'ORG-A', name: 'Cơ sở con B' },
          { organizeId: 'ORG-A', topOrganizeId: 'ORG-A', name: '   ' },
        ],
        { topOrganizeId: 'ORG-A' },
      ),
    ).toEqual({ status: 'blocked', reason: 'org-name-empty' });
  });

  it('trang sinh-hieu hiện lý do mơ hồ tường minh, không chọn theo thứ tự', () => {
    const page = read('app/sinh-hieu/page.tsx');
    expect(page).toContain("sheetOrg.reason === 'org-ambiguous'");
    expect(page).toContain('không chọn tên theo thứ tự danh sách');
  });
});
