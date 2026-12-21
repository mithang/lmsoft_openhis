import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { baseApiTypedRows } from '@/lib/baseapi';
import { SysItemDetailSchema, SysItemGroupSchema } from '@/lib/catalog';
import { sysDictionaryPageState } from '@/lib/sys-dictionary-page';

/**
 * dot-2229 partial-fix181 (verify221) — SysItemDetail field-level
 * fail-closed. Spec .NET trực tiếp:
 * - SystemController.GetItemDetailsListAsync (cs:99-107) ->
 *   SysConfigDmnService.GetItemDetailsList (cs:256-272): mục từ
 *   SysItemsDetailEntity (SysManage) lọc `zt == "1"` +
 *   OrganizeId thuộc {"*", orgId}, projection {Name, Code, zt}
 *   Adapt sang SysItemDetailVO (string? Name/Code/zt, cs:20-22).
 * - Entity nguồn SysItemsDetailEntity.cs:53-69: Name/Code đều
 *   [Required] + Nullable:False -> reqStr; zt lọc đúng "1" ở
 *   service -> reqStr (mẫu zt dot-2223). VO string? là kiểu chứa,
 *   không tạo null từ cột NOT NULL/điều kiện lọc.
 * Trước: name optStr (số ép chuỗi giả, null/thiếu/trắng/sai kiểu
 * nuốt thành null), code looseCode (số giữ nguyên), zt looseStr
 * (số/bool giữ nguyên) — BFF tu-dien 200 mục thiếu tên/mã/trạng
 * thái giả; client sysDictionaryPageState cũng chấp nhận các
 * hình dạng đó. Nay fail-closed cả 2 tầng; items [] rỗng thật
 * (dot-2200) + type trailing-space giữ nguyên.
 */
const ITEM = { name: 'Tap doan', code: '001', zt: '1' };

describe('dot-2229 SysItemDetail field-level fail-closed (partial-fix181)', () => {
  it('mục thật probe dot-127 giữ nguyên, kể cả trailing-space ở code/type', () => {
    expect(SysItemDetailSchema.parse(ITEM)).toMatchObject(ITEM);
    expect(SysItemDetailSchema.parse({ name: 'Benh vien', code: 'Hospital ', zt: '1' })).toMatchObject({
      code: 'Hospital ',
    });
    const group = SysItemGroupSchema.parse({
      type: 'YB_DLBM ',
      items: [ITEM, { name: 'Khu vuc', code: '002', zt: '1' }],
    });
    expect(group.type).toBe('YB_DLBM ');
    expect(group.items).toHaveLength(2);
    // 0 mục là rỗng thật (dot-2200), không bị siết thành lỗi.
    expect(SysItemGroupSchema.parse({ type: 'BloodCompClassifi', items: [] }).items).toEqual([]);
    expect(baseApiTypedRows(SysItemGroupSchema).parse([])).toEqual([]);
  });

  it('thiếu/null/trắng/sai kiểu ở name/code/zt fail-closed, không nuốt/ép giả', () => {
    for (const bad of [
      {},
      { code: '001', zt: '1' },
      { name: 'Tap doan', zt: '1' },
      { name: 'Tap doan', code: '001' },
      { ...ITEM, name: null },
      { ...ITEM, code: null },
      { ...ITEM, zt: null },
      { ...ITEM, name: '' },
      { ...ITEM, code: '  ' },
      { ...ITEM, zt: ' ' },
      // Hình dạng lỏng cũ: số ép/giữ nguyên, bool giữ nguyên.
      { ...ITEM, name: 1 },
      { ...ITEM, code: 1 },
      { ...ITEM, zt: 1 },
      { ...ITEM, zt: true },
      { ...ITEM, name: ['Tap doan'] },
      { ...ITEM, code: { v: '001' } },
      { ...ITEM, zt: Number.NaN },
    ]) {
      expect(SysItemDetailSchema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
      expect(
        SysItemGroupSchema.safeParse({ type: 'OrganizeType', items: [ITEM, bad] }).success,
        JSON.stringify(bad),
      ).toBe(false);
    }
  });

  it('client sysDictionaryPageState kiểm cùng spec reqStr, rỗng thật giữ', () => {
    const payload = (data: unknown[]) => ({
      ok: true,
      found: true,
      type: 'OrganizeType',
      data,
      total: data.length,
      count: data.length,
      page: 1,
      pageSize: 15,
      totalPages: 1,
      typeCount: 72,
      itemCount: 388,
    });
    expect(sysDictionaryPageState(payload([ITEM]), 1, 15, 'OrganizeType')?.rows).toEqual([ITEM]);
    expect(sysDictionaryPageState(payload([]), 1, 15, 'OrganizeType')?.total).toBe(0);
    for (const bad of [
      { name: null, code: 2, zt: 1 },
      { name: 'Cao', code: null, zt: true },
      { name: '  ', code: '001', zt: '1' },
      { name: 'Tap doan', code: '001' },
    ]) {
      expect(sysDictionaryPageState(payload([ITEM, bad]), 1, 15, 'OrganizeType')).toBeNull();
    }
  });

  it('khóa nguồn: SysItemDetail không còn optStr/looseCode/looseStr', () => {
    const catalog = readFileSync(join(process.cwd(), 'src/lib/catalog.ts'), 'utf8');
    expect(catalog).toContain('.object({ name: reqStr, code: reqStr, zt: reqStr })');
    expect(catalog).not.toContain('{ name: optStr, code: looseCode, zt: looseStr }');
    const page = readFileSync(join(process.cwd(), 'src/lib/sys-dictionary-page.ts'), 'utf8');
    expect(page).toContain('isReqStr(name)');
    expect(page).not.toContain('isFiniteNumber');
  });
});
