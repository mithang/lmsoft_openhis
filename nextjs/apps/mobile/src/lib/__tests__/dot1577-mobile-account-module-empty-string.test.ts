/**
 * dot-1577 — residual chắc chắn sau dot-1567 (index/sao-ke đã xong):
 * màn Tài khoản render `identity?.account ?? 'Chưa đăng nhập'` — cùng
 * gốc account ở index: guard đăng nhập (assertVerifiedIdentity) và
 * guard đọc phiên (getIdentity) chỉ chặn khi trim rỗng, không trim
 * giá trị lưu, nên account có khoảng trắng quanh hiện thừa và chuỗi
 * rỗng/toàn khoảng trắng (nếu lọt qua đường khác) hiện trống thay vì
 * 'Chưa đăng nhập'. Màn modules render `moduleId ?? ''` trong câu
 * 'Không có mô-đun nào có mã ""' — moduleId undefined (route thiếu
 * param) hoặc toàn khoảng trắng (deep link mã hoá) hiện mã rỗng trong
 * ngoặc kép. Chuẩn hoá cả hai qua formatTextValue dot-1536
 * fail-closed, giữ account/mã thật (số 0 đầu, không format thành số);
 * KHÔNG đổi lookup getFeatureModule, payload/query/F-API-01, đăng
 * xuất hay giờ xác minh.
 */
import { readFileSync } from 'fs';
import { join } from 'path';
import { getFeatureModule } from '../modules';
import { formatTextValue } from '../sett-api';

describe('dot-1577 formatTextValue (tai-khoan account + modules moduleId rỗng)', () => {
  it('account rỗng/toàn khoảng trắng/null/undefined -> Chưa đăng nhập', () => {
    for (const v of ['', '   ', '\t\n', null, undefined]) {
      expect(formatTextValue(v, 'Chưa đăng nhập')).toBe('Chưa đăng nhập');
    }
  });

  it('account thật giữ nguyên vẹn, cắt khoảng trắng quanh, giữ số 0 đầu', () => {
    expect(formatTextValue('000000', 'Chưa đăng nhập')).toBe('000000');
    expect(formatTextValue(' 000123 ', 'Chưa đăng nhập')).toBe('000123');
    expect(formatTextValue('0', 'Chưa đăng nhập')).toBe('0');
    expect(formatTextValue(0, 'Chưa đăng nhập')).toBe('0');
  });

  it('moduleId rỗng/toàn khoảng trắng/null/undefined -> —, mã lạ thật giữ nguyên', () => {
    for (const v of ['', '   ', '\t\n', null, undefined]) {
      expect(formatTextValue(v)).toBe('—');
    }
    expect(formatTextValue('khong-co')).toBe('khong-co');
    expect(formatTextValue(' 000123 ')).toBe('000123');
    expect(formatTextValue(0)).toBe('0');
  });

  it('object/mảng/bool/vô cực -> fallback, không hiện chuỗi thô/[object Object]', () => {
    for (const v of [{}, { account: 'A' }, [], ['cis'], true, false, NaN, Infinity, -Infinity]) {
      expect(formatTextValue(v, 'Chưa đăng nhập')).toBe('Chưa đăng nhập');
      expect(formatTextValue(v)).toBe('—');
    }
  });

  it('gốc account: guard chỉ chặn trim-rỗng, giá trị lưu không bị trim', () => {
    const baseApi = readFileSync(join(__dirname, '../base-api.ts'), 'utf8');
    expect(baseApi).toContain('!user.account.trim()');
    const session = readFileSync(join(__dirname, '../session.ts'), 'utf8');
    expect(session).toContain("field('account') !== ''");
    // getIdentity trả nguyên parsed (account chưa trim) khi qua guard.
    expect(session).toContain('return parsed as VerifiedIdentity;');
    // Mô phỏng dòng đã lưu: khoảng trắng quanh -> hiển thị đã cắt.
    expect(formatTextValue({ account: ' 000000 ' }.account, 'Chưa đăng nhập')).toBe('000000');
  });

  it('gốc modules: lookup khớp đúng id, id rỗng/khoảng trắng/lạ -> undefined (nhánh mã rỗng cũ)', () => {
    expect(getFeatureModule('cis')?.id).toBe('cis');
    expect(getFeatureModule('')).toBeUndefined();
    expect(getFeatureModule('   ')).toBeUndefined();
    expect(getFeatureModule(' cis ')).toBeUndefined();
    expect(getFeatureModule('khong-co')).toBeUndefined();
    // Hiển thị ở nhánh không tìm thấy: rỗng -> —, mã lạ thật giữ nguyên.
    expect(formatTextValue('')).toBe('—');
    expect(formatTextValue('khong-co')).toBe('khong-co');
  });

  it('tai-khoan dùng helper cho account, không còn ?? lọt rỗng, đăng xuất/xác minh giữ nguyên', () => {
    const src = readFileSync(join(__dirname, '../../../app/(tabs)/tai-khoan.tsx'), 'utf8');
    const count = (s: string) => src.split(s).length - 1;
    expect(count("formatTextValue(identity?.account, 'Chưa đăng nhập')")).toBe(1);
    expect(src).not.toContain("identity?.account ?? 'Chưa đăng nhập'");
    expect(src).toContain('formatVerifiedAt(identity?.verifiedAt)');
    expect(src).toContain('await logout();');
    expect(src).toContain("router.replace('/(auth)/login')");
  });

  it('modules dùng helper cho moduleId, không còn ?? rỗng, lookup giữ nguyên', () => {
    const src = readFileSync(join(__dirname, '../../../app/modules/[module].tsx'), 'utf8');
    const count = (s: string) => src.split(s).length - 1;
    expect(count('formatTextValue(moduleId)')).toBe(1);
    expect(src).not.toContain("moduleId ?? ''");
    expect(src).toContain('useLocalSearchParams<{ module?: string }>()');
    expect(src).toContain('moduleId !== undefined ? getFeatureModule(moduleId) : undefined');
  });

  it('index (dot-1567) vẫn dùng helper cho account, không hồi quy', () => {
    const src = readFileSync(join(__dirname, '../../../app/(tabs)/index.tsx'), 'utf8');
    expect(src).toContain("formatTextValue(identity?.account, 'người dùng')");
    expect(src).not.toContain("?? '—'");
  });
});
