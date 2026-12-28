import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { displayMenuLabel } from '../../src/lib/dynamic-menu';

// dot-3053 pilot live bù vòng 51-75: union merge sau dot-3048 làm
// rơi dạng khóa suy từ nhãn có dấu, scanner dấu + khóa dot3048 đỏ
// 4 test ở vòng 75. Khóa hồi quy: nhãn nhóm/bí danh (kể cả nhóm
// dot-3050) vẫn tra được từ tên DB không dấu, mã không chứa khóa
// không dấu viết thẳng.
describe('dot3053 pilot 51-75 nhãn menu có dấu', () => {
  it('tra được nhóm/bí danh từ tên không dấu', () => {
    expect(displayMenuLabel('Menu he thong')).toBe('Menu hệ thống');
    expect(displayMenuLabel('Khu phong')).toBe('Khu / Buồng bệnh');
    expect(displayMenuLabel('Nha thuoc Thuoc Bao tri')).toBe(
      'Nhà thuốc - Thuốc - Bảo trì',
    );
    expect(displayMenuLabel('Quan ly khoa phong')).toBe(
      'Quản lý khoa / phòng',
    );
  });
  it('khóa suy bằng menuLabelKey, không viết khóa không dấu', () => {
    const lib = readFileSync(
      join(process.cwd(), 'src/lib/dynamic-menu.ts'),
      'utf8',
    );
    expect(lib).toContain('dict[menuLabelKey(alias[0])] = alias[1]');
    expect(lib).not.toContain("'menu he thong':");
    expect(lib).not.toContain("'nha thuoc thuoc bao tri':");
  });
});
