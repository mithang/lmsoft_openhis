import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { isTechnicalIdKey, visibleAutoColumnKeys } from '@/lib/mrms-auto-columns';

// dot-1295: cột tự động MRMS không hiện Id kỹ thuật trần (lưới ≤8 cột trước
// đây vẫn hiện vì dot-279 chỉ đẩy xuống cuối); cột tường minh giữ nguyên
// vì Id ở đó là mã nghiệp vụ cần copy sang filter/form.
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const parity = read('src/components/MrmsParity.tsx');

describe('dot-1295 ẩn cột Id tự động MRMS', () => {
  it('nhận diện khóa Id kỹ thuật trần, không nuốt khóa *Id có tên', () => {
    for (const k of ['Id', 'id', 'ID', 'Id1', 'id2']) expect(isTechnicalIdKey(k)).toBe(true);
    for (const k of ['baksId', 'parentId', 'OrganizeId', 'identity', 'bah', 'zyh']) {
      expect(isTechnicalIdKey(k)).toBe(false);
    }
  });

  it('lưới ít cột: Id bị ẩn, cột nghiệp vụ giữ nguyên thứ tự', () => {
    expect(visibleAutoColumnKeys(['Id', 'bah', 'zyh', 'xm'])).toEqual(['bah', 'zyh', 'xm']);
    expect(visibleAutoColumnKeys(['id', 'code', 'name'])).toEqual(['code', 'name']);
  });

  it('khóa *Id có tên vẫn hiện nhưng xuống cuối (dot-279)', () => {
    expect(visibleAutoColumnKeys(['baksId', 'ksbm', 'Id', 'ksmc'])).toEqual([
      'ksbm',
      'ksmc',
      'baksId',
    ]);
  });

  it('slice(0, 8) sau khi ẩn Id thì đủ 8 cột nghiệp vụ, không mất chỗ cho Id', () => {
    const keys = ['Id', 'a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i'];
    expect(visibleAutoColumnKeys(keys).slice(0, 8)).toEqual([
      'a',
      'b',
      'c',
      'd',
      'e',
      'f',
      'g',
      'h',
    ]);
  });

  it('dòng chỉ có Id thì giữ lại để lưới không trắng; không sửa mảng gốc', () => {
    const keys = ['Id'];
    expect(visibleAutoColumnKeys(keys)).toEqual(['Id']);
    const mixed = ['Id', 'bah'];
    visibleAutoColumnKeys(mixed);
    expect(mixed).toEqual(['Id', 'bah']);
    expect(visibleAutoColumnKeys([])).toEqual([]);
  });

  it('ParityGrid chỉ ẩn ở cột tự động; cột tường minh + chi tiết giữ Id', () => {
    expect(parity).toContain('visibleAutoColumnKeys(Object.keys(rows[0]))');
    expect(parity).toContain('autoKeys.slice(0, 8).map((k) => ({ key: k, label: fieldLabel(k) }))');
    // Cột tường minh đi thẳng props.columns, không qua bộ lọc Id.
    expect(parity).toContain('props.columns?.length');
    // Panel chi tiết giữ Id để copy; dot-1341 lọc khóa nhạy cảm ở chi tiết
    // (visibleDetailEntries) thay vì liệt kê mọi trường.
    expect(parity).toContain('visibleDetailEntries(detail)');
    // Id nghiệp vụ tường minh còn nguyên ở 3 trang scaffold.
    expect(read('src/app/bao-cao/lich-su-benh-nhan/page.tsx')).toContain(
      '{"key": "Id", "label": "Mã hồ sơ"}',
    );
    expect(read('src/app/danh-muc/khoa/page.tsx')).toContain(
      '{"key": "Id", "label": "Mã bản ghi"}',
    );
    expect(read('src/app/danh-muc/chi-tiet-phi/page.tsx')).toContain(
      '{"key": "id", "label": "Mã"}',
    );
  });
});
