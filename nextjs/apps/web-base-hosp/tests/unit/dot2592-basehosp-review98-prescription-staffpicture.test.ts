import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { StaffFormPictureSchema } from '@/lib/base-api';
import { validateRegistorRead } from '@/lib/registor-submit';
import { pictureFromData } from '@/app/to-chuc/nhan-vien/staff-picture';

/**
 * dot-2592 review98 slice2 (A296 SysMedicineElectronicPrescription/
 * Index PARTIAL, A211 Staff/GetFormPicture PARTIAL, A163
 * Registor/Form PARTIAL; A208 upload + A164 GetAccessKey BLOCKED
 * không mở):
 * - A296: Index gốc sortname 'medListCodg' nhưng HOSP.API
 *   Page(r,"CreateTime desc") — VO không có CreateTime nên
 *   PagedOrder.ParseSidx bỏ cột, lưới chạy ORDER BY (SELECT NULL)
 *   phân trang không ổn định. API phải sort medListCodg như gốc.
 * - A163: GetRegistorForm/GetRegistorList chưa có validator BFF:
 *   thiếu/lệch keyValue-id tới repo FindEntity deref
 *   ety.accesskey (500 mờ) hoặc Key(r) chọn thầm một khóa; keyword
 *   '%'/'_' LIKE không escape khớp mọi dòng (repo bọc %keyword%),
 *   page/rows rác bị Page() ép thầm, org cơ sở khác bị API bỏ qua
 *   lặng lẽ (ép org phiên) trình dữ liệu sai phạm vi như đúng.
 * - A211: regex base64 cũ cho 'A'/'AB=' (không canonical, độ dài
 *   không bội 4) qua như ảnh thật tới dzqmImage; producer gốc
 *   Convert.ToBase64String luôn canonical — siết cả BFF schema
 *   lẫn UI parser, ảnh hợp lệ giữ nguyên.
 */
const root = join(process.cwd(), '..', '..', '..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');

describe('dot-2592 A296 sort lưới đơn thuốc điện tử như gốc', () => {
  it('API sort medListCodg (sortname Index gốc), không CreateTime ngoài VO', () => {
    const api = read(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Pharmacy.cs',
    );
    const block = api.slice(api.indexOf('SysMedicineElectronicPrescription_GetGridJson'));
    expect(block).toContain('Page(r, "medListCodg")');
    expect(block).not.toContain('Page(r, "CreateTime desc")');
  });
});

describe('dot-2592 A163 validateRegistorRead', () => {
  it('form: khóa hợp lệ chuẩn hóa một keyValue, field lạ bị cắt', () => {
    const payload: Record<string, unknown> = {
      keyValue: ' abc ',
      org: 'org-khac',
      accesskey: 'khong-duoc-chuyen',
    };
    expect(
      validateRegistorRead('Registor_GetRegistorForm', payload, 'org-phien'),
    ).toBeNull();
    expect(payload).toEqual({ keyValue: 'abc' });
  });

  it('form: thiếu/trắng/lệch alias/sai kiểu bị chặn tường minh', () => {
    for (const payload of [
      {},
      { keyValue: '  ' },
      { keyValue: 'a', id: 'b' },
      { keyValue: 'a', KeyValue: 'b' },
      { keyValue: ['a'] },
      { keyValue: true },
    ]) {
      expect(
        validateRegistorRead(
          'Registor_GetRegistorForm',
          { ...payload },
          'org-phien',
        ),
      ).toBe('Vui lòng chọn bản ghi đăng ký truy cập');
    }
    const agree: Record<string, unknown> = { keyValue: 'a', id: 'a' };
    expect(
      validateRegistorRead('Registor_GetRegistorForm', agree, 'org-phien'),
    ).toBeNull();
    expect(agree).toEqual({ keyValue: 'a' });
  });

  it('list: keyword escape wildcard LIKE, page/rows nguyên giữ nguyên', () => {
    const payload: Record<string, unknown> = {
      keyword: ' 50%_x[1] ',
      page: '2',
      rows: 20,
      org: 'org-phien',
      sidx: 'RegCode desc',
    };
    expect(
      validateRegistorRead('Registor_GetRegistorList', payload, 'org-phien'),
    ).toBeNull();
    expect(payload).toEqual({
      keyword: '50[%][_]x[[]1]',
      page: 2,
      rows: 20,
    });
  });

  it('list: keyword lệch alias/sai kiểu/quá dài, page/rows rác bị chặn', () => {
    for (const payload of [
      { keyword: 'a', keyWord: 'b' },
      { keyword: 5 },
      { keyword: 'x'.repeat(201) },
      { page: 0 },
      { page: '1.5' },
      { rows: 501 },
      { rows: 'abc' },
    ]) {
      expect(
        validateRegistorRead(
          'Registor_GetRegistorList',
          { ...payload },
          'org-phien',
        ),
      ).not.toBeNull();
    }
  });

  it('list: org cơ sở khác phiên bị chặn thay vì bỏ qua lặng lẽ', () => {
    expect(
      validateRegistorRead(
        'Registor_GetRegistorList',
        { org: 'org-khac' },
        'org-phien',
      ),
    ).toBe('Danh sách đăng ký truy cập chỉ đọc trong cơ sở của phiên đăng nhập');
    expect(
      validateRegistorRead(
        'Registor_GetRegistorList',
        { scopeOrganizeId: 'org-khac' },
        'org-phien',
      ),
    ).not.toBeNull();
  });
});

describe('dot-2592 A211 base64 chữ ký canonical', () => {
  const valid = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8Xw8AAwMCAO+ip1sAAAAASUVORK5CYII='; // dot-2786: PNG thật, không chỉ signature
  it('ảnh hợp lệ qua cả schema BFF lẫn parser UI', () => {
    expect(StaffFormPictureSchema.safeParse({ image: valid }).success).toBe(true);
    expect(pictureFromData({ image: valid })).toBe(valid);
    expect(pictureFromData({ image: null })).toBeNull();
  });

  it('base64 không canonical bị chặn fail-closed', () => {
    for (const bad of [
      'data:image/png;base64,A',
      'data:image/png;base64,AB=',
      'data:image/png;base64,ABCDE',
      'data:image/png;base64,AB==CD==',
      'data:image/png;base64,====',
    ]) {
      expect(StaffFormPictureSchema.safeParse({ image: bad }).success).toBe(false);
      expect(() => pictureFromData({ image: bad })).toThrow();
    }
  });
});
