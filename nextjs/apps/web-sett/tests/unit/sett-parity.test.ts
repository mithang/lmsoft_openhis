import { describe, expect, it } from 'vitest';
import { SETT_PARITY_ACTIONS, sanitizeParityParams } from '@/lib/sett-parity';

describe('sett parity allowlist (dot-154)', () => {
  it('có đúng 27 action, không trùng', () => {
    expect(SETT_PARITY_ACTIONS).toHaveLength(27);
    expect(new Set(SETT_PARITY_ACTIONS).size).toBe(27);
  });
  it('gồm các luồng chính đăng ký/thu ngân/nhập viện/tạm ứng/quyết toán', () => {
    for (const a of [
      'OutpatientReg_Save',
      'CancelOutpatientReg_SaveCancelRegister',
      'OutpatCharge_GetpatientAccountList',
      'Inpatient_SaveAdmission',
      'AccountManage_PayDepositPost',
      'AccountManage_ExitDepositPost',
      'DischargeSettle_GetInpatientSettleStatusDetail',
    ]) {
      expect(SETT_PARITY_ACTIONS).toContain(a);
    }
  });
  it('strip identity khỏi params client', () => {
    expect(
      sanitizeParityParams({
        OrganizeId: 'x',
        user: 'hacker',
        CreatorCode: 'hacker',
        patid: '100000',
        empty: '',
      }),
    ).toEqual({ patid: '100000' });
  });
});
