import { describe, expect, it } from 'vitest';
import { SETT_PARITY_ACTIONS, sanitizeParityParams } from '@/lib/sett-parity';

describe('sett parity allowlist (dot-154..158)', () => {
  it('có đúng 415 action, không trùng', () => {
    expect(SETT_PARITY_ACTIONS).toHaveLength(415);
    expect(new Set(SETT_PARITY_ACTIONS).size).toBe(415);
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
      'OutpatientReg_SaveChargeFee',
      'Refund_btnReturn',
      'DaySettle_SaveOutpatientDaySettle',
      'Report_GetRevenueByDay',
      'SystemManage_GetCatalogList',
      'PatientCenter_GetFeeInfoGridList',
      'HospiterRes_SubmitCard',
      'KPI_MedicalOrg_SubmitConfig',
      'CommercialInsurance_SubmitForm',
      'MedicalInsurance_SelectFilingList',
      'FeeConfirm_GetFeeList',
      'SystemManage_SubmitCatalog',
      'DeanInquiry_GetDailySummary',
      'DRG_Upload',
      // dot-158 phần 5
      'BusinessRanking_GetMzysgzl',
      'DrugTracking_GetDrugTracking',
      'PatientInHosList_LoadData',
      'HospitalRefund_btnTuiFei',
      'FinancialInvoice_SubmitForm',
      'Module_SubmitForm',
      'TTCataloguesComparison_MainSubmitForm',
      'OutBook_GetPagintionList',
      'OutBook_PatBookGh',
      'Order_GetList',
      'Role_submitRoleUser',
      'Area_GetTreeGridJson',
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
