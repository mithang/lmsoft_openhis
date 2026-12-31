import { describe, expect, it } from 'vitest';
import {
  validateBasePagination,
  validateDrugUsageNameByteLimit,
  validateSelfParentSubmit,
} from '@/lib/base-bff';

/**
 * Vòng 80 S1 web-base-web, nền 61d6bd690 — họ lân cận chưa đóng
 * của vòng 71-79 (fold biến thể khóa, fail-open): ba chốt BFF
 * trong base-bff.ts vẫn đọc khóa chứa đúng chính tả chữ thường
 * (`entity`, `page`, `rows`, `pagination`) trong khi backend
 * BaseRequest (Newtonsoft) bind property không phân biệt
 * hoa-thường, nên `Entity`/`Page`/`Pagination` trình kèm vẫn
 * vào đúng property phía HOSP.API mà validator không nhìn thấy:
 * - validateSelfParentSubmit (LC-019): {Entity:{Id,ParentId
 *   trùng}} lách chốt tự-cha, ghi chu trình một nút.
 * - validateDrugUsageNameByteLimit (LC-055): {Entity:{yfmc
 *   vượt 50 byte}} lách trần byte, lỗi cắt cụt DB lại bị báo
 *   sai thành lỗi kết nối.
 * - validateBasePagination (dot-3353): {Page:-1}/{Pagination:
 *   {page hỏng}} lách chốt 400, backend lặng lẽ kẹp về trang
 *   mặc định khác trang client xin.
 * Khóa trùng hai biến thể (entity cạnh Entity, page cạnh Page
 * lệch giá trị) cũng mơ hồ vì binder lấy biến thể ghi sau
 * thắng trong khi validator chỉ xét một phía. Nay cả ba chốt
 * gom mọi khóa fold mở rộng như vòng 74/76/77/78/79 (foldIdentityKey
 * sẵn trong file: NFKC, ký tự vô hình, dấu phân cách, đồng
 * dạng, dấu tổ hợp, leet) và xét mọi hộp biến thể; phân trang
 * biến thể nhất quán gom về khóa canonical, lệch nhau thì lỗi
 * tường minh. Khóa nghiệp vụ gần giống (entity2, page2,
 * yfmc2) và giá trị thật []/false/null/0 giữ nguyên.
 *
 * Quy trình: Planning (worktree/branch riêng, phạm vi duy
 * nhất src/lib/base-bff.ts + test này, không merge/push,
 * không Shell.tsx) → Review (đối chiếu BaseRequest.cs/
 * BaseController.cs phía backend: bind không phân biệt
 * hoa-thường, Ent overlay/ExtraToken OrdinalIgnoreCase) →
 * Development (test đỏ trước, sửa tối thiểu) → Testing
 * (targeted vitest + hồi quy pagination/LC-055/LC-019, tsc
 * nếu RAM đủ) → Review (đọc lại diff, tiếng Việt đầy đủ dấu)
 * → Publishing (chỉ commit branch slice, parent tích hợp).
 */

const LONG_YFMC = 'á'.repeat(26); // 52 byte UTF-8, vượt varchar(50)

describe('vòng 80 S1 — chốt tự-cha gom biến thể khóa entity (LC-019)', () => {
  it('Entity/ENTITY/ent1ty tự-cha bị chặn như entity', () => {
    for (const boxKey of ['Entity', 'ENTITY', 'ent1ty', 'entity ', 'ｅntity']) {
      expect(
        validateSelfParentSubmit('ItemsType_SubmitForm', {
          [boxKey]: { Id: 'zzfake-cha', ParentId: 'zzfake-cha' },
        }),
        boxKey,
      ).toContain('không thể chọn chính bản ghi làm cấp cha');
    }
  });

  it('entity hợp lệ cạnh Entity tự-cha vẫn chặn (binder lấy biến thể ghi sau)', () => {
    expect(
      validateSelfParentSubmit('Department_SubmitForm', {
        entity: { Id: 'khoa-1', ParentId: 'khoa-cha' },
        Entity: { Id: 'khoa-1', ParentId: 'khoa-1' },
      }),
    ).toContain('Khoa cha không thể chọn chính bản ghi làm cấp cha');
    expect(
      validateSelfParentSubmit('Department_SubmitForm', {
        Entity: { Id: 'khoa-1', ParentId: 'khoa-1' },
        entity: { Id: 'khoa-1', ParentId: 'khoa-cha' },
      }),
    ).not.toBeNull();
  });

  it('biến thể fold của keyValue/dlId/parentId cũng xét', () => {
    expect(
      validateSelfParentSubmit('ChargeCategory_SubmitForm', {
        'key-value': '12',
        Entity: { 'dl-id': 12, 'parent-id': 12 },
      }),
    ).toContain('Phân loại cha không thể chọn chính bản ghi làm cấp cha');
    expect(
      validateSelfParentSubmit('Organize_SubmitForm', {
        keyValue: 'co-so-1',
        entity: { Id: 'co-so-1', parent1d: 'co-so-1' },
      }),
    ).not.toBeNull();
  });

  it('cha thật, gốc 0/null/false, [] và khóa gần giống giữ nguyên', () => {
    expect(
      validateSelfParentSubmit('ItemsType_SubmitForm', {
        Entity: { Id: 'zzfake-con', ParentId: 'zzfake-cha', items: [] },
      }),
    ).toBeNull();
    for (const parentId of ['0', null, false, 0]) {
      expect(
        validateSelfParentSubmit('ItemsType_SubmitForm', {
          keyValue: 'zzfake-cha',
          Entity: { Id: 'zzfake-cha', ParentId: parentId, checkstate: 0 },
        }),
      ).toBeNull();
    }
    // entity2 không phải hộp entity của backend, không xét.
    expect(
      validateSelfParentSubmit('ItemsType_SubmitForm', {
        entity2: { Id: 'zzfake-cha', ParentId: 'zzfake-cha' },
      }),
    ).toBeNull();
  });
});

describe('vòng 80 S1 — trần byte yfmc gom biến thể khóa entity (LC-055)', () => {
  it('Entity/ENTITY/ent1ty mang yfmc vượt byte bị chặn', () => {
    for (const boxKey of ['Entity', 'ENTITY', 'ent1ty', 'entity\u200b']) {
      const error = validateDrugUsageNameByteLimit({
        [boxKey]: { yfmc: LONG_YFMC },
      });
      expect(error, boxKey).toContain('tối đa 50 byte');
    }
  });

  it('entity ngắn cạnh Entity dài vẫn chặn; biến thể yf-mc cũng chặn', () => {
    expect(
      validateDrugUsageNameByteLimit({
        entity: { yfmc: 'Uống' },
        Entity: { yfmc: LONG_YFMC },
      }),
    ).toContain('tối đa 50 byte');
    expect(
      validateDrugUsageNameByteLimit({ Entity: { 'yf-mc': LONG_YFMC } }),
    ).toContain('tối đa 50 byte');
  });

  it('tên trong giới hạn, giá trị thật và khóa gần giống giữ nguyên', () => {
    const payload = {
      Entity: { yfmc: 'Uống thuốc', items: [], active: false, note: null, px: 0 },
      entity2: { yfmc: LONG_YFMC },
    };
    expect(validateDrugUsageNameByteLimit(payload)).toBeNull();
    expect(
      validateDrugUsageNameByteLimit({ entity: { yfmc2: LONG_YFMC } }),
    ).toBeNull();
    expect(validateDrugUsageNameByteLimit({ Entity: 'Uống' })).toBeNull();
    expect(validateDrugUsageNameByteLimit({})).toBeNull();
  });
});

describe('vòng 80 S1 — phân trang gom biến thể khóa page/rows/pagination', () => {
  it('Page/ROWS/Pagination hỏng bị chặn như khóa canonical', () => {
    for (const bad of [
      { Page: -1 },
      { Page: 'abc' },
      { ROWS: 0 },
      { Rows: '1.5' },
      { p4ge: 0 },
      { Pagination: { page: 'abc' } },
      { Pagination: { rows: 0 } },
      { pagination: { Page: 0 } },
      { pagination: { ROWS: -5 } },
      { Pagination: 'page=1' },
    ]) {
      expect(
        validateBasePagination({ ...bad }),
        JSON.stringify(bad),
      ).not.toBeNull();
    }
  });

  it('biến thể trùng lệch giá trị là mơ hồ -> lỗi; nhất quán gom canonical', () => {
    expect(validateBasePagination({ page: 1, Page: 2 })).not.toBeNull();
    expect(
      validateBasePagination({ pagination: { page: 1 }, Pagination: { page: 2 } }),
    ).not.toBeNull();
    const consistent: Record<string, unknown> = { page: '2', Page: 2, Rows: '20' };
    expect(validateBasePagination(consistent)).toBeNull();
    expect(consistent).toEqual({ page: 2, rows: 20 });
    const nested: Record<string, unknown> = { Pagination: { Page: '3', rows: 15 } };
    expect(validateBasePagination(nested)).toBeNull();
    expect(nested).toEqual({ pagination: { page: 3, rows: 15 } });
  });

  it('vắng mặt, giá trị thật []/false/null/0 và khóa gần giống giữ nguyên', () => {
    const payload: Record<string, unknown> = {
      keyword: '',
      flag: false,
      zero: 0,
      items: [],
      note: null,
      page2: 'abc',
      pageSize: 0,
    };
    expect(validateBasePagination(payload)).toBeNull();
    expect(payload).toEqual({
      keyword: '',
      flag: false,
      zero: 0,
      items: [],
      note: null,
      page2: 'abc',
      pageSize: 0,
    });
    const ok: Record<string, unknown> = { page: 1, rows: 15 };
    expect(validateBasePagination(ok)).toBeNull();
    expect(ok).toEqual({ page: 1, rows: 15 });
  });
});
