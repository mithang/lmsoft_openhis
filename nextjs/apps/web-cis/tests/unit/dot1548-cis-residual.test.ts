import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  filterDrugUsage,
  filterJoinedFormulations,
  joinFormulationUsage,
  normalizeYplxCode,
  parseYplxFilter,
} from '@/lib/drug-usage-dict';
import { ztLabel } from '@/app/nguoi-dung/UsersClient';
import type { DrugFormulationUsage, DrugUsage } from '@his-next/shared-types';

/**
 * dot-1548 residual (stacked dot-1535):
 * 1) dot-1535 trim yplx ở tầng nhãn (' 2 ' hiện "Thuốc đông y") nhưng
 *    lọc/đếm trang chủ/chủ đạo còn so khớp nguyên văn: cùng dòng bị
 *    loại khỏi lọc đông y + card đếm, ' 2 '/'2' chia phiếu chủ đạo,
 *    yplx chỉ-khoảng-trắng thành giá trị/chủ đạo '   ', yfCode đệm
 *    phía usage không join được tên (mã trong chuỗi đã trim).
 *    Nay normalizeYplxCode/parseYplxFilter dùng chung, khóa join trim
 *    hai phía. Payload/endpoint không đổi.
 * 2) Fix-forward guard dot-1465: comment session-org.ts (dot-1519)
 *    chứa chuỗi key cấu hình bị guard quét src bắt trúng (HEAVY H1
 *    FAIL 1/35) — sửa chữ comment, KHÔNG nới guard.
 * 3) ztLabel vỡ khi zt là số: BFF looseStr giữ number (test dot-114
 *    khóa zt:1) nhưng (zt ?? '').trim() giả định string — vỡ cả
 *    danh sách lẫn chi tiết người dùng. Nay String(zt ?? '').trim().
 */
const readSrc = (rel: string) => readFileSync(join(process.cwd(), 'src', rel), 'utf8');

function usageRow(yfCode: string, yfmc: string, yplx: string): DrugUsage {
  return { yfId: `id-${yfCode.trim()}`, yfCode, yfmc, py: 'PY', px: 1, yplx, zt: '1' };
}

const PADDED: DrugUsage[] = [
  usageRow(' 1 ', 'A', ' 2 '),
  usageRow('2', 'B', '2'),
  usageRow('5', 'C', ' 1 '),
  usageRow('9', 'D', '  '),
  usageRow('7', 'E', '1'),
];

describe('dot-1548 yplx/yfCode đệm — lọc/đếm/join nhất quán nhãn dot-1535', () => {
  it('filterDrugUsage: yplx đệm vẫn vào đúng lọc tây/đông, chỉ-khoảng-trắng không vào lọc nào', () => {
    expect(filterDrugUsage(PADDED, '', '2').map((r) => r.yfCode.trim())).toEqual(['1', '2']);
    expect(filterDrugUsage(PADDED, '', '1').map((r) => r.yfCode.trim())).toEqual(['5', '7']);
    expect(filterDrugUsage(PADDED, '', '')).toHaveLength(PADDED.length);
  });

  it('normalizeYplxCode/parseYplxFilter: đệm nhận, lạ/trống/số-khác = không lọc', () => {
    expect(normalizeYplxCode(' 2 ')).toBe('2');
    expect(normalizeYplxCode('   ')).toBe('');
    expect(normalizeYplxCode(null)).toBe('');
    expect(parseYplxFilter(' 2 ')).toBe('2');
    expect(parseYplxFilter('1')).toBe('1');
    expect(parseYplxFilter('  ')).toBe('');
    expect(parseYplxFilter('9')).toBe('');
    expect(parseYplxFilter(null)).toBe('');
    expect(parseYplxFilter(undefined)).toBe('');
  });

  it('join: yfCode đệm phía usage vẫn join tên; yplxValues trim/dedupe, bỏ chỉ-khoảng-trắng', () => {
    const forms: DrugFormulationUsage[] = [{ jxCode: '33', yfCode: '1,2,5,9', zt: '1' }];
    const [joined] = joinFormulationUsage(forms, PADDED);
    expect(joined.yfNames).toEqual(['A', 'B', 'C', 'D']);
    expect(joined.yplxValues).toEqual(['2', '1']);
    expect(joined.yplxDominant).toBe('2');
    expect(filterJoinedFormulations([joined], '', '2')).toHaveLength(1);
    expect(filterJoinedFormulations([joined], '', '1')).toHaveLength(0);
  });

  it('chủ đạo không chia phiếu 2/2 đệm-sạch (trước đây dominant là mã đệm, lọc đông y trượt)', () => {
    const usages = [usageRow('1', 'A', ' 2 '), usageRow('2', 'B', '2'), usageRow('5', 'C', '1')];
    const [joined] = joinFormulationUsage([{ jxCode: '33', yfCode: '1,2,5', zt: '1' }], usages);
    expect(joined.yplxDominant).toBe('2');
    expect(filterJoinedFormulations([joined], '', '2')).toHaveLength(1);
  });

  it('trang chủ đếm đông y + parse ?yplx= qua helper chung; 2 route BFF cùng parse', () => {
    const page = readSrc('app/page.tsx');
    // dot-1756 fix-forward: dot-1743 đếm qua normalizeNumericCode
    // (yplx '02'/'+2' cũng là đông y), khóa nguồn theo helper mới.
    expect(page).toContain("normalizeNumericCode(d.yplx) === '2'");
    expect(page).not.toContain("d.yplx === '2'");
    expect(page).toContain('const yplxRaw = unambiguousQueryValue(sp.yplx);');
    expect(page).toContain('parseYplxFilter(yplxRaw)');
    expect(readSrc('app/api/drug-usage/route.ts')).toContain("parseYplxFilter(sp.get('yplx'))");
    expect(readSrc('app/api/drug-formulations/route.ts')).toContain("parseYplxFilter(sp.get('yplx'))");
  });
});

describe('dot-1548 ztLabel zt dạng số (looseStr dot-114)', () => {
  it('zt số 1/0/lạ không vỡ, nhãn như mã chuỗi; đệm/trống giữ nguyên dot-1535', () => {
    expect(ztLabel(1)).toBe('Đang dùng');
    expect(ztLabel(0)).toBe('Ngừng dùng');
    expect(ztLabel(9)).toBe('Trạng thái 9');
    expect(ztLabel(' 1 ')).toBe('Đang dùng');
    expect(ztLabel('  ')).toBe('');
    expect(ztLabel(null)).toBe('');
    expect(ztLabel(undefined)).toBe('');
  });
});

describe('dot-1548 fix-forward guard dot-1465 (session-org comment)', () => {
  it('session-org.ts không còn chuỗi key cấu hình bị guard quét; guard dot-1465 không nới', () => {
    expect(readSrc('lib/session-org.ts')).not.toMatch(/HospitalName|OrganizeCodeSd|AppConfig/);
    const guard = readFileSync(
      join(process.cwd(), 'tests/unit/dot1465-cis-web-appconfig.test.ts'),
      'utf8',
    );
    expect(guard).toContain('/HospitalName|OrganizeCodeSd|AppConfig/');
  });
});
