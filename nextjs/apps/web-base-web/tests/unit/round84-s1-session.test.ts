import { describe, expect, it } from 'vitest';
import { validateSelfParentSubmit } from '@/lib/base-bff';

/**
 * Vòng 84 S1 web-base-web, nền 8b645e79d — residual giá trị
 * của chốt tự-cha vòng 26/80: khóa đã gom mọi biến thể fold
 * (vòng 80) nhưng giá trị mã vẫn so đúng từng ký tự sau cắt
 * khoảng trắng bao, nên cùng một bản ghi viết khác dạng vẫn
 * lách chốt và ghi chu trình một nút lên upstream:
 * - Organize/Department/ItemsType: Id là GUID, cột DB so
 *   không phân biệt hoa-thường (collation CI) và FindEntity
 *   tìm đúng bản ghi theo keyValue, nhưng ParentId viết hoa
 *   thường ngược lại với keyValue/Id lọt cả chốt BFF lẫn so
 *   sánh đúng từng ký tự phía backend (Organize/Department;
 *   ItemsType backend không tự chặn) — bản ghi thành cha của
 *   chính nó theo ngữ nghĩa DB, cây phía C# so ordinal lại
 *   coi là mồ côi.
 * - ChargeCategory: dlId/ParentId là int, backend KeyInt
 *   (int.TryParse) và Ent bind int nhận '012'/'+12' thành
 *   12, nhưng chốt BFF so chuỗi '012' với số 12 là khác nhau
 *   nên không chặn trước upstream như hợp đồng LC-019.
 * Nay giá trị mã chuẩn hóa trước khi so: hạ hoa-thường và
 * dạng nguyên thập phân (dấu +/-, số 0 dẫn đầu, số nguyên
 * JSON) về một dạng duy nhất. Cha thật khác mã, gốc
 * 0/'00'/null/false, []/0/false/null thật, tạo mới chưa có
 * mã và mã gần giống giữ nguyên đường cũ.
 *
 * Quy trình: Planning (worktree/branch riêng, phạm vi duy
 * nhất src/lib/base-bff.ts + test này, không merge/push,
 * không đụng HO71) → Review (đối chiếu Ent/KeyInt và chốt
 * tự-cha backend Organize/Department/ChargeCategory/
 * ItemsType, vòng 26/80) → Development (test đỏ trước, sửa
 * tối thiểu) → Testing (targeted vitest + hồi quy tự-cha,
 * tsc nếu RAM đủ) → Review (đọc lại diff, tiếng Việt đầy đủ
 * dấu) → Publishing (chỉ commit branch slice, parent tích
 * hợp).
 */
describe('vòng 84 S1 — tự-cha biến thể giá trị mã fail-closed', () => {
  it('ParentId GUID khác hoa-thường với keyValue/Id vẫn là tự-cha', () => {
    expect(
      validateSelfParentSubmit('Organize_SubmitForm', {
        keyValue: '6D5752A7-234A-403E-AA1C-DF8B45D3469F',
        entity: { ParentId: '6d5752a7-234a-403e-aa1c-df8b45d3469f' },
      }),
    ).toContain('Cơ sở cha không thể chọn chính bản ghi làm cấp cha');
    expect(
      validateSelfParentSubmit('Department_SubmitForm', {
        entity: {
          Id: 'khoa-abc-123',
          ParentId: 'KHOA-ABC-123',
        },
      }),
    ).toContain('Khoa cha không thể chọn chính bản ghi làm cấp cha');
    expect(
      validateSelfParentSubmit('ItemsType_SubmitForm', {
        keyValue: 'Loai-AbC',
        Entity: { ParentId: 'loai-abc' },
      }),
    ).toContain('Loại cha không thể chọn chính bản ghi làm cấp cha');
  });

  it('dlId nguyên viết khác dạng (012/+12/số) vẫn là tự-cha', () => {
    for (const payload of [
      { keyValue: '012', entity: { ParentId: 12 } },
      { keyValue: '+12', entity: { ParentId: '12' } },
      { keyValue: 12, entity: { ParentId: '012' } },
      { entity: { dlId: '0012', ParentId: '+12' } },
      { 'key-value': ' 012 ', Entity: { 'parent-id': 12 } },
    ]) {
      expect(
        validateSelfParentSubmit('ChargeCategory_SubmitForm', payload),
        JSON.stringify(payload),
      ).toContain('Phân loại cha không thể chọn chính bản ghi làm cấp cha');
    }
  });

  it('cha thật, gốc 0/00/null/false và []/0/false/null thật giữ nguyên', () => {
    expect(
      validateSelfParentSubmit('Organize_SubmitForm', {
        keyValue: '6d5752a7-234a-403e-aa1c-df8b45d3469f',
        entity: {
          ParentId: 'AAAAAAAA-1111-2222-3333-444444444444',
          items: [],
          checkstate: 0,
          active: false,
          note: null,
        },
      }),
    ).toBeNull();
    expect(
      validateSelfParentSubmit('ChargeCategory_SubmitForm', {
        keyValue: '012',
        entity: { ParentId: 13 },
      }),
    ).toBeNull();
    for (const parentId of ['0', '00', '+0', 0, null, false]) {
      expect(
        validateSelfParentSubmit('Department_SubmitForm', {
          keyValue: 'khoa-1',
          entity: { Id: 'khoa-1', ParentId: parentId },
        }),
        String(parentId),
      ).toBeNull();
    }
    // Tạo mới chưa có mã: ParentId bất kỳ không phải tự-cha.
    expect(
      validateSelfParentSubmit('ItemsType_SubmitForm', {
        entity: { ParentId: 'loai-cha' },
      }),
    ).toBeNull();
    // Mã gần giống nhưng khác thật không bị gom nhầm.
    expect(
      validateSelfParentSubmit('Department_SubmitForm', {
        keyValue: 'khoa-abc-123',
        entity: { ParentId: 'KHOA-ABC-124' },
      }),
    ).toBeNull();
  });
});
