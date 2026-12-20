// dot-1541: BaseHosp residual prompt 0/1 -> nut co dinh dung goc toggle.
// Goc HOSP.Web SysChargeItem/Index.cshtml + ChargeCategory/Index.cshtml:
// cot "Hieu luc" zt formatter toggle: zt=="1" -> toggleZt(id,0),
// nguoc lai toggleZt(id,1); toggleZt POST {sfxmId|dlId, zt:newZt}.
// Khong prompt go 0/1. Backend HOSP.API: SysChargeItem_UpdateZt
// PInt(sfxmId,keyValue)+P(zt); ChargeCategory_UpdateZt PInt(dlId,keyValue)
// +P(zt) -> giu keyValue src cu (dot-1449), chi co dinh zt '=1'/'=0'
// va showWhen theo zt nhu dot-1494 bao-cao. Payload truoc/sau cung
// {keyValue, zt:'0'|'1'}.
// Khong dung Department_UpdateYbUpload: goc khoa-phong la goi BHYT
// ngoai 3401/3402/3403 (SyncYbyp family, khong tu quyet) - giu nguyen.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { rowActionVisible, type BaseRowAction } from '../../src/components/BaseCrudClient';

const unitDir = dirname(fileURLToPath(import.meta.url));
const appRoot = join(unitDir, '../..');
const page = (rel: string) => readFileSync(join(appRoot, 'src/app', rel, 'page.tsx'), 'utf8');

const SYS_PAGES = [
  'du-lieu-co-ban/danh-muc-thu-phi',
  'du-lieu-co-ban/vat-tu',
  'thanh-toan/hang-muc-phi',
];

const bat: BaseRowAction = {
  label: 'Bật hiệu lực',
  action: 'SysChargeItem_UpdateZt',
  params: { keyValue: 'sfxmId', zt: '=1' },
  showWhen: [{ field: 'zt', notEquals: '1' }],
};
const tat: BaseRowAction = {
  ...bat,
  label: 'Tắt hiệu lực',
  params: { keyValue: 'sfxmId', zt: '=0' },
  showWhen: [{ field: 'zt', equals: '1' }],
};

describe('dot-1541 UpdateZt Bat/Tat hieu luc dung goc toggle, khong prompt', () => {
  it.each(SYS_PAGES)('%s: 2 nut co dinh zt =1/=0, keyValue tu sfxmId', (rel) => {
    const src = page(rel);
    expect(src).toContain(
      "label: 'Bật hiệu lực', action: 'SysChargeItem_UpdateZt', params: { keyValue: 'sfxmId', zt: '=1' }, showWhen: [{ field: 'zt', notEquals: '1' }]",
    );
    expect(src).toContain(
      "label: 'Tắt hiệu lực', action: 'SysChargeItem_UpdateZt', params: { keyValue: 'sfxmId', zt: '=0' }, showWhen: [{ field: 'zt', equals: '1' }]",
    );
    expect(src).not.toContain('promptField');
    expect(src).not.toContain('Đổi trạng thái');
  });

  it('phan-loai-phi: 2 nut co dinh zt =1/=0, keyValue tu dlId', () => {
    const src = page('thanh-toan/phan-loai-phi');
    expect(src).toContain(
      "label: 'Bật hiệu lực', action: 'ChargeCategory_UpdateZt', params: { keyValue: 'dlId', zt: '=1' }, showWhen: [{ field: 'zt', notEquals: '1' }]",
    );
    expect(src).toContain(
      "label: 'Tắt hiệu lực', action: 'ChargeCategory_UpdateZt', params: { keyValue: 'dlId', zt: '=0' }, showWhen: [{ field: 'zt', equals: '1' }]",
    );
    expect(src).not.toContain('promptField');
    expect(src).not.toContain('Đổi trạng thái');
  });

  it('showWhen khop toggle goc: zt=1 chi Tat, zt khac 1 chi Bat', () => {
    for (const zt of ['1', 1]) {
      expect(rowActionVisible(tat, { zt })).toBe(true);
      expect(rowActionVisible(bat, { zt })).toBe(false);
    }
    for (const zt of ['0', 0, '', null, undefined, '2']) {
      expect(rowActionVisible(bat, { zt })).toBe(true);
      expect(rowActionVisible(tat, { zt })).toBe(false);
    }
  });

  it('khoa-phong uploadYB giu nguyen (BHYT ngoai, khong tu quyet)', () => {
    const src = page('to-chuc/khoa-phong');
    expect(src).toContain(
      "action: 'Department_UpdateYbUpload', params: { id: 'Id' }, promptField: { name: 'uploadYB'",
    );
  });
});
