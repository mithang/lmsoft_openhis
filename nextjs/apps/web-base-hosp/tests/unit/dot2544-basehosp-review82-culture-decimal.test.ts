import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';

// dot-2544 (review82 slice2, X-11 residual formatCellValue): dot-2539
// đã parse nhập comma fail-closed nhưng hiển thị còn residual —
// formatCellValue dùng chung (Intl mặc định tối đa 3 chữ số thập
// phân) làm tròn giá/liều 4+ chữ số, khóa tiền/giá riêng base-hosp
// (zfbl/jl/kcyjz/mzcls...) dạng chuỗi hiện dấu chấm thập phân thô,
// và ô type=number trình duyệt nuốt dấu phẩy người Việt gõ (value
// thành rỗng) nên parse comma không tới được. Nay format hiển thị
// vi-VN chính xác từng chữ số tại app (không sửa packages dùng
// chung), ô số là text+inputMode, preload thập phân phẩy (không nhóm nghìn, tránh binder
// dot-first đọc 10.000 thành 10); giá trị gửi upstream vẫn Number JSON như cũ.
vi.mock('@his-next/i18n', () => ({
  fieldLabel: (k: string) => k,
  formatCellValue: (v: unknown) => String(v ?? ''),
  friendlyErrorMessage: (_e: unknown, fallback: string) => fallback,
  formatNumber: (v: number) => String(v),
}));

import {
  formatViDecimalCell,
  formatViDecimalDisplay,
  formatViDecimalInput,
} from '@/lib/culture';
import { parseViDecimalText } from '@/lib/decimal-precision';
import { fieldSubmitValue, type BaseField } from '@/components/BaseCrudClient';

const srcDir = join(dirname(fileURLToPath(import.meta.url)), '../../src');
const read = (p: string) => readFileSync(join(srcDir, p), 'utf8');
const crudSrc = read('components/BaseCrudClient.tsx');
const dot160Src = read('components/BaseDot160Tools.tsx');

describe('dot-2544 formatViDecimalDisplay — vi-VN chính xác, không làm tròn Intl', () => {
  it('nhóm nghìn chấm + thập phân phẩy, giữ mọi chữ số thập phân', () => {
    expect(formatViDecimalDisplay(1234567.89)).toBe('1.234.567,89');
    expect(formatViDecimalDisplay('1234.5678')).toBe('1.234,5678'); // Intl mặc định -> 1.234,568
    expect(formatViDecimalDisplay('0.12345')).toBe('0,12345');
    expect(formatViDecimalDisplay('1500.50')).toBe('1.500,50');
    expect(formatViDecimalDisplay(10000)).toBe('10.000');
    expect(formatViDecimalDisplay(-1234.5)).toBe('-1.234,5');
    expect(formatViDecimalDisplay(0)).toBe('0');
    expect(formatViDecimalDisplay('-0,00')).toBe('0,00');
  });

  it('chuỗi comma/grouped/exponent/chữ số dài chuẩn hoá không qua Number', () => {
    expect(formatViDecimalDisplay('1.234,56')).toBe('1.234,56');
    expect(formatViDecimalDisplay('1234,56')).toBe('1.234,56');
    expect(formatViDecimalDisplay('37,5')).toBe('37,5');
    expect(formatViDecimalDisplay('1e3')).toBe('1.000');
    expect(formatViDecimalDisplay('12345678901234567890.12')).toBe(
      '12.345.678.901.234.567.890,12',
    );
  });

  it('fail-closed: US grouped/nhóm sai/rác/bool/object/không hữu hạn -> —', () => {
    for (const bad of [
      '1,234.56', '12.34,56', 'abc', '', '0x10', 'Infinity',
      null, undefined, true, { a: 1 }, ['1'], Infinity, NaN,
    ]) {
      expect(formatViDecimalDisplay(bad), String(bad)).toBe('—');
    }
  });

  it('roundtrip hiển thị -> parse binder gốc -> cùng canonical, upstream Number không đổi', () => {
    // Hiển thị đọc nhóm nghìn không parse lại; ô nhập (dưới) mới
    // là đường roundtrip — '10.000' qua binder dot-first là 10.
    for (const raw of ['1234.56', '37.5', '0.12345']) {
      expect(parseViDecimalText(formatViDecimalDisplay(raw))).toBe(
        parseViDecimalText(raw),
      );
    }
    for (const raw of ['1234.56', '37.5', '10000', '0.12345', '1234567.89']) {
      expect(
        Number(parseViDecimalText(formatViDecimalInput(raw))),
        raw,
      ).toBe(Number(parseViDecimalText(raw)));
    }
    const price: BaseField = { name: 'dj', label: 'Đơn giá', type: 'number', step: 'any' };
    expect(fieldSubmitValue(price, formatViDecimalDisplay('1234.56'))).toEqual({
      include: true,
      value: 1234.56,
    });
  });
});

describe('dot-2544 formatViDecimalInput/Cell — preload + khóa số base-hosp', () => {
  it('preload hợp lệ hiện vi-VN; rác giữ nguyên để guard chặn, sai kiểu -> rỗng', () => {
    expect(formatViDecimalInput(1234.56)).toBe('1234,56'); // không nhóm nghìn: roundtrip binder dot-first
    expect(formatViDecimalInput(10000)).toBe('10000');
    expect(formatViDecimalInput('37.5')).toBe('37,5');
    expect(formatViDecimalInput('abc')).toBe('abc');
    expect(formatViDecimalInput(null)).toBe('');
    expect(formatViDecimalInput(true)).toBe('');
    expect(formatViDecimalInput({ a: 1 })).toBe('');
  });

  it('khóa tiền/giá/số lượng/tỉ lệ/liều của app format; mã/khóa lạ -> null fallback, hỏng tại khóa số -> —', () => {
    expect(formatViDecimalCell('37.5', 'zfbl')).toBe('37,5');
    expect(formatViDecimalCell('5000', 'kcyjz')).toBe('5.000');
    expect(formatViDecimalCell('0.12345', 'jl')).toBe('0,12345');
    expect(formatViDecimalCell(1234, 'px')).toBe('1.234');
    expect(formatViDecimalCell('12.5', 'mzcls')).toBe('12,5');
    expect(formatViDecimalCell('001234', 'ypCode')).toBeNull();
    expect(formatViDecimalCell('37.5', 'unknownKey')).toBeNull();
    expect(formatViDecimalCell(null, 'dj')).toBe('—');
    expect(formatViDecimalCell('abc', 'dj')).toBe('—');
    expect(formatViDecimalCell(true, 'zfbl')).toBe('—');
  });
});

describe('dot-2544 wiring hiển thị/nhập trong app', () => {
  it('BaseCrud: ô số text+inputMode (comma gõ được), preload + ô lưới numeric vi-VN', () => {
    expect(crudSrc).not.toContain("f.type === 'number' ? 'number'");
    expect(crudSrc).toContain("inputMode={f.type === 'number'");
    expect(crudSrc).toContain('formatViDecimalInput(v)');
    expect(crudSrc).toContain('formatViDecimalDisplay(row[c.key])');
    expect(crudSrc).toContain('formatViDecimalCell(row[c.key], c.key)');
  });

  it('YBBL tỉ lệ BHYT: ô text decimal + nạp vi-VN, gửi canonical như dot-2539', () => {
    expect(dot160Src).not.toContain('type="number"');
    expect(dot160Src).toContain('formatViDecimalInput(');
    expect(dot160Src).toContain('parseViDecimalText(t) ?? t');
  });

  it('detail/search/catalog/combination dùng cell vi-VN thay formatCellValue trần cho số', () => {
    for (const f of [
      'components/MedicineDetail.tsx',
      'components/ChargeItemDetail.tsx',
      'components/ChargeItemSearch.tsx',
      'components/MaterialSearch.tsx',
      'components/MedicineSearch.tsx',
      'components/CatalogClient.tsx',
      'app/to-chuc/to-hop/CombinationClient.tsx',
    ]) {
      expect(read(f), f).toContain('formatViDecimalCell');
    }
    // zfbl/jl/bzs trước đây không truyền khóa -> chuỗi thập phân chấm thô.
    expect(read('components/MedicineDetail.tsx')).toContain("'zfbl'");
    expect(read('components/ChargeItemSearch.tsx')).toContain("cell(row.zfbl, 'zfbl')");
    expect(read('components/MedicineSearch.tsx')).toContain('formatViDecimalDisplay(row.jl)');
  });

  it('preview giá BHYT + số lượng gói Mx hiện vi-VN, không nội suy số thô', () => {
    const bhyt = read('app/du-lieu-co-ban/thuoc/MedicineBhytClient.tsx');
    expect(bhyt).toContain('formatViDecimalDisplay(preview)');
    expect(bhyt).toContain('formatViDecimalDisplay(coefficient)');
    expect(read('app/to-chuc/du-an/ProjectMxClient.tsx')).toContain(
      'formatViDecimalDisplay(data.detail.sl)',
    );
  });
});
