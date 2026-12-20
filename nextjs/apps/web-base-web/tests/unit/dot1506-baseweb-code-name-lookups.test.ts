import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { buildCodeNameMap, lookupLabel } from '@/lib/code-lookups';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');

/**
 * dot-1506 — chi tiết thuốc jx/dlCode/yfCode/ypflCode + hạng mục
 * sfdlCode: tên thật từ selector gốc SysMedicineAdd/SysChargeItem
 * Form qua action đã trong BASE_READ_ACTIONS. Shape mẫu đúng entity/
 * node backend: formulation {jxId,jxCode,jxmc}, classification
 * {ypflId,ypflCode,ypflmc}, usage {yfId,yfCode,yfmc}, ChargeCategory
 * node {id=dlCode,text=dlmc,value=dlCode}. ypcd/flCode/zhxz giữ mã.
 */
describe('dot-1506 BaseWeb lookup tên chi tiết thuốc/thu phí', () => {
  it('jx/ypfl/yf: khóa là Code entity, không khớp nhầm Id số', () => {
    const jx = buildCodeNameMap(
      [{ jxId: 7, jxCode: '1', jxmc: 'Viên nén' }, { jxId: 8, jxCode: '2', jxmc: 'Viên nang' }],
      ['jxCode'],
      ['jxmc'],
    );
    expect(lookupLabel('1', jx)).toBe('Viên nén (1)');
    expect(lookupLabel('7', jx)).toBe('7');
    const ypfl = buildCodeNameMap(
      [{ ypflId: 3, ypflCode: 'KS', ypflmc: 'Kháng sinh' }],
      ['ypflCode'],
      ['ypflmc'],
    );
    expect(lookupLabel('KS', ypfl)).toBe('Kháng sinh (KS)');
    expect(lookupLabel('3', ypfl)).toBe('3');
    const yf = buildCodeNameMap(
      [{ yfId: 9, yfCode: 'U', yfmc: 'Uống' }],
      ['yfCode'],
      ['yfmc'],
    );
    expect(lookupLabel('U', yf)).toBe('Uống (U)');
    expect(lookupLabel('9', yf)).toBe('9');
  });

  it('dlCode/sfdlCode: node id=value=dlCode, text=dlmc; trùng mơ hồ/lạ/rỗng giữ trung thực', () => {
    const dl = buildCodeNameMap(
      [
        { id: '01', text: 'Thuốc', value: '01', parentId: null },
        { id: '02', text: 'Xét nghiệm', value: '02', parentId: null },
        { id: '02', text: 'Tên khác cùng mã', value: '02', parentId: null },
      ],
      ['id', 'value'],
      ['text'],
    );
    expect(lookupLabel('01', dl)).toBe('Thuốc (01)');
    expect(lookupLabel('02', dl)).toBe('02');
    expect(lookupLabel('99', dl)).toBe('99');
    expect(lookupLabel('', dl)).toBe('—');
    expect(lookupLabel(null, dl)).toBe('—');
    // lookup lỗi -> map rỗng (server fail-soft) -> giữ mã
    expect(lookupLabel('01', buildCodeNameMap(null, ['id'], ['text']))).toBe('01');
  });

  it('wire đúng trang/action allowlist; ypcd/flCode/zhxz không bịa tên', () => {
    const server = read('src/lib/code-lookups-server.ts');
    for (const a of [
      'SysMedicineFormulation_GetListSelectJson',
      'SysMedicineClassification_GetListSelectJson',
      'SysMedicine_GetUsageFloat',
      'ChargeCategory_GetTreeSelectJson',
    ]) {
      expect(server).toContain(`'${a}'`);
      expect(read('src/lib/base-actions.ts')).toContain(`'${a}':`);
    }
    // không truyền treeidFieldName=dlId (đó là ParentId dot-1485, sai khóa dlCode)
    expect(server).not.toContain('treeidFieldName:');
    expect(server).not.toContain("{ treeidFieldName");
    expect(server).toContain("buildCodeNameMap(data, ['jxCode'], ['jxmc'])");
    expect(server).toContain("buildCodeNameMap(data, ['ypflCode'], ['ypflmc'])");
    expect(server).toContain("buildCodeNameMap(data, ['yfCode'], ['yfmc'])");
    expect(server).toContain("buildCodeNameMap(data, ['id', 'value'], ['text'])");

    const med = read('src/app/danh-muc-thuoc/[ypCode]/page.tsx');
    expect(med).toContain("{ label: 'Dạng bào chế', value: lookupLabel(row.jx, jxNames) }");
    expect(med).toContain("{ label: 'Nhóm thuốc', value: lookupLabel(row.dlCode, dlNames) }");
    expect(med).toContain("{ label: 'Đường dùng', value: lookupLabel(row.yfCode, yfNames) }");
    expect(med).toContain("{ label: 'Phân loại thuốc', value: lookupLabel(row.ypflCode, ypflNames) }");
    expect(med).toContain('fetchChargeCategoryNameMap(operator, row.OrganizeId)');
    // ypcd duy nhất còn "(mã)" trên trang; không lookup đoán cho nó
    expect(med.match(/\(mã\)/g)).toHaveLength(2); // 1 nhãn + 1 comment giải thích
    expect(med).toContain("{ label: 'Xuất xứ (mã)', value: fmtDetail(row.ypcd) }");

    const chg = read('src/app/danh-muc-thu-phi/[sfxmCode]/page.tsx');
    expect(chg).toContain("{ label: 'Nhóm thu phí', value: lookupLabel(row.sfdlCode, sfdlNames) }");
    expect(chg).toContain('fetchChargeCategoryNameMap(operator, row.OrganizeId)');
    // flCode giữ mã: action phân loại chưa allowlist, không gọi lậu
    expect(chg).toContain("{ label: 'Mã phân loại', value: fmtDetail(row.flCode) }");
    expect(server).not.toContain('SysChargeClassification');
    const cash = read('src/app/du-lieu-co-ban/phuong-thuc-tra-tien-mat/page.tsx');
    expect(cash).toContain("{ key: 'zhxz', header: 'Tính chất tài khoản (mã)', mono: true }");
  });
});
