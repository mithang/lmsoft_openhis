import { describe, expect, it } from 'vitest';
import {
  fybzLabel,
  isOutpatientPharmacyAction,
  OUTPATIENT_PHARMACY_READ_ACTIONS,
  outpatientEnvelope,
  sanitizeOutpatientParams,
} from '@/lib/outpatient-pharmacy';

describe('outpatient-pharmacy dot-163 — allowlist + envelope session', () => {
  it('allowlist đúng 6 action đọc + Updatefyzt ghi', () => {
    expect(OUTPATIENT_PHARMACY_READ_ACTIONS).toEqual([
      'WaitingDispenseMedicineQuery',
      'GetpyParListBycfnm',
      'GetcfInfoBycfnm',
      'GetfyMainInfoList',
      'GetfyDetailInfoList',
      'DeliveryRpDetailQuery',
    ]);
    expect(isOutpatientPharmacyAction('Updatefyzt')).toBe(true);
    expect(isOutpatientPharmacyAction('UpdatefyztByFY')).toBe(false);
    expect(isOutpatientPharmacyAction('PayOrder')).toBe(false);
    expect(isOutpatientPharmacyAction('')).toBe(false);
  });

  it('client không override được OrganizeId/user/AppId/token', () => {
    const env = outpatientEnvelope(
      { organizeId: 'org-session', topOrganizeId: 'top-session', userCode: '000000' },
      {
        keyword: 'cfh1',
        OrganizeId: 'org-client',
        organizeId: 'org-client-2',
        user: 'hacker',
        UserCode: 'hacker',
        AppId: 'X',
        Token: 'x',
        cfnm: 123,
        empty: '',
      },
    );
    expect(env.OrganizeId).toBe('org-session');
    expect(env.user).toBe('000000');
    expect(env.AppId).toBe('PDS');
    expect(env.paradata).toEqual({ keyword: 'cfh1', cfnm: 123 });
  });

  it('sanitize bỏ identity mọi hoa/thường + rỗng', () => {
    expect(
      sanitizeOutpatientParams({ TOPORGANIZEID: 'x', CreatorCode: 'y', yfbmCode: '00000019', yxq: '' }),
    ).toEqual({ yfbmCode: '00000019' });
  });

  it('nhãn fybz đúng EnumFybz gốc', () => {
    expect(fybzLabel('0')).toBe('Chưa xếp');
    expect(fybzLabel('1')).toBe('Đã xếp');
    expect(fybzLabel('2')).toBe('Đã phát');
    expect(fybzLabel('3')).toBe('Đã trả');
    expect(fybzLabel(null)).toBe('—');
  });
});
