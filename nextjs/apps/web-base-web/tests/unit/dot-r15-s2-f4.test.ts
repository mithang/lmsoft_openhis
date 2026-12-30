import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  linkedUsageLabels,
  resolveSelectedJxCode,
} from '@/app/du-lieu-co-ban/dang-bao-che/FormulationUsageLink';

// Vòng 15 S2 — họ F4 thuốc, chuẩn bị live L4 (LC-040..LC-064).
// Defect nền e55bec24a: mã đang chọn cũ sau tải lại làm đếm liên hệ sai,
// nhãn liên hệ rỗng che mã thật, tab không theo điều hướng/thiếu trợ
// năng, số dòng đóng cứng 43/36 trong chữ hiển thị, placeholder tìm
// kiếm quản trị lệch Index gốc "Tên/Mã".
const read = (p: string) => readFileSync(resolve(__dirname, '../..', p), 'utf8');

describe('vòng 15 S2 F4 — chọn dạng bào chế sau tải lại', () => {
  it('giữ mã đang chọn nếu còn trong danh sách (kể cả đệm trắng)', () => {
    expect(resolveSelectedJxCode([{ jxCode: '1' }, { jxCode: '34 ' }], '34')).toBe('34');
  });

  it('mã cũ đã mất thì chọn mã hợp lệ đầu tiên, không đếm liên hệ sai', () => {
    expect(resolveSelectedJxCode([{ jxCode: ' ' }, { jxCode: '7' }, { jxCode: '9' }], '34')).toBe('7');
    expect(resolveSelectedJxCode([{ jxCode: 7 }, { jxCode: '9' }], '')).toBe('7');
  });

  it('toàn mã rỗng/rác thì rỗng để hiện trạng thái rỗng trung thực', () => {
    expect(resolveSelectedJxCode([{ jxCode: '' }, { jxCode: null }, { jxCode: ['1'] }], '34')).toBe('');
    expect(resolveSelectedJxCode([], '34')).toBe('');
  });
});

describe('vòng 15 S2 F4 — nhãn cách dùng liên hệ', () => {
  it('nhãn thật: cắt khoảng trắng, bỏ rỗng, khử trùng', () => {
    expect(linkedUsageLabels({ yfCode: '1,2', yfLabels: [' Uống (1) ', '', 'Uống (1)', 'Tiêm (2)'] })).toEqual([
      'Uống (1)',
      'Tiêm (2)',
    ]);
  });

  it('nhãn rỗng/toàn trắng lùi về mã yfCode thật, không báo 0 liên hệ', () => {
    expect(linkedUsageLabels({ yfCode: '1, 2', yfLabels: [] })).toEqual(['1', '2']);
    expect(linkedUsageLabels({ yfCode: '1,2', yfLabels: [' ', ''] })).toEqual(['1', '2']);
    expect(linkedUsageLabels({ yfCode: '1,2', yfLabels: [1, null] })).toEqual(['1', '2']);
  });

  it('không mã liên hệ thì rỗng thật', () => {
    expect(linkedUsageLabels({ yfCode: '', yfLabels: [] })).toEqual([]);
    expect(linkedUsageLabels({ yfCode: null })).toEqual([]);
    expect(linkedUsageLabels(null)).toEqual([]);
  });
});

describe('vòng 15 S2 F4 — tab, chữ hiển thị, placeholder gốc', () => {
  it('tab đồng bộ điều hướng và đủ ngữ nghĩa trợ năng + phím điều hướng', () => {
    const tabs = read('src/app/du-lieu-co-ban/dang-bao-che/DrugFormulationTabs.tsx');
    expect(tabs).toContain('useEffect');
    expect(tabs).toContain('setTab(defaultTab)');
    expect(tabs).toContain('aria-controls=');
    expect(tabs).toContain('role="tabpanel"');
    expect(tabs).toContain('aria-labelledby=');
    expect(tabs).toContain('ArrowRight');
    expect(tabs).toContain('ArrowLeft');
    expect(tabs).toContain('Home');
    expect(tabs).toContain('End');
  });

  it('không đóng cứng số dòng mẫu 43/36 trong chữ hiển thị', () => {
    const usage = read('src/app/du-lieu-co-ban/cach-dung-thuoc/page.tsx');
    const formulation = read('src/app/du-lieu-co-ban/dang-bao-che/page.tsx');
    expect(usage).not.toContain('Danh sách 43');
    expect(usage).not.toContain('lấy hết 43');
    expect(formulation).not.toContain('Danh sách 36');
    expect(formulation).not.toContain('Mã 34 xuất hiện');
  });

  it('placeholder tìm kiếm quản trị đúng Index gốc từng họ', () => {
    for (const p of [
      'src/app/du-lieu-co-ban/don-vi-thuoc/page.tsx',
      'src/app/du-lieu-co-ban/dang-bao-che/page.tsx',
      'src/app/du-lieu-co-ban/cach-dung-thuoc/page.tsx',
    ]) {
      expect(read(p)).toContain("keywordPlaceholder: 'Tên/Mã'");
    }
    expect(read('src/app/du-lieu-co-ban/phan-loai-thuoc/page.tsx')).toContain(
      "keywordPlaceholder: 'Tên/Mã/Mã đầu chữ'",
    );
  });

  it('action/trường bắt buộc F4 giữ nguyên đối chiếu controller gốc', () => {
    const all = [
      'src/app/du-lieu-co-ban/don-vi-thuoc/page.tsx',
      'src/app/du-lieu-co-ban/dang-bao-che/page.tsx',
      'src/app/du-lieu-co-ban/cach-dung-thuoc/page.tsx',
      'src/app/du-lieu-co-ban/phan-loai-thuoc/page.tsx',
    ]
      .map(read)
      .join('\n');
    for (const action of [
      'SysMedicineUnit_GetGridJson',
      'SysMedicineUnit_SubmitForm',
      'SysMedicineFormulation_GetGridJson',
      'SysMedicineFormulation_SubmitUsage',
      'SysMedicineFormulation_GetDosageTree',
      'SysMedicineUsage_GetGridJson',
      'SysMedicineUsage_DeleteForm',
      'SysMedicineClassification_GetGridJson',
      'SysMedicineClassification_SubmitForm',
    ]) {
      expect(all).toContain(action);
    }
  });
});
