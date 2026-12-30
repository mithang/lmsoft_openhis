import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const readApp = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

/**
 * Vòng 15 S1 — họ F2 từ điển LC-011..023 (ItemsData + ItemsType).
 * Đối chiếu controller gốc ItemsData/ItemsType (Index, Form,
 * GetSelectJson, GetGridJson, GetFormJson, SubmitForm /
 * GetTreeSelectJson, GetTreeJson, GetTreeGridJson, GetFormJson,
 * SubmitForm; gốc không có DeleteForm) và defect D4/D5 trong
 * docs/round14-l3-f2-checklist.md.
 */
const tuDien = readApp('src/app/tu-dien/page.tsx');
const sysItems = readApp('src/app/du-lieu-co-ban/sys-items/page.tsx');

describe('vòng 15 S1 F2 — không in cứng số đếm thăm dò cũ (D4)', () => {
  it('trang từ điển không còn số 72/388 in cứng, nêu đếm trực tiếp', () => {
    expect(tuDien).not.toContain('72 loại');
    expect(tuDien).not.toContain('388 mục');
    expect(tuDien).toContain('đếm trực tiếp từ dữ liệu thật');
  });

  it('trang loại từ điển không còn số 72 nhóm in cứng', () => {
    expect(sysItems).not.toContain('72 nhóm');
    expect(sysItems).not.toContain('72 dòng');
    expect(sysItems).toContain('đếm trực tiếp từ dữ liệu thật');
  });
});

describe('vòng 15 S1 F2 — chú thích khớp trạng thái ghi thật (D5)', () => {
  it('không còn mô tả phần ghi bị chặn/chỉ-đọc ở trang từ điển', () => {
    expect(tuDien).not.toContain('BLOCKED-NO-API');
    expect(tuDien).not.toContain('BlockedPanel');
    expect(tuDien).toContain('ItemsData_GetGridJson');
    expect(tuDien).toContain('ItemsData_SubmitForm');
  });
});

describe('vòng 15 S1 F2 — cấu hình đúng action gốc, không bịa xóa', () => {
  it('ItemsData: lưới/form/ghi đúng gốc, loại bắt buộc, không deleteAction', () => {
    for (const action of [
      'ItemsData_GetGridJson',
      'ItemsData_GetFormJson',
      'ItemsData_SubmitForm',
    ]) {
      expect(tuDien).toContain(action);
    }
    expect(tuDien).toContain("name: 'ItemId', label: 'Loại từ điển', type: 'select', required: true");
    expect(tuDien).toContain('itemsTypeFilter: true');
    expect(tuDien).not.toContain('deleteAction');
  });

  it('ItemsType: lưới cây/cây chọn loại cha/form/ghi đúng gốc, không deleteAction', () => {
    for (const action of [
      'ItemsType_GetTreeGridJson',
      'ItemsType_GetTreeSelectJson',
      'ItemsType_GetFormJson',
      'ItemsType_SubmitForm',
    ]) {
      expect(sysItems).toContain(action);
    }
    expect(sysItems).not.toContain('deleteAction');
    // Loại cha không bắt buộc (rỗng = loại gốc, đúng gốc).
    expect(sysItems).not.toContain("name: 'ParentId', label: 'Loại cha', type: 'select', required: true");
  });

  it('tên/mã bắt buộc ở cả hai biểu mẫu, thứ tự là số nguyên', () => {
    for (const page of [tuDien, sysItems]) {
      expect(page).toContain("name: 'Name'");
      expect(page).toContain("name: 'Code'");
      expect(page).toContain("name: 'px', label: 'Thứ tự', type: 'number', step: '1'");
    }
  });
});

describe('vòng 15 S1 F2 — tiếng Việt đủ dấu, mẫu 3, hướng dẫn trung thực', () => {
  it('placeholder đủ dấu cho mô tả/thứ tự ở cả hai trang', () => {
    for (const page of [tuDien, sysItems]) {
      expect(page).toContain("placeholder: 'Vui lòng nhập mô tả'");
      expect(page).toContain("placeholder: 'Vui lòng nhập thứ tự'");
    }
  });

  it('ghi chú loại cha/ngừng dùng đúng hành vi gốc, đủ dấu', () => {
    expect(sysItems).toContain('Loại cha để trống nghĩa là loại gốc');
    expect(sysItems).toContain('không có xóa, ngừng dùng bằng trạng thái');
  });

  it('trang từ điển theo mẫu 3: trắng phẳng full màn hình, một xanh #003087, viền xám', () => {
    // Vòng 37 S5: đầu trang/mục trắng phẳng, không còn token ocean cũ.
    expect(tuDien).toContain(
      'w-full max-w-none rounded-sm border border-[#D0D7DE] border-t-4 border-t-[#003087] bg-white',
    );
    expect(tuDien).toContain('shadow-none');
    expect(tuDien).not.toContain('--his-ocean');
    expect(tuDien).not.toMatch(/bg-gradient|linear-gradient/);
  });
});
