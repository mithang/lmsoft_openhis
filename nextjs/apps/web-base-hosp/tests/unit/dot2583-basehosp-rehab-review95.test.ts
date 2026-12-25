import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { validateRehabChargeItemSubmit } from '@/lib/rehab-charge-item';
import { validateRehabChargeItemComparisonLookup } from '@/lib/rehab-charge-item-comparison';

/**
 * dot-2583 review95 slice2 (A174 RehabChargeItem/Form, A180
 * RehabChargeItemComparison/Form, A183 GetRehabBindSelect, A185
 * RehabChargeItemComparison/Index): Index RehabChargeItem gốc
 * chỉ Tạo mới + Sửa (không Xóa) nhưng Next khai deleteAction;
 * một mảng fields dùng chung làm cột bảng lệch thứ tự Index gốc
 * (Tên/Mã/Phân loại/Mã đầu chữ/Phương thức tính phí/Hiệu lực/
 * audit/Thứ tự) và px/zt đảo so Form gốc (Tên/Mã/Mã đầu chữ/
 * Phương thức tính phí/Phân loại/Thứ tự/Hiệu lực). Input cả hai
 * Form gốc không placeholder, Next hiện nhãn trùng làm
 * placeholder. px gốc input text bind int .NET nhận "+12",
 * validator cũ chặn oan. Fix: bỏ deleteAction trang hạng mục,
 * tách cột-only/form-only đúng hai thứ tự gốc, placeholder rỗng
 * cho input text/số/lookup, px nhận dấu + trong int32. A183
 * lookup keyword >=2 + cột Code/Name/py giữ nguyên (khóa hồi
 * quy). Không upstream/DB/login/ghi.
 */
function page(rel: string): string {
  return readFileSync(join(process.cwd(), 'src/app', rel, 'page.tsx'), 'utf8');
}

/** Thứ tự khai báo field trong config (theo vị trí xuất hiện). */
function fieldOrder(src: string): string[] {
  return [...src.matchAll(/\{ name: '([^']+)'/g)].map((m) => m[1]);
}

describe('dot2583 A174 Form/Index hạng mục phí phục hồi', () => {
  it('không nút Xóa như Index gốc, giữ list/form/submit gốc', () => {
    const src = page('phuc-hoi/hang-muc-phi');
    expect(src).not.toContain('deleteAction:');
    expect(src).toContain("listAction: 'RehabChargeItem_GetRehabChargeItemList'");
    expect(src).toContain("formAction: 'RehabChargeItem_GetFormJson'");
    expect(src).toContain("submitAction: 'RehabChargeItem_SubmitForm'");
    expect(src).toContain("keywordPlaceholder: 'Tên/Mã/Mã đầu chữ'");
  });

  it('cột Index gốc trước, form Form gốc sau (tách hideInForm/hideInTable)', () => {
    const src = page('phuc-hoi/hang-muc-phi');
    expect(fieldOrder(src)).toEqual([
      // Index.cshtml colModel: Tên/Mã/Phân loại/Mã đầu chữ/
      // Phương thức tính phí/Hiệu lực/audit/Thứ tự
      'Name', 'Code', 'sfflName', 'py', 'CollectionMethod', 'zt',
      'CreateTime', 'LastModifyTime', 'px',
      // Form.cshtml: Tên/Mã/Mã đầu chữ/Phương thức tính phí/
      // Phân loại/Thứ tự/Hiệu lực (Tổ chức do phiên ép)
      'Name', 'Code', 'py', 'CollectionMethod', 'sfflCode', 'px', 'zt',
    ]);
    // Bản cột không vào form/payload, bản form không vào cột.
    expect(src).toContain("{ name: 'sfflName', label: 'Phân loại', hideInForm: true }");
    expect(src).toContain("optionsAction: 'RehabChargeItem_GetsfflBindSelect'");
    expect(src).toContain("{ name: 'zt', label: 'Hiệu lực', hideInTable: true }");
  });

  it('input form không placeholder như gốc, select giữ ==Vui lòng chọn==', () => {
    const src = page('phuc-hoi/hang-muc-phi');
    for (const name of ['Name', 'Code', 'py', 'px']) {
      expect(src, name).toContain(`{ name: '${name}', label:`);
      expect(src.match(new RegExp(`name: '${name}'[^}]*placeholder: ''`, 'g'))).toHaveLength(1);
    }
    expect(src).toContain("{ value: '', label: '==Vui lòng chọn==' }");
    expect(src).toContain("{ value: '1', label: 'Số lần dịch vụ' }");
    expect(src).toContain("{ value: '2', label: 'Thời lượng' }");
  });

  it('px "+12" hợp lệ như bind int gốc, dạng lệch vẫn chặn', () => {
    const base = {
      Name: 'Xoa bop', Code: 'KF01', py: 'XB',
      CollectionMethod: '1', sfflCode: 'FL01', zt: '1',
    };
    const ok: Record<string, unknown> = { entity: { ...base, px: '+12' } };
    expect(validateRehabChargeItemSubmit(ok)).toBeNull();
    expect((ok.entity as Record<string, unknown>).px).toBe(12);
    for (const px of ['+ 12', '++12', '+2147483648', '1.5', 'abc']) {
      const bad: Record<string, unknown> = { entity: { ...base, px } };
      expect(validateRehabChargeItemSubmit(bad), px).toBe(
        'Trường Thứ tự phải là số nguyên',
      );
    }
  });
});

describe('dot2583 A180/A183/A185 đối chiếu hạng mục', () => {
  it('4 input Form gốc không placeholder, lookup/cột giữ nguyên', () => {
    const src = page('phuc-hoi/doi-chieu-hang-muc');
    expect(src).not.toContain('deleteAction:');
    for (const name of ['kfsfxmName', 'xtsfxmName', 'kfsfxmCode', 'xtsfxmCode']) {
      expect(
        src.match(new RegExp(`name: '${name}', placeholder: ''`, 'g')),
        name,
      ).toHaveLength(1);
    }
    // A185 Index colModel + A180 Form tên->mã giữ nguyên thứ tự.
    expect(fieldOrder(src)).toEqual([
      'kfsfxmCode', 'kfsfxmName', 'xtsfxmCode', 'xtsfxmName', 'dj',
      'xtsfxm_duration', 'kfsfxmName', 'xtsfxmName', 'kfsfxmCode',
      'xtsfxmCode', 'zt',
    ]);
    // A183 floating selector gốc: Code/Name/py, minlength 2.
    expect(src).toContain("lookupAction: 'RehabChargeItemComparison_GetRehabBindSelect'");
    expect(src).toContain("lookupNameField: 'Name'");
    expect(src).toContain("lookupCodeField: 'Code'");
    expect(src).toContain("lookupTargetField: 'kfsfxmCode'");
    expect(src).toContain("lookupExtraFields: ['py']");
    expect(src).toContain("keywordPlaceholder: 'Tên/Mã/Mã đầu chữ'");
  });

  it('A183 lookup keyword trim >=2 ký tự, lệch dạng chặn', () => {
    expect(validateRehabChargeItemComparisonLookup({ keyword: 'ab' })).toBeNull();
    for (const payload of [
      {},
      { keyword: '' },
      { keyword: ' a ' },
      { keyword: 12 },
      { keyword: 'ab', key: 'cd' },
    ]) {
      expect(
        validateRehabChargeItemComparisonLookup({ ...payload }),
        JSON.stringify(payload),
      ).toBe('Từ khóa tìm kiếm không hợp lệ');
    }
  });
});
