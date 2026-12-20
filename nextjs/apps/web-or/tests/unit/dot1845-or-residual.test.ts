import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { filterDrugUsage } from '@/lib/drug-usage-dict';
import { validateSsoToken } from '@/lib/sso-adopt';
import type { DrugUsage } from '@his-next/shared-types';

/**
 * dot-1845 OR residual (stacked dot-1837 6e46fa6bf, base V2.2
 * 544f734ca; dot-1837 chưa có verify-report khi mở vòng, không
 * fix-forward bắt buộc được ghi nhận).
 * FE/BFF tĩnh, không backend:
 * - Card "Thuốc đông y" dashboard đếm d.yplx === '2' trần — bản sao
 *   sót trim dot-1768/1797 (yplx ' 2 ' hiện nhãn đông y + lọc qua
 *   filterDrugUsage được nhưng card đếm thiếu) -> đếm qua chính
 *   filterDrugUsage(drugs, '', '2') trên toàn bộ drugs như cũ.
 * - validateSsoToken: token cookie đệm khoảng trắng tra key
 *   OHIS:' <guid> ' trượt phiên sống, token toàn khoảng trắng vẫn
 *   gọi Redis; UserId/UserCode toàn khoảng trắng truthy qua guard
 *   thiếu danh tính -> mint session BFF danh tính trắng. Trim token
 *   trước khi tra/refresh TTL, cả hai định danh trắng = thiếu.
 * Không chạm users.ts/or-api.ts/baseapi.ts (union merge-tree +
 * svcOrganizeId fallback chờ quyết), Shell/HO71/allowlist/backend,
 * Lưu mẫu phí/BedCode write, không probe
 * GetNewFieldUniqueValueDB; payload ghi/key/endpoint nguyên
 * (operator giữ nguyên văn, chỉ guard), hủy-only nguyên.
 */

const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

const operatorJson = (partial: Record<string, unknown> = {}) =>
  JSON.stringify({ UserId: 'user-1', UserCode: '000000', ...partial });

describe('dot-1845 OR residual', () => {
  it('card đông y đếm yplx đệm khoảng trắng như lọc/nhãn', () => {
    const drugs: DrugUsage[] = [
      { yfId: 'id-1', yfCode: '1', yfmc: 'Tây', py: null, yplx: '1' },
      { yfId: 'id-2', yfCode: '2', yfmc: 'Đông', py: null, yplx: '2' },
      { yfId: 'id-3', yfCode: '3', yfmc: 'Đông đệm', py: null, yplx: ' 2 ' },
      { yfId: 'id-4', yfCode: '4', yfmc: 'Chưa rõ', py: null, yplx: null },
    ];
    expect(filterDrugUsage(drugs, '', '2').map((d) => d.yfCode)).toEqual(['2', '3']);

    const page = read('src/app/page.tsx');
    expect(page).toContain("filterDrugUsage(drugs, '', '2').length");
    // dot-1859 (đóng FAIL verify dot-1845): needle thu hẹp thành biểu
    // thức cũ đầy đủ — needle ngắn khớp chính comment giải thích ở
    // page.tsx nên assertion tự hủy; comment giữ nguyên.
    expect(page).not.toContain("drugs.filter((d) => d.yplx === '2')");
  });

  it('sso-adopt trim token, token trắng không gọi Redis, danh tính trắng bị từ chối', async () => {
    const getBlank = vi.fn();
    expect(await validateSsoToken('   ', { get: getBlank, expire: vi.fn() })).toBeNull();
    expect(getBlank).not.toHaveBeenCalled();

    const get = vi.fn().mockResolvedValue(operatorJson());
    const expire = vi.fn().mockResolvedValue(1);
    const op = await validateSsoToken('  tok-1  ', { get, expire });
    expect(op?.userCode).toBe('000000');
    expect(get).toHaveBeenCalledWith('OHIS:tok-1');
    expect(expire).toHaveBeenCalledWith('OHIS:tok-1', 1800);

    const expireBlank = vi.fn();
    expect(
      await validateSsoToken('tok', {
        get: vi.fn().mockResolvedValue(operatorJson({ UserId: '  ', UserCode: ' ' })),
        expire: expireBlank,
      }),
    ).toBeNull();
    expect(expireBlank).not.toHaveBeenCalled();

    // Một định danh thật (dù đệm) vẫn adopt như cũ, operator nguyên văn.
    const opPadded = await validateSsoToken('tok', {
      get: vi.fn().mockResolvedValue(operatorJson({ UserId: ' ', UserCode: ' 000000 ' })),
      expire: vi.fn().mockResolvedValue(1),
    });
    expect(opPadded?.userCode).toBe(' 000000 ');
  });
});
