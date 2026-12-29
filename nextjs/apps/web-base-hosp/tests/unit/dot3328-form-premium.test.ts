import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// dot-3328 PREMIUM form (shared BaseCrudClient, cơ sở 78371d719):
// chỉ trình bày form/input/button dùng chung — thẻ trường bh-field
// (nhãn semibold rõ, focus-within teal, lỗi validate nổi thẻ đỏ),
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
      "'min-h-[48px] w-full min-w-0 rounded-xl border border-slate-300 bg-white px-4 py-2.5",
    );
    expect(crud).toContain('focus-visible:ring-4 focus-visible:ring-teal-600/20');
    expect(crud).toContain('hover:border-teal-400');
    expect(crud).toContain('caret-teal-700');
    expect(crud).toContain(
      "const labelCls =\n  'text-[13px] font-semibold leading-snug tracking-[0.01em] text-slate-800';",
    );
    // 6 nhãn trường: từ khóa + searchFields + quyền đã gán +
    // cách dùng + tên quyền + biểu mẫu chính.
    expect(count('bh-field flex')).toBe(4);
    expect(count('bh-field mt-3 flex')).toBe(2);
    expect(count('${labelCls}')).toBe(6);
  });

  it('thẻ trường: focus-within teal, lỗi validate nổi bật, select có chevron', () => {
    expect(crud).toContain('.bh-crud3292 .bh-field{');
    expect(crud).toContain('.bh-crud3292 .bh-field:focus-within{border-color:#14b8a6');
    expect(crud).toContain('box-shadow:0 0 0 4px rgb(20 184 166/.15)');
    expect(crud).toContain('.bh-crud3292 .bh-field:has([aria-invalid="true"])');
    expect(crud).toContain('border-color:#fca5a5');
    expect(crud).toContain(
      '.bh-crud3292 .bh-field-error{border-left:4px solid #dc2626!important;font-weight:600',
    );
    expect(crud).toContain('.bh-crud3292 .bh-field select{appearance:none;');
    expect(crud).toContain('padding-right:2.6rem');
    expect(crud).toContain('.bh-crud3292 .bh-field textarea{min-height:6rem');
    expect(crud).toContain('@media (forced-colors:active)');
    expect(crud).toContain('@media (prefers-reduced-motion:reduce){.bh-crud3292 .bh-field{transition:none}}');
  });

  it('phân cấp nút chính/phụ/thêm mới, hàng nút dính đáy >=48px', () => {
    expect(crud).toContain(
      "'inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-teal-600 to-teal-700 px-6",
    );
    expect(crud).toContain('from-emerald-600 to-teal-700 px-6');
    // Nút phụ: trắng viền, chữ semibold, hover teal (không gradient).
    expect(crud).toContain('border border-slate-300 bg-white/90 px-4 py-2 text-sm font-semibold text-slate-700');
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
      'mt-5 rounded-2xl border border-slate-200 bg-gradient-to-b from-white to-slate-50/70 p-4 shadow-sm sm:p-5',
    );
    expect(crud).toContain(
      'rounded-full border border-teal-100 bg-teal-50 px-3 py-1 text-sm font-bold text-teal-900">Vị trí liên quan</legend>',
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
