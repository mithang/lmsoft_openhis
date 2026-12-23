import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BASE_READ_ACTIONS, BASE_WRITE_ACTIONS } from '@/lib/base-actions';
import {
  dosageTreeFromRows,
  dosageTreeParams,
  dosageUsageCsv,
} from '@/lib/dosage-tree';

/**
 * dot-2411 (review vòng 15, verify389): SysMedicineFormulation_
 * GetDosageTree + SysMedicineAuthorityRelation_SubmitForm (BFF-only).
 * Gốc Web MVC HOSP: SysMedicineFormulation/Index btn_relatedYF ->
 * CorrelationUsage.cshtml treeview GetDosageTree {jxCode=jxCode dòng}
 * (Node id=yfId, text=yfmc, value=yfCode, parentId null,
 * checkstate = số lần yfCode trong csv liên hệ, showcheck,
 * hasChildren=false), lưu submitUsage?jxCode + yfCode=
 * String(getCheckedValues()) csv; repo xóa liên hệ cũ theo jxCode
 * rồi insert 1 dòng csv (rỗng = xóa hết liên hệ). HOSP.API
 * BaseController.Catalog SysMedicineFormulation_GetDosageTree/
 * SubmitUsage cùng semantics (Require jxCode, PList yfCode).
 * Trước dot-2411 Next chỉ prompt gõ tay 1 mã yfCode (ghi đè toàn bộ
 * liên hệ bằng mã gõ, không tra cây thật) -> panel checkbox thật,
 * parser fail-closed (dòng hỏng/trùng -> ném, không mở lưu).
 * SysMedicineAuthorityRelation_SubmitForm: gốc Index/Form KHÔNG gọi
 * (Form treeview GetAuthorityList + lưu UpdateAuthority {gh,
 * AuthorityList}); SubmitForm là ghi entity thô xt_qxkz_rel
 * (Insert/Update theo keyValue, không kiểm gh/qxId/trùng) nên giữ
 * chặn ở BFF (bỏ khỏi write allowlist -> 403), không fake form lưu
 * trên dòng nhân viên; đường ghi thật duy nhất là UpdateAuthority
 * đã nối dot-1501.
 */

const node = (over: Record<string, unknown> = {}) => ({
  id: '11',
  text: 'Uống',
  value: 'UONG',
  parentId: null,
  isexpand: true,
  complete: true,
  showcheck: true,
  checkstate: 1,
  hasChildren: false,
  img: null,
  Ex1: null,
  Code: null,
  Ex3: null,
  ...over,
});

describe('dot2411 GetDosageTree parser fail-closed', () => {
  it('cây phẳng gốc: checkstate>0 là đang liên hệ, giữ thứ tự backend', () => {
    const tree = dosageTreeFromRows([
      node(),
      node({ id: '12', text: 'Tiêm tĩnh mạch', value: 'TTM', checkstate: 0 }),
      // csv liên hệ trùng mã -> checkstate=2 vẫn chỉ chọn 1 lần.
      node({ id: '13', text: 'Bôi ngoài da', value: 'BOI', checkstate: 2 }),
    ]);
    expect(tree.options).toEqual([
      { id: '11', text: 'Uống', value: 'UONG' },
      { id: '12', text: 'Tiêm tĩnh mạch', value: 'TTM' },
      { id: '13', text: 'Bôi ngoài da', value: 'BOI' },
    ]);
    expect(tree.selected).toEqual(['UONG', 'BOI']);
  });

  it('rỗng thật giữ nguyên; data không phải mảng/dòng hỏng ném (không rỗng giả)', () => {
    expect(dosageTreeFromRows([])).toEqual({ options: [], selected: [] });
    for (const bad of [
      null,
      undefined,
      {},
      'x',
      [null],
      ['UONG'],
      [node({ id: '' })],
      [node({ id: 11 })],
      [node({ text: null })],
      [node({ text: '  ' })],
      [node({ value: '' })],
      [node({ value: null })],
      [node({ parentId: '1' })],
      [node({ checkstate: '1' })],
      [node({ checkstate: -1 })],
      [node({ checkstate: 0.5 })],
      [node({ hasChildren: true })],
      [node({ showcheck: false })],
    ]) {
      expect(() => dosageTreeFromRows(bad), JSON.stringify(bad)).toThrow();
    }
  });

  it('trùng id hoặc trùng mã cách dùng -> ném, không checkbox/csv mơ hồ', () => {
    expect(() => dosageTreeFromRows([node(), node({ value: 'KHAC' })])).toThrow();
    expect(() => dosageTreeFromRows([node(), node({ id: '99' })])).toThrow();
  });

  it('jxCode dòng bắt buộc (gốc thiếu chọn vẫn mở cây trống rồi ghi junk)', () => {
    expect(dosageTreeParams(' 34 ')).toEqual({ jxCode: '34' });
    expect(() => dosageTreeParams('')).toThrow();
    expect(() => dosageTreeParams('   ')).toThrow();
    expect(() => dosageTreeParams(null)).toThrow();
    expect(() => dosageTreeParams({ jxCode: '34' })).toThrow();
  });

  it('csv lưu đúng getCheckedValues gốc: thứ tự cây, chỉ mã trong cây, rỗng tường minh', () => {
    const { options } = dosageTreeFromRows([
      node(),
      node({ id: '12', text: 'Tiêm', value: 'TTM', checkstate: 0 }),
      node({ id: '13', text: 'Bôi', value: 'BOI', checkstate: 0 }),
    ]);
    expect(dosageUsageCsv(options, ['BOI', 'UONG', 'BOI', 'MA-GIA', ''])).toBe('UONG,BOI');
    expect(dosageUsageCsv(options, [])).toBe('');
  });
});

describe('dot2411 wiring panel + chặn SubmitForm ở BFF', () => {
  const root = join(process.cwd(), 'src');
  const page = readFileSync(join(root, 'app/du-lieu-co-ban/dang-bao-che/page.tsx'), 'utf8');
  const client = readFileSync(join(root, 'components/BaseCrudClient.tsx'), 'utf8');
  const authPage = readFileSync(
    join(root, 'app/thanh-toan/quan-he-uy-quyen-thuoc/page.tsx'),
    'utf8',
  );

  it('trang dạng bào chế mở panel cây thật, bỏ prompt gõ tay mã cách dùng', () => {
    expect(page).toContain('medicineDosageTree: true');
    expect(page).not.toContain('promptField');
    expect(client).toContain("bffGet('SysMedicineFormulation_GetDosageTree'");
    expect(client).toContain("bffPost('SysMedicineFormulation_SubmitUsage'");
    expect(client).toContain('Cách dùng liên quan');
    expect(BASE_READ_ACTIONS['SysMedicineFormulation_GetDosageTree']).toBe('rows');
    expect(BASE_WRITE_ACTIONS['SysMedicineFormulation_SubmitUsage']).toBe('ack');
  });

  it('SubmitForm quan hệ ủy quyền không có UI gốc -> BFF chặn 403, UpdateAuthority giữ nguyên', () => {
    expect(BASE_WRITE_ACTIONS['SysMedicineAuthorityRelation_SubmitForm']).toBeUndefined();
    expect(BASE_READ_ACTIONS['SysMedicineAuthorityRelation_SubmitForm']).toBeUndefined();
    expect(BASE_WRITE_ACTIONS['SysMedicineAuthorityRelation_UpdateAuthority']).toBe('ack');
    expect(authPage).not.toContain('SysMedicineAuthorityRelation_SubmitForm');
    expect(client).not.toContain("bffPost('SysMedicineAuthorityRelation_SubmitForm'");
  });
});
