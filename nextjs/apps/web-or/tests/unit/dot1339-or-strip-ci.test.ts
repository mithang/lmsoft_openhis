import { describe, expect, it } from 'vitest';
import { stripSensitive } from '@/lib/or-api';

/**
 * dot-1339 (preferred-scan-other-portals §3/§10.3): stripSensitive OR trước
 * đây so khớp case-sensitive nên VO PascalCase Sfzh/CardNo lọt, và không
 * strip OrganizeId/birth/csrq/lxrdh nên 7 LookupPanel không `columns`
 * (render mọi scalar của object đơn) lộ các field đó:
 * GetPatInfo→PatListVO, GetApplyInfoByKey→ApplyVO,
 * GetArrangeObjByApplyId→ArrangeListVO, getRegistrationInfo→RegistrationListVO,
 * GetFormJson→OpApplySubmitDTO. Fix ở BFF (set hạ thường + bổ sung field)
 * chặn cả payload lẫn hiển thị; cột nghiệp vụ (xm/zyh/Applyno/arrangeId/
 * nl/xb/lxr/ssmc) phải giữ nguyên.
 */
describe('dot-1339 OR stripSensitive case-insensitive + OrganizeId/birth/csrq/lxrdh', () => {
  it('strip PascalCase/UPPER của field nhạy cảm cũ (trước fix lọt)', () => {
    const out = stripSensitive({
      xm: 'A',
      Sfzh: 'x1',
      SFZH: 'x2',
      Sfz: 'x3',
      SFZHM: 'x4',
      CardNo: 'x5',
      CARDNO: 'x6',
      ZJH: 'x7',
      sfzh: 'x8',
      cardno: 'x9',
    });
    expect(out).toEqual({ xm: 'A' });
  });

  it('GetPatInfo/PatListVO: bỏ OrganizeId/birth/lxrdh/sfzh/cardno, giữ nghiệp vụ + lxr/lxrgx/nl', () => {
    const out = stripSensitive({
      OrganizeId: 'org-1',
      zyh: 'ZY1',
      blh: 'BL1',
      xm: 'Bệnh nhân',
      sfzh: 'x',
      sex: 'Nam',
      birth: '1990-01-01',
      WardName: 'Khoa ngoại',
      cardno: 'x',
      lxr: 'Người nhà',
      lxrgx: 'Vợ',
      lxrdh: '0900000000',
      zdmc: 'Chẩn đoán',
      nl: '35',
    });
    expect(out).toEqual({
      zyh: 'ZY1',
      blh: 'BL1',
      xm: 'Bệnh nhân',
      sex: 'Nam',
      WardName: 'Khoa ngoại',
      lxr: 'Người nhà',
      lxrgx: 'Vợ',
      zdmc: 'Chẩn đoán',
      nl: '35',
    });
  });

  it('GetApplyInfoByKey/ApplyVO: bỏ OrganizeId/csrq/sfz, giữ Id/Applyno/xb/ssmcn', () => {
    const out = stripSensitive({
      OrganizeId: 'org-1',
      Id: 'apply-1',
      Applyno: 'AP1',
      zyh: 'ZY1',
      xm: 'Bệnh nhân',
      xb: 'Nữ',
      csrq: '1990-01-01',
      sfz: 'x',
      ssmcn: 'Phẫu thuật',
      sqzt: 'Chờ xếp',
    });
    expect(out).toEqual({
      Id: 'apply-1',
      Applyno: 'AP1',
      zyh: 'ZY1',
      xm: 'Bệnh nhân',
      xb: 'Nữ',
      ssmcn: 'Phẫu thuật',
      sqzt: 'Chờ xếp',
    });
  });

  it('Arrange/Registration/GetFormJson: bỏ OrganizeId/organizeid/TopOrganizeId mọi case, giữ arrangeId/Applyno', () => {
    const out = stripSensitive({
      rows: [
        { OrganizeId: 'org-1', Id: 'a1', arrangeId: 'arr-1', Applyno: 'AP1', ssmc: 'Mổ' },
        { organizeid: 'org-1', TopOrganizeId: 'top-1', arrangeId: 'arr-2', applyno: 'AP2' },
        { ORGANIZEID: 'org-1', BIRTH: '1990-01-01', CSRQ: '1990-01-01', LXRDH: '0900', xm: 'B' },
      ],
      total: 3,
    });
    expect(out).toEqual({
      rows: [
        { Id: 'a1', arrangeId: 'arr-1', Applyno: 'AP1', ssmc: 'Mổ' },
        { arrangeId: 'arr-2', applyno: 'AP2' },
        { xm: 'B' },
      ],
      total: 3,
    });
  });

  it('lồng nhau (TemplateEntity/SysList của mau-phi) cũng bị strip đệ quy', () => {
    const out = stripSensitive({
      TemplateEntity: { OrganizeId: 'org-1', Code: 'M1', Name: 'Mẫu phí' },
      SysList: [{ Sfzh: 'x', ItemCode: 'DV1', Price: 1000 }],
    });
    expect(out).toEqual({
      TemplateEntity: { Code: 'M1', Name: 'Mẫu phí' },
      SysList: [{ ItemCode: 'DV1', Price: 1000 }],
    });
  });

  it('mảng gốc + scalar/null giữ nguyên hình dạng', () => {
    expect(stripSensitive([{ xm: 'A', OrganizeId: 'org-1' }])).toEqual([{ xm: 'A' }]);
    expect(stripSensitive('arrange-1')).toBe('arrange-1');
    expect(stripSensitive(null)).toBeNull();
    expect(stripSensitive(0)).toBe(0);
  });
});
