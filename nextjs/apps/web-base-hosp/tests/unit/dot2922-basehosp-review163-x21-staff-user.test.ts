import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2922 (review163 slice3, X-21): nhan-vien 22 + nguoi-dung 19
 * control <44px live r162 + 7 checkbox trong dialog UserSelector.
 * Senior tu approve (WCAG 2.5.5/GOV.UK, mau dot-2901/2912):
 * - Control thuoc route/client (relations select/input/nut Tim
 *   kiem/Luu/Tai lai, signature file/nut, link ma tai khoan h18,
 *   link quay lai o trang loi) nang truc tiep min-h-[44px].
 * - Checkbox: label vung bam min-h-[44px] + cursor-pointer; hop
 *   control 44x44 qua scoped descendant selector o page/dialog/
 *   tree (p-2.5 giu glyph 24px h-6 w-6 nhu khoa cu dot-2572/2575,
 *   khong phong glyph).
 * - Control do component dung chung render tren 2 route
 *   (BaseCrud, StaffExportForm, ErrorState) duoc scoped wrapper
 *   o page.tsx cua route phu: button/input/select/textarea/label
 *   min-h 44px, checkbox/radio 44x44 — KHONG sua shared/globals/
 *   Shell/route khac. Dialog/tree tu mang scoped checkbox nen
 *   dung o route khac (vai-tro) van 44px trong dialog.
 * Khong doi nghiep vu/aria/flow; X-21 giu PARTIAL toi live
 * boundingBox desktop+mobile cua web-checker + parent chot.
 */
const root = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(root, rel), 'utf8');

const staffPage = read('src/app/to-chuc/nhan-vien/page.tsx');
const usersPage = read('src/app/to-chuc/nguoi-dung/page.tsx');
const staffRel = read('src/app/to-chuc/nhan-vien/StaffRelationsClient.tsx');
const userRel = read('src/app/to-chuc/nguoi-dung/UserRelationsClient.tsx');
const signature = read('src/app/to-chuc/nhan-vien/StaffSignaturePreview.tsx');
const users = read('src/app/to-chuc/nguoi-dung/UsersClient.tsx');
const detail = read('src/app/to-chuc/nguoi-dung/[account]/UserDetailClient.tsx');
const dialog = read('src/app/to-chuc/nguoi-dung/UserSelectorDialog.tsx');
const tree = read('src/app/to-chuc/nguoi-dung/UserSelectorTree.tsx');

const CB =
  '[&_input[type=checkbox]]:h-11 [&_input[type=checkbox]]:w-11 ' +
  '[&_input[type=checkbox]]:shrink-0 [&_input[type=checkbox]]:cursor-pointer ' +
  '[&_input[type=checkbox]]:p-2.5';

describe('dot2922 X-21 44px nhan-vien + nguoi-dung + dialog UserSelector', () => {
  it('page wrapper scoped 44px ca 2 route (shared-rendered control, khong sua shared)', () => {
    for (const page of [staffPage, usersPage]) {
      for (const sel of ['button', 'input', 'select', 'textarea', 'label']) {
        expect(page).toContain(`[&_${sel}]:min-h-[44px]`);
      }
      expect(page).toContain(CB);
      expect(page).toContain('[&_input[type=radio]]:h-11');
    }
  });

  it('relations: select/input/nut truc tiep min-h 44px, khong con py-only <44', () => {
    for (const src of [staffRel, userRel]) {
      // 2 nut Tai lai + Luu + Tim kiem
      expect(src.match(/inline-flex min-h-\[44px\] items-center justify-center rounded-md/g)?.length).toBe(4);
      // select/input w-full
      expect(src.match(/block min-h-\[44px\] w-full/g)?.length).toBeGreaterThanOrEqual(2);
      expect(src).not.toContain('className="rounded-md bg-blue-700 px-4 py-2');
      expect(src).not.toContain('className="rounded-md bg-slate-700 px-3 py-2');
      expect(src).not.toContain('className="mt-2 rounded-md bg-red-700 px-3 py-1.5');
    }
  });

  it('checkbox relations/dialog/tree: label min-h 44px cursor-pointer, glyph h-6 w-6 giu nguyen', () => {
    for (const src of [staffRel, userRel]) {
      expect(src).toContain(
        '<label className="flex min-h-[44px] cursor-pointer items-center gap-2 text-sm text-slate-900">',
      );
      // dot-2928: hop checkbox 44x44 truc tiep (p-2.5 giu glyph)
      expect(src).toContain('className="h-11 w-11 shrink-0 p-2.5"');
    }
    expect(dialog).toContain(CB);
    expect(dialog).toContain(
      '<label className="flex min-h-[44px] items-center gap-2">',
    );
    expect(tree).toContain(CB);
    expect(tree).toContain(
      '<label className="flex min-h-[44px] items-center gap-2">',
    );
    expect(tree.match(/cursor-pointer/g)?.length).toBeGreaterThanOrEqual(2);
  });

  it('dialog: search/close/huy/xac nhan da 44px + scoped checkbox 44', () => {
    expect(dialog).toContain('className="mt-1 min-h-[44px] w-full');
    expect(dialog.match(/min-h-\[44px\]/g)?.length).toBeGreaterThanOrEqual(5);
  });

  it('signature: nut + file input/file button 44px', () => {
    expect(signature.match(/inline-flex min-h-\[44px\] items-center justify-center rounded-md/g)?.length).toBe(3);
    expect(signature).toContain('block min-h-[44px] w-full max-w-md');
    expect(signature).toContain('file:min-h-[44px]');
  });

  it('link ma tai khoan + link quay lai trang loi 44px (het h18/h20)', () => {
    expect(users).toContain(
      'className="inline-flex min-h-[44px] min-w-[44px] items-center font-mono',
    );
    expect(detail).not.toContain(
      'className="text-sm font-medium text-teal-800 underline',
    );
    expect(detail.match(/inline-flex min-h-\[44px\]/g)?.length).toBe(2);
  });

  it('khong min-h duoi 44px trong pham vi slice', () => {
    for (const src of [staffPage, usersPage, staffRel, userRel, signature, users, detail, dialog, tree]) {
      expect(src).not.toMatch(/min-[hw]-\[(?:3[0-9]|4[0-3])px\]/);
    }
  });
});
