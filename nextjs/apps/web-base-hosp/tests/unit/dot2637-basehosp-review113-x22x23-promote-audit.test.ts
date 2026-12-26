import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { validateCoreSubmitStrict } from '@/lib/core-submit-strict';
import { validateModuleSubmit } from '@/lib/module-submit';

/**
 * dot-2637 review113 slice2: audit promote X-22/X-23 sau union
 * strict 100/100 (dot-2633/2634/2635). Kiểm FK/rule còn thiếu
 * bằng targeted invalid-only (không DB ghi, không login):
 * cây menu Module_SubmitForm là họ tree SubmitForm duy nhất
 * chưa chặn ParentId tự trỏ chính nó (Organize/Department/
 * ItemsData/ItemsType/ProductType/AntibioticType/
 * ChargeCategory/SysChargeClassification đã chặn ở tier1);
 * backend SysModuleDmnService.SubmitForm cũng không kiểm nên
 * sửa menu với ParentId = khóa sửa tạo vòng cây menu.
 * Đồng thời khóa docs denominators/validation-audit đúng union
 * 100/100, không còn dòng lịch sử 83/85/82 gây hiểu nhầm.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

describe('dot-2637 review113 X-22/X-23 promote audit', () => {
  it('Module_SubmitForm: ParentId tự trỏ chính nó bị chặn invalid-only mọi alias', () => {
    const cases: Record<string, unknown>[] = [
      {
        keyValue: 'm1',
        entity: { Id: 'm1', Name: 'Menu', Target: 'iframe', ParentId: 'm1' },
      },
      {
        id: 'm1',
        entity: { Name: 'Menu', Target: 'expand', parentid: ' m1 ' },
      },
      {
        keyValue: 'm1',
        entity: { Id: 'm1', ParentId: 'm1', PARENTID: 'm1' },
      },
    ];
    for (const payload of cases) {
      expect(validateCoreSubmitStrict('Module_SubmitForm', payload)).toBe(
        'Trường Menu cha không hợp lệ',
      );
    }
  });

  it('Module_SubmitForm: cha hợp lệ/rỗng/tạo mới qua strict + tier1', () => {
    const edit = {
      keyValue: 'm1',
      entity: { Id: 'm1', Name: 'Menu', Target: 'iframe', ParentId: 'm0' },
    };
    expect(validateCoreSubmitStrict('Module_SubmitForm', edit)).toBeNull();
    expect(validateModuleSubmit(edit)).toBeNull();

    const root = {
      keyValue: 'm1',
      entity: { Id: 'm1', Name: 'Menu', Target: 'expand', ParentId: '' },
    };
    expect(validateCoreSubmitStrict('Module_SubmitForm', root)).toBeNull();
    expect(validateModuleSubmit(root)).toBeNull();

    const create = {
      entity: { Name: 'Menu con', Target: 'iframe', ParentId: 'm0' },
    };
    expect(validateCoreSubmitStrict('Module_SubmitForm', create)).toBeNull();
    expect(validateModuleSubmit(create)).toBeNull();
  });

  it('docs union 100/100: denominators một tiêu đề, không còn 83/85/82 còn-lại', () => {
    const doc = read('docs/x-coverage-denominators.md');
    expect(doc.match(/^# Mẫu số con/gm)).toHaveLength(1);
    expect(doc).toContain('strict 100/100');
    expect(doc).toContain('131 export'); // dot-2794
    expect(doc).toContain('18 lock test');
    for (const stale of ['83/100', '85/100', '82/100']) {
      expect(doc).not.toContain(stale);
    }
    expect(doc).not.toMatch(/Còn \*\*(17|15|18) action\*\*/);
  });

  it('validation-audit: mục union dot-2637 100/100, số cũ ghi rõ lịch sử', () => {
    const doc = read('docs/validation-audit-matrix.md');
    expect(doc).toContain('dot-2637 review113');
    expect(doc).toContain('strict 100/100');
    expect(doc).toContain('SubmitForm 48/48');
    expect(doc).toContain('DeleteForm 14/14');
    // Số dot-2547 chỉ còn như lịch sử tại base cũ, không phải hiện hành.
    expect(doc).toContain('lịch sử tại base `090dc0349`');
  });
});
