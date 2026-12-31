import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 68 S2 web-base-web — giao diện mẫu 3 (trắng trải hết
 * chiều ngang, một xanh #003087, vạch trái, không nền xám phủ
 * khối/viền đứt/căn giữa/cụm giữa, đỏ chỉ cho lỗi thật).
 * Quy trình: Planning → Review → Development → Testing →
 * Review → Publishing (chỉ commit branch, không merge/push;
 * Publishing thuộc parent).
 *
 * Planning/Review: rà toàn bộ src/components trừ bốn tệp của
 * S3 (BaseCrudClient/ClientsDataPanel/DiagnoseLookup/
 * ChargeFeeBrowse) và Shell.tsx. Hộp trạng thái còn sót lệch
 * mẫu 3: hai hộp rỗng AppOrgAuthClient (chưa có ứng dụng, chưa
 * có cơ sở) và hộp rỗng BaseDot160Tools còn viền đứt
 * border-dashed; hộp lỗi LogoutButton còn viền hồng mỏng
 * border-red-200 không vạch trái (ngoài main nên không được
 * globals.css gắn vạch). Không còn nền xám tĩnh, mx-auto,
 * text-center hay đa màu trong phạm vi; xám còn lại đúng chỗ
 * mẫu 3 (tiêu đề bảng, di chuột, vô hiệu hóa).
 *
 * Senior tự duyệt: ba hộp rỗng về viền liền xám nhạt, trắng
 * hết ngang, vạch trái một xanh #003087, căn trái như hộp
 * tải/thông báo kề bên; hộp lỗi đăng xuất về khung trắng
 * viền xám nhạt + vạch trái đỏ như Mau3States. Test cũ khóa
 * style cũ đã cập nhật: round57 (hộp rỗng ủy quyền), round59
 * (hộp rỗng tỉ lệ BHYT), dot3412 (hộp lỗi đăng xuất). Giữ
 * nguyên điều kiện hiện, câu chữ, vai trò, data-testid và
 * toàn bộ logic — chỉ trình bày.
 *
 * Residual trung thực: nét đứt xám trong VisitNumChart giữ
 * nguyên — đó là mã hóa chuỗi dữ liệu nội trú trong biểu đồ
 * và chú giải, không phải khung hộp trạng thái; chưa kiểm
 * trực tiếp trên trình duyệt trong slice này — web-checker
 * xác nhận máy tính và điện thoại sau khi parent hợp nhất.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const strip = (src: string) =>
  src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n')
    .filter((line) => !line.trimStart().startsWith('//'))
    .join('\n');

const SCOPE = [
  'AppOrgAuthClient',
  'BaseDot160Tools',
  'DetailGroups',
  'LoginForm',
  'LogoutButton',
  'Mau3Alert',
  'Mau3States',
  'OceanConfirmDialog',
  'OrgsClient',
  'ServerPagedBrowse',
  'SystemAppsClient',
  'TopOrgsClient',
  'VisitNumChart',
];

describe('vòng 68 S2 — hộp trạng thái trắng hết ngang mẫu 3, không viền đứt', () => {
  it('AppOrgAuthClient: hai hộp rỗng viền liền, trắng vạch trái một xanh, căn trái', () => {
    const src = strip(read('src/components/AppOrgAuthClient.tsx'));
    expect(src).toContain(
      'data-testid="app-org-auth-empty" role="status" className="flex min-h-[72px] w-full min-w-0 max-w-none items-center rounded-sm border border-[#d8dde0] border-l-4 border-l-[#003087] forced-colors:border-l-[Highlight] bg-white px-4 py-4 text-left text-sm font-medium text-[#003087] shadow-none"',
    );
    expect(src).toContain(
      '<p role="status" className="mt-2 flex min-h-[72px] w-full min-w-0 max-w-none items-center rounded-sm border border-[#d8dde0] border-l-4 border-l-[#003087] forced-colors:border-l-[Highlight] bg-white px-4 py-4 text-left text-sm font-medium text-[#003087] shadow-none">',
    );
    expect(src).toContain('Chưa có cơ sở nào đang hoạt động để ủy quyền.');
    expect(src).not.toContain('border-dashed');
  });

  it('BaseDot160Tools: hộp rỗng tỉ lệ BHYT viền liền trắng vạch xanh', () => {
    const src = strip(read('src/components/BaseDot160Tools.tsx'));
    expect(src).toContain(
      '<p role="status" className="mt-3 flex min-h-[72px] w-full min-w-0 max-w-none items-center rounded-sm border border-[#d8dde0] border-l-4 border-l-[#003087] forced-colors:border-l-[Highlight] bg-white px-4 py-4 text-left text-sm font-medium leading-relaxed text-[#003087] shadow-none">',
    );
    expect(src).toContain('Hạng mục này chưa có dòng tỉ lệ BHYT nào từ hệ thống gốc.');
    expect(src).not.toContain('border-dashed');
  });

  it('LogoutButton: hộp lỗi khung trắng vạch trái đỏ, bỏ viền hồng mỏng', () => {
    const src = strip(read('src/components/LogoutButton.tsx'));
    expect(src).toContain(
      'role="alert" className="inline-flex min-h-[44px] w-full min-w-0 max-w-none items-center break-words rounded-sm border border-[#d8dde0] border-l-4 border-l-red-700 bg-white px-3 py-2 text-left text-sm font-medium text-red-800 shadow-none', // vòng 84 S2: rounded-[2px] về rounded-sm
    );
    expect(src).not.toContain('border-red-200');
    expect(src).not.toContain('bg-red-50');
    expect(src).not.toContain('border-dashed');
  });

  it('toàn phạm vi S2: không viền đứt hộp, không căn giữa/cụm giữa/nền xám phủ khối', () => {
    for (const name of SCOPE) {
      const src = strip(read(`src/components/${name}.tsx`));
      if (name !== 'VisitNumChart') {
        expect(src, name).not.toContain('border-dashed');
      }
      expect(src, name).not.toContain('mx-auto');
      expect(src, name).not.toMatch(/bg-(gray|slate|zinc|neutral|stone)-\d/);
      expect(src, name).not.toContain('bg-gradient');
    }
    // Nét đứt duy nhất còn lại là chú giải chuỗi nội trú của
    // biểu đồ (mã hóa dữ liệu), đúng hai mẫu chú giải.
    const chart = strip(read('src/components/VisitNumChart.tsx'));
    expect(chart.split('border-t-[3px] border-dashed border-[#768692]').length - 1).toBe(2);
  });
});
