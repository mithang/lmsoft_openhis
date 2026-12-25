import { describe, expect, it } from 'vitest';
import { validateCatalogSubmitStrict } from '@/lib/catalog-submit-strict';
import {
  validateSysChargeItemSubmit,
  validateSysMedicineEmpowermentSubmit,
  validateSysMedicineKssSubmit,
} from '@/lib/common-library-submit';
import { validateConsultWrite } from '@/lib/consult-submit';
import { validateCoreSubmitStrict } from '@/lib/core-submit-strict';
import { validatePharmacyWriteStrict } from '@/lib/pharmacy-write-strict';
import { validateProjectMlSubmit } from '@/lib/project-submit';
import { validateRegistorRead } from '@/lib/registor-submit';
import { validateStaffRelationSubmit } from '@/lib/staff-submit';
import { validateSysChargeItemAuditWrite } from '@/lib/sys-charge-item-audit-submit';
import { validateSysWardBedSubmit } from '@/lib/sys-ward-bed-submit';

/**
 * dot-2688 review126 slice4 X-22/X-23 residual sau dot-2683:
 * dot-2683 chặn decimal >29 chữ số/số mũ ở đầu vào, nhưng đầu
 * ra vẫn qua Number()/String(Number): chuỗi decimal hợp lệ
 * <=29 chữ số mà double không giữ nổi (123456789012345678.5,
 * 0.0000001, 1e21 viết thường) bị làm tròn/ép dạng mũ lặng lẽ
 * trước khi gửi upstream — form gốc post chuỗi, Ent decimal
 * .NET bind giữ đúng chữ số. Alias dj/DJ lệch ở chữ số thứ 16
 * cũng gộp lặng vì comparable String(Number) bằng nhau; tỉ lệ
 * BHYT 100.000...01 qua trần 100 vì Number làm tròn về 100.
 * Ngoài ra mã số JSON dạng mũ (1e21) còn lọt thành mã '1e+21'
 * ở project/registor/staff-relation, và danh sách FK trùng
 * khác hoa/thường (consult expert, empowerment p) chưa dedupe/
 * chặn như auth-organize/core/relation đã làm.
 */

const chargeItem = (extra: Record<string, unknown>) => ({
  entity: {
    sfxmmc: 'Kham benh',
    sfxmCode: 'KB01',
    py: 'KB',
    zfxz: '1',
    jjcl: '2',
    dj: '50000',
    dw: 'Lan',
    sfdlCode: '01',
    ybbz: '1',
    mzzybz: '0',
    ...extra,
  },
});

const wardBed = (extra: Record<string, unknown>) => ({
  entity: {
    bqCode: 'BQ1',
    bfCode: 'P101',
    cwCode: 'G1',
    cwmc: 'Giuong 1',
    cwlx: '1',
    cwdj: '1',
    zt: '1',
    ...extra,
  },
});

const PRECISE = '123456789012345678.5';
const SMALL = '0.0000001';
const BIG_PLAIN = '1000000000000000000000';

describe('dot-2688 X-22/X-23 coercion/alias/FK residual', () => {
  it('decimal tier1 giu nguyen chu so chinh xac, khong qua Number', () => {
    for (const dj of [PRECISE, SMALL, BIG_PLAIN]) {
      const payload = chargeItem({ dj });
      expect(validateSysChargeItemSubmit(payload)).toBeNull();
      expect(payload.entity.dj).toBe(dj);
    }
    const normal = chargeItem({ dj: '50000.50' });
    expect(validateSysChargeItemSubmit(normal)).toBeNull();
    expect(normal.entity.dj).toBe('50000.5');
    const numeric = chargeItem({ dj: 50000.5 });
    expect(validateSysChargeItemSubmit(numeric)).toBeNull();
    expect(numeric.entity.dj).toBe('50000.5');
  });

  it('decimal strict core/catalog/pharmacy/ward-bed giu chu so', () => {
    const core = chargeItem({ dj: PRECISE });
    expect(validateCoreSubmitStrict('SysChargeItem_SubmitForm', core)).toBeNull();
    expect(core.entity.dj).toBe(PRECISE);

    const catalog = wardBed({ cwf: SMALL });
    expect(
      validateCatalogSubmitStrict('SysWardBed_SubmitForm', catalog),
    ).toBeNull();
    expect(catalog.entity.cwf).toBe(SMALL);

    const ward = wardBed({ cwf: BIG_PLAIN });
    expect(validateSysWardBedSubmit(ward)).toBeNull();
    expect(ward.entity.cwf).toBe(BIG_PLAIN);

    const kss: Record<string, unknown> = {
      entity: { kssLevel1TypeId: '3', jlfwBegin: SMALL },
    };
    expect(
      validatePharmacyWriteStrict('SysMedicine_SubmitKssForm', kss),
    ).toBeNull();
    expect(
      (kss.entity as Record<string, unknown>).jlfwBegin,
    ).toBe(SMALL);
  });

  it('alias decimal lech o chu so sau double bi chan, bang that thi gop', () => {
    const conflict = chargeItem({ dj: '1.0000000000000001', DJ: '1' });
    expect(
      validateCoreSubmitStrict('SysChargeItem_SubmitForm', conflict),
    ).not.toBeNull();
    const agree = chargeItem({ dj: '1.50', DJ: '1.5' });
    expect(
      validateCoreSubmitStrict('SysChargeItem_SubmitForm', agree),
    ).toBeNull();
    expect(agree.entity.dj).toBe('1.5');
  });

  it('ti le BHYT tran 100 so sanh chinh xac, khong lam tron double', () => {
    const ybbl = (zfbl: unknown) => ({
      xmbm: 'KB01',
      xmmc: 'Kham benh',
      entityList: [{ xzId: '1', xzmc: 'BHYT', zfbl, fyxe: '0', cxbl: '0' }],
    });
    expect(
      validateSysChargeItemAuditWrite(
        'SysChargeItem_SaveYbblValue',
        ybbl('100.00000000000000001'),
      ),
    ).not.toBeNull();
    expect(
      validateSysChargeItemAuditWrite(
        'SysChargeItem_SaveYbblValue',
        ybbl('99.99999999999999999'),
      ),
    ).toBeNull();
    expect(
      validateSysChargeItemAuditWrite(
        'SysChargeItem_SaveYbblValue',
        ybbl('100'),
      ),
    ).toBeNull();
    // Khoảng liều Kss đảo ở chữ số sau double cũng chặn.
    expect(
      validateSysMedicineKssSubmit({
        entity: {
          kssLevel1TypeId: '3',
          jlfwBegin: '1.0000000000000001',
          jlfwEnd: '1',
        },
      }),
    ).not.toBeNull();
    expect(
      validateSysMedicineKssSubmit({
        entity: { kssLevel1TypeId: '3', jlfwBegin: '1', jlfwEnd: '2' },
      }),
    ).toBeNull();
  });

  it('ma so JSON dang mu khong thanh ma 1e+21', () => {
    expect(
      validateProjectMlSubmit({ kmmc: 'Du an', kmdm: 1e21 }, false),
    ).not.toBeNull();
    expect(
      validateProjectMlSubmit({ kmmc: 'Du an', kmdm: 'DA01' }, false),
    ).toBeNull();
    expect(
      validateRegistorRead(
        'Registor_GetRegistorForm',
        { keyValue: 1e21 },
        'ORG1',
      ),
    ).not.toBeNull();
    const relation: Record<string, unknown> = {
      keyValue: 'NV01',
      dutyList: [1e21],
    };
    expect(
      validateStaffRelationSubmit(relation, 'dutyList', 'vị trí'),
    ).not.toBeNull();
    const relationOk: Record<string, unknown> = {
      keyValue: 'NV01',
      dutyList: [12, 'VT02'],
    };
    expect(
      validateStaffRelationSubmit(relationOk, 'dutyList', 'vị trí'),
    ).toBeNull();
    expect(relationOk.dutyList).toBe('12,VT02');
  });

  it('danh sach FK trung khac hoa/thuong dedupe/chan nhu tien le CI', () => {
    const consult: Record<string, unknown> = {
      ksCode: 'K01',
      expert: 'NV01,nv01,NV02',
    };
    expect(
      validateConsultWrite('Consult_CreateExpertConsult', consult),
    ).toBeNull();
    expect(consult.expert).toBe('NV01,NV02');

    expect(
      validateSysMedicineEmpowermentSubmit({
        keyValue: 7,
        ypCode: 'YP01',
        p: ['BQ1', 'bq1'],
      }),
    ).not.toBeNull();
    expect(
      validateSysMedicineEmpowermentSubmit({
        keyValue: 7,
        ypCode: 'YP01',
        p: ['BQ1', 'BQ2'],
      }),
    ).toBeNull();
  });
});
