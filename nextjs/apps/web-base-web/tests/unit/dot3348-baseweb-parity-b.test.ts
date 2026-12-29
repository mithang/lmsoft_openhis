import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { OperatorModel } from '@his-next/shared-types';
import { resolveOrganizeId } from '@/lib/catalog';
import {
  DEMO_ORGANIZE_ID,
  pickChargeItemByCode,
  pickMedicineByCode,
  resolveManageOrganizeId,
  type ChargeItem,
  type Medicine,
} from '@/lib/manage-api';

/**
 * dot-3348 — parity nhóm B web-base-web (danh mục/dữ liệu/thanh toán):
 * 1. Chi tiết thuốc không khớp mã phải 404 (null), không trả dòng đầu
 *    tiên (sai thuốc); hạng mục thu phí khớp đúng mã sau trim.
 * 2. OrganizeId trắng trong session không được gửi trắng lên vendor
 *    (Manage: fallback demo đã probe như chan-doan cũ; catalog: không
 *    che topOrganizeId thật).
 * 3. Route/page chi tiết không decodeURIComponent lần 2 (params Next đã
 *    giải mã; mã chứa '%' từng ném URIError -> 500).
 * 4. /api/drug-usage fail-closed tham số hỏng -> 400 (yplx hỏng từng
 *    bỏ lọc, trả toàn bộ).
 */

const med = (ypCode: string | null): Medicine => ({ ypCode }) as Medicine;
const item = (sfxmCode: string | null): ChargeItem => ({ sfxmCode }) as ChargeItem;

describe('dot-3348 pickMedicineByCode — không trả sai thuốc', () => {
  it('khớp đúng mã thì lấy dòng đó, không phải dòng đầu', () => {
    const rows = [med('A1'), med('B2')];
    expect(pickMedicineByCode(rows, 'B2')).toBe(rows[1]);
  });
  it('không khớp mã -> null (404), không fallback rows[0]', () => {
    expect(pickMedicineByCode([med('A1')], 'ZZ')).toBeNull();
    expect(pickMedicineByCode([], 'A1')).toBeNull();
  });
  it('trim 2 phía; mã trắng -> null', () => {
    const rows = [med(' A1 ')];
    expect(pickMedicineByCode(rows, ' A1 ')).toBe(rows[0]);
    expect(pickMedicineByCode(rows, '   ')).toBeNull();
    expect(pickMedicineByCode([med(null)], 'A1')).toBeNull();
  });
});

describe('dot-3348 pickChargeItemByCode', () => {
  it('khớp đúng mã sau trim; không khớp/trắng -> null', () => {
    const rows = [item('X1'), item(' Y2 ')];
    expect(pickChargeItemByCode(rows, 'Y2')).toBe(rows[1]);
    expect(pickChargeItemByCode(rows, 'ZZ')).toBeNull();
    expect(pickChargeItemByCode(rows, '')).toBeNull();
  });
});

describe('dot-3348 resolveManageOrganizeId', () => {
  it('topOrganizeId thật giữ nguyên (trim)', () => {
    expect(resolveManageOrganizeId({ topOrganizeId: ' org-1 ' })).toBe('org-1');
  });
  it('thiếu/null/trắng -> tổ chức demo đã probe, không gửi trắng', () => {
    expect(resolveManageOrganizeId({})).toBe(DEMO_ORGANIZE_ID);
    expect(resolveManageOrganizeId({ topOrganizeId: null })).toBe(DEMO_ORGANIZE_ID);
    expect(resolveManageOrganizeId({ topOrganizeId: '' })).toBe(DEMO_ORGANIZE_ID);
    expect(resolveManageOrganizeId({ topOrganizeId: '   ' })).toBe(DEMO_ORGANIZE_ID);
  });
});

describe('dot-3348 resolveOrganizeId (catalog)', () => {
  const op = (organizeId: string | null, topOrganizeId: string | null) =>
    ({ organizeId, topOrganizeId }) as OperatorModel;
  it('organizeId trắng không che topOrganizeId thật', () => {
    expect(resolveOrganizeId(op('', 'top-1'))).toBe('top-1');
    expect(resolveOrganizeId(op('   ', ' top-1 '))).toBe('top-1');
  });
  it('organizeId thật ưu tiên, trim; cả hai thiếu -> rỗng (fetchCatalog chặn)', () => {
    expect(resolveOrganizeId(op(' org-1 ', 'top-1'))).toBe('org-1');
    expect(resolveOrganizeId(op(null, null))).toBe('');
  });
});

describe('dot-3348 khóa nguồn route/page nhóm B', () => {
  const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
  const detailFiles = [
    'src/app/api/danh-muc/thuoc/[ypCode]/route.ts',
    'src/app/api/danh-muc/hang-muc-thu-phi/[sfxmCode]/route.ts',
    'src/app/danh-muc-thuoc/[ypCode]/page.tsx',
    'src/app/danh-muc-thu-phi/[sfxmCode]/page.tsx',
  ];
  it('chi tiết thuốc/thu phí không decodeURIComponent lần 2, dùng helper org', () => {
    for (const f of detailFiles) {
      const s = read(f);
      expect(s, f).not.toContain('decodeURIComponent(');
      expect(s, f).toContain('resolveManageOrganizeId(operator)');
      expect(s, f).not.toContain('?? DEMO_ORGANIZE_ID');
    }
  });
  it('route danh mục Manage không còn ?? DEMO_ORGANIZE_ID trực tiếp', () => {
    for (const f of [
      'src/app/api/danh-muc/thuoc/route.ts',
      'src/app/api/danh-muc/hang-muc-thu-phi/route.ts',
      'src/app/api/danh-muc/nhom-thu-phi-manage/route.ts',
      'src/app/api/danh-muc/chan-doan/route.ts',
    ]) {
      expect(read(f), f).not.toContain('DEMO_ORGANIZE_ID');
    }
  });
  it('drug-usage: QuerySchema fail-closed 400, không clamp/optionalIntParamOf nuốt lỗi', () => {
    const s = read('src/app/api/drug-usage/route.ts');
    expect(s).toContain('QuerySchema.safeParse');
    expect(s).toContain('status: 400');
    expect(s).not.toContain('optionalIntParamOf');
    expect(s).not.toContain('Math.max(1, intParamOf');
  });
  it('manage-api: getMedicineByCode không còn fallback rows[0]', () => {
    expect(read('src/lib/manage-api.ts')).not.toContain('r.ypCode === ypCode) ?? rows[0]');
  });
});
