// dot-2415 (review 17/100, cum AntibioticType A001/A002 + ke thua
// A359-A361): master-detail loai khang sinh dung goc Web MVC.
// Goc Views/AntibioticType/AntibioticTypeQuerry.cshtml: trai
// SelectGridList?typelevel=1 (Them/Sua/Xoa cap 1), chon dong cap 1 ->
// phai DetailList SelectGridList?typelevel=2 {parentId: Id cap 1},
// F3 them cap 2 (bat buoc chon nhom lon: "Vui lòng chọn nhóm lớn
// trước"), F4 sua cap 2, F6 xoa cap 2, confirm xoa canh bao thuoc da
// gan phan loai phai dat lai; xoa/sua cap 1 xong clear DetailList.
// Form AntibioticTypeSettingForm.cshtml: typelevel la label theo luoi
// (1/2, khong select), parentId hidden theo nhom lon, typeName bat
// buoc, qxjb select 0/1/2, qxjbmc = text option; sua nap GetById.
// Controller SelectGridList(typelevel,parentId) ->
// GetValidListByOrg(org,typelevel,parentId): zt='1', cap 1
// parentId IS NULL, cap 2 parentId=@parentId, order typeName.
// HOSP.API da du contract (validate typelevel 1/2, cap 1 ep
// parentId=null, cap 2 bat buoc cha, suy qxjbmc, DeleteData zt=0
// theo org session) — khong sua backend.
// Next cu: 1 BaseCrudClient fixedParams typelevel=1 -> cap 2 tao duoc
// qua select typelevel/parent nhung khong xem/sua/xoa duoc o dau.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import {
  antibioticFormFromData,
  antibioticRowsFromData,
  buildAntibioticSubmitPayload,
  QXJB_OPTIONS,
} from '../../src/lib/antibiotic-type';

const unitDir = dirname(fileURLToPath(import.meta.url));
const appRoot = join(unitDir, '../..');
const repoRoot = join(appRoot, '../../..');
const read = (p: string) => readFileSync(p, 'utf8');
const app = (rel: string) => read(join(appRoot, rel));
const hosp = (rel: string) => read(
    rel.startsWith('Newtouch.')
      ? join(repoRoot, 'Newtouch.HIS.Base', rel)
      : join(appRoot, 'fixtures/x34-web-snapshot', rel),
  );

const row1 = {
  Id: 'g1',
  typeName: 'Beta-lactam',
  typelevel: '1',
  qxjb: '1',
  qxjbmc: 'Thuốc dùng hạn chế',
  parentId: null,
};
const row2 = {
  Id: 'c1',
  typeName: 'Penicillin',
  typelevel: '2',
  qxjb: '0',
  qxjbmc: 'Thuốc dùng không hạn chế',
  parentId: 'g1',
};

describe('dot-2415 antibiotic master-detail: spec goc', () => {
  it('view/controller/API goc: 2 luoi, F3/F4/F6, form label+hidden parent', () => {
    const query = hosp(
      'Views/AntibioticType/AntibioticTypeQuerry.cshtml',
    );
    expect(query).toContain('url: "/AntibioticType/SelectGridList?typelevel=1"');
    expect(query).toContain('url: "/AntibioticType/SelectGridList?typelevel=2"');
    expect(query).toContain('data: { parentId: rowdata.Id }');
    expect(query).toContain('caption: "Phân loại chi tiết kháng sinh"');
    expect(query).toContain('$.modalAlert("Vui lòng chọn nhóm lớn trước", \'warning\');');
    expect(query).toContain('AntibioticTypeForm("", "2", parentId);');
    expect(query).toContain('gridEditRow("2");');
    expect(query).toContain('DropType("2");');
    expect(query).toContain(
      'Sau khi xóa,thuốc kháng sinh đã đặt phân loại này cần đặt lại.',
    );
    expect(query).toContain('$("#DetailList").clearGridData();');
    const form = hosp(
      'Views/AntibioticType/AntibioticTypeSettingForm.cshtml',
    );
    expect(form).toContain('<label id="typelevel" name="typelevel">Phân loại cấp 1</label>');
    expect(form).toContain('<input type="hidden" id="parentId" />');
    expect(form).toContain('data.parentId = pId;');
    expect(form).toContain('data.typelevel = tlevel;');
    expect(form).toContain("data.qxjbmc = $('#qxjb').find(\"option:selected\").text();");
    expect(form).toContain('$.modalAlert("Vui lòng nhập tên phân loại", "warning");');
    const ctrl = hosp(
      'Controllers/PharmacyDrugStorage/AntibioticTypeController.cs',
    );
    expect(ctrl).toContain('SelectGridList(string typelevel, string parentId = null)');
    expect(ctrl).toContain('GetValidListByOrg(OrganizeId, typelevel, parentId)');
    const repo = hosp(
      'Newtouch.HIS.Base.Infrastructure/Repository/PharmacyDrugStorage/SysMedicineAntibioticTypeRepo.cs',
    );
    expect(repo).toContain("where zt='1' and OrganizeId=@OrganizeId");
    expect(repo).toContain('and parentId IS NULL');
    expect(repo).toContain('and parentId = @parentId');
    const api = hosp(
      'Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Pharmacy.cs',
    );
    expect(api).toContain('AntibioticType_SelectGridList');
    expect(api).toContain('entity.parentId = null;');
    expect(api).toContain('throw Fail("Vui lòng chọn nhóm lớn trước");');
  });

  it('chon-co-so/panel tra cuu co so: giu nguyen gioi han trung thuc (khong defect moi vong nay)', () => {
    const page = app('src/app/chon-co-so/page.tsx');
    // Panel chi doc OrgsClient + CRUD quan tri rieng; SwithOrg van
    // BLOCKED (A082), khong nut chon gia. Residual P2 review16 (CRUD
    // trung thieu 5 field + nut xoa) khong nam trong cum dot-2415.
    expect(page).toContain('<OrgsClient />');
    // dot-2559: ghi chu trung thuc nam o OrgsClient theo du lieu that.
    expect(app('src/components/OrgsClient.tsx')).toContain('chưa chọn/chuyển');
    expect(page).not.toContain("action: 'Home_SwithOrg'");
  });
});

describe('dot-2415 antibiotic parser fail-closed', () => {
  it('cap 1/cap 2 hop le, rong that giu nguyen', () => {
    expect(antibioticRowsFromData({ rows: [row1], total: 1, page: 1, records: 1 }, '1')).toEqual([
      { ...row1, parentId: '' },
    ]);
    expect(antibioticRowsFromData({ rows: [row2], total: 1, page: 1, records: 1 }, '2', 'g1')).toEqual([row2]);
    expect(antibioticRowsFromData({ rows: [], total: 0, page: 1, records: 0 }, '1')).toEqual([]);
    expect(antibioticRowsFromData({ rows: [], total: 0, page: 1, records: 0 }, '2', 'g1')).toEqual([]);
  });

  it('dong lech cap/cha, qxjb ngoai 0-2, trung Id, thieu ten -> nem loi', () => {
    const bad: Array<[unknown, '1' | '2', string?]> = [
      [{ rows: [{ ...row1, typelevel: '2' }] }, '1'],
      [{ rows: [{ ...row1, parentId: 'g0' }] }, '1'],
      [{ rows: [{ ...row2, parentId: 'g9' }] }, '2', 'g1'],
      [{ rows: [{ ...row2, parentId: null }] }, '2', 'g1'],
      [{ rows: [{ ...row1, qxjb: '3' }] }, '1'],
      [{ rows: [{ ...row1, qxjb: 1 }] }, '1'],
      [{ rows: [{ ...row1, typeName: '  ' }] }, '1'],
      [{ rows: [{ ...row1, Id: '' }] }, '1'],
      [{ rows: [row1, row1] }, '1'],
      [{ rows: [null] }, '1'],
      [null, '1'],
      [{}, '1'],
      [{ rows: 'x' }, '1'],
      [{ rows: [row2] }, '2'],
    ];
    for (const [data, level, parentId] of bad) {
      expect(() => antibioticRowsFromData(data, level, parentId)).toThrow();
    }
  });

  it('GetById form: khop cap/cha moi nap, lech thi nem (khong ghi de)', () => {
    expect(antibioticFormFromData(row2, '2', 'g1')).toEqual({
      Id: 'c1',
      typeName: 'Penicillin',
      qxjb: '0',
    });
    expect(() => antibioticFormFromData(row2, '1')).toThrow();
    expect(() => antibioticFormFromData(row2, '2', 'g9')).toThrow();
    expect(() => antibioticFormFromData(null, '1')).toThrow();
    expect(() => antibioticFormFromData({ ...row1, qxjb: '9' }, '1')).toThrow();
  });

  it('payload submit dung form goc: cap ep theo luoi, cha ep theo nhom lon', () => {
    expect(QXJB_OPTIONS.map((o) => o.value)).toEqual(['0', '1', '2']);
    expect(
      buildAntibioticSubmitPayload({ level: '1', typeName: '  Nhóm A ', qxjb: '2' }),
    ).toEqual({
      entity: {
        typeName: 'Nhóm A',
        typelevel: '1',
        qxjb: '2',
        qxjbmc: 'Thuốc sử dụng đặc biệt',
        parentId: null,
      },
    });
    expect(
      buildAntibioticSubmitPayload({
        keyValue: 'c1',
        level: '2',
        parentId: 'g1',
        typeName: 'Penicillin',
        qxjb: '0',
      }),
    ).toEqual({
      keyValue: 'c1',
      entity: {
        Id: 'c1',
        typeName: 'Penicillin',
        typelevel: '2',
        qxjb: '0',
        qxjbmc: 'Thuốc dùng không hạn chế',
        parentId: 'g1',
      },
    });
    expect(() =>
      buildAntibioticSubmitPayload({ level: '2', typeName: 'X', qxjb: '0' }),
    ).toThrow('Vui lòng chọn nhóm lớn trước');
    expect(() =>
      buildAntibioticSubmitPayload({ level: '1', typeName: ' ', qxjb: '0' }),
    ).toThrow('Vui lòng nhập tên phân loại');
    expect(() =>
      buildAntibioticSubmitPayload({ level: '1', typeName: 'X', qxjb: '7' }),
    ).toThrow();
  });
});

describe('dot-2415 antibiotic wiring trang', () => {
  it('page dung client master-detail, khong con BaseCrud cap 1 don', () => {
    const page = app('src/app/du-lieu-co-ban/loai-khang-sinh/page.tsx');
    expect(page).toContain('AntibioticTypeClient');
    expect(page).not.toContain("from '@/components/BaseCrudClient'");
    expect(page).not.toContain("fixedParams: { typelevel: '1' }");
    const client = app(
      'src/app/du-lieu-co-ban/loai-khang-sinh/AntibioticTypeClient.tsx',
    );
    expect(client).toContain("action: 'AntibioticType_SelectGridList'");
    expect(client).toContain("typelevel: '1'");
    expect(client).toContain("typelevel: '2'");
    expect(client).toContain('parentId: parent.Id');
    expect(client).toContain("action: 'AntibioticType_GetById'");
    expect(client).toContain("action: 'AntibioticType_SubmitForm_AntibioticType'");
    expect(client).toContain("action: 'AntibioticType_DeleteData'");
    expect(client).toContain('Phân loại chi tiết kháng sinh');
    expect(client).toContain('Vui lòng chọn nhóm lớn trước');
    expect(client).toContain(
      'Sau khi xóa, thuốc kháng sinh đã đặt phân loại này cần đặt lại.',
    );
    // typelevel la label theo panel, khong select tay cap/cha lech goc
    expect(client).not.toContain("optionsAction: 'AntibioticType_SelectGridList'");
    expect(client).not.toContain('Nhóm lớn cha (khi cấp 2)');
  });
});
