import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { isBaseTokenInvalidError } from '@/lib/base-api';
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
// dot-2058 (verify54): throw non-Error không qua String(e) khớp giả
// 'token invalid' rồi retry ghi (mẫu dot-2057 Sett/Herp/EMR).
describe('dot-2058 partial fix19 token guard', () => {
  it('chỉ Error.message/chuỗi thật mới xét token-invalid', () => {
    expect(isBaseTokenInvalidError(new Error('Token không hợp lệ'))).toBe(true);
    expect(isBaseTokenInvalidError('Token đã hết hạn')).toBe(true);
    expect(isBaseTokenInvalidError(['token', 'invalid'])).toBe(false);
    expect(isBaseTokenInvalidError({ toString: () => 'token invalid' })).toBe(false);
    expect(isBaseTokenInvalidError(true)).toBe(false);
    expect(isBaseTokenInvalidError(null)).toBe(false);
    expect(isBaseTokenInvalidError(new Error('Mã danh mục đã tồn tại'))).toBe(false);
  });
  it('base-api không còn String(e ?? "")', () => {
    expect(read('src/lib/base-api.ts')).not.toContain("String(e ?? '')");
  });
});

import { isDecimalText } from '@/lib/decimal-precision';
import { identityText } from '@/lib/identity-text';
describe('dot-2058 base-hosp BHYT/error guard (port dot-2054/1966 base-web)', () => {
  it('identity/decimal: bool/mảng/object/hex không thành số tỉ lệ', () => {
    expect(identityText(true)).toBe('');
    expect(identityText(['5'])).toBe('');
    expect(identityText({})).toBe('');
    expect(identityText(Infinity)).toBe('');
    expect(identityText(' 12.5 ')).toBe('12.5');
    expect(identityText(0)).toBe('0');
    expect(isDecimalText('12.5')).toBe(true);
    expect(isDecimalText('0x10')).toBe(false);
    expect(isDecimalText('Infinity')).toBe(false);
  });
  it('BaseDot160Tools/Items/Notice không còn String/Number/error thô', () => {
    const ybbl = read('src/components/BaseDot160Tools.tsx');
    expect(ybbl).not.toContain('Number(r[f.name])');
    expect(ybbl).not.toContain("String(r[f.name] ?? '')");
    // dot-2539: guard YBBL nâng lên parseViDecimalText (comma vi-VN
    // canonical, hex/rác vẫn null) thay isDecimalText dot-only.
    expect(ybbl).toContain('parseViDecimalText(identityText(r[f.name]))');
    for (const f of ['src/components/BaseDot160Tools.tsx', 'src/components/ItemsDataByType.tsx']) {
      expect(read(f)).not.toContain('json?.error ||');
    }
    expect(read('src/components/NoticeSendForm.tsx')).not.toContain('json?.detail ||');
  });
});
