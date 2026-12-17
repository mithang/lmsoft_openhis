import { describe, expect, it } from 'vitest';
import { sanitizeBasePayload } from '@/lib/base-actions';

/** dot-285: sanitize bỏ identity client khai không phân biệt hoa-thường,
 * kể cả lồng trong entity/mảng (backend .NET bind JSON case-insensitive). */
describe('dot285 sanitizeBasePayload', () => {
  it('bỏ biến thể hoa-thường ở cấp cao nhất, entity và mảng; giữ trường nghiệp vụ', () => {
    const out = sanitizeBasePayload({
      ORGANIZEID: 'org-khac',
      UserCode: 'hacker',
      keyword: 'thuốc',
      entity: { TopOrganizeID: 'org-khac', creatorcode: 'hacker', LastModifierCODE: 'hacker', yfmc: 'Uống' },
      items: [{ RYGH: '999999', TOKEN: 'x', px: 1 }],
    });
    expect(out).toEqual({
      keyword: 'thuốc',
      entity: { yfmc: 'Uống' },
      items: [{ px: 1 }],
    });
  });
});
