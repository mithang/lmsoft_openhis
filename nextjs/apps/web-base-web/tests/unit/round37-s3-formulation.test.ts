import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 37 S3 web-base-web — mẫu 3 (trắng trong, nghiêm túc, một
 * màu xanh #003087, viền xám mỏng, full màn hình) cho dạng bào
 * chế/chức vụ/khu bệnh: FormulationUsageLink, DrugFormulationTabs,
 * ChucVuClient, DutyDoctors, khu-benh/page. Gỡ màu chuyển/token
 * ocean inline, chip/huy hiệu tròn, bóng đổ; đếm/phạm vi là chữ
 * thường, tab đang chọn xanh phẳng #003087, tab còn lại trắng
 * viền xám chữ #003087. Chỉ trình bày: giữ nguyên logic/API/
 * data-testid/aria/đích chạm 44px. Quy trình sáu bước: Planning
 * rà 5 file; Review phạm vi đúng 5 file + test này; Development
 * như trên; Testing targeted test này (không build); Review diff
 * chỉ class/chú thích trình bày; Publishing parent merge/push,
 * worker chỉ commit dot-r37-baseweb-s3-formulation. Residual:
 * khóa cũ khóa kiểu ocean của các file này (nếu có) cần parent
 * cập nhật khi merge; chưa kiểm live trong slice này.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const link = read('src/app/du-lieu-co-ban/dang-bao-che/FormulationUsageLink.tsx');
const tabs = read('src/app/du-lieu-co-ban/dang-bao-che/DrugFormulationTabs.tsx');
const chucVu = read('src/app/du-lieu-co-ban/chuc-vu/ChucVuClient.tsx');
const duty = read('src/app/du-lieu-co-ban/chuc-vu/DutyDoctors.tsx');
const khu = read('src/app/du-lieu-co-ban/khu-benh/page.tsx');
const all = [link, tabs, chucVu, duty, khu];

describe('vòng 37 S3 mẫu 3 — dạng bào chế/chức vụ/khu bệnh', () => {
  it('cả 5 file không còn màu chuyển, token ocean/radius/shadow, chip tròn hay xanh cũ', () => {
    for (const src of all) {
      expect(src).not.toContain('gradient');
      expect(src).not.toContain('ocean');
      expect(src).not.toContain('bg-[image:');
      expect(src).not.toContain('var(--his-');
      expect(src).not.toContain('rounded-full');
      expect(src).not.toContain('rounded-2xl');
      expect(src).not.toContain('rounded-xl');
      expect(src).not.toContain('shadow-sm');
      expect(src).not.toMatch(/#0a4d73|#1283c3|#f4f9fc/i);
      // Màu hex duy nhất ngoài thang xám/trắng là xanh #003087.
      const hexes = [...src.matchAll(/#[0-9a-f]{6}/gi)].map((m) => m[0].toLowerCase());
      for (const h of hexes) {
        expect(['#003087', '#1f2a33', '#425466', '#768692', '#d0d7de', '#e5e9ec', '#f0f4f5']).toContain(h);
      }
    }
  });

  it('trắng full màn hình, viền xám mỏng, không bóng đổ', () => {
    for (const src of all) {
      expect(src).toContain('w-full');
      expect(src).toContain('max-w-none');
      expect(src).toContain('bg-white');
      expect(src).toContain('shadow-none');
    }
    expect(link).toContain('border border-[#d0d7de] border-l-4 border-l-[#003087] bg-white'); // vòng 75 S2: hàng hết ngang
    expect(link).toContain('border-t border-[#e5e9ec]');
    expect(tabs).toContain('border-b border-[#d0d7de] bg-white');
    expect(chucVu).toContain('border border-[#d0d7de] bg-white');
    expect(duty).toContain('border border-[#d0d7de] bg-white');
    expect(khu).toContain('border-t border-[#d0d7de] bg-white');
    expect(link).not.toContain('max-w-sm');
  });

  it('tab chọn xanh phẳng #003087, tab còn lại trắng viền xám; focus #003087, chạm 44px', () => {
    expect(tabs).toContain("'border-[#003087] bg-[#003087] text-white shadow-none'");
    expect(tabs).toContain("'border-[#768692] bg-white text-[#003087] shadow-none hover:bg-[#f0f4f5]'");
    expect(tabs).toContain('focus-visible:outline-[#003087]');
    expect(link).toContain('focus:border-[#003087]');
    expect(link).toContain('focus-visible:outline-[#003087]');
    expect(duty).toContain('text-[#003087]');
    for (const src of [link, tabs, duty]) expect(src).toContain('min-h-[44px]');
  });

  it('bảng bác sĩ: đầu bảng xám nhạt, kẻ dòng mỏng, đếm/phạm vi chữ thường', () => {
    expect(duty).toContain('[&_thead_th]:!bg-[#f0f4f5]');
    expect(duty).toContain('[&_thead_th]:![background-image:none]');
    expect(duty).toContain('[&_tbody_td]:!border-[#e5e9ec]');
    expect(duty).toContain(
      // Vòng 80 S2: chữ phạm vi xuống dưới mô tả, hết ngang căn trái.
      '<span className="flex min-h-[44px] w-full min-w-0 max-w-none items-center text-left text-sm font-medium text-[#425466]">Chỉ đọc · Theo chức vụ</span>',
    );
    expect(duty).toContain('data-testid="duty-doctors-count"');
    expect(link).toContain('data-testid="lien-he-count"');
    expect(link).toContain('rounded-sm border border-[#d0d7de] border-l-4 border-l-[#003087] bg-white px-4 py-2'); // vòng 75 S2
  });

  it('giữ nguyên logic/API/data-testid/aria', () => {
    expect(link).toContain("fetch('/api/drug-formulations'");
    expect(link).toContain('data-testid="lien-he-jxcode"');
    expect(link).toContain('export function compareJxCode');
    expect(tabs).toContain('role="tablist"');
    expect(tabs).toContain("event.key === 'ArrowRight'");
    expect(tabs).toContain('aria-selected={tab === t.key}');
    expect(chucVu).toContain('slug="chuc-vu"');
    expect(chucVu).toContain('onSelectRow={setSelected}');
    expect(chucVu).toContain('data-testid="duty-doctors-hint"');
    expect(duty).toContain('/api/danh-muc/bac-si-theo-chuc-vu?dutyCode=');
    expect(duty).toContain('data-testid="duty-doctors-table"');
    expect(khu).toContain('slug="khu-benh"');
    expect(khu).toContain('slug="khu-theo-khoa"');
    expect(khu).toContain("listAction: 'Ward_GetGridJson'");
  });
});
