import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  filterCommercialInsurance,
  selectorPickedLabel,
  selectorPickValue,
} from '@/lib/sett-selector';

/**
 * dot-1505 Sett selector blh/bxName (xếp chồng dot-1500 <- dot-1486):
 * - Gốc BHYT MedicalInsurance/Form.cshtml: nhập blh 'Số hồ sơ bệnh án'
 *   -> PatOnlyBlhSearchView -> getPatInfoAjax ghi patId/xm/nlshow,
 *   patId readonly. Gốc thương mại CommercialInsuranceFiling/
 *   Form.cshtml: blh -> SysPatEntitiesblhView -> GetQueryFphAjax ghi
 *   patid; selector bxName hiện bxCode 'Mã'/Name 'Tên'/EnglishName
 *   'Tiếng Anh', chọn xong hiện Name, bxCode ẩn data-label, submit
 *   params["bxCode"] = data-label.
 * - Trước dot-1505 Next nhập tay patId/bxCode thô (dễ gõ blh số vào
 *   patId — FilingSubmit parse int nên lọt thành bệnh nhân khác — hoặc
 *   gõ tên công ty vào bxCode tạo hồ sơ mồ côi, FilingList join
 *   sb.bxCode nên bxName trống) và keyword danh sách không khớp blh
 *   dù placeholder gốc Index.cshtml:26 là 'số hồ sơ bệnh án'.
 * - Nay selector dùng action parity sẵn (OutpatientReg_PatSearchInfo
 *   xt_brjbxx patid/blh/xm/zjh/csny; CommercialInsurance_GetListJson
 *   xt_sybx bxCode/Name/EnglishName), chọn ghi đúng khóa patid/bxCode,
 *   payload submit + thứ tự field giữ nguyên khóa dot-1412/dot-1481;
 *   backend FilingList khớp thêm br.blh đúng, giữ khớp cũ.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '..', '..', '..', rel), 'utf8');

function sectionOf(page: string, action: string): string {
  const start = page.indexOf(`action: '${action}'`);
  const next = page.indexOf('{ title:', start + 10);
  return page.slice(start, next === -1 ? undefined : next);
}

function fieldNames(section: string): string[] {
  const fields = section.slice(section.indexOf('fields:'), section.indexOf('columns:'));
  return [...fields.matchAll(/name: '(\w+)'/g)].map((m) => m[1]);
}

describe('dot-1505 sett-selector: khóa chọn đúng, không lấy nhãn hiển thị', () => {
  it('bệnh nhân: giá trị ghi patId là patid, không phải blh số', () => {
    const row = { patid: 12345, blh: '11000', xm: 'Nguyen Van A', zjh: '001' };
    expect(selectorPickValue(row, 'patid')).toBe('12345');
    expect(selectorPickValue(row, 'patid')).not.toBe(row.blh);
    expect(selectorPickedLabel(row, ['blh', 'xm'])).toBe('11000 — Nguyen Van A');
  });

  it('công ty: giá trị ghi bxCode là mã, không phải Name/bxName', () => {
    const row = { bxCode: 'BH01', Name: 'Cong ty Bao hiem A', EnglishName: 'Insurance A' };
    expect(selectorPickValue(row, 'bxCode')).toBe('BH01');
    expect(selectorPickValue(row, 'bxCode')).not.toBe(row.Name);
    expect(selectorPickedLabel(row, ['Name', 'bxCode'])).toBe('Cong ty Bao hiem A — BH01');
  });

  it('khóa thiếu/rỗng -> null, không ghi chuỗi rỗng vào form', () => {
    expect(selectorPickValue({ blh: '11000' }, 'patid')).toBeNull();
    expect(selectorPickValue({ patid: '  ' }, 'patid')).toBeNull();
    expect(selectorPickValue({ bxCode: null, Name: 'A' }, 'bxCode')).toBeNull();
    expect(selectorPickedLabel({ blh: '', xm: null }, ['blh', 'xm'])).toBe('');
  });

  it('lọc công ty: chứa trong mã (gốc) hoặc tên/tiếng Anh, không phân biệt hoa thường', () => {
    const rows = [
      { bxCode: 'BH01', Name: 'Cong ty A', EnglishName: 'Alpha' },
      { bxCode: 'XY99', Name: 'Cong ty B', EnglishName: 'Beta' },
    ];
    expect(filterCommercialInsurance(rows, 'bh0')).toEqual([rows[0]]);
    expect(filterCommercialInsurance(rows, 'cong ty b')).toEqual([rows[1]]);
    expect(filterCommercialInsurance(rows, 'ALPHA')).toEqual([rows[0]]);
    expect(filterCommercialInsurance(rows, 'khong-co')).toEqual([]);
    expect(filterCommercialInsurance(rows, '  ')).toEqual(rows);
  });
});

describe('dot-1505 gốc .NET: blh tra cứu -> patId, bxName hiện tên/gửi bxCode', () => {
  it('BHYT Form + PatOnlyBlhSearchView: blh/xm hiện, patId ẩn khóa', () => {
    const form = readRepo(
      'Newtouch.Sett.Web/Areas/KnowledgeBaseManage/Views/MedicalInsurance/Form.cshtml',
    );
    expect(form).toContain('GetPatSerarchView($(\'#blh\').val())');
    expect(form).toContain("$('#patId').val(selePatInfo.patId)");
    expect(form).toContain("$('#blh').val(selePatInfo.blh)");
    const view = readRepo(
      'Newtouch.Sett.Web/Areas/PatientManage/Views/AccountManage/PatOnlyBlhSearchView.cshtml',
    );
    expect(view).toContain("{ label: 'patId', name: 'patId', width: 130, align: 'left',hidden:true }");
    expect(view).toContain("{ label: 'Số hồ sơ bệnh án', name: 'blh'");
  });

  it('thương mại Form + SysPatEntitiesblhView: patid thường, bxCode data-label', () => {
    const form = readRepo(
      'Newtouch.Sett.Web/Areas/InsuranceManage/Views/CommercialInsuranceFiling/Form.cshtml',
    );
    expect(form).toContain('$("#patId").val(selePatInfo.patid)');
    expect(form).toContain('$("#bxName").newtouchFloatingSelector({');
    expect(form).toContain("label: 'Mã', name: 'bxCode'");
    expect(form).toContain("label: 'Tên', name: 'Name'");
    expect(form).toContain('params["bxCode"] = $("#bxName").attr("data-label")');
    const view = readRepo(
      'Newtouch.Sett.Web/Areas/OutpatientManage/Views/OutpatientAccounting/SysPatEntitiesblhView.cshtml',
    );
    expect(view).toContain("{ label: 'Khóa chính', name: 'patid', hidden: true }");
    expect(view).toContain("{ label: 'Số hồ sơ bệnh án', name: 'blh'");
  });

  it('keyword danh sách gốc là số hồ sơ bệnh án ở cả hai Index', () => {
    const medical = readRepo(
      'Newtouch.Sett.Web/Areas/KnowledgeBaseManage/Views/MedicalInsurance/Index.cshtml',
    );
    const commercial = readRepo(
      'Newtouch.Sett.Web/Areas/InsuranceManage/Views/CommercialInsuranceFiling/Index.cshtml',
    );
    expect(medical).toContain('placeholder="Vui lòng nhập số hồ sơ bệnh án"');
    expect(commercial).toContain('placeholder="Số hồ sơ bệnh án"');
  });
});

describe('dot-1505 FE + backend: selector đúng khóa, payload giữ nguyên', () => {
  it('BHYT: selector patid/blh-xm, field payload nguyên, keyword có blh', () => {
    const page = read('src/app/bao-hiem-y-te/page.tsx');
    const submit = sectionOf(page, 'MedicalInsurance_SubmitForm');
    expect(fieldNames(submit)).toEqual(['patId', 'ksrq', 'jsrq', 'zcs', 'sycs']);
    expect(submit).toContain("targetField: 'patId'");
    expect(submit).toContain("action: 'OutpatientReg_PatSearchInfo'");
    expect(submit).toContain("valueKey: 'patid'");
    expect(submit).toContain("pickedKeys: ['blh', 'xm']");
    expect(submit).not.toContain("name: 'blh'");
    const list = sectionOf(page, 'MedicalInsurance_SelectFilingList');
    expect(list).toContain("label: 'Từ khóa (số hồ sơ bệnh án/tên/mã bệnh nhân)'");
    expect(list).toContain("{ key: 'blh', label: 'Số hồ sơ bệnh án' }");
  });

  it('thương mại: hai selector patid + bxCode/Name, field payload nguyên', () => {
    const page = read('src/app/bao-hiem/page.tsx');
    const submit = sectionOf(page, 'CommercialInsuranceFiling_SubmitForm');
    expect(fieldNames(submit)).toEqual(['patId', 'bxCode', 'ksrq', 'jsrq', 'zcs', 'sycs']);
    expect(submit).toContain("targetField: 'patId'");
    expect(submit).toContain("valueKey: 'patid'");
    expect(submit).toContain("targetField: 'bxCode'");
    expect(submit).toContain("action: 'CommercialInsurance_GetListJson'");
    expect(submit).toContain("valueKey: 'bxCode'");
    expect(submit).toContain("pickedKeys: ['Name', 'bxCode']");
    expect(submit).toContain("{ key: 'Name', label: 'Tên' }");
    expect(submit).not.toContain("name: 'blh'");
    expect(submit).not.toContain("name: 'bxName'");
    const list = sectionOf(page, 'CommercialInsuranceFiling_SelectList');
    expect(list).toContain("label: 'Từ khóa (số hồ sơ bệnh án/tên/mã bệnh nhân/mã bảo hiểm)'");
    expect(list).toContain("{ key: 'bxName', label: 'Công ty bảo hiểm' }");
  });

  it('panel: selector ngoài payload, nút type=button, chọn mới ghi field đích', () => {
    const panel = read('src/components/SettParityPanel.tsx');
    expect(panel).toContain('selectors?: ParitySelector[]');
    expect(panel).toContain('selectorPickValue(row, selector.valueKey)');
    expect(panel).toContain('onPick(selector.targetField, value)');
    expect(panel).toContain('filterCommercialInsurance(found, kw)');
    // Keyword selector không nằm trong values submit của section.
    expect(panel).toContain('const [keyword, setKeyword] = useState');
    expect(panel).not.toContain('values[selector');
  });

  it('action selector đã allowlist BFF; backend PatSearch/SybxList đúng khóa', () => {
    const parity = read('src/lib/sett-parity.ts');
    expect(parity).toContain("'OutpatientReg_PatSearchInfo'");
    expect(parity).toContain("'CommercialInsurance_GetListJson'");
    const cs = readRepo('Newtouch.HIS.Sett/Newtouch.Sett.API/Services/ParityService.cs');
    expect(cs).toContain('select top 50 patid,blh,xm,xb,csny,zjlx,zjh,phone,dh,CreatorCode,CreateTime');
    expect(cs).toContain('from xt_brjbxx with(nolock)');
    expect(cs).toContain('select top 100 Id,bxCode,Name,EnglishName,bxbl,remark,CreatorCode,CreateTime,zt');
    expect(cs).toContain('from xt_sybx with(nolock)');
  });

  it('backend FilingList khớp blh đúng cả hai nhánh, giữ khớp cũ, submit không đọc blh/bxName', () => {
    const cs = readRepo('Newtouch.HIS.Sett/Newtouch.Sett.API/Services/ParityService.cs');
    const start = cs.indexOf('private ResponseBaseOld FilingList');
    const end = cs.indexOf('private ResponseBaseOld FilingSubmit');
    const body = cs.slice(start, end);
    expect(body.match(/br\.blh=@kw/g)).toHaveLength(2);
    expect(body).toContain('br.xm like @like');
    expect(body).toContain('cast(f.patId as varchar)=@kw');
    expect(body).toContain('f.bxCode=@kw');
    expect(body).toContain('sb.Name bxName');
    const submitStart = cs.indexOf('private ResponseBaseOld FilingSubmit');
    const submitEnd = cs.indexOf('private ResponseBaseOld SoftDelete');
    const submit = cs.slice(submitStart, submitEnd);
    expect(submit).not.toContain('S(para, "blh")');
    expect(submit).not.toContain('S(para, "bxName")');
    expect(submit).toContain('S(para, "bxCode")');
  });
});
