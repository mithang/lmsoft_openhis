import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 83 S2 web-base-web — giao diện mẫu 3 trong
 * src/components (trắng, một xanh #003087, full ngang căn
 * trái, chữ >=14px, đích chạm 44px) + residual vòng 82.
 * Quy trình: Planning → Review → Development → Testing →
 * Review → Publishing (chỉ commit branch, không merge/push;
 * Publishing thuộc parent).
 *
 * Planning/Review (quét trên nền 199cbc496): text-xs ×27 ở
 * 10 tệp components (eyebrow, gợi ý ô nhập, nhãn dt, phụ đề
 * thương hiệu/đếm mục Shell, nhãn biểu đồ) và text-[13px]
 * ×9 ở 5 tệp (mã mono) — chữ hiển thị 12–13px dưới chuẩn
 * text-sm (14px) mà vòng 82 đã áp cho src/app; vạch trang
 * trí h-1 w-16 ×4 còn ở src/app (error, gioi-thieu,
 * not-found, page) là trang trí thuần aria-hidden, lệch
 * trắng nghiêm túc không trang trí của mẫu 3 (khung đã có
 * border-t-4 #003087 / tiêu đề).
 *
 * Senior tự duyệt: mọi text-xs và text-[13px] trong
 * src/components lên text-sm; bỏ 4 vạch h-1 w-16; giữ
 * nguyên uppercase/tracking/màu/bố cục/câu chữ/aria/
 * data-testid/logic/API, đích chạm min-h 44px giữ nguyên
 * (thanh điều hướng dưới Shell min-h-[56px]). Không thêm
 * chữ mới. Test cũ stale khóa cỡ chữ/vạch cũ cập nhật tại
 * chỗ kèm ghi chú vòng 83. Residual: chưa kiểm trình duyệt
 * trong slice này — web-checker xác nhận sau hợp nhất.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const strip = (src: string) =>
  src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
    .split('\n')
    .filter((line) => !line.trimStart().startsWith('//'))
    .join('\n');

const tsxIn = (dir: string): string[] =>
  readdirSync(join(process.cwd(), dir), { withFileTypes: true }).flatMap((e) => {
    const rel = `${dir}/${e.name}`;
    if (e.isDirectory()) return rel === 'src/app/api' ? [] : tsxIn(rel);
    return e.name.endsWith('.tsx') ? [rel] : [];
  });

const files: Record<string, string> = {
  shell: 'src/components/Shell.tsx',
  login: 'src/components/LoginForm.tsx',
  crud: 'src/components/BaseCrudClient.tsx',
  tools: 'src/components/BaseDot160Tools.tsx',
  clients: 'src/components/ClientsDataPanel.tsx',
  detail: 'src/components/DetailGroups.tsx',
  chart: 'src/components/VisitNumChart.tsx',
  dialog: 'src/components/OceanConfirmDialog.tsx',
  charge: 'src/components/ChargeFeeBrowse.tsx',
  diagnose: 'src/components/DiagnoseLookup.tsx',
  systemApps: 'src/components/SystemAppsClient.tsx',
  appOrg: 'src/components/AppOrgAuthClient.tsx',
};
const code = Object.fromEntries(
  Object.entries(files).map(([k, rel]) => [k, strip(read(rel))]),
);

describe('vòng 83 S2 — chữ components tối thiểu text-sm, bỏ vạch trang trí', () => {
  it('toàn bộ src/components không còn text-xs hay text-[13px]', () => {
    const offenders = tsxIn('src/components').filter((rel) => {
      const src = strip(read(rel));
      return src.includes('text-xs') || src.includes('text-[13px]');
    });
    expect(offenders).toEqual([]);
  });

  it('toàn bộ src/app (ngoài api) không còn vạch trang trí h-1 w-16', () => {
    const offenders = tsxIn('src/app').filter((rel) =>
      strip(read(rel)).includes('h-1 w-16'),
    );
    expect(offenders).toEqual([]);
  });

  it('Shell: phụ đề thương hiệu, đếm mục, nhãn nhóm, thanh dưới lên text-sm', () => {
    expect(code.shell).toContain(
      '<span className="mt-0.5 block break-words text-sm text-[#C2DCEC]">Quản trị dữ liệu cơ sở</span>',
    );
    expect(code.shell).toContain(
      '<span className="text-sm font-medium text-[#4c6272]">{flat.length} mục</span>',
    );
    expect(code.shell).toContain(
      '<p className="his-nav-group px-4 pb-1 pt-2 text-sm font-bold uppercase tracking-wide text-[#4c6272]">',
    );
    expect(code.shell).toContain('min-h-[56px]');
    expect(code.shell).toContain('text-center text-sm leading-tight');
  });

  it('eyebrow/gợi ý/nhãn dt trong components lên text-sm', () => {
    expect(code.tools).toContain(
      '<p className="text-sm font-bold uppercase tracking-[0.14em] text-[#003087]">Danh mục thu phí</p>',
    );
    expect(code.clients).toContain(
      '<p className="text-sm font-bold uppercase tracking-[0.14em] text-[#003087]">Từ điển · Dữ liệu khởi tạo</p>',
    );
    expect(code.login).toContain(
      '<p id="goi-y-ten-dang-nhap" className="text-sm leading-relaxed text-[#5A6B76]">',
    );
    expect(code.detail).toContain('text-sm font-bold text-[#4c6272]');
    expect(code.chart).toContain(
      'text-sm font-bold uppercase tracking-[0.08em] text-[#5A6B76]',
    );
    expect(code.crud).toContain(
      '<span role="status" className="text-sm font-medium text-[#425466]">',
    );
    expect(code.dialog).toContain('text-left text-sm text-[#4c6272]');
    expect(code.charge).toContain('text-left text-sm font-normal leading-relaxed');
  });

  it('mã mono text-[13px] lên text-sm', () => {
    expect(code.diagnose).toContain(
      '<span data-testid="chan-doan-row" className="font-mono text-sm font-bold text-[#003087]">',
    );
    expect(code.systemApps).toContain(
      '<dd className="break-all font-mono text-sm text-[#212b32]">',
    );
    expect(code.clients).toContain(
      '<span className="shrink-0 font-mono text-sm font-bold text-[#003087]">{code}</span>',
    );
    expect(code.appOrg).toContain('font-mono text-sm font-medium text-[#4c6272]');
  });

  it('bất biến mẫu 3: một xanh #003087, không gradient/đa sắc/căn giữa cụm', () => {
    for (const src of Object.values(code)) {
      expect(src).not.toMatch(/bg-gradient|from-(red|green|amber|purple|pink|teal|cyan)-/);
      expect(src).not.toContain('mx-auto');
    }
    expect(code.shell).toContain('bg-[#003087]');
  });
});
