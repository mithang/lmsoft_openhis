import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  validateAntibioticTypeDelete,
  validateAntibioticTypeRead,
  validateAntibioticTypeSubmit,
} from '@/lib/antibiotic-type-submit';
import { validateCommonLibrarySync } from '@/lib/common-library-submit';

/**
 * dot-2594 review99 slice1 (A359 AntibioticType/Index,
 * A360 AntibioticType/Form, A371 CommonLibrary/Form — kế thừa
 * ControllerBase, view thật AntibioticTypeQuerry/
 * AntibioticTypeSettingForm + CommonLibrary/Index 5 tab):
 * - Validator kháng sinh (dot-2497) chỉ kiểm field đã biết:
 *   field lạ top/entity lọt Ent bỏ qua lặng lẽ (báo thành công
 *   mà không ghi), typeName trùng khác case lệch giá trị cả
 *   hai cùng lên upstream (.NET bind lấy khóa cuối), audit/
 *   identity chỉ trông cậy sanitize, khóa/cha/tên không cap
 *   (tên dài tới 200k sanitize -> lỗi cột DB 500 thay 400).
 *   Nay allowlist gốc + cắt audit + gộp khóa trùng khác case
 *   về một khóa canonical + cap 200 (tiền lệ dot-2593).
 * - Đọc SelectGridList/GetById/GetSelectJson: param lạ cắt,
 *   khóa canonical một khóa, cap khóa/cha.
 * - CommonLibrary_Sync: Type trùng khác case lệch giá trị
 *   chỉ đọc khóa đầu, field lạ lọt upstream; nay chặn/gộp
 *   canonical + cắt audit như submit.
 * - UI loai-khang-sinh: 2 panel cấp 1/cấp 2 nút Thêm mới/
 *   Sửa/Xóa trùng tên truy cập; form Tên phân loại thiếu
 *   required/maxLength, lỗi invalid-save không gắn với ô
 *   nhập (residual r98 sentinel chưa exercised).
 * Không upstream/DB/login/ghi/build.
 */

const long = (n: number) => 'x'.repeat(n);
const level1 = {
  typeName: 'Beta-lactam',
  typelevel: '1',
  qxjb: '1',
  qxjbmc: 'Thuốc dùng hạn chế',
};

describe('dot2594 A359/A360 submit allowlist/audit/canonical/cap', () => {
  it('hợp lệ: gộp trùng khác case khớp giá trị, cắt audit, một khóa canonical', () => {
    const payload: Record<string, unknown> = {
      KeyValue: ' k1 ',
      id: 'k1',
      OrganizeId: 'org-gia',
      CreatorCode: 'gia',
      entity: {
        ID: 'k1',
        TypeName: ' Beta-lactam ',
        typename: 'Beta-lactam',
        TYPELEVEL: 1,
        Qxjb: '1',
        qxjbmc: 'Thuốc dùng hạn chế',
        zt: 1,
        LastModifierCode: 'gia',
        CreateTime: '2000-01-01',
      },
    };
    expect(validateAntibioticTypeSubmit(payload)).toBeNull();
    expect(payload).toEqual({
      keyValue: 'k1',
      entity: {
        Id: 'k1',
        typeName: 'Beta-lactam',
        typelevel: '1',
        qxjb: '1',
        qxjbmc: 'Thuốc dùng hạn chế',
        zt: '1',
      },
    });
  });

  it('tạo cấp 2 hợp lệ giữ parentId canonical; Entity khác case gộp về entity', () => {
    const payload: Record<string, unknown> = {
      Entity: { ...level1, typelevel: '2', ParentId: ' grp-1 ' },
    };
    expect(validateAntibioticTypeSubmit(payload)).toBeNull();
    expect(payload).toEqual({
      entity: { ...level1, typelevel: '2', parentId: 'grp-1' },
    });
  });

  it('field lạ top/entity, Entity+entity trùng, typeName trùng lệch giá trị -> chặn', () => {
    expect(
      validateAntibioticTypeSubmit({ entity: { ...level1 }, foo: 'x' }),
    ).not.toBeNull();
    expect(
      validateAntibioticTypeSubmit({ entity: { ...level1, px: 1 } }),
    ).not.toBeNull();
    expect(
      validateAntibioticTypeSubmit({
        entity: { ...level1 },
        Entity: { ...level1 },
      }),
    ).not.toBeNull();
    expect(
      validateAntibioticTypeSubmit({
        entity: { ...level1, TypeName: 'Nhóm khác' },
      }),
    ).not.toBeNull();
  });

  it('cap 200: typeName/khóa/parentId dài hơn -> chặn', () => {
    expect(
      validateAntibioticTypeSubmit({
        entity: { ...level1, typeName: long(201) },
      }),
    ).not.toBeNull();
    expect(
      validateAntibioticTypeSubmit({
        keyValue: long(201),
        entity: { Id: long(201), ...level1 },
      }),
    ).not.toBeNull();
    expect(
      validateAntibioticTypeSubmit({
        entity: { ...level1, typelevel: '2', parentId: long(201) },
      }),
    ).not.toBeNull();
    expect(
      validateAntibioticTypeSubmit({
        entity: { ...level1, typeName: long(200) },
      }),
    ).toBeNull();
  });
});

describe('dot2594 A359/A360 delete/read allowlist/canonical/cap', () => {
  it('xóa hợp lệ canonical Id/keyValue/entity.Id, cắt audit', () => {
    const payload: Record<string, unknown> = {
      ID: 'k1',
      KeyValue: 'k1',
      OrganizeId: 'org-gia',
      entity: { id: 'k1', CreatorCode: 'gia' },
    };
    expect(validateAntibioticTypeDelete(payload)).toBeNull();
    expect(payload).toEqual({
      Id: 'k1',
      keyValue: 'k1',
      entity: { Id: 'k1' },
    });
  });

  it('xóa field lạ top/entity, khóa quá dài -> chặn', () => {
    expect(validateAntibioticTypeDelete({ Id: 'k1', foo: 1 })).not.toBeNull();
    expect(
      validateAntibioticTypeDelete({ Id: 'k1', entity: { Id: 'k1', zt: '0' } }),
    ).not.toBeNull();
    expect(validateAntibioticTypeDelete({ Id: long(201) })).not.toBeNull();
  });

  it('đọc: param lạ cắt, khóa canonical một khóa, cap khóa/cha', () => {
    const grid: Record<string, unknown> = {
      TypeLevel: '2',
      ParentId: ' grp-1 ',
      keyword: 'x',
      OrganizeId: 'org-gia',
    };
    expect(
      validateAntibioticTypeRead('AntibioticType_SelectGridList', grid),
    ).toBeNull();
    expect(grid).toEqual({ typelevel: '2', parentId: 'grp-1' });

    const byId: Record<string, unknown> = { ID: 'k1', foo: 'x' };
    expect(validateAntibioticTypeRead('AntibioticType_GetById', byId)).toBeNull();
    expect(byId).toEqual({ Id: 'k1' });
    expect(
      validateAntibioticTypeRead('AntibioticType_GetById', { Id: long(201) }),
    ).not.toBeNull();

    const select: Record<string, unknown> = { ParentId: '', foo: 1 };
    expect(
      validateAntibioticTypeRead('AntibioticType_GetSelectJson', select),
    ).toBeNull();
    expect(select).toEqual({ parentId: '' });
    expect(
      validateAntibioticTypeRead('AntibioticType_GetSelectJson', {
        parentId: long(201),
      }),
    ).not.toBeNull();
  });
});

describe('dot2594 A371 CommonLibrary_Sync allowlist/canonical', () => {
  it('hợp lệ: Type/idList trùng khác case khớp gộp canonical, cắt audit', () => {
    const payload: Record<string, unknown> = {
      Type: 'yp',
      type: 'yp',
      IdList: [3, 1],
      idList: [3, 1],
      OrganizeId: '*',
      CreatorCode: 'gia',
    };
    expect(validateCommonLibrarySync(payload)).toBeNull();
    expect(payload).toEqual({ Type: 'yp', idList: [3, 1] });
  });

  it('field lạ, Type/idList trùng lệch giá trị -> chặn', () => {
    expect(
      validateCommonLibrarySync({ Type: 'yp', idList: [1], foo: 'x' }),
    ).not.toBeNull();
    expect(
      validateCommonLibrarySync({ Type: 'yp', type: 'hc', idList: [1] }),
    ).not.toBeNull();
    expect(
      validateCommonLibrarySync({ Type: 'yp', idList: [1], IdList: [2] }),
    ).not.toBeNull();
  });
});

describe('dot2594 A359/A360 UI a11y form/panel', () => {
  const src = readFileSync(
    join(
      process.cwd(),
      'src/app/du-lieu-co-ban/loai-khang-sinh/AntibioticTypeClient.tsx',
    ),
    'utf8',
  );

  it('nút 2 panel phân biệt tên truy cập cấp 1/cấp 2', () => {
    for (const label of [
      'Thêm mới nhóm lớn cấp 1',
      'Sửa nhóm lớn cấp 1',
      'Xóa nhóm lớn cấp 1',
      'Thêm mới phân loại cấp 2',
      'Sửa phân loại cấp 2',
      'Xóa phân loại cấp 2',
    ]) {
      expect(src).toContain(`aria-label="${label}"`);
    }
  });

  it('Tên phân loại required/maxLength 200 + lỗi invalid gắn aria-describedby', () => {
    expect(src).toContain('required');
    expect(src).toContain('aria-required="true"');
    expect(src).toContain('maxLength={200}');
    expect(src).toContain('aria-describedby={formError ?');
    expect(src).toContain('id="antibiotic-type-name-error"');
  });
});
