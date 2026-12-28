// dot-2417 review vong 18/100 web-base-hosp — cum P2 review16 §3
// (small parity, disjoint: khong session/auth, khong AntibioticType,
// khong consult, khong Shell):
// 1. chon-co-so: goc Home/UserOrgChoose chi liet ke co so + click
//    SwithOrg (A082 BLOCKED, khong CRUD). FE truoc gan them
//    BaseCrudClient Organize trung voi /to-chuc nhung thieu
//    Fax/WeChat/gjjgdm/ybxzqhCode/ybxzqhName va co nut xoa co so o
//    trang "chon". Nay bo CRUD trung, chi panel doc OrgsClient +
//    link sang /to-chuc (nguon quan tri duy nhat, du field +
//    editGateAllowEdit). Khong nut chon/chuyen gia.
// 2. Rehab hang-muc-phi/phan-loai-phi: Index goc co cot
//    CreateTime/LastModifyTime, FE thieu. Them field audit
//    hideInForm (chi cot, khong vao form/payload ghi).
// 3. khoa-phong: Index goc Department co cot UploadYB/RevokeYB
//    formatter 1 Da tai len/thu hoi, 0/else Chua. FE thieu cot
//    (chi co rowAction UpdateYbUpload). Them 2 cot doc hideInForm
//    + nhan knownFlagCellLabel; gia tri la/rong fallback (—) theo
//    quy uoc FE, khong bia "Chua" cho du lieu thieu. Khong doi
//    luong ghi BHYT/UpdateYbUpload.
// Backend san, khong sua .cs: SysDepartmentEntity UploadYB/RevokeYB
// int?, Rehab entity/VO ke thua EntityBase audit, list paged passthrough.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { formFields, knownFlagCellLabel, tableFields } from '../../src/components/BaseCrudClient';

const unitDir = dirname(fileURLToPath(import.meta.url));
const appRoot = join(unitDir, '../..');
const repoRoot = join(appRoot, '../../..');
const read = (p: string) => readFileSync(p, 'utf8');
const page = (rel: string) => read(join(appRoot, 'src/app', rel, 'page.tsx'));
const hosp = (rel: string) => read(
    rel.startsWith('Newtouch.')
      ? join(repoRoot, 'Newtouch.HIS.Base', rel)
      : join(appRoot, 'fixtures/x34-web-snapshot', rel),
  );
const count = (src: string, needle: string) => src.split(needle).length - 1;

describe('dot-2417 review18 chon-co-so bo CRUD trung', () => {
  it('goc UserOrgChoose chi chon co so (SwithOrg), khong CRUD Organize', () => {
    const origin = hosp('Views/Home/UserOrgChoose.cshtml');
    expect(origin).toContain('url: "/Home/SwithOrg"');
    expect(origin).not.toContain('Organize/SubmitForm');
    expect(origin).not.toContain('Organize/DeleteForm');
  });

  it('FE chon-co-so: panel doc + link /to-chuc, khong CRUD/xoa, giu gioi han trung thuc', () => {
    const choose = page('chon-co-so');
    expect(choose).toContain('<OrgsClient />');
    expect(choose).toContain('href="/to-chuc"');
    expect(read(join(appRoot, 'src/components/OrgsClient.tsx'))).toContain('chưa chọn/chuyển');
    expect(choose).not.toContain('BaseCrudClient');
    expect(choose).not.toContain('Organize_SubmitForm');
    expect(choose).not.toContain('Organize_DeleteForm');
    expect(choose).not.toContain("action: 'Home_SwithOrg'");
  });

  it('FE to-chuc la nguon quan tri duy nhat: du 5 field chon-co-so cu thieu + gate sua', () => {
    const org = page('to-chuc');
    for (const f of ['Fax', 'WeChat', 'gjjgdm', 'ybxzqhCode', 'ybxzqhName']) {
      expect(count(org, `name: '${f}'`)).toBe(1);
    }
    expect(org).toContain("submitAction: 'Organize_SubmitForm'");
    expect(org).toContain("deleteAction: 'Organize_DeleteForm'");
    expect(org).toContain('editGateAllowEdit: true');
  });
});

describe('dot-2417 review18 Rehab cot audit', () => {
  it('goc RehabChargeItem/RehabChargeClassification Index co CreateTime/LastModifyTime', () => {
    for (const view of ['RehabChargeItem/Index.cshtml', 'RehabChargeClassification/Index.cshtml']) {
      const idx = hosp(`Views/${view}`);
      expect(idx).toContain("name: 'CreateTime'");
      expect(idx).toContain("name: 'LastModifyTime'");
    }
  });

  it('FE 2 trang phuc-hoi them audit hideInForm sau zt, dung 1 lan, khong vao payload', () => {
    for (const rel of ['phuc-hoi/hang-muc-phi', 'phuc-hoi/phan-loai-phi']) {
      const src = page(rel);
      expect(src).toContain("{ name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }");
      expect(src).toContain(
        "{ name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }",
      );
      expect(count(src, "name: 'CreateTime'")).toBe(1);
      expect(count(src, "name: 'LastModifyTime'")).toBe(1);
      expect(src.indexOf("name: 'zt'")).toBeLessThan(src.indexOf("name: 'CreateTime'"));
      expect(src.indexOf("name: 'CreateTime'")).toBeLessThan(
        src.indexOf("name: 'LastModifyTime'"),
      );
    }
    const fields = [
      { name: 'Name', label: 'Tên' },
      { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true },
      { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true },
    ];
    expect(formFields(fields).map((f) => f.name)).toEqual(['Name']);
    expect(tableFields(fields).map((f) => f.name)).toEqual([
      'Name',
      'CreateTime',
      'LastModifyTime',
    ]);
  });
});

describe('dot-2417 review18 khoa-phong cot UploadYB/RevokeYB', () => {
  it('goc Department Index formatter UploadYB/RevokeYB + entity int?', () => {
    const idx = hosp('Views/Department/Index.cshtml');
    expect(idx).toContain("label: 'Tải lên BHYT', name: 'UploadYB'");
    expect(idx).toContain('return "Đã tải lên"');
    expect(idx).toContain("label: 'Thu hồi khỏi BHYT', name: 'RevokeYB'");
    expect(idx).toContain('return "Đã thu hồi"');
    const entity = hosp(
      'Newtouch.HIS.Base.Infrastructure/Domain/Entity/SystemManage/SysDepartmentEntity.cs',
    );
    expect(entity).toContain('public int? UploadYB { get; set; }');
    expect(entity).toContain('public int? RevokeYB { get; set; }');
  });

  it('FE khoa-phong them 2 cot doc hideInForm truoc zt, giu rowAction ghi nguyen', () => {
    const src = page('to-chuc/khoa-phong');
    expect(src).toContain("{ name: 'UploadYB', label: 'Tải lên BHYT', hideInForm: true }");
    expect(src).toContain("{ name: 'RevokeYB', label: 'Thu hồi khỏi BHYT', hideInForm: true }");
    expect(count(src, "name: 'UploadYB'")).toBe(1);
    expect(count(src, "name: 'RevokeYB'")).toBe(1);
    expect(src.indexOf("name: 'UploadYB'")).toBeLessThan(src.indexOf("name: 'RevokeYB'"));
    expect(src.indexOf("name: 'RevokeYB'")).toBeLessThan(src.indexOf("name: 'zt'"));
    expect(src).toContain("action: 'Department_UpdateYbUpload'");
  });

  it('nhan co BHYT dung formatter goc, gia tri la/rong fallback khong bia', () => {
    expect(knownFlagCellLabel('UploadYB', 1)).toBe('Đã tải lên');
    expect(knownFlagCellLabel('UploadYB', 0)).toBe('Chưa tải lên');
    expect(knownFlagCellLabel('UploadYB', '1')).toBe('Đã tải lên');
    expect(knownFlagCellLabel('UploadYB', ' 0 ')).toBe('Chưa tải lên');
    expect(knownFlagCellLabel('RevokeYB', 1)).toBe('Đã thu hồi');
    expect(knownFlagCellLabel('RevokeYB', 0)).toBe('Chưa thu hồi');
    expect(knownFlagCellLabel('UploadYB', null)).toBeUndefined();
    expect(knownFlagCellLabel('UploadYB', undefined)).toBeUndefined();
    expect(knownFlagCellLabel('UploadYB', 2)).toBeUndefined();
    expect(knownFlagCellLabel('RevokeYB', [1])).toBeUndefined();
    expect(knownFlagCellLabel('RevokeYB', '')).toBeUndefined();
  });
});
