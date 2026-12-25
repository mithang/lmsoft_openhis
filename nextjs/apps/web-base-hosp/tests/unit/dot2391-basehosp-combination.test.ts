import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { BASE_READ_ACTIONS, BASE_WRITE_ACTIONS } from '../../src/lib/base-actions';
import type { CombinationTab } from '../../src/app/to-chuc/to-hop/combination-config';

/**
 * dot-2391 (verify387-combination, review vong 2 A022-A027): 6 action
 * Combination chi doc da co allowlist BFF + HOSP.API nhung khong UI caller
 * (BFF-only): GetMldzxxlist (CatalogComparison, type 101/102/201/301),
 * Getclxxlist/Getxmxxlist (luoi he thong vat tu/hang muc, type qb/yd/wd),
 * GetYpypxxlist/GetYbclxxlist/GetYbxmxxlist (luoi BHYT, dataSource 1/2;
 * thieu type/dataSource hop le thi service dung SQL rong -> loi, nen UI
 * phai luon gui gia tri mac dinh goc). Trang to-hop cu chi co 1 luoi
 * GetYpxxList 2 cot + searchField ybCode ma backend khong doc (tim gia).
 * SaveYpYb/SaveYpcl/SaveYpxm (A030-A032 BLOCKED ghi doi chieu BHYT) va
 * Tải lên/Thu hồi CatalogComparison (POST dich vu BHYT ngoai) KHONG mo.
 */
const unitDir = dirname(fileURLToPath(import.meta.url));
const appRoot = join(unitDir, '../..');
const toHopDir = join(appRoot, 'src/app/to-chuc/to-hop');
const read = (p: string) => (existsSync(p) ? readFileSync(p, 'utf8') : '');
const page = read(join(toHopDir, 'page.tsx'));
const client = read(join(toHopDir, 'CombinationClient.tsx'));
const configSrc = read(join(toHopDir, 'combination-config.ts'));

const SIX = [
  'Combination_GetMldzxxList',
  'Combination_GetYbclxxList',
  'Combination_GetYbxmxxList',
  'Combination_GetYpypxxList',
  'Combination_GetClxxList',
  'Combination_GetXmxxList',
] as const;

describe('dot-2391 Combination A022-A027 co UI caller that, chi doc', () => {
  it('allowlist: 6 action doc paged; Save BHYT khong nam trong read/write', () => {
    for (const a of SIX) expect(BASE_READ_ACTIONS[a]).toBe('paged');
    expect(BASE_READ_ACTIONS['Combination_GetYpxxList']).toBe('paged');
    for (const a of ['Combination_SaveYpYb', 'Combination_SaveYpcl', 'Combination_SaveYpxm']) {
      expect(BASE_READ_ACTIONS[a]).toBeUndefined();
      expect(BASE_WRITE_ACTIONS[a]).toBeUndefined();
    }
  });

  it('trang to-hop dung CombinationClient rieng, bo luoi 2 cot + search ybCode gia', () => {
    expect(page).toContain('CombinationClient');
    expect(page).not.toContain('BaseCrudClient');
    expect(page).not.toContain('ybCode');
  });

  it('client goi du 6 action A022-A027 + GetYpxxList cu, khong goi Save/dich vu ngoai', () => {
    const src = client + configSrc;
    for (const a of [...SIX, 'Combination_GetYpxxList']) expect(src).toContain(a);
    expect(src).not.toContain('SaveYp');
    expect(src).not.toContain('33333');
    expect(client).toContain('/api/base?');
  });

  it('config: 4 tab dung 4 view goc, cot dung colModel goc, mac dinh type/dataSource', async () => {
    const cfg = await import('../../src/app/to-chuc/to-hop/combination-config').catch(
      () => null,
    );
    expect(cfg).not.toBeNull();
    if (!cfg) return;
    const tabs = cfg.COMBINATION_TABS;
    expect(tabs.map((t) => t.id)).toEqual([
      'thuoc',
      'vat-tu',
      'hang-muc',
      'danh-muc',
    ]);
    const byId = Object.fromEntries(tabs.map((t) => [t.id, t])) as Record<string, CombinationTab>;
    expect(byId.thuoc.systemAction).toBe('Combination_GetYpxxList');
    expect(byId.thuoc.ybAction).toBe('Combination_GetYpypxxList');
    expect(byId['vat-tu'].systemAction).toBe('Combination_GetClxxList');
    expect(byId['vat-tu'].ybAction).toBe('Combination_GetYbclxxList');
    expect(byId['hang-muc'].systemAction).toBe('Combination_GetXmxxList');
    expect(byId['hang-muc'].ybAction).toBe('Combination_GetYbxmxxList');
    expect(byId['danh-muc'].systemAction).toBe('Combination_GetMldzxxList');
    // CatalogComparison goc: nut BHYT/doi ma bi comment, chi luoi mldz song.
    expect(byId['danh-muc'].ybAction).toBeUndefined();
    expect(byId['danh-muc'].typeOptions.map((o) => o.value)).toEqual([
      '101',
      '102',
      '201',
      '301',
    ]);
    expect(byId['danh-muc'].defaultType).toBe('101');
    for (const id of ['thuoc', 'vat-tu', 'hang-muc']) {
      expect(byId[id].typeOptions.map((o) => o.value)).toEqual([
        'qb',
        'yd',
        'wd',
      ]);
      expect(byId[id].defaultType).toBe('qb');
    }
    const cols = (t: CombinationTab) => t.systemColumns.map((c) => c.name);
    const ybCols = (t: CombinationTab) => (t.ybColumns ?? []).map((c) => c.name);
    expect(cols(byId.thuoc)).toEqual([
      'ypmc', 'gjybdm', 'gjybmc', 'ypgg', 'pzwh', 'jxmc', 'ycmc', 'zfxz', 'ybdm', 'py', 'ypCode',
    ]);
    expect(ybCols(byId.thuoc)).toContain('ypdm');
    expect(ybCols(byId.thuoc)).toContain('zcmc');
    expect(ybCols(byId.thuoc)).toHaveLength(18);
    // materialIndex colModel ghi sfxmId/sfxmcode/gg nhung VO that la
    // SysMedicineVO (ypId/ypCode/ypgg/ypzsm) — cot phai theo VO.
    expect(cols(byId['vat-tu'])).toEqual([
      'ypmc', 'gjybdm', 'gjybmc', 'ypgg', 'ypzsm', 'jxmc', 'ycmc', 'zfxz', 'ybdm', 'py', 'ypCode',
    ]);
    expect(ybCols(byId['vat-tu'])).toEqual([
      'hcdm', 'djcpmc', 'ggxhs', 'hcqy', 'zcbah', 'zcbar', 'ybxz', 'ybtym', 'cz', 'tz',
      'pym', 'yjfl', 'ejfl', 'sjfl',
    ]);
    expect(cols(byId['hang-muc'])).toEqual([
      'sfxmmc', 'gjybdm', 'gjybmc', 'gg', 'pzwh', 'sccj', 'zfxz', 'ybdm', 'py', 'sfxmCode',
    ]);
    expect(ybCols(byId['hang-muc'])).toEqual([
      'jscsbm', 'gjxmdm', 'gjxmmc', 'bm', 'xmmc', 'ybxz', 'xmnh', 'cwnr', 'jjdw', 'sm', 'pym',
    ]);
    expect(cols(byId['danh-muc'])).toEqual(['name', 'code', 'gjybdm', 'gg', 'isdz']);
  });

  it('params he thong: luon gui type hop le (thieu/sai -> mac dinh), keyword trim', async () => {
    const cfg = await import('../../src/app/to-chuc/to-hop/combination-config').catch(
      () => null,
    );
    expect(cfg).not.toBeNull();
    if (!cfg) return;
    const [thuoc, , , danhMuc] = cfg.COMBINATION_TABS;
    expect(
      cfg.combinationSystemParams(danhMuc, { keyword: '  paracetamol ', type: '', page: 1, rows: 20 }),
    ).toEqual({ type: '101', keyword: 'paracetamol', page: '1', rows: '20' });
    expect(
      cfg.combinationSystemParams(danhMuc, { keyword: '', type: '999', page: 2, rows: 20 }),
    ).toEqual({ type: '101', page: '2', rows: '20' });
    expect(
      cfg.combinationSystemParams(thuoc, { keyword: '', type: 'wd', page: 1, rows: 20 }),
    ).toEqual({ type: 'wd', page: '1', rows: '20' });
  });

  it('params BHYT: luon gui dataSource 1/2; hang muc chi gjybdm (service bo ypmc/pzwh)', async () => {
    const cfg = await import('../../src/app/to-chuc/to-hop/combination-config').catch(
      () => null,
    );
    expect(cfg).not.toBeNull();
    if (!cfg) return;
    const [thuoc, vatTu, hangMuc] = cfg.COMBINATION_TABS;
    expect(
      cfg.combinationYbParams(thuoc, { gjybdm: ' 123 ', pzwh: '', ypmc: 'ABC', dataSource: '' }),
    ).toEqual({ gjybdm: '123', ypmc: 'ABC', py: '', dataSource: '1' });
    expect(
      cfg.combinationYbParams(vatTu, { gjybdm: '', pzwh: 'số 1', ypmc: '', dataSource: '2' }),
    ).toEqual({ pzwh: 'số 1', py: '', dataSource: '2' });
    expect(
      cfg.combinationYbParams(hangMuc, {
        gjybdm: 'DV01',
        pzwh: 'khong-gui',
        ypmc: 'khong-gui',
        dataSource: '9',
      }),
    ).toEqual({ gjybdm: 'DV01', py: '', dataSource: '1' });
  });

  it('chon dong he thong -> tu khoa BHYT dung btn_selectrow goc tung view', async () => {
    const cfg = await import('../../src/app/to-chuc/to-hop/combination-config').catch(
      () => null,
    );
    expect(cfg).not.toBeNull();
    if (!cfg) return;
    const [thuoc, vatTu, hangMuc] = cfg.COMBINATION_TABS;
    // Index: gjybdm null/'0' -> lay ypmc; co ma -> lay ma.
    expect(cfg.combinationYbKeywordFromRow(thuoc, { gjybdm: '0', ypmc: 'Paracetamol' })).toBe(
      'Paracetamol',
    );
    expect(cfg.combinationYbKeywordFromRow(thuoc, { gjybdm: ' 123 ', ypmc: 'X' })).toBe('123');
    // materialIndex goc doc sfxmmc (VO khong co -> undefined, defect copy-paste);
    // ban moi lay ypmc that cua dong vat tu.
    expect(cfg.combinationYbKeywordFromRow(vatTu, { gjybdm: '', ypmc: 'Bông gòn' })).toBe(
      'Bông gòn',
    );
    expect(cfg.combinationYbKeywordFromRow(hangMuc, { gjybdm: null, sfxmmc: 'Siêu âm' })).toBe(
      'Siêu âm',
    );
    expect(cfg.combinationYbKeywordFromRow(thuoc, { gjybdm: { x: 1 }, ypmc: ['y'] })).toBe('');
  });
});
