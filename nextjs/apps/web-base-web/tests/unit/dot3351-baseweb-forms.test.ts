import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  crudEmptyState,
  crudFieldDomId,
  crudFieldErrorId,
  hasActiveCrudFilter,
  isCrudFormDirty,
} from '@/lib/crud-form-state';

/**
 * dot-3351 slice 3/6 web-base-web vòng 2: form/validation/CRUD states.
 * Trước đây lỗi validation chỉ ở banner chung (không biết trường nào
 * sai, không focus), bảng rỗng một câu cho mọi trường hợp, lỗi tải
 * danh sách không có nút tải lại, hủy form đã sửa mất thay đổi lặng
 * lẽ. Test khóa helper thuần + wiring trong BaseCrudClient.
 */
describe('dot-3351 crud-form-state', () => {
  it('id trường/lỗi ổn định, ký tự lạ chuẩn hóa, prefix rỗng có fallback', () => {
    expect(crudFieldDomId('r1', 'Name')).toBe('r1-field-Name');
    expect(crudFieldErrorId('r1', 'Name')).toBe('r1-field-Name-error');
    expect(crudFieldDomId(':r2:', 'a b.c')).toBe('r2-field-a-b-c');
    expect(crudFieldDomId('', '')).toBe('crud-field-x');
  });

  it('dirty: nguyên văn (khoảng trắng mật khẩu cũng là thay đổi), thiếu khóa = rỗng', () => {
    expect(isCrudFormDirty(null, { a: '1' })).toBe(false);
    expect(isCrudFormDirty({ a: '1' }, { a: '1' })).toBe(false);
    expect(isCrudFormDirty({ a: '' }, {})).toBe(false);
    expect(isCrudFormDirty({ a: '2' }, { a: '1' })).toBe(true);
    expect(isCrudFormDirty({ pw: 'x ' }, { pw: 'x' })).toBe(true);
    expect(isCrudFormDirty({ a: '1', b: 'mới' }, { a: '1' })).toBe(true);
  });

  it('lọc đang hoạt động: từ khóa hoặc lệch mặc định; itemId loại trừ được', () => {
    expect(hasActiveCrudFilter('', {}, {})).toBe(false);
    expect(hasActiveCrudFilter('  ', { zt: '1' }, { zt: '1' })).toBe(false);
    expect(hasActiveCrudFilter('thuốc', {}, {})).toBe(true);
    expect(hasActiveCrudFilter('', { zt: '0' }, { zt: '1' })).toBe(true);
    expect(hasActiveCrudFilter('', { itemId: 'loại-1' }, {}, ['itemId'])).toBe(false);
    expect(hasActiveCrudFilter('', { itemId: 'loại-1', zt: '0' }, {}, ['itemId'])).toBe(true);
  });

  it('trạng thái rỗng phân loại đúng thứ tự ưu tiên', () => {
    expect(crudEmptyState({ needsType: true, loadFailed: true, hasFilter: true })).toBe('needs-type');
    expect(crudEmptyState({ needsType: false, loadFailed: true, hasFilter: true })).toBe('load-error');
    expect(crudEmptyState({ needsType: false, loadFailed: false, hasFilter: true })).toBe('filtered');
    expect(crudEmptyState({ needsType: false, loadFailed: false, hasFilter: false })).toBe('empty');
  });
});

describe('dot-3351 BaseCrudClient wiring', () => {
  const src = readFileSync('src/components/BaseCrudClient.tsx', 'utf8');

  it('validation gắn trường: failField + aria-invalid/describedby + focus, sửa thì xóa lỗi trường', () => {
    expect(src).toContain('function failField(fieldName: string, message: string)');
    expect(src).toContain('document.getElementById(crudFieldDomId(formIdPrefix, fieldName))?.focus()');
    expect(src).toContain('aria-invalid={fieldErrors[f.name] ? true : undefined}');
    expect(src).toContain('aria-describedby={fieldErrors[f.name] ? crudFieldErrorId(formIdPrefix, f.name) : undefined}');
    expect(src).toContain('id={crudFieldErrorId(formIdPrefix, f.name)}');
    // Mọi đường validation chính đều qua failField, không còn setError trần trong submitForm.
    for (const marker of [
      'failField(f.name, f.positiveInteger)',
      "failField('ItemId', 'Vui lòng chọn loại từ điển')",
      'failField(f.name, f.type ===',
      'failField(f.name, `Trường ${f.label} phải là số nguyên`)',
      'failField(f.name, `Trường ${f.label} chưa đúng định dạng email`)',
    ]) {
      expect(src).toContain(marker);
    }
    expect(src).toContain('function updateForm(next: Record<string, string>, fieldName: string)');
  });

  it('CRUD states: tải lại khi lỗi tải, xóa lọc thật, rỗng phân loại, tìm kiếm có trạng thái tải', () => {
    expect(src).toContain('const [loadFailed, setLoadFailed] = useState(false);');
    expect(src).toContain('Tải lại danh sách');
    expect(src).toContain('function clearFilter()');
    expect(src).toContain('Xóa điều kiện lọc');
    expect(src).toContain('Không tìm thấy bản ghi phù hợp với điều kiện lọc hiện tại.');
    expect(src).toContain('aria-busy={loading || undefined}');
    expect(src).toContain("{loading ? 'Đang tìm…' : 'Tìm kiếm'}");
  });

  it('dirty: chỉ báo chưa lưu + xác nhận hủy, chú thích bắt buộc tiếng Việt có dấu', () => {
    expect(src).toContain('Có thay đổi chưa lưu');
    // dot-3359: xác nhận hủy form bẩn chuyển sang hộp thoại ocean.
    expect(src).toContain('setConfirmDiscardForm(true)');
    expect(src).toContain('<OceanConfirmDialog');
    expect(src).toContain('là bắt buộc.');
  });

  it('mẫu 3: trắng/xám, một xanh #003087, không gradient/token ocean', () => {
    expect(src).toContain('bg-[#003087]');
    expect(src).toContain('bg-[#f0f4f5]');
    expect(src).toContain('[&_thead_th]:!bg-[#f0f4f5]');
    expect(src).not.toContain('gradient');
    expect(src).not.toContain('var(--his-ocean-');
    expect(src).not.toContain('bg-teal-700');
  });
});
