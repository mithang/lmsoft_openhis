import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { identityText, isNonFiniteText } from '@/lib/identity-text';
import { buildSaveInventoryPayload, kiemKeRowKey } from '@/lib/kiem-ke-save';

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

// dot-2060 (verify56): residual verify55 — Herp editing/detail id
// String(r[idField]) + KiemKe ô sửa String(r[c.key]) biến
// bool/object/mảng/Infinity/trắng thành id/giá trị ghi rác; nay
// identityText ở editing/detail/parent/captured/prefill/ô kiểm kê
// và khóa/baseline/payload kiem-ke-save.
describe('dot-2060 partial fix21 Herp identityText + editing/KiemKe', () => {
  it('identityText chỉ chuỗi trim/số hữu hạn, rác thành rỗng', () => {
    expect(identityText(' A1 ')).toBe('A1');
    expect(identityText(7)).toBe('7');
    expect(identityText(0)).toBe('0');
    for (const v of [true, false, {}, [], ['1'], Infinity, -Infinity, NaN, 'Infinity', '+NaN', '   ', null, undefined]) {
      expect(identityText(v)).toBe('');
    }
    expect(isNonFiniteText('NaN')).toBe(true);
    expect(isNonFiniteText('A1')).toBe(false);
  });
  it('kiemKeRowKey: id rác lùi row-index, id thật trim giữ nguyên', () => {
    expect(kiemKeRowKey({ productId: ' wz-1 ' }, 0, false)).toBe('wz-1');
    expect(kiemKeRowKey({ pdmxId: 101 }, 0, true)).toBe('101');
    expect(kiemKeRowKey({ productId: 0 }, 3, false)).toBe('0');
    for (const bad of [true, {}, ['wz-1'], Infinity, NaN, 'Infinity', '   ', null, undefined]) {
      expect(kiemKeRowKey({ productId: bad }, 2, false)).toBe('row-2');
      expect(kiemKeRowKey({ pdmxId: bad }, 2, true)).toBe('row-2');
    }
  });
  it('payload kiểm kê: productId/pdmxId/zhyz/baseline rác bị chặn, không ghi giả', () => {
    // productId mảng ['wz-1'] trước thành 'wz-1' gửi được; nay chặn.
    const badProduct = buildSaveInventoryPayload({
      rows: [{ productId: ['wz-1'], wzmc: 'Gạc', zhyz: 10, deptSjsl: 2, minSjsl: 3 }],
      edits: { 'row-0': { deptSjsl: '5', minSjsl: '1' } },
      theoLo: false, pdId: '999',
    });
    expect(badProduct).toEqual({ ok: false, error: 'Hạng mục (Gạc) thiếu mã vật tư nên không lưu được.' });
    // pdmxId mảng [101]/bool không thành lô 101/1.
    for (const bad of [[101], true, {}, Infinity, 'Infinity', '  ']) {
      const built = buildSaveInventoryPayload({
        rows: [{ pdmxId: bad, wzmc: 'Gạc', zhyz: 10, deptSjsl: 2, minSjsl: 3 }],
        edits: { 'row-0': { deptSjsl: '5', minSjsl: '1' } },
        theoLo: true, pdId: '999',
      });
      expect(built.ok).toBe(false);
      if (!built.ok) expect(built.error).toContain('thiếu pdmxId');
    }
    // zhyz bool true trước thành hệ số 1; nay chặn thiếu hệ số.
    const badZhyz = buildSaveInventoryPayload({
      rows: [{ productId: 'wz-1', wzmc: 'Gạc', zhyz: true, deptSjsl: 2, minSjsl: 3 }],
      edits: { 'wz-1': { deptSjsl: '5', minSjsl: '1' } },
      theoLo: false, pdId: '999',
    });
    expect(badZhyz.ok).toBe(false);
    if (!badZhyz.ok) expect(badZhyz.error).toContain('thiếu hệ số quy đổi');
    // deptSjsl nạp mảng [5] baseline rác = 0: sửa về 0/3 là không đổi,
    // không gửi delta -50 giả như Number([5])=5 trước đây.
    const noChange = buildSaveInventoryPayload({
      rows: [{ productId: 'wz-1', wzmc: 'Gạc', zhyz: 10, deptSjsl: [5], minSjsl: 3 }],
      edits: { 'wz-1': { deptSjsl: '0', minSjsl: '3' } },
      theoLo: false, pdId: '999',
    });
    expect(noChange).toEqual({ ok: false, error: 'Không có dữ liệu cần lưu' });
    // Giá trị thật đệm trắng vẫn lưu đúng (trim như identityText).
    const good = buildSaveInventoryPayload({
      rows: [{ pdmxId: ' 101 ', productId: ' wz-1 ', wzmc: 'Gạc', zhyz: '10', deptSjsl: '2', minSjsl: 3 }],
      edits: { 'wz-1': { deptSjsl: '5', minSjsl: '1' } },
      theoLo: false, pdId: '999',
    });
    expect(good.ok).toBe(true);
    if (good.ok) expect(JSON.parse(good.payload.resultObjArr)).toEqual([{ productId: 'wz-1', sjsl: 28 }]);
  });
  it('HerpViews editing/detail/parent/captured/prefill qua identityText', () => {
    const views = read('src/components/HerpViews.tsx');
    expect(views).toContain('setEditingId(identityText(r[idField]));');
    expect(views).toContain('void loadCheckTrees(identityText(r[idField]));');
    expect(views).toContain('setDetailEditingId(identityText(r[idField]));');
    expect(views).toContain('const parentId = identityText(detail.source[idField]);');
    expect(views).toContain('identityText(detailRow[idField]) === capturedEditingId');
    expect(views).toContain('f[fld.name] = identityText(herpFallbackCellValue(r, fld.name));');
    expect(views).not.toMatch(/String\(r\[idField\]/);
    expect(views).not.toMatch(/String\(detail/);
    expect(views).not.toMatch(/String\(herpFallbackCellValue/);
  });
  it('KiemKeClient ô sửa/dropdown id qua identityText, không String(r', () => {
    const kiem = read('src/components/KiemKeClient.tsx');
    expect(kiem).toContain('value={edit ? edit[c.key as keyof KiemKeEdit] : identityText(r[c.key])}');
    expect(kiem).toContain('deptSjsl: prev[rowKey]?.deptSjsl ?? identityText(r.deptSjsl),');
    expect(kiem).toContain('minSjsl: prev[rowKey]?.minSjsl ?? identityText(r.minSjsl),');
    expect(kiem).toContain('pdId: intParamOf(identityText((r as Row).pdId), NaN)'); // dot-2091 thay Number() trần
    expect(kiem).toContain('kfId: identityText(r.kfId)');
    expect(kiem).toContain('value: identityText((r as Row).Id)');
    expect(kiem).toContain('identityText(inventory.pdId)');
    expect(kiem).not.toMatch(/String\(r[.\[]/);
    expect(kiem).not.toMatch(/String\(\(r as Row\)/);
  });
});
