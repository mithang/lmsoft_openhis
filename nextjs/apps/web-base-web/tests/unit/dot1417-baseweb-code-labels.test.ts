import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  BRXZLB_LABELS,
  DLLB_LABELS,
  flagLabel,
  labelFromMap,
  languageTypeLabel,
} from '@/lib/code-labels';
import { catalogCellText } from '@/lib/catalog-cell-text';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');

describe('dot-1417 nhãn mã BaseWeb (chỉ giá trị có bằng chứng gốc)', () => {
  it('dllb theo EnumSfdlDllb/formatter gốc; mã lạ giữ mã', () => {
    expect(catalogCellText(1, 'text', DLLB_LABELS)).toBe('Thuốc');
    expect(catalogCellText('2', 'text', DLLB_LABELS)).toBe('Hạng mục điều trị');
    expect(catalogCellText(3, 'text', DLLB_LABELS)).toBe('Hạng mục không điều trị');
    expect(catalogCellText(9, 'text', DLLB_LABELS)).toBe('9');
    expect(catalogCellText(null, 'text', DLLB_LABELS)).toBe('—');
  });

  it('brxzlb theo EnumJykxzlx (Sett gốc); mã lạ giữ mã', () => {
    expect(catalogCellText('0', 'text', BRXZLB_LABELS)).toBe('Tự phí');
    expect(catalogCellText('1', 'text', BRXZLB_LABELS)).toBe('BHYT');
    expect(catalogCellText('2', 'text', BRXZLB_LABELS)).toBe('2');
  });

  it('languageType: en=Tiếng Anh, rỗng=Mặc định, mã lạ giữ mã', () => {
    expect(languageTypeLabel('en')).toBe('Tiếng Anh');
    expect(languageTypeLabel(null)).toBe('Mặc định');
    expect(languageTypeLabel('')).toBe('Mặc định');
    expect(languageTypeLabel('vi')).toBe('vi');
  });

  it('cờ 0/1 + boolean; ngoài miền giữ mã', () => {
    expect(flagLabel('1', 'Không', 'Có')).toBe('Có');
    expect(flagLabel('0', 'Không', 'Có')).toBe('Không');
    expect(flagLabel(true, 'Không', 'Có')).toBe('Có');
    expect(flagLabel(false, 'Không', 'Có')).toBe('Không');
    expect(flagLabel(null, 'Không', 'Có')).toBe('—');
    expect(flagLabel('2', 'Không', 'Có')).toBe('2');
    expect(labelFromMap(' 1 ', DLLB_LABELS)).toBe('Thuốc');
  });

  it('áp đúng trang: dllb/brxzlb valueLabels, zhxz giữ mã (mã), type/zxks lookup dot-1433', () => {
    expect(read('src/app/du-lieu-co-ban/nhom-thu-phi/page.tsx')).toContain(
      "header: 'Loại nhóm lớn', valueLabels: DLLB_LABELS",
    );
    expect(read('src/app/du-lieu-co-ban/tinh-chat-benh-nhan/page.tsx')).toContain(
      "header: 'Loại thẻ giao dịch', valueLabels: BRXZLB_LABELS",
    );
    const cash = read('src/app/du-lieu-co-ban/phuong-thuc-tra-tien-mat/page.tsx');
    expect(cash).toContain("header: 'Tính chất tài khoản (mã)'");
    // dot-1995: valueLabels duy nhất là AllowEdit dot-1815; zhxz giữ mã, không nhãn đoán.
    expect(cash.match(/valueLabels/g)).toHaveLength(1);
    expect(cash).toContain("{ name: 'AllowEdit', label: 'Cho phép sửa', hideInForm: true, valueLabels:");
    expect(cash).not.toContain("name: 'zhxz', label: 'Tính chất tài khoản', valueLabels");
    const sysItems = read('src/app/du-lieu-co-ban/sys-items/page.tsx');
    // dot-1433: type tra tên loại thật (typeLabel), không hardcode valueLabels
    expect(sysItems).toContain("{ key: 'typeLabel', header: 'Loại' }");
    expect(sysItems).not.toContain('valueLabels');
    const charge = read('src/app/danh-muc-thu-phi/[sfxmCode]/page.tsx');
    expect(charge).toContain("label: 'Khoa thực hiện mặc định', value: lookupLabel(row.zxks, deptNames)");
    // ssbz gốc là Cờ thực hiện, không phải phẫu thuật
    expect(charge).toContain("label: 'Cờ thực hiện'");
    expect(charge).not.toContain('Cờ phẫu thuật');
    expect(charge).toContain("flagLabel(row.tsbz, 'Hạng mục thông thường', 'Hạng mục đặc biệt')");
    expect(charge).toContain("flagLabel(row.sfbz, 'Hạng mục không thu phí', 'Hạng mục thu phí')");
    const med = read('src/app/danh-muc-thuoc/[ypCode]/page.tsx');
    expect(med).toContain("flagLabel(row.lsbz, 'Không', 'Có')");
    expect(med).toContain("flagLabel(row.ybbz, 'Không', 'Có')");
    expect(read('src/app/quan-tri/nguoi-dung/[account]/UserDetailClient.tsx')).toContain(
      'languageTypeLabel(row.languageType)',
    );
  });

  it('payload/form không đổi: select ybbz CRUD giữ value 1/0', () => {
    expect(read('src/app/danh-muc-thu-phi/page.tsx')).toContain(
      "{ name: 'ybbz', label: 'Cờ BHYT', type: 'select'",
    );
    expect(read('src/app/danh-muc-thuoc/page.tsx')).toContain(
      "{ name: 'ybbz', label: 'Cờ BHYT', type: 'select'",
    );
  });
});
