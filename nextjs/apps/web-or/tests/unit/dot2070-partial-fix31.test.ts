import { describe, expect, it } from 'vitest';
import {
  actionSuccessText,
  departmentOptionsFromRows,
  departmentText,
  firstNonEmptyText,
  operatorGreetingText,
  operatorShellText,
  plainCellText,
  userZtSuffix,
} from '@/lib/or-lookup';

/** dot-2070: helper hiển thị OR String(rác) hiện '[object Object]'/'true'/khớp giả. */
describe('dot-2070 OR text hiển thị rác như thiếu', () => {
  it('plainCellText: object/mảng/bool/Infinity -> —, chuỗi/số hữu hạn giữ nguyên văn', () => {
    expect(plainCellText({ x: 1 })).toBe('—');
    expect(plainCellText(['Khoa Noi'])).toBe('—');
    expect(plainCellText(true)).toBe('—');
    expect(plainCellText(false)).toBe('—');
    expect(plainCellText(Infinity)).toBe('—');
    expect(plainCellText(' 00123 ')).toBe(' 00123 ');
    expect(plainCellText(0)).toBe('0');
    expect(plainCellText('Infinity')).toBe('Infinity');
  });

  it('department/operator/firstNonEmpty: rác không chặn fallback thật', () => {
    expect(departmentText(['Khoa Noi'], 'KS01')).toBe('KS01');
    expect(departmentText('Khoa Noi', { x: 1 })).toBe('Khoa Noi');
    expect(departmentText(true, Infinity)).toBe('—');
    expect(operatorShellText(['NV01'], 'Nguyen Van A')).toBe('Nguyen Van A');
    expect(operatorGreetingText({ x: 1 }, 'NV01')).toBe('NV01');
    expect(firstNonEmptyText(['loi'], true, 'Loi that')).toBe('Loi that');
    expect(actionSuccessText({ x: 1 }, ['D01'], 'S01')).toBe('Số đăng ký: S01');
    expect(departmentOptionsFromRows([
      { departmentCode: ['KS01'], departmentName: 'Khoa gia' },
      { departmentCode: 'KS02', departmentName: ['Khoa Nhi'] },
      { departmentCode: 'KS02', departmentName: 'Khoa Nhi that' },
    ])).toEqual([{ code: 'KS02', name: 'Khoa Nhi that' }]);
  });

  it('userZtSuffix: bool .NET giữ, mảng/object/Infinity không thành trạng thái giả', () => {
    expect(userZtSuffix(true)).toBe(' (Đang dùng)');
    expect(userZtSuffix(false)).toBe(' (Ngừng dùng)');
    expect(userZtSuffix(['1'])).toBe('');
    expect(userZtSuffix({ x: 1 })).toBe('');
    expect(userZtSuffix(Infinity)).toBe('');
    expect(userZtSuffix('9')).toBe(' (Mã 9 (chưa xác minh ý nghĩa))');
  });
});
