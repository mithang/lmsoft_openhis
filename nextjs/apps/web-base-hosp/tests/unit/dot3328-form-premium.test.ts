import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// dot-3328 PREMIUM form (shared BaseCrudClient, cơ sở 78371d719):
// chỉ trình bày form/input/button dùng chung — thẻ trường bh-field
// (nhãn semibold rõ, focus-within xanh biển, lỗi validate nổi thẻ đỏ),
// ô nhập/nút chính 48px, nút phụ phân cấp, hàng nút dính đáy,
// mobile 1 cột chạm dễ. Props/validate/handler/API giữ nguyên;
// không globals.css, không Shell, không bảng, không route cụ thể.
const crud = readFileSync(
  join(__dirname, '..', '..', 'src/components/BaseCrudClient.tsx'),
  'utf8',
);
const count = (sub: string) => crud.split(sub).length - 1;

describe('dot-3328 premium form/input/button dùng chung', () => {
  it('input 48px, focus ring 4px, nhãn semibold rõ', () => {
    expect(crud).toContain(
      "'min-h-[48px] w-full min-w-0 border border-[#768692] bg-white px-3 py-2.5",
    );
    expect(crud).toContain('focus-visible:outline-[#ffdd00]');
    expect(crud).toContain('caret-[#003087]');
    expect(crud).toContain(
      "const labelCls =\n  'text-sm font-semibold leading-snug text-[#212b32]';",
    );
    // 6 nhãn trường: từ khóa + searchFields + quyền đã gán +
    // cách dùng + tên quyền + biểu mẫu chính.
    expect(count('bh-field flex')).toBe(4);
    expect(count('bh-field mt-3 flex')).toBe(2);
    expect(count('${labelCls}')).toBe(6);
  });

  it('thẻ trường: focus-within xanh biển, lỗi validate nổi bật, select có chevron', () => {
    expect(crud).toContain('.bh-crud3292 .bh-field{');
    expect(crud).toContain('.bh-crud3292 .bh-field:focus-within{border-color:#212b32;box-shadow:inset 0 0 0 1px #212b32}');
    expect(crud).toContain('.bh-crud3292 .bh-field:has([aria-invalid="true"])');
    expect(crud).toContain('border-color:#d4351c');
    expect(crud).toContain(
      '.bh-crud3292 .bh-field-error{border-left:4px solid #d4351c!important;font-weight:600',
    );
    expect(crud).toContain('.bh-crud3292 .bh-field select{appearance:none;');
    expect(crud).toContain('padding-right:2.6rem');
    expect(crud).toContain('.bh-crud3292 .bh-field textarea{min-height:6rem');
    expect(crud).toContain('@media (forced-colors:active)');
    expect(crud).toContain('@media (prefers-reduced-motion:reduce)');
  });

  it('phân cấp nút chính/phụ/thêm mới, hàng nút dính đáy >=48px', () => {
    expect(crud).toContain(
      "'inline-flex min-h-[48px] items-center justify-center gap-2 bg-[#003087] px-5",
    );
    expect(crud).toContain('hover:bg-[#00215c]');
    // Nút phụ: trắng viền xanh đậm, chữ xanh đậm (không gradient).
    expect(crud).toContain('border border-[#003087] bg-white px-4 py-2 text-[15px] font-semibold text-[#003087]');
    expect(count('bh-form-actions mt-5 flex flex-wrap gap-2.5')).toBe(4);
    expect(crud).toContain('.bh-crud3292 .bh-form-actions{position:sticky;bottom:0');
    expect(crud).toContain('.bh-crud3292 .bh-form-actions button{min-height:48px}');
    expect(crud).toContain('.bh-crud3292 .bh-toolbar button{min-height:48px}');
  });

  it('mobile 1 cột: trường/nút toàn chiều ngang, chạm >=44px', () => {
    expect(crud).toContain(
      'bh-form-grid mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-4',
    );
    expect(crud).toContain('.bh-crud3292 .bh-toolbar .bh-field{flex-basis:100%}');
    expect(crud).toContain('.bh-crud3292 .bh-toolbar button{flex:1 1 100%}');
    expect(crud).toContain('.bh-crud3292 .bh-form-actions{flex-direction:column-reverse}');
    expect(crud).toContain('.bh-crud3292 .bh-form-actions button{width:100%}');
    expect(count('bh-check-card flex min-h-[48px]')).toBe(5);
    expect(crud).toContain('.bh-crud3292 .bh-check-card:has(input:checked)');
    expect(crud).toContain('.bh-crud3292 .bh-check-card:focus-within');
  });

  it('nhóm trường fieldset/legend rõ, khoảng cách nhóm trường', () => {
    expect(crud).toContain(
      'mt-5 border border-[#d8dde0] bg-white p-4 sm:p-5',
    );
    expect(crud).toContain(
      'px-2 py-1 text-[15px] font-bold text-[#212b32]">Vị trí liên quan</legend>',
    );
  });

  it('không đổi chức năng: handler/validate/props giữ nguyên, không fake button', () => {
    expect(crud).toContain('onClick={applySearch}');
    expect(crud).toContain('onClick={openAdd}');
    expect(crud).toContain('onClick={() => void submitForm()}');
    expect(crud).toContain('onClick={closeFormPanel}');
    expect(crud).toContain("f.required && formMode !== 'details' ? ' *' : ''");
    expect(crud).toContain('aria-invalid={fieldError?.name === f.name ? true : undefined}');
    expect(crud).toContain('{fieldError.message}');
    expect(crud).toContain('export function BaseCrudClient({ config }: { config: BaseCrudConfig })');
    expect(crud).not.toContain('globals.css');
    expect(crud).not.toContain("from '@/components/Shell'");
  });
});
