import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 50 S2 web-base-web — rà giao diện component (trừ Shell.tsx):
 * trắng trong nghiêm túc, một xanh biển #003087 nhấn, không
 * chuyển màu, không thẻ nhiều màu, nội dung trải hết chiều ngang
 * không gom giữa, bảng trắng đầu bảng xám nhạt.
 *
 * Lệch chuẩn đã sửa: bốn khung bảng dùng AppTable dùng chung
 * (DiagnoseLookup, OrgsClient, SystemAppsClient, VisitNumChart)
 * chưa khử khung trong của AppTable (viền slate bo góc lồng
 * trong khung ngoài thành hai viền), đầu bảng nhận xám #e8edee
 * từ globals.css thay vì xám nhạt #f0f4f5 như lưới
 * BaseCrud/ChargeFee/ServerPaged, ô dữ liệu còn chữ slate của
 * gói dùng chung. Nay bốn khung mang cùng bộ ghi đè tại chỗ như
 * ba lưới kia: bảng trắng trải hết chiều ngang, đầu bảng
 * #f0f4f5 chữ tối không ảnh nền, dòng trắng di chuột xám rất
 * nhạt, một viền duy nhất, không bóng.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

const strip = (src: string) =>
  src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n')
    .filter((line) => !line.trimStart().startsWith('//'))
    .join('\n');

const componentFiles = readdirSync(join(process.cwd(), 'src/components'))
  .filter((f) => f.endsWith('.tsx') && f !== 'Shell.tsx')
  .sort();

const appTableFiles = [
  'src/components/ChargeFeeBrowse.tsx',
  'src/components/DiagnoseLookup.tsx',
  'src/components/OrgsClient.tsx',
  'src/components/ServerPagedBrowse.tsx',
  'src/components/SystemAppsClient.tsx',
  'src/components/VisitNumChart.tsx',
];

function luminance(hex: string): number {
  const channels = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const linear = channels.map((c) =>
    c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function contrast(fg: string, bg: string): number {
  const [hi, lo] = [luminance(fg), luminance(bg)].sort((a, b) => b - a);
  return (hi + 0.05) / (lo + 0.05);
}

describe('vòng 50 S2 — giao diện component mẫu 3 web-base-web', () => {
  it('mọi khung AppTable: bảng trắng một viền, đầu bảng xám nhạt #f0f4f5', () => {
    for (const rel of appTableFiles) {
      const code = strip(read(rel));
      expect(code, rel).toContain('his-crud-table his-crud-scroll');
      expect(code, rel).toContain('[&_table]:!bg-white');
      expect(code, rel).toContain('[&_thead_th]:!bg-[#f0f4f5]');
      expect(code, rel).toContain('[&_thead_th]:![background-image:none]');
      expect(code, rel).toContain('[&_tbody_tr]:!bg-white');
      // Khử khung slate bo góc của AppTable lồng trong khung ngoài.
      expect(code, rel).toContain('[&>div]:!rounded-none');
      expect(code, rel).toContain('[&>div]:!border-0');
      expect(code, rel).not.toMatch(/gradient/i);
    }
  });

  it('bốn khung vừa sửa trải hết chiều ngang, chữ ô tối, không bóng', () => {
    for (const rel of [
      'src/components/DiagnoseLookup.tsx',
      'src/components/OrgsClient.tsx',
      'src/components/SystemAppsClient.tsx',
      'src/components/VisitNumChart.tsx',
    ]) {
      const code = strip(read(rel));
      expect(code, rel).toMatch(/w-full (?:shadow-none )?\[&_table\]:w-full/);
      expect(code, rel).toContain('[&_thead_th]:!text-[#212b32]');
      expect(code, rel).toContain('[&_tbody_td]:!text-[#212b32]');
      expect(code, rel).toContain('[&_tbody_tr:hover]:!bg-[#f0f4f5]');
      expect(code, rel).toContain('shadow-none');
      expect(code, rel).not.toMatch(/\bshadow-(?:md|lg|xl|2xl)\b/);
    }
    // Chữ tối trên đầu bảng xám nhạt và trên dòng trắng đều đạt AA.
    expect(contrast('212b32', 'f0f4f5')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('212b32', 'ffffff')).toBeGreaterThanOrEqual(4.5);
  });

  it('bảng viết tay giữ đầu bảng xám nhạt trên nền trắng', () => {
    for (const rel of [
      'src/components/BaseDot160Tools.tsx',
      'src/components/ClientsDataPanel.tsx',
    ]) {
      const code = strip(read(rel));
      expect(code, rel).toContain('<thead className="bg-[#f0f4f5] text-[#212b32]">');
    }
    expect(strip(read('src/components/BaseCrudClient.tsx'))).toContain(
      '<thead className="bg-[#f0f4f5] text-[#1f2a33]">',
    );
  });

  it('component không chuyển màu, không thẻ nhiều màu, một xanh nhấn', () => {
    const allowedHex = new Set([
      '#003087', // xanh biển nhấn duy nhất
      '#00215c', // xanh đậm hơn khi di chuột nút chính
      '#ffffff',
      '#f0f4f5', // xám nhạt đầu bảng / di chuột
      '#e5e9ec',
      '#d8dde0',
      '#d0d7de',
      '#768692',
      '#5a6b76',
      '#4c6272',
      '#425466',
      '#212b32',
      '#1f2a33',
    ]);
    for (const file of componentFiles) {
      const code = strip(read(join('src/components', file)));
      expect(code, file).not.toMatch(/gradient/i);
      expect(code, file).not.toMatch(
        /\bbg-(?:yellow|amber|green|teal|emerald|rose|orange|pink|purple|violet|indigo|cyan|lime|fuchsia|sky|blue)-\d+\b/,
      );
      for (const m of code.matchAll(/#[0-9a-fA-F]{6}\b/g)) {
        expect(allowedHex, `${file} ${m[0]}`).toContain(m[0].toLowerCase());
      }
    }
  });

  it('nội dung không gom giữa, trừ thẻ đăng nhập/hộp xác nhận/ô tìm', () => {
    for (const file of componentFiles) {
      const code = strip(read(join('src/components', file)));
      expect(code, file).not.toMatch(/\bmx-auto\b/);
      const caps = [...code.matchAll(/\bmax-w-(?:sm|md|lg|xl|2xl|3xl|4xl|5xl|6xl|7xl)\b/g)];
      if (file === 'LoginForm.tsx' || file === 'OceanConfirmDialog.tsx') {
        // Thẻ đăng nhập và hộp xác nhận hẹp có chủ đích.
        expect(caps.map((m) => m[0]), file).toEqual(['max-w-md']);
      } else if (file === 'ClientsDataPanel.tsx') {
        // Ô tìm từ điển cạnh tiêu đề, không phải cột nội dung.
        expect(caps.map((m) => m[0]), file).toEqual(['max-w-sm']);
      } else {
        expect(caps, file).toHaveLength(0);
      }
    }
  });
});
