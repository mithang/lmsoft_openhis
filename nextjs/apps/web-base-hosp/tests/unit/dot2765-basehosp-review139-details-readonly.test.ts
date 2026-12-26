import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2765 (review139 slice2) — A401 Module/Details + A499
 * User/Details theo docs/decisions-vn-group34.md muc 1 (senior tu
 * approve, quy trinh 6 buoc): "Chi tiet" mo chi-doc mac dinh
 * (field disabled, khong nut Luu), nut "Sua" rieng chuyen sang
 * sua. Chi bat opt-in detailsReadonly o dung 2 trang
 * /to-chuc/menu (A401) va /to-chuc/nguoi-dung (A499); cac trang
 * BaseCrudClient khac giu nguyen hanh vi.
 */
const root = join(__dirname, '..', '..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const crud = read('src/components/BaseCrudClient.tsx');
const menuPage = read('src/app/to-chuc/menu/page.tsx');
const userPage = read('src/app/to-chuc/nguoi-dung/page.tsx');

function pageFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? pageFiles(p) : name === 'page.tsx' ? [p] : [];
  });
}

describe('dot-2765 A401/A499 Details readonly mac dinh', () => {
  it('opt-in detailsReadonly chi bat o dung 4 trang menu + nguoi-dung + to-chuc (dot2848) + nhan-vien (dot2852)', () => {
    expect(menuPage).toContain('detailsReadonly: true');
    expect(userPage).toContain('detailsReadonly: true');
    const enabled = pageFiles(join(root, 'src/app')).filter((p) =>
      readFileSync(p, 'utf8').includes('detailsReadonly: true'),
    );
    expect(enabled).toHaveLength(4);
  });

  it('config khai detailsReadonly va nut Chi tiet mo mode details, Sua mo mode edit', () => {
    expect(crud).toContain('detailsReadonly?: boolean');
    expect(crud).toContain("useState<'add' | 'edit' | 'details'>('add')");
    expect(crud).toContain('Chi tiết');
    expect(crud).toContain("openEdit(row, `${datalistIdPrefix}-details-btn-${i}`, 'details')");
    expect(crud).toContain("openEdit(row, `${datalistIdPrefix}-edit-btn-${i}`, 'edit')");
  });

  it('panel details: tieu de Chi tiet, moi loai field disabled, khong nut Luu', () => {
    expect(crud).toContain("formMode === 'details' ? `Chi tiết bản ghi ${editingId}`");
    // textarea + checkbox/zt + select + input thuong + duty checkbox
    const disabledBindings = crud.match(/disabled=\{formMode === 'details'\}/g) ?? [];
    expect(disabledBindings.length).toBeGreaterThanOrEqual(5);
    // nut Luu chi render khi khong phai details
    expect(crud).toContain("{formMode !== 'details' ? (");
  });

  it('nut Sua trong panel details mo Form rieng (dot-2772 siet dung goc); submit bi chan o details', () => {
    // dot-2772 review140: khong flip setFormMode('edit') tai cho,
    // Sua mo lai openEdit 'edit' nap GetFormJson nhu Form goc.
    expect(crud).not.toContain("setFormMode('edit')");
    expect(crud).toContain("openEdit(detailsRowRef.current");
    expect(crud).toContain("if (!config.submitAction || !form || formMode === 'details' || writeBusyRef.current) return;");
  });

  it('dong/huy/them moi reset mode, khong keo details sang form khac', () => {
    expect(crud).toContain("setFormMode('add')");
  });
});
