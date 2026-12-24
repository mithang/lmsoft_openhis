import { describe, expect, it } from 'vitest';
import {
  COMBINATION_TABS,
  combinationSystemParams,
  combinationYbKeywordFromRow,
  combinationYbParams,
  combinationZfxzLabel,
} from '@/app/to-chuc/to-hop/combination-config';

/**
 * dot-2477 (review 60 slice 2, A021/A029/A033/A034): đối chiếu 4 view
 * Combination gốc + CombinationController + HOSP.API BaseController.Sys2.
 * - Formatter zfxz gốc (Index/materialIndex/projectIndex): switch
 *   EnumZiFuXingZhi ZF=1/Jia=4/Yi=5/Bing=6 -> Tự trả/Loại A/B/C,
 *   default "" (KB=0/FLZF=2/JueDuiZiLi=3 không hiện nhãn). Next cũ
 *   hiện số thô "1"/"4"/"0" qua formatCellValue.
 * - rowNum gốc: Index 10, CatalogComparison 16; material/project
 *   không khai rowNum (mặc định jqGrid 20). Next cũ 20 cho cả 4 tab.
 * - btn_search gốc xóa lọc BHYT + lưới BHYT: Index/material xóa
 *   gjybdm/pzwh/scqy, project chỉ xóa gjybdm, CatalogComparison
 *   phần xóa bị comment (không xóa). Next cũ giữ nguyên lọc/lưới cũ.
 */
const tab = (id: string) => COMBINATION_TABS.find((t) => t.id === id)!;

describe('dot-2477 combination zfxz label', () => {
  it('map đúng formatter gốc 1/4/5/6, còn lại rỗng', () => {
    expect(combinationZfxzLabel('1')).toBe('Tự trả');
    expect(combinationZfxzLabel('4')).toBe('Loại A');
    expect(combinationZfxzLabel('5')).toBe('Loại B');
    expect(combinationZfxzLabel('6')).toBe('Loại C');
    expect(combinationZfxzLabel(1)).toBe('Tự trả');
    expect(combinationZfxzLabel(' 4 ')).toBe('Loại A');
    // Ngoài switch gốc -> "" (Next hiện —)
    for (const v of ['0', '2', '3', '', null, undefined, 'x', {}]) {
      expect(combinationZfxzLabel(v)).toBe('—');
    }
  });
});

describe('dot-2477 combination page size + clear-on-search', () => {
  it('pageSize đúng rowNum gốc từng view', () => {
    expect(tab('thuoc').pageSize).toBe(10);
    expect(tab('vat-tu').pageSize).toBe(20);
    expect(tab('hang-muc').pageSize).toBe(20);
    expect(tab('danh-muc').pageSize).toBe(16);
  });

  it('clearYbOnSystemSearch đúng btn_search gốc', () => {
    expect(tab('thuoc').clearYbOnSystemSearch).toBe('all');
    expect(tab('vat-tu').clearYbOnSystemSearch).toBe('all');
    expect(tab('hang-muc').clearYbOnSystemSearch).toBe('gjybdm');
    expect(tab('danh-muc').clearYbOnSystemSearch).toBeUndefined();
  });
});

describe('dot-2477 combination params (khóa hành vi dot-2391)', () => {
  it('system params ép type lạ về mặc định, trim keyword', () => {
    expect(
      combinationSystemParams(tab('thuoc'), { keyword: '  paracetamol ', type: 'xx', page: 0, rows: 10 }),
    ).toEqual({ type: 'qb', keyword: 'paracetamol', page: '1', rows: '10' });
    expect(
      combinationSystemParams(tab('danh-muc'), { keyword: '', type: '301', page: 2, rows: 16 }),
    ).toEqual({ type: '301', page: '2', rows: '16' });
  });

  it('yb params: hạng mục chỉ gjybdm, dataSource lạ ép 1, py rỗng', () => {
    expect(
      combinationYbParams(tab('hang-muc'), { gjybdm: ' X1 ', pzwh: 'p', ypmc: 'y', dataSource: '9' }),
    ).toEqual({ gjybdm: 'X1', py: '', dataSource: '1' });
    expect(
      combinationYbParams(tab('thuoc'), { gjybdm: '', pzwh: ' SDK ', ypmc: ' Cty ', dataSource: '2' }),
    ).toEqual({ pzwh: 'SDK', ypmc: 'Cty', py: '', dataSource: '2' });
  });

  it('keyword từ dòng: thuốc gjybdm 0 coi chưa đối mã, vật tư/hạng mục chỉ rỗng', () => {
    expect(combinationYbKeywordFromRow(tab('thuoc'), { gjybdm: '0', ypmc: 'Thuốc A' })).toBe('Thuốc A');
    expect(combinationYbKeywordFromRow(tab('thuoc'), { gjybdm: ' G1 ', ypmc: 'Thuốc A' })).toBe('G1');
    expect(combinationYbKeywordFromRow(tab('vat-tu'), { gjybdm: '', ypmc: 'Vật tư A' })).toBe('Vật tư A');
    expect(combinationYbKeywordFromRow(tab('hang-muc'), { gjybdm: null, sfxmmc: 'Hạng mục A' })).toBe('Hạng mục A');
  });
});
