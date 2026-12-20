/**
 * dot-1409 quét tiếp nhãn thô ngoài màn Tài khoản (dot-1397): "menu" còn sót
 * ở mô-đun quản trị nền tảng, tên hãng nước ngoài trong mô tả mô-đun, nhãn
 * mồ côi "Cổng gốc…" ở màn mô-đun, cột sao kê hiện tên trường kỹ thuật +
 * ngày dạng máy. Chỉ sửa hiển thị; cột sao kê chưa biết nghĩa giữ tên gốc
 * (schema động), mã đơn/thẻ/lần khám vẫn hiện (consumer tra cứu thật).
 */
import { formatStatementValue, statementLabel } from '../sett-api';

declare const require: (id: string) => {
  readFileSync: (path: string, encoding: string) => string;
};
declare const __dirname: string;

const fs = require('fs');
const read = (rel: string) => fs.readFileSync(`${__dirname}/${rel}`, 'utf8');

describe('dot-1409 nhãn tiếng Việt các màn còn lại', () => {
  it('mô-đun quản trị nền tảng dùng Danh mục chức năng, không còn menu hiển thị', () => {
    const src = read('../../features/base/module.ts');
    expect(src).toContain('danh mục chức năng cố định 3 nhóm');
    expect(src).toContain("'Xem danh mục chức năng theo vai trò'");
    expect(src).not.toContain('menu cố định');
    expect(src).not.toContain("'Xem menu theo vai trò'");
  });

  it('mô tả mô-đun không còn tên hãng Epic/Cerner', () => {
    for (const rel of ['../../features/mrqc/module.ts', '../../features/or/module.ts']) {
      const src = read(rel);
      const summary = src.split('\n').find((line) => line.trim().startsWith("'Danh") || line.trim().startsWith("'Lịch"));
      expect(summary).toBeDefined();
      expect(summary).not.toMatch(/Epic|Cerner|OpTime|SurgiNet/);
    }
  });

  it('màn mô-đun không còn nhãn mồ côi Cổng gốc (số cổng không hiển thị)', () => {
    const src = read('../../../app/modules/[module].tsx');
    expect(src).not.toContain('>Cổng gốc của mô-đun này<');
    expect(src).not.toContain('Cổng gốc của mô-đun này\n      </Text>');
    // Consumer thật vẫn còn: tên/mô tả/chức năng dự kiến.
    expect(src).toContain('{mod.summary}');
    expect(src).toContain('Chức năng dự kiến');
  });

  it('sao kê hiện nhãn tiếng Việt thay tên trường kỹ thuật đã biết', () => {
    const src = read('../../../app/(tabs)/sao-ke.tsx');
    expect(src).toContain('{statementLabel(key)}:');
    expect(src).not.toContain('{key}: {formatStatementValue');
    expect(statementLabel('OrderNo')).toBe('Mã đơn');
    expect(statementLabel('cardno')).toBe('Mã thẻ');
    expect(statementLabel('VisitNo')).toBe('Mã lần khám');
    expect(statementLabel('OrderStu')).toBe('Trạng thái');
    expect(statementLabel('cfh')).toBe('Số đơn');
    // Cột chưa biết nghĩa giữ tên gốc để đối chiếu, không đoán.
    expect(statementLabel('Extra')).toBe('Extra');
  });

  it('giá trị sao kê: ngày dạng máy -> vi-VN, mã tra cứu giữ nguyên', () => {
    expect(formatStatementValue('2024-10-16')).toBe('16/10/2024');
    expect(formatStatementValue('2024-10-16 10:20:00')).toBe('10:20:00 16/10/2024');
    expect(formatStatementValue('2024-10-16T10:20')).toBe('10:20 16/10/2024');
    expect(formatStatementValue('ORD-20241016-0001')).toBe('ORD-20241016-0001');
    expect(formatStatementValue('10000')).toBe('10000');
    expect(formatStatementValue(12500)).toBe('12.500');
    expect(formatStatementValue(true)).toBe('Có');
    expect(formatStatementValue(null)).toBe('—');
  });
});
