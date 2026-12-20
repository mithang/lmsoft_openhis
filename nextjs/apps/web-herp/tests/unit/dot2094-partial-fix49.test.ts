import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { herpRowActionHasGarbageParam, isHerpPromptDecimalText } from '@/lib/herp-actions';

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

// dot-2094 (verify89, residual verify88): form number mrqc/sso/herp.
// Herp numberParams echo từ dòng (djId long/djlx int BillApprovalDTO,
// PSL decimal PurchaseDeliveryVO): chuỗi hex/scientific thành duyệt/
// nghiệm thu giả. Prompt decimal gõ text như gốc. Form int gốc lẻ.
describe('dot-2094 partial fix49 Herp number guard', () => {
  const spec = {
    nestedParams: {
      key: 'dto',
      params: { djId: 'crkId', djlx: 'djlx', shzt: '=1' },
      numberParams: ['djId', 'djlx'],
    },
  };
  it('echo chuỗi thập phân thuần/số JSON qua, hex/scientific/bool/mảng chặn', () => {
    expect(herpRowActionHasGarbageParam(spec, { crkId: 5, djlx: '2' }, {})).toBe(false);
    expect(herpRowActionHasGarbageParam(spec, { crkId: ' 5 ', djlx: 2 }, {})).toBe(false);
    expect(herpRowActionHasGarbageParam(spec, { crkId: '5.5', djlx: '2' }, {})).toBe(false); // PSL decimal cùng guard
    for (const bad of ['0x10', '1e2', '+5', '.5', '5.', '0b1', true, [5], '', ' ']) {
      expect(herpRowActionHasGarbageParam(spec, { crkId: bad, djlx: 2 }, {}), String(bad)).toBe(true);
    }
  });
  it('numberParam từ ô tìm kiếm: thập phân thuần qua, hex/scientific chặn', () => {
    const s = { paramsFromSearch: { pdId: 'pdId' }, numberParams: ['pdId'] };
    expect(herpRowActionHasGarbageParam(s, undefined, { pdId: '12' })).toBe(false);
    expect(herpRowActionHasGarbageParam(s, undefined, { pdId: '' })).toBe(false);
    for (const bad of ['0x10', '1e2', '+5']) {
      expect(herpRowActionHasGarbageParam(s, undefined, { pdId: bad })).toBe(true);
    }
  });
  it('prompt decimal: giữ +5/.5/5./-5 gốc nhận, chặn hex/scientific/Infinity', () => {
    for (const ok of ['5', '5.5', '+5', '.5', '5.', '-5', ' 5 ']) {
      expect(isHerpPromptDecimalText(ok), ok).toBe(true);
    }
    for (const bad of ['0x10', '1e2', 'Infinity', 'NaN', '1,5', '', 'abc', '1_000']) {
      expect(isHerpPromptDecimalText(bad), bad).toBe(false);
    }
  });
  it('form integer opt-in đúng trường int gốc, decimal không khai', () => {
    expect(read('src/app/kho-hang/page.tsx')).toContain("name: 'px', label: 'Thứ tự', type: 'number', integer: true");
    expect(read('src/app/vat-tu/loai/page.tsx')).toContain("name: 'px', label: 'Thứ tự', type: 'number', integer: true");
    const vt = read('src/app/vat-tu/page.tsx');
    expect(vt).toContain("name: 'zxqds', label: 'Số lượng đặt tối thiểu', type: 'number', integer: true");
    expect(vt).toContain("name: 'kcyjz', label: 'Ngưỡng cảnh báo tồn kho', type: 'number', integer: true");
    expect(vt).toContain("name: 'jj', label: 'Giá nhập', type: 'number', required: true }");
    expect(vt).toContain("name: 'zfbl', label: 'Tỷ lệ tự trả', type: 'number' }");
    const views = read('src/components/HerpViews.tsx');
    // dot-2098: guard integer chuyển vào herpNumberFieldErrorKind
    // (int32/hex/decimal-max/precision), needle cập nhật theo.
    expect(views).toContain('herpNumberFieldErrorKind(f.integer, v)');
  });
});
