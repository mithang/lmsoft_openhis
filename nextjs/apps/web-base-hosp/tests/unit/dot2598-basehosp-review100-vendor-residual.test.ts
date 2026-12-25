import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { SysChargeClassificationTreeNodeSchema } from '@/lib/base-api';
import { validateCombinationRead } from '@/lib/combination-read';
import {
  validateProjectDeleteMl,
  validateProjectRead,
} from '@/lib/project-submit';
import { validateRegistorRead } from '@/lib/registor-submit';
import { validateSysMedicineElectronicPrescriptionRead } from '@/lib/sys-medicine-electronic-prescription';

/**
 * dot-2598 review vòng 100 slice2 (A021 Combination/
 * CatalogComparison, A296 ElectronicPrescription/Index,
 * A153/A154/A155/A157 Project, A163/A426 Registor, A449
 * SysChargeClassification/Index): vendor DDL vắng
 * (Dzcf zt/xt_sffl/xt_accessregistor/sys_kmglzb/sys_kmglmx) +
 * YiBao chưa tích hợp giữ PARTIAL, lỗi trung thực, không bịa
 * data/DDL. Nghiên cứu admin/HIS tương tự: enum/lọc phải
 * allowlist fail-closed ở biên server, không lặng lẽ rơi nhánh
 * mặc định/trộn nguồn dữ liệu. Senior UI/UX tự approve: giữ
 * nguyên UI/label/placeholder đã khớp gốc, chỉ siết validator/
 * schema BFF. Defect thật vòng này:
 * - Project_GetProjectMx/GetXmandYp (đọc Mx/ứng viên của trang
 *   A153-A155, A157 xóa chi tiết) chưa wire validator: thiếu
 *   kmdm -> [] giả hoặc repo deref xm.xmlx khi xmlx vắng;
 *   xmlx lạ/rác -> switch default hợp cả phí+thuốc vào gói.
 * - Project_DeleteMl không dựng lại payload/không chặn kmdm
 *   quá dài, field lạ/audit lên upstream.
 * - A449 GetTreeSelectJson Node() gốc đóng hằng số
 *   isexpand/complete/showcheck=true, checkstate=0,
 *   hasChildren=false, img/Ex1/Code/Ex3=null nhưng schema cho
 *   mọi bool/int/chuỗi qua như nút cây thật.
 * - A163 GetRegistorForm khóa dài vô hạn lên FindEntity
 *   (Id chuỗi PK, >200 không thể tồn tại).
 */
describe('dot-2598 Project Mx read validator (A153-A155/A157)', () => {
  it('GetProjectMx bắt buộc kmdm nhất quán, chỉ giữ kmdm', () => {
    for (const body of [
      {},
      { kmdm: '  ' },
      { kmdm: ['KM01'] },
      { kmdm: 'KM01', KMDM: 'KM02' },
      { kmdm: 'x'.repeat(201) },
    ]) {
      expect(
        validateProjectRead('Project_GetProjectMx', { ...body }),
      ).not.toBeNull();
    }
    const payload: Record<string, unknown> = {
      kmdm: ' KM01 ',
      page: 9,
      OrganizeId: 'org-khac',
      accesskey: 'x',
    };
    expect(validateProjectRead('Project_GetProjectMx', payload)).toBeNull();
    expect(payload).toEqual({ kmdm: 'KM01' });
  });

  it('GetXmandYp: xmlx có mặt phải đúng 1/2, vắng mặt giữ vắng', () => {
    for (const xmlx of ['0', '3', 'abc', '1.5', '', true, ['1']]) {
      expect(
        validateProjectRead('Project_GetXmandYp', { kmdm: 'KM01', xmlx }),
      ).not.toBeNull();
    }
    expect(validateProjectRead('Project_GetXmandYp', {})).not.toBeNull();
    const absent: Record<string, unknown> = { kmdm: 'KM01', rows: 500 };
    expect(validateProjectRead('Project_GetXmandYp', absent)).toBeNull();
    expect(absent).toEqual({ kmdm: 'KM01' });
    const present: Record<string, unknown> = { kmdm: 'KM01', xmlx: '+02' };
    expect(validateProjectRead('Project_GetXmandYp', present)).toBeNull();
    expect(present).toEqual({ kmdm: 'KM01', xmlx: '2' });
  });

  it('base-bff wire validator cho 2 action đọc Mx', () => {
    const src = readFileSync(
      join(process.cwd(), 'src/lib/base-bff.ts'),
      'utf8',
    );
    expect(src).toContain("action === 'Project_GetProjectMx'");
    expect(src).toContain("action === 'Project_GetXmandYp'");
  });

  it('DeleteMl dựng lại đúng {kmdm}, chặn kmdm quá dài', () => {
    expect(
      validateProjectDeleteMl({ kmdm: 'x'.repeat(201) }),
    ).not.toBeNull();
    const payload: Record<string, unknown> = {
      kmdm: ' KM01 ',
      CreatorCode: 'ke-gian',
      zt: 0,
    };
    expect(validateProjectDeleteMl(payload)).toBeNull();
    expect(payload).toEqual({ kmdm: 'KM01' });
  });
});

describe('dot-2598 A449 tree node hằng số gốc', () => {
  const node = {
    id: 'FL01',
    text: 'Phân loại 1',
    value: 'FL01',
    parentId: null,
    isexpand: true,
    complete: true,
    showcheck: true,
    checkstate: 0,
    hasChildren: false,
    img: null,
    Ex1: null,
    Code: null,
    Ex3: null,
  };

  it('nút đúng Node() gốc qua, hằng số lệch bị chặn', () => {
    expect(SysChargeClassificationTreeNodeSchema.safeParse(node).success).toBe(
      true,
    );
    for (const patch of [
      { isexpand: false },
      { complete: false },
      { showcheck: false },
      { checkstate: 1 },
      { hasChildren: true },
      { img: 'x.png' },
      { Ex1: 'p' },
      { Code: 'FL01' },
      { Ex3: 'x' },
    ]) {
      expect(
        SysChargeClassificationTreeNodeSchema.safeParse({ ...node, ...patch })
          .success,
      ).toBe(false);
    }
  });
});

describe('dot-2598 A163/A426 Registor form key', () => {
  it('khóa >200 bị chặn, khóa thường giữ nguyên', () => {
    expect(
      validateRegistorRead(
        'Registor_GetRegistorForm',
        { keyValue: 'x'.repeat(201) },
        'org-phien',
      ),
    ).not.toBeNull();
    const payload: Record<string, unknown> = { keyValue: ' guid-1 ' };
    expect(
      validateRegistorRead('Registor_GetRegistorForm', payload, 'org-phien'),
    ).toBeNull();
    expect(payload).toEqual({ keyValue: 'guid-1' });
  });
});

describe('dot-2598 A021/A296 lock residual vendor (không defect mới)', () => {
  it('A021 catalog type/keyword LIKE escape giữ nguyên', () => {
    const payload: Record<string, unknown> = {
      type: '101',
      keyword: 'Glucose 5%',
    };
    expect(
      validateCombinationRead('Combination_GetMldzxxList', payload),
    ).toBeNull();
    expect(payload.keyword).toBe('Glucose 5[%]');
    expect(
      validateCombinationRead('Combination_GetMldzxxList', { type: '999' }),
    ).not.toBeNull();
  });

  it('A296 enum zt/listType fail-closed, zt=1 vẫn qua BFF (502 vendor trung thực)', () => {
    const payload: Record<string, unknown> = { zt: '1', listType: '101' };
    expect(validateSysMedicineElectronicPrescriptionRead(payload)).toBeNull();
    expect(payload).toEqual({ zt: '1', listType: '101' });
    expect(
      validateSysMedicineElectronicPrescriptionRead({ zt: '%' }),
    ).not.toBeNull();
  });
});
