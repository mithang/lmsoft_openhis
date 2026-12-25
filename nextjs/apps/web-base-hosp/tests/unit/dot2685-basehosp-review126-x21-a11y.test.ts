import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2685 (review126 X-21 a11y residual, slice1): quét thật
 * 123 file src/**.tsx trừ Shell.tsx/BaseCrudClient.tsx/
 * UserSelectorDialog.tsx (dialog dot-2680) tại base 8d54e644f —
 * dangling aria-labelledby/describedby/controls tĩnh 0, label
 * htmlFor treo 0, nav/form chưa đặt tên 0, tabIndex dương/
 * div-onClick/img-thiếu-alt/href="#" 0, lỗi fieldError đều có
 * aria-invalid/describedby (span lỗi không role là đúng mẫu
 * GOV.UK khi focus đã vào ô), lỗi tải đều trong role="alert".
 * Residual thật còn lại:
 * 1. ModuleButtonClient: select Menu không id/required/
 *    aria-invalid, nút Tạo mới disabled khi chưa chọn menu nên
 *    lỗi "Vui lòng chọn một bản ghi" không tới được người dùng
 *    bàn phím/screen reader (WCAG 3.3.1/3.3.2/4.1.3) — họ
 *    select-bắt-buộc còn sót sau DeptWard dot-2623/
 *    PermissionTree/AppAuth dot-2620.
 * 2. WardBedClient: 2 tab aria-controls khai thẳng panel bị
 *    unmount khi tab không active = IDREF treo (4.1.2), trái
 *    mẫu controls-có-điều-kiện dot-2655/2658 trong cùng file.
 * 3. ReportClient: nhãn "* Loại báo cáo" nhưng select không
 *    required/aria-required; ngược lại Tên báo cáo/Thứ tự
 *    required mà nhãn không "*" — dấu bắt buộc nhìn thấy và
 *    chương trình không khớp trong cùng form (3.3.2). Quét
 *    toàn portal: đây là asterisk sót duy nhất ngoài 2 ô
 *    disabled Tổ chức/Khoa của Consult (parity gốc, residual).
 *
 * Nghiên cứu app tương tự: GOV.UK/NHS design system — không
 * khóa nút vì thiếu lựa chọn, lỗi hiện cạnh ô + aria-invalid/
 * describedby + focus ô sai; WAI-ARIA APG tabs/disclosure —
 * aria-controls chỉ trỏ tới phần tử đang tồn tại.
 *
 * Senior UI/UX tự approve (Planning → Review): giữ nguyên
 * nhãn/flow/nghiệp vụ/isRoot gate; Tạo mới chỉ disabled khi
 * busy/chưa xác định danh sách menu (modules null), bấm khi
 * chưa chọn menu thì failField('module') dùng lại helper
 * dot-2617 (banner + inline + focus select), đổi menu xóa
 * lỗi; tab WardBed controls có điều kiện theo tab active;
 * Report thêm required/aria-required + "*" nhất quán.
 * Không chạm Shell/BaseCrudClient/dialog, không đổi API.
 * Residual: Consult 2 ô disabled còn "*", Antibiotic lỗi
 * chọn-nhóm chỉ banner role="alert", PermissionTree nút mở
 * nhánh không aria-controls (danh sách phẳng), Shell aside
 * (parent), live desktop/mobile + screen reader thật thuộc
 * web-checker — X-21 giữ PARTIAL, không tự promote.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

function tsxFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    if (e.isDirectory()) return tsxFiles(p);
    return e.name.endsWith('.tsx') ? [p] : [];
  });
}
const excl = new Set(['Shell.tsx', 'BaseCrudClient.tsx', 'UserSelectorDialog.tsx']);
const files = tsxFiles(join(appRoot, 'src')).filter(
  (f) => !excl.has(f.split('/').pop() ?? ''),
);

describe('dot-2685 X-21 ModuleButton select Menu form-error', () => {
  const src = read('src/app/to-chuc/nut-chuc-nang/ModuleButtonClient.tsx');

  it('select Menu có id/htmlFor + required/aria-required/invalid/describedby', () => {
    expect(src).toContain('<label htmlFor="module-button-module"');
    expect(src).toContain('id="module-button-module"');
    expect(src).toContain(
      "aria-invalid={fieldError?.name === 'module' ? true : undefined}",
    );
    expect(src).toContain(
      "aria-describedby={fieldError?.name === 'module' ? 'module-button-module-error' : undefined}",
    );
    expect(src).toContain('id="module-button-module-error"');
  });

  it('chưa chọn menu: failField gắn lỗi + focus, không banner trần', () => {
    expect(src).toContain("failField('module', 'Vui lòng chọn một bản ghi')");
    expect(src).not.toContain("setError('Vui lòng chọn một bản ghi')");
    // failField focus module-button-${name} = select Menu.
    expect(src).toContain('document.getElementById(`module-button-${name}`)?.focus()');
    expect(src).toContain("clearFieldError('module')");
  });

  it('Tạo mới không disabled chỉ vì chưa chọn menu (chỉ busy/chưa xác định)', () => {
    expect(src).not.toContain('disabled={busy || !moduleId}');
    expect(src).toContain('disabled={busy || modules === null}');
  });
});

describe('dot-2685 X-21 WardBed tab aria-controls không treo', () => {
  const src = read('src/components/WardBedClient.tsx');

  it('controls chỉ khai khi panel tab đang hiện', () => {
    expect(src).toContain(
      "aria-controls={tab === 'giuong' ? 'ward-bed-panel-giuong' : undefined}",
    );
    expect(src).toContain(
      "aria-controls={tab === 'cho-xep' ? 'ward-bed-panel-cho-xep' : undefined}",
    );
    expect(src).not.toContain('aria-controls="ward-bed-panel-');
  });

  it('toàn portal: aria-controls tĩnh chỉ còn 4 đích luôn hiện', () => {
    const statik: string[] = [];
    for (const f of files) {
      const s = readFileSync(f, 'utf8');
      for (const m of s.matchAll(/aria-controls="([^"]+)"/g)) {
        statik.push(`${relative(appRoot, f)}:${m[1]}`);
      }
    }
    expect(statik.sort()).toEqual([
      'src/app/he-thong/tu-van/ConsultClient.tsx:consult-room-panel',
      // dot-2698: select dự án gốc → select dự án, cả hai luôn
      // mounted cùng nhánh catalog đã nạp.
      'src/app/to-chuc/du-an/ProjectMxClient.tsx:project-mx-select',
      'src/app/to-chuc/to-hop/CombinationClient.tsx:combination-panel',
      'src/components/CommonLibraryTabs.tsx:common-library-panel',
    ]);
  });
});

describe('dot-2685 X-21 Report dấu bắt buộc khớp required', () => {
  const src = read('src/app/he-thong/bao-cao/ReportClient.tsx');

  it('* Loại báo cáo có required/aria-required chương trình', () => {
    const i = src.indexOf('id="report-form-type"');
    expect(i).toBeGreaterThan(-1);
    const tag = src.slice(i, src.indexOf('>', i));
    expect(tag).toContain('required');
    expect(tag).toContain('aria-required="true"');
  });

  it('Tên báo cáo/Thứ tự required có "*" nhìn thấy như các ô còn lại', () => {
    expect(src).toContain('* Tên báo cáo');
    expect(src).toContain('* Thứ tự');
    expect(src).toContain('* Tổ chức');
    expect(src).toContain('* Loại báo cáo');
  });

  it('toàn portal: nhãn "*" mà control không required chỉ còn 2 ô disabled Consult', () => {
    const residual: string[] = [];
    for (const f of files) {
      const s = readFileSync(f, 'utf8');
      for (const m of s.matchAll(/<label([^>]*)>([\s\S]*?)<\/label>/g)) {
        const txt = m[2].replace(/\{[^}]*\}/g, '').replace(/<[^>]+>/g, '');
        if (!txt.includes('*')) continue;
        const wrapped = m[2].match(/<(?:input|select|textarea)\b([^>]{0,900}?)>/);
        const after = s
          .slice(m.index + m[0].length, m.index + m[0].length + 900)
          .match(/<(?:input|select|textarea)\b([^>]{0,900}?)>/);
        const ctrl = wrapped ?? after;
        if (ctrl && !ctrl[1].includes('required')) {
          residual.push(
            `${relative(appRoot, f)}:${txt.trim().replace(/\s+/g, ' ')}:disabled=${ctrl[1].includes('disabled')}`,
          );
        }
      }
    }
    expect(residual.sort()).toEqual([
      'src/app/he-thong/tu-van/ConsultClient.tsx:Khoa *:disabled=true',
      'src/app/he-thong/tu-van/ConsultClient.tsx:Tổ chức *:disabled=true',
    ]);
  });
});
