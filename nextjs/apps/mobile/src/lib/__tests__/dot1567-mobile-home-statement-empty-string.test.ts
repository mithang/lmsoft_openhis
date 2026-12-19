/**
 * dot-1567 — màn còn lại sau dot-1565 (thuoc đã xong, 0 chỗ `?? '—'`):
 * trang chủ (index) render `yfmc ?? '—'` cho DrugUsage.yfmc khai
 * z.string() bắt buộc trong shared-types org.ts nên chuỗi rỗng/toàn
 * khoảng trắng lọt qua zod và hiện trống trong "(vd )"; account render
 * `?? 'người dùng'` nên account toàn khoảng trắng/khoảng trắng quanh
 * (guard đăng nhập/session chỉ chặn khi trim rỗng, không trim giá trị
 * lưu) hiện trống/thừa. Sao kê (sao-ke) render `orderNo ?? '—'` —
 * orderNoOf đã trim + null hoá chuỗi rỗng/không phải chuỗi nên chỗ này
 * vốn không lọt rỗng; chuẩn hoá qua formatTextValue dot-1536 để
 * fail-closed đồng nhất, KHÔNG đổi biến orderNo/payload/query/nút chi
 * tiết. Dùng lại formatTextValue, giữ chuỗi/mã thật (account/mã đơn giữ
 * số 0 đầu, không format thành số). Không import schema từ
 * @his-next/shared-types ở đây vì package đó trỏ dist/ (có thể chưa
 * build trong worktree); thay vào đó assert khai báo schema trong
 * nguồn org.ts + mô phỏng dòng đã parse.
 */
import { readFileSync } from 'fs';
import { join } from 'path';
import { formatTextValue, orderNoOf } from '../sett-api';

describe('dot-1567 formatTextValue (index/sao-ke chuỗi rỗng, thuoc đã xong)', () => {
  it('chuỗi rỗng/toàn khoảng trắng/null/undefined -> —', () => {
    for (const v of ['', '   ', '\t\n', null, undefined]) {
      expect(formatTextValue(v)).toBe('—');
    }
  });

  it('fallback account index cũng fail-closed khi rỗng', () => {
    expect(formatTextValue('', 'người dùng')).toBe('người dùng');
    expect(formatTextValue('  ', 'người dùng')).toBe('người dùng');
    expect(formatTextValue(null, 'người dùng')).toBe('người dùng');
    expect(formatTextValue(undefined, 'người dùng')).toBe('người dùng');
  });

  it('0 thật giữ nguyên, cả số lẫn chuỗi; chuỗi/mã thật giữ nguyên vẹn', () => {
    expect(formatTextValue(0)).toBe('0');
    expect(formatTextValue('0')).toBe('0');
    expect(formatTextValue('  Uống sau ăn  ')).toBe('Uống sau ăn');
    // account/mã đơn là mã: giữ số 0 đầu, không format thành số
    expect(formatTextValue('000000', 'người dùng')).toBe('000000');
    expect(formatTextValue(' 000123 ')).toBe('000123');
  });

  it('object/mảng/bool/vô cực -> —/fallback, không hiện chuỗi thô/[object Object]', () => {
    for (const v of [{}, { yfmc: 'A' }, [], ['A'], true, false, NaN, Infinity, -Infinity]) {
      expect(formatTextValue(v)).toBe('—');
      expect(formatTextValue(v, 'người dùng')).toBe('người dùng');
    }
  });

  it('gốc schema: org.ts khai yfmc z.string() (rỗng vẫn lọt zod)', () => {
    const org = readFileSync(
      join(__dirname, '../../../../../packages/shared-types/src/org.ts'),
      'utf8',
    );
    const usageStart = org.indexOf('export const DrugUsageSchema');
    const usage = org.slice(usageStart, org.indexOf('export type DrugUsage', usageStart));
    expect(usage).toContain('yfmc: zod.string(),');
  });

  it('chuỗi hợp đồng index: dòng đã parse yfmc rỗng hiển thị —, dòng thật giữ nguyên', () => {
    expect(formatTextValue({ yfmc: '' }.yfmc)).toBe('—');
    expect(formatTextValue({ yfmc: '   ' }.yfmc)).toBe('—');
    expect(formatTextValue({ yfmc: 'Uống sau ăn' }.yfmc)).toBe('Uống sau ăn');
    expect(formatTextValue(undefined)).toBe('—');
  });

  it('gốc sao-ke: orderNoOf trim + null hoá rỗng/không phải chuỗi, giữ mã thật', () => {
    expect(orderNoOf({ OrderNo: '' })).toBeNull();
    expect(orderNoOf({ OrderNo: '   ' })).toBeNull();
    expect(orderNoOf({ OrderNo: 123 })).toBeNull();
    expect(orderNoOf({ OrderNo: { no: 'A' } })).toBeNull();
    expect(orderNoOf({})).toBeNull();
    expect(orderNoOf({ orderno: ' 000123 ' })).toBe('000123');
    // hiển thị qua helper: null -> —, mã thật giữ số 0 đầu
    expect(formatTextValue(orderNoOf({ OrderNo: '  ' }))).toBe('—');
    expect(formatTextValue(orderNoOf({ OrderNo: '000123' }))).toBe('000123');
  });

  it('index dùng helper cho yfmc/account, không còn ?? lọt chuỗi rỗng, query giữ nguyên', () => {
    const src = readFileSync(join(__dirname, '../../../app/(tabs)/index.tsx'), 'utf8');
    const count = (s: string) => src.split(s).length - 1;
    expect(count('formatTextValue(usageQuery.data?.[0]?.yfmc)')).toBe(1);
    expect(count("formatTextValue(identity?.account, 'người dùng')")).toBe(1);
    expect(src).not.toContain("?? '—'");
    expect(src).not.toContain("identity?.account ?? 'người dùng'");
    expect(src).toContain("queryKey: ['medi-usage']");
    expect(src).toContain("queryKey: ['drug-formulations']");
  });

  it('sao-ke dùng helper cho orderNo, không còn ?? —, payload/nút chi tiết giữ nguyên', () => {
    const src = readFileSync(join(__dirname, '../../../app/(tabs)/sao-ke.tsx'), 'utf8');
    const count = (s: string) => src.split(s).length - 1;
    expect(count('formatTextValue(orderNo)')).toBe(1);
    expect(src).not.toContain("?? '—'");
    expect(src).toContain('orderNo !== null');
    expect(src).toContain('onSelect(orderNo)');
    expect(src).toContain("queryKey: ['order-query', orgId, applied ?? {}]");
    expect(src).toContain("queryKey: ['order-detail-query', orgId, selectedOrderNo ?? '']");
  });

  it('thuoc (dot-1565) vẫn 0 chỗ ?? — và còn dùng helper', () => {
    const src = readFileSync(join(__dirname, '../../../app/(tabs)/thuoc.tsx'), 'utf8');
    expect(src).not.toContain("?? '—'");
    expect(src).toContain('formatTextValue(item.yfmc)');
  });
});
