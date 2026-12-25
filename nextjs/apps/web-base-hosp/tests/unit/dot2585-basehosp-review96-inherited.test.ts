import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  antibioticFormFromData,
  antibioticRowsFromData,
} from '../../src/lib/antibiotic-type';
import { COMBINATION_TABS } from '../../src/app/to-chuc/to-hop/combination-config';
import { commonLibraryTabConfigs } from '../../src/components/CommonLibraryTabs';

/**
 * dot-2585 review96 slice1 (A359/A360 AntibioticType kế thừa,
 * A368 Combination/Form, A371 CommonLibrary/Form):
 * - Parser loại kháng sinh fail-closed khi qxjbmc non-empty lệch
 *   nhãn option của qxjb (form gốc luôn ghi qxjbmc = text option,
 *   API suy lại từ qxjb; hiện nhãn sai cấp quyền là defect).
 * - Combination tab vật tư thêm jxmc, tab hạng mục thêm pzwh+sccj
 *   đúng vị trí colModel gốc (field có trong VO/entity trả về).
 * - Placeholder form thư viện chung nguyên văn gốc còn thiếu
 *   (sfdl/sfxm/yzpc/yp/hc), không fallback = label.
 */

const row = (over: Record<string, unknown> = {}) => ({
  Id: 'k1',
  typeName: 'Nhóm A',
  typelevel: '1',
  qxjb: '1',
  qxjbmc: 'Thuốc dùng hạn chế',
  parentId: null,
  ...over,
});
const paged = (rows: unknown[]) => ({
  rows,
  total: rows.length,
  page: 1,
  records: rows.length,
});

describe('dot-2585 A359/A360 qxjbmc lệch nhãn fail-closed', () => {
  it('qxjbmc khớp nhãn / rỗng / thiếu vẫn qua, suy nhãn từ qxjb', () => {
    expect(antibioticRowsFromData(paged([row()]), '1')[0].qxjbmc).toBe(
      'Thuốc dùng hạn chế',
    );
    expect(
      antibioticRowsFromData(paged([row({ qxjbmc: '' })]), '1')[0].qxjbmc,
    ).toBe('Thuốc dùng hạn chế');
    const noMc = row();
    delete (noMc as Record<string, unknown>).qxjbmc;
    expect(antibioticRowsFromData(paged([noMc]), '1')[0].qxjbmc).toBe(
      'Thuốc dùng hạn chế',
    );
    expect(antibioticFormFromData(row(), '1')).toEqual({
      Id: 'k1',
      typeName: 'Nhóm A',
      qxjb: '1',
    });
  });

  it('qxjbmc non-empty lệch nhãn qxjb -> throw (list + GetById)', () => {
    const bad = row({ qxjbmc: 'Thuốc dùng không hạn chế' });
    expect(() => antibioticRowsFromData(paged([bad]), '1')).toThrow();
    expect(() => antibioticFormFromData(bad, '1')).toThrow();
    expect(() =>
      antibioticRowsFromData(paged([row({ qxjb: '2', qxjbmc: 'x' })]), '1'),
    ).toThrow();
  });
});

describe('dot-2585 A368 cột hệ thống vật tư/hạng mục', () => {
  it('vật tư có jxmc sau ypzsm; hạng mục có pzwh+sccj sau gg', () => {
    const byId = Object.fromEntries(COMBINATION_TABS.map((t) => [t.id, t]));
    expect(byId['vat-tu'].systemColumns.map((c) => c.name)).toEqual([
      'ypmc', 'gjybdm', 'gjybmc', 'ypgg', 'ypzsm', 'jxmc', 'ycmc',
      'zfxz', 'ybdm', 'py', 'ypCode',
    ]);
    expect(
      byId['vat-tu'].systemColumns.find((c) => c.name === 'jxmc')?.label,
    ).toBe('Dạng bào chế');
    expect(byId['hang-muc'].systemColumns.map((c) => c.name)).toEqual([
      'sfxmmc', 'gjybdm', 'gjybmc', 'gg', 'pzwh', 'sccj', 'zfxz',
      'ybdm', 'py', 'sfxmCode',
    ]);
    expect(
      byId['hang-muc'].systemColumns.find((c) => c.name === 'pzwh')?.label,
    ).toBe('Số đăng ký');
    expect(
      byId['hang-muc'].systemColumns.find((c) => c.name === 'sccj')?.label,
    ).toBe('Nhà sản xuất');
  });
});

describe('dot-2585 A371 placeholder nguyên văn gốc', () => {
  const ph = (
    tab: keyof typeof commonLibraryTabConfigs,
    name: string,
  ): string | undefined =>
    commonLibraryTabConfigs[tab].fields.find(
      (f) => f.name === name && !f.hideInForm,
    )?.placeholder;

  it('sfdl/sfxm/yzpc', () => {
    expect(ph('sfdl', 'dlmc')).toBe('Vui lòng nhập tên');
    expect(ph('sfdl', 'dlCode')).toBe('Vui lòng nhập mã');
    expect(ph('sfdl', 'sn')).toBe('Giữ tối đa 4 chữ số thập phân');
    expect(ph('sfxm', 'sfxmCode')).toBe('Vui lòng nhập mã');
    expect(ph('yzpc', 'yzpcmcsm')).toBe('VD:mỗi ngày 3 lần');
  });

  it('hc: zycldw/zycls/mzcldw/mzcls/bzdw/bzs', () => {
    expect(ph('hc', 'zycldw')).toBe('Đơn vị nội trú');
    expect(ph('hc', 'zycls')).toBe('Hệ số chuyển đổi nội trú');
    expect(ph('hc', 'mzcldw')).toBe('Đơn vị ngoại trú');
    expect(ph('hc', 'mzcls')).toBe('Hệ số chuyển đổi ngoại trú');
    expect(ph('hc', 'bzdw')).toBe('Đơn vị kho thuốc');
    expect(ph('hc', 'bzs')).toBe('Hệ số chuyển đổi kho thuốc');
  });

  it('yp (page thu-vien-chung): cùng 6 placeholder', () => {
    const src = readFileSync(
      join(process.cwd(), 'src/app/he-thong/thu-vien-chung/page.tsx'),
      'utf8',
    );
    for (const [name, text] of [
      ['zycldw', 'Đơn vị nội trú'],
      ['zycls', 'Hệ số chuyển đổi nội trú'],
      ['mzcldw', 'Đơn vị ngoại trú'],
      ['mzcls', 'Hệ số chuyển đổi ngoại trú'],
      ['bzdw', 'Đơn vị kho thuốc'],
      ['bzs', 'Hệ số chuyển đổi kho thuốc'],
    ] as const) {
      expect(src).toContain(`name: '${name}'`);
      expect(src).toContain(`placeholder: '${text}'`);
    }
  });
});
