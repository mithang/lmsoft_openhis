import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';

// dot-1340 (BaseHosp tier-2 hideInForm, FE-only) theo basehosp-tier2-scan.md
// (W222): field hiển thị tính sẵn (join/VO) không thuộc contract ghi thì
// hideInForm + bỏ required, giữ cột. doi-chieu: kfsfxmName/xtsfxmName ∉
// RehabChargeItemComparisonEntity (submit Ent<Entity> bỏ qua), tên suy từ mã
// qua SQL join list/form. Thuốc: jxmc chỉ ở SysMedicineVO, service
// SubmitMedicine/UpdateEnityProperties chỉ đọc model.jx (grep model.jxmc = 0)
// nên ô tên required cũ chặn lưu oan; jx là mã ghi thật, nhãn đổi thành
// "Mã dạng bào chế" cho hết trùng nhãn với cột tên jxmc. Không tier-2b,
// không backend SysMedicine SELECT.
vi.mock('@his-next/i18n', () => ({
  fieldLabel: (k: string) => k,
  formatCellValue: (v: unknown) => String(v ?? ''),
  friendlyErrorMessage: (e: unknown, fallback: string) =>
    e instanceof Error && e.message ? e.message : fallback,
}));

import { formFields, tableFields, type BaseField } from '@/components/BaseCrudClient';

const appDir = join(dirname(fileURLToPath(import.meta.url)), '../../src/app');
const page = (rel: string) => readFileSync(join(appDir, rel, 'page.tsx'), 'utf8');

/** Trích đoạn fields: [...] cân bằng ngoặc (bỏ qua options lồng). */
function fieldsSegment(src: string): string {
  const start = src.indexOf('fields: [');
  expect(start).toBeGreaterThanOrEqual(0);
  let depth = 0;
  let quote = '';
  for (let i = start + 'fields: '.length; i < src.length; i++) {
    const c = src[i];
    if (quote) {
      if (c === quote && src[i - 1] !== '\\') quote = '';
    } else if (c === "'" || c === '"' || c === '`') quote = c;
    else if (c === '[' || c === '{') depth++;
    else if (c === ']' || c === '}') {
      depth--;
      if (depth === 0) return src.slice(start, i + 1);
    }
  }
  throw new Error('fields segment không đóng ngoặc');
}

interface ParsedField {
  name: string;
  label: string;
  hideInTable: boolean;
  hideInForm: boolean;
  required: boolean;
}

function parseFields(src: string): ParsedField[] {
  const seg = fieldsSegment(src);
  const starts = [...seg.matchAll(/\{ name: '([^']+)', label: '([^']+)'/g)];
  return starts.map((m, i) => {
    const chunk = seg.slice(m.index, starts[i + 1]?.index ?? seg.length);
    return {
      name: m[1],
      label: m[2],
      hideInTable: /hideInTable: true/.test(chunk),
      hideInForm: /hideInForm: true/.test(chunk),
      required: /required: true/.test(chunk),
    };
  });
}

const tuples = (rel: string) =>
  parseFields(page(rel)).map((f) => [f.name, f.label, f.hideInTable, f.hideInForm, f.required]);

const asBaseFields = (rel: string): BaseField[] =>
  parseFields(page(rel)).map((f) => ({
    name: f.name,
    label: f.label,
    hideInTable: f.hideInTable || undefined,
    hideInForm: f.hideInForm || undefined,
    required: f.required || undefined,
  }));

const MEDICINE_TUPLES = [
  ['ypCode', 'Mã thuốc', false, false, true],
  ['ypmc', 'Tên thuốc', false, false, true],
  ['py', 'Mã đầu chữ', false, false, true],
  ['jx', 'Dạng bào chế', true, false, true], // dot-2559: jx required nhu Form goc
  ['bzdw', 'Đơn vị đóng gói', false, false, true],
  ['lsj', 'Giá bán lẻ', false, false, true],
  ['px', 'Thứ tự', false, false, false],
  ['dlCode', 'Nhóm lớn', false, false, true],
  ['sfdlMc', 'Nhóm lớn', false, true, false],
  ['ypflMc', 'Phân loại', false, true, false],
  ['ypflCode', 'Phân loại thuốc', true, false, false],
  ['ypgg', 'Quy cách thuốc', false, false, true],
  ['jxmc', 'Dạng bào chế', false, true, false],
  ['jldw', 'Đơn vị liều', false, false, true],
  ['jl', 'Hệ số chuyển đổi liều', false, false, true],
  ['ybbz', 'Cờ BHYT', false, false, true],
  ['zfxz', 'Tính chất tự trả', false, false, true],
  ['zycldw', 'Đơn vị nội trú', false, false, true],
  ['mzcldw', 'Đơn vị ngoại trú', false, false, true],
  ['isSynch', 'Trạng thái đồng bộ BHYT', false, true, false],
  ['jzlx', 'Loại ghi sổ khu bệnh', true, false, true],
  ['jybz', 'Cờ thuốc cơ bản', true, false, true],
  ['zbbz', 'Hình thức đấu thầu', true, false, false],
  ['yptssx', 'Thuộc tính thuốc', true, false, false],
  ['tsypbz', 'Cờ thuốc đặc biệt', true, false, false],
  ['zt', 'Trạng thái', false, false, false],
  ['spm', 'Tên thương mại', true, false, false],
  ['pzwh', 'Số đăng ký', true, false, false],
  ['mrjl', 'Liều dùng mặc định', true, false, false],
  ['mrpc', 'Tần suất mặc định', true, false, false],
  ['mryf', 'Cách dùng mặc định', true, false, false],
  ['gjybdm', 'Mã BHYT quốc gia', false, false, false],
  ['gjybmc', 'Tên BHYT quốc gia', false, false, false],
  ['ybdm', 'Mã BHYT', false, false, false],
  ['ybgg', 'Quy cách BHYT', true, false, false],
  ['zfbl', 'Tỷ lệ tự trả', false, false, false],
  ['bz', 'Ghi chú', true, false, false],
  ['pfj', 'Giá bán buôn', true, false, false],
  ['zxdw', 'Đơn vị nhỏ nhất', true, false, false],
  ['zycls', 'Số lượng lẻ nội trú', false, false, true],
  ['mzcls', 'Số lượng lẻ ngoại trú', false, false, true],
  ['bzs', 'Hệ số chuyển đổi kho thuốc', true, false, true], // dot-2559: zycls/mzcls/bzs required
  ['dcxl', 'Giới hạn một lần', true, false, false],
  ['mbxl', 'Giới hạn bệnh mạn tính', true, false, false],
  ['djdw', 'Đơn vị định giá', false, true, false],
  ['ypbzdm', 'Mã đóng gói thuốc', false, true, false],
  ['mzzybz', 'Cờ ngoại trú/nội trú', false, true, false],
  ['cxjje', 'Giá trần BHYT', false, true, false],
  ['ycmc', 'Tên nhà sản xuất', false, false, false],
  ['kcyjz', 'Giá trị cảnh báo tồn kho', true, false, false],
  ['isKss', 'Kháng sinh', true, false, false], // dot-1737 tab khang sinh
  ['kssType1', 'Phân loại kháng sinh cấp 1', true, false, true],
  ['kssType2', 'Phân loại kháng sinh cấp 2', true, false, false],
  ['qxjb', 'Cấp quyền kháng sinh', true, false, false],
  ['jlfwks', 'Liều một lần từ', true, false, false],
  ['jlfwjs', 'Liều một lần đến', true, false, false],
  ['pcfwks', 'Phạm vi tần suất từ (lần/giờ)', true, false, false],
  ['pcfwjs', 'Phạm vi tần suất đến (lần/giờ)', true, false, false],
  ['DDDnum', 'Giá trị DDD', true, false, false],
  ['DDDdw', 'Đơn vị DDD', true, false, false],
  ['kssjldw', 'Đơn vị liều kháng sinh (g)', true, false, false],
  ['xj', 'Hiệu giá (mg)', true, false, false],
  ['kp', 'Bình rỗng', true, false, false],
  ['CreatorCode', 'Người tạo', false, true, false],
  ['CreateTime', 'Thời gian tạo', false, true, false],
  ['LastModifierCode', 'Sửa cuối', false, true, false],
  ['LastModifyTime', 'Thời gian sửa cuối', false, true, false],
]; // dot-1737: +13 field tab khang sinh truoc audit; dot-1684: exact day du (dot-1647/1656/1684 them field sau zt, jx select catalog hideInTable, +ypflCode/mrpc/mryf)

describe('dot-1340 tier-2 hideInForm BaseHosp', () => {
  it('doi-chieu-hang-muc: cột Index hideInForm + form Form hideInTable (dot-2513)', () => {
    expect(tuples('phuc-hoi/doi-chieu-hang-muc')).toEqual([
      ['kfsfxmCode', 'Mã hạng mục phục hồi chức năng', false, true, false],
      ['kfsfxmName', 'Tên hạng mục phục hồi chức năng', false, true, false],
      ['xtsfxmCode', 'HIS Mã hạng mục', false, true, false],
      ['xtsfxmName', 'HIS Tên hạng mục', false, true, false],
      ['dj', 'HIS Đơn giá hạng mục', false, true, false],
      ['xtsfxm_duration', 'HIS Thời lượng hạng mục', false, true, false],
      ['kfsfxmName', 'Tên hạng mục phục hồi chức năng', true, false, true],
      ['xtsfxmName', 'HIS Tên hạng mục', true, false, true],
      ['kfsfxmCode', 'Mã hạng mục phục hồi chức năng', true, false, true],
      ['xtsfxmCode', 'HIS Mã hạng mục', true, false, true],
      ['zt', 'Hiệu lực', false, false, false],
    ]);
    const src = page('phuc-hoi/doi-chieu-hang-muc');
    expect(src).toContain("listAction: 'RehabChargeItemComparison_GetRehabChargeItemComparisonList'");
    expect(src).toContain("idField: 'sfxmdzId'");
    expect(src).toContain("formAction: 'RehabChargeItemComparison_GetFormJson'");
    expect(src).toContain("submitAction: 'RehabChargeItemComparison_SubmitForm'");
    // dot-2550: Index goc khong nut Xoa -> khong deleteAction.
    expect(src).not.toContain('deleteAction:');
    // Cột giữ cả 4 (tên join hiện ở bảng), form/payload chỉ còn 2 mã.
    expect(tableFields(asBaseFields('phuc-hoi/doi-chieu-hang-muc')).map((f) => f.name)).toEqual([
      'kfsfxmCode', 'kfsfxmName', 'xtsfxmCode', 'xtsfxmName', 'dj',
      'xtsfxm_duration', 'zt',
    ]);
    expect(formFields(asBaseFields('phuc-hoi/doi-chieu-hang-muc')).map((f) => f.name)).toEqual([
      'kfsfxmName', 'xtsfxmName', 'kfsfxmCode', 'xtsfxmCode', 'zt',
    ]);
  });

  it.each(['du-lieu-co-ban/danh-muc-thuoc', 'du-lieu-co-ban/thuoc'])(
    '%s: jxmc cột-only không required, jx select catalog Dạng bào chế dot-1684',
    (rel) => {
      // dot-2559: nhan zt thuoc 'Trang thai' vs danh-muc 'Hieu luc'.
      expect(tuples(rel)).toEqual(
        MEDICINE_TUPLES.map((t) =>
          t[0] === 'zt'
            ? [t[0], rel.endsWith('danh-muc-thuoc') ? 'Hiệu lực' : 'Trạng thái', t[2], t[3], t[4]]
            : t,
        ),
      );
      const src = page(rel);
      expect(src).toContain("listAction: 'SysMedicine_GetGridJson'");
      expect(src).toContain("idField: 'ypId'");
      expect(src).toContain("formAction: 'SysMedicine_GetFormJson'");
      expect(src).toContain("submitAction: 'SysMedicine_SubmitForm'");
      expect(src).toContain('pharmacyEmpowerment: true');
      // dot-1684: jx select catalog formulation (jxCode/jxmc) hideInTable
      // như tab thư viện chung; bảng giữ cột tên jxmc, form gửi mã jx.
      expect(src).toContain(
        "{ name: 'jx', label: 'Dạng bào chế', type: 'select', hideInTable: true, required: true, optionsAction: 'SysMedicineFormulation_GetListSelectJson', optionsValueField: 'jxCode', optionsLabelField: 'jxmc' }",
      );
      const tableNames = tableFields(asBaseFields(rel)).map((f) => f.name);
      expect(tableNames).not.toContain('jx');
      expect(tableNames).toContain('jxmc');
      const formNames = formFields(asBaseFields(rel)).map((f) => f.name);
      expect(formNames).toContain('jx');
      expect(formNames).not.toContain('jxmc');
      // Nhãn "Dạng bào chế" đúng 2 field: jx form-only + jxmc cột-only.
      expect(parseFields(src).filter((f) => f.label === 'Dạng bào chế').map((f) => f.name)).toEqual([
        'jx',
        'jxmc',
      ]);
    },
  );

  it('không field nào ở 3 trang vừa hideInForm vừa required', () => {
    for (const rel of [
      'phuc-hoi/doi-chieu-hang-muc',
      'du-lieu-co-ban/danh-muc-thuoc',
      'du-lieu-co-ban/thuoc',
    ]) {
      for (const f of parseFields(page(rel))) {
        expect(f.hideInForm && f.required, `${rel}:${f.name}`).toBe(false);
      }
    }
  });
});
