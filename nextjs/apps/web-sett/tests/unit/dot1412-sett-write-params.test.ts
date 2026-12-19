import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1412 Sett: rà write-action/rowAction params web-sett đối chiếu
 * backend Sett.API ParityService + gốc .NET (mẫu BaseWeb dot-1391).
 * Phạm vi FE thực gửi: 168 section SettParityPanel, 36 section confirm
 * (gồm DischargeSettle_SaveSettle stub Fail + trùng catalog x2),
 * 6 section ghi stub không confirm (DbBackup/S04/PatBookGh/DRG_Upload/
 * KPI_DoGenerate/MicroPaySubmit — backend Fail trước khi đọc param),
 * 17 rowAction. ParaData.Get không phân biệt hoa/thường nên Id/id
 * không phải lỗi; Generic158 đọc động S(para, IdCol)/Cols.
 * Lỗi chắc chắn duy nhất: field blh required ở 2 form đăng ký hồ sơ
 * bảo hiểm — backend FilingSubmit không đọc blh, insert
 * xt_ybbab/xt_sbbab không có cột blh; gốc Form.cshtml blh chỉ là ô
 * tra cứu bệnh nhân để lấy patId. Đã bỏ field, giữ cột blh danh sách
 * (join xt_brjbxx). Không đụng tiền/BHYT settlement/Pay/SaveSettle.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '..', '..', '..', rel), 'utf8');

function pageFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return pageFiles(p);
    return name === 'page.tsx' ? [p] : [];
  });
}

const pages = pageFiles(join(process.cwd(), 'src/app')).map((p) =>
  readFileSync(p, 'utf8'),
);
const allPages = pages.join('\n');

function sectionChunk(action: string): string {
  const idx = allPages.indexOf(`action: '${action}'`);
  expect(idx, action).toBeGreaterThanOrEqual(0);
  const next = allPages.indexOf('{ title:', idx + 10);
  return allPages.slice(idx, next === -1 ? undefined : next);
}

function fieldNames(action: string): string[] {
  return [...sectionChunk(action).matchAll(/\{\s*name:\s*'([^']+)'/g)].map(
    (m) => m[1],
  );
}

const EXPECTED_ROW_ACTIONS = [
  ['CancelOutpatientReg_SaveCancelRegister', 'mzh', 'mzh'],
  ['CancelOutpatientReg_SaveCancelRegister', 'mzh', 'mzh'],
  ['CommercialInsuranceFiling_DeleteForm', 'id', 'id'],
  ['CommercialInsurance_DeleteForm', 'Id', 'Id'],
  ['FilterIP_DeleteForm', 'Id', 'Id'],
  ['FinancialInvoice_DeleteForm', 'fpdm', 'fpdm'],
  ['HospiterRes_CardVoids', 'CardNo', 'CardNo'],
  ['Inpatient_CancelAdmission', 'zyh', 'zyh'],
  ['IssueTreat_Involid', 'Id', 'Id'],
  ['KPI_MedicalOrg_DeleteConfig', 'Id', 'Id'],
  ['KPI_Therapeutist_DeleteConfig', 'Id', 'Id'],
  ['MedicalInsurance_DeleteForm', 'id', 'id'],
  ['Module_DeleteForm', 'Id', 'Id'],
  ['OutpatientRegSchedule_DeleteForm', 'ghpbId', 'ghpbId'],
  ['SysPatientMedicalRecord_DeleteForm', 'Id', 'Id'],
  ['SysRole_DeleteForm', 'Id', 'Id'],
  ['Treatment_deleteid', 'Id', 'Id'],
].sort();

const EXPECTED_CONFIRM_ACTIONS = [
  'AccountManage_AddReserveAccount', 'AccountManage_ExitDepositPost',
  'AccountManage_PayDepositPost', 'CommercialInsuranceFiling_SubmitForm',
  'CommercialInsurance_SubmitForm', 'DaySettle_CancleDaySettleInfo',
  'DaySettle_SaveInpatientDaySettle', 'DaySettle_SaveOutpatientDaySettle',
  'DischargeSettle_DoCancel', 'DischargeSettle_SaveSettle',
  'FilterIP_SubmitForm', 'FinancialInvoice_SubmitForm',
  'HospitalRefund_btnTuiFei', 'HospiterRes_SubmitCard',
  'HospiterRes_SubmitForm', 'InpatientRefund_SaveRefund',
  'Inpatient_SaveAdmission', 'KPI_MedicalOrg_SubmitConfig',
  'KPI_Therapeutist_SubmitConfig', 'MedicalInsurance_SubmitForm',
  'Module_SubmitForm', 'OutpatCharge_CancelCharge',
  'OutpatCharge_SubmitForm', 'OutpatientReg_Save',
  'OutpatientReg_SaveChargeFee', 'Refund_btnReturn',
  'Role_submitRoleUser', 'SettlementHosp_UpdateSettInvoiceNo',
  'SysPatientMedicalRecord_SubmitForm', 'SysRole_SubmitForm',
  'SystemManage_DeleteCatalog', 'SystemManage_DeleteCatalog',
  'SystemManage_SubmitCatalog', 'SystemManage_SubmitCatalog',
  'SystemManage_SubmitConfig', 'Treatment_tianjia',
].sort();

describe('dot-1412 Sett write/rowAction params', () => {
  it('audit khóa đúng 17 rowAction (action/paramKey/rowKey)', () => {
    const found = [
      ...allPages.matchAll(
        /rowAction:\s*\{[^}]*?action:\s*'([^']+)',\s*paramKey:\s*'([^']+)',\s*rowKey:\s*'([^']+)'/g,
      ),
    ].map((m) => [m[1], m[2], m[3]]).sort();
    expect(found).toEqual(EXPECTED_ROW_ACTIONS);
  });

  it('mọi paramKey rowAction đều được backend đọc (kể Generic158 IdCol)', () => {
    const cs = readRepo(
      'Newtouch.HIS.Sett/Newtouch.Sett.API/Services/ParityService.cs',
    );
    for (const [, paramKey] of EXPECTED_ROW_ACTIONS) {
      const readDirectly =
        cs.includes(`S(para, "${paramKey}")`) ||
        // ParaData.Get OrdinalIgnoreCase: Id đọc cả id và ngược lại.
        cs.includes(`S(para, "${paramKey === 'id' ? 'Id' : 'id'}")`);
      const genericIdCol =
        paramKey === 'fpdm' &&
        cs.includes('case "cwfp": return new CatCfg158("cw_fp", "fpdm"') &&
        cs.includes('var idVal = S(para, c.IdCol)');
      expect(readDirectly || genericIdCol, paramKey).toBe(true);
    }
    // ParaData.Get không phân biệt hoa/thường — khóa tiền đề audit.
    const para = readRepo(
      'Newtouch.HIS.Sett/Newtouch.Sett.API/Models/BookingModels.cs',
    );
    expect(para).toContain('StringComparison.OrdinalIgnoreCase');
  });

  it('audit khóa đúng 36 section confirm (write thật + SaveSettle stub)', () => {
    const found: string[] = [];
    for (const page of pages) {
      for (const m of page.matchAll(
        /\{\s*title:\s*'[^']+',\s*action:\s*'([^']+)'/g,
      )) {
        const next = page.indexOf('{ title:', m.index + 10);
        const chunk = page.slice(m.index, next === -1 ? undefined : next);
        if (chunk.split('rowAction')[0].includes('confirm:')) found.push(m[1]);
      }
    }
    expect(found.sort()).toEqual(EXPECTED_CONFIRM_ACTIONS);
  });

  it('form hồ sơ BHYT/thương mại không còn field blh, giữ đúng field backend đọc', () => {
    expect(fieldNames('MedicalInsurance_SubmitForm')).toEqual([
      'patId', 'ksrq', 'jsrq', 'zcs', 'sycs',
    ]);
    expect(fieldNames('CommercialInsuranceFiling_SubmitForm')).toEqual([
      'patId', 'bxCode', 'ksrq', 'jsrq', 'zcs', 'sycs',
    ]);
    // Cột blh ở danh sách BHYT giữ nguyên (join xt_brjbxx, hiển thị thật);
    // nhãn 'Số hồ sơ bệnh án' đúng gốc từ dot-1468 (trước là 'Mã hồ sơ').
    expect(read('src/app/bao-hiem-y-te/page.tsx')).toContain(
      "{ key: 'blh', label: 'Số hồ sơ bệnh án' }",
    );
  });

  it('backend FilingSubmit không đọc/ghi blh; gốc blh chỉ tra cứu lấy patId', () => {
    const cs = readRepo(
      'Newtouch.HIS.Sett/Newtouch.Sett.API/Services/ParityService.cs',
    );
    const start = cs.indexOf('private ResponseBaseOld FilingSubmit');
    const end = cs.indexOf('private ResponseBaseOld SoftDelete', start);
    const body = cs.slice(start, end);
    expect(body).toContain('insert into xt_ybbab (ybbabId,OrganizeId,patId,ksrq,jsrq,zcs,sycs');
    expect(body).toContain('insert into xt_sbbab (sbbabId,OrganizeId,patId,bxCode,ksrq,jsrq,zcs,sycs');
    expect(body).not.toContain('S(para, "blh")');
    for (const k of ['patId', 'bxCode', 'ksrq', 'jsrq', 'zcs', 'sycs']) {
      expect(body, k).toContain(`"${k}"`);
    }
    const form = readRepo(
      'Newtouch.Sett.Web/Areas/KnowledgeBaseManage/Views/MedicalInsurance/Form.cshtml',
    );
    expect(form).toContain('GetPatSerarchView');
    expect(form).toContain("$('#patId').val(selePatInfo.patId)");
  });
});
