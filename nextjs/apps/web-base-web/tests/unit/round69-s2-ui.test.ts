import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 69 S2 web-base-web — giao diện mẫu 3 (trắng trải hết
 * chiều ngang, vạch trái một xanh #003087, đỏ chỉ cho lỗi
 * thật, không gradient/nhiều màu/căn giữa, tiếng Việt có
 * dấu). Quy trình: Planning → Review → Development → Testing
 * → Review → Publishing (chỉ commit branch, không merge/push;
 * Publishing thuộc parent).
 *
 * Planning/Review: rà ba tệp được giao (OrgsClient,
 * SystemAppsClient, TopOrgsClient). Hộp lỗi/tải/chi tiết đã
 * trắng vạch trái từ vòng 57/65 nhưng chưa khai căn trái như
 * hộp trạng thái vòng 68; khung gốc còn min-w-0 max-w-full,
 * hàng tìm kiếm/dòng đếm/đầu panel chi tiết/lưới chi tiết
 * chưa khai trắng hết ngang căn trái, khung bảng còn
 * max-w-full mâu thuẫn với w-full ở đuôi lớp và bo góc
 * rounded lớn hơn hộp trạng thái rounded-sm. Không còn nền
 * xám tĩnh phủ khối: xám #f0f4f5 còn lại đúng chỗ mẫu 3 đã
 * khóa vòng 50/65 (đầu bảng, di chuột nút/dòng, dòng chứa
 * tiêu điểm) nên giữ nguyên, không gỡ để tránh lệch các lưới
 * còn lại. Căn giữa còn lại chỉ là nhãn nút bấm
 * (justify-center trong nút 44px), không phải hộp trạng
 * thái/cụm nội dung.
 *
 * Senior tự duyệt: cả cụm về trắng trải hết chiều ngang, căn
 * trái tường minh, giữ vạch trái một xanh #003087 (đỏ chỉ
 * hộp lỗi thật), bo nhỏ rounded-sm, không bóng. TopOrgsClient
 * không tự khai màu/lớp trình bày (test vòng 35/67 khóa) —
 * thừa hưởng lưới dùng chung trắng hết ngang, chỉ ghi nhận rà
 * soát vòng 69. Giữ nguyên điều kiện hiện, câu chữ, vai trò,
 * data-testid và toàn bộ logic — chỉ trình bày.
 *
 * Test cũ khóa style cũ đã cập nhật vì chính thay đổi này
 * làm stale (ghi rõ): round57 (hộp lỗi/tải thêm text-left),
 * round65 (khung chi tiết thêm text-left), round20 + dot3397
 * + dot3403 (khung gốc/bảng bỏ max-w-full, dòng đếm hết
 * ngang căn trái). Không sửa test khóa xám đầu bảng/di
 * chuột vòng 50/65 vì xám đó giữ nguyên có chủ đích.
 *
 * Residual trung thực: chưa kiểm trực tiếp trên trình duyệt
 * trong slice này — web-checker xác nhận máy tính và điện
 * thoại sau khi parent hợp nhất; trạng thái rỗng trong bảng
 * do AppTable dùng chung + mau3EmptyTableCls vẽ (ngoài ba
 * tệp được giao) nên không sửa tại đây.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const strip = (src: string) =>
  src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n')
    .filter((line) => !line.trimStart().startsWith('//'))
    .join('\n');

const ERROR_BOX =
  'w-full min-w-0 max-w-none rounded-sm border border-[#d8dde0] border-l-4 border-l-red-700 bg-white px-4 py-4 text-left text-sm font-bold leading-relaxed text-red-800 shadow-none [overflow-wrap:anywhere] [&_[role=alert]]:!border-l-0 [&_[role=alert]]:!pl-0';
const LOAD_BOX =
  'flex min-h-[96px] w-full min-w-0 max-w-none items-center gap-3 rounded-sm border border-[#d8dde0] border-l-4 border-l-[#003087] bg-white px-4 py-4 text-left text-sm font-medium text-[#003087] shadow-none';
const DETAIL_BOX =
  'mt-6 w-full min-w-0 max-w-none rounded-sm border border-[#d8dde0] border-l-4 border-l-[#003087] bg-white p-4 text-left shadow-none sm:p-5';

const orgs = strip(read('src/components/OrgsClient.tsx'));
const apps = strip(read('src/components/SystemAppsClient.tsx'));
const both = [orgs, apps];

describe('vòng 69 S2 — hộp trạng thái/chi tiết trắng hết ngang căn trái mẫu 3', () => {
  it('hộp lỗi/tải căn trái tường minh, đỏ chỉ ở hộp lỗi thật', () => {
    expect(orgs).toContain(`data-testid="orgs-error" className="${ERROR_BOX}"`);
    expect(apps).toContain(`data-testid="apps-error" className="${ERROR_BOX}"`);
    expect(orgs).toContain(
      `data-testid="orgs-loading" role="status" aria-live="polite" className="${LOAD_BOX} focus:outline-2`,
    );
    expect(apps).toContain(
      `data-testid="apps-loading" role="status" aria-live="polite" className="${LOAD_BOX} focus:outline-2`,
    );
    for (const src of both) {
      expect(src).toContain('<p role="alert">{error}</p>');
      expect(src).toContain('>Đang tải dữ liệu…</span>');
      // Đỏ duy nhất: vạch trái + chữ của hộp lỗi thật.
      expect(src.split('red-').length - 1).toBe(2);
    }
  });

  it('khung gốc, hàng tìm kiếm, dòng đếm trắng hết ngang căn trái', () => {
    for (const src of both) {
      expect(src).toContain('<div className="w-full min-w-0 max-w-none bg-white text-left">');
      expect(src).toContain(
        '<div className="mb-4 flex w-full min-w-0 max-w-none flex-wrap items-end gap-2 bg-white text-left">',
      );
      expect(src).toContain(
        'className="mb-2 w-full min-w-0 max-w-none bg-white text-left text-sm font-medium text-[#4c6272]"',
      );
      expect(src).not.toContain('max-w-full');
    }
    expect(orgs).toContain('data-testid="orgs-count"');
    expect(apps).toContain('data-testid="apps-count"');
  });

  it('khung bảng bỏ max-w-full mâu thuẫn, bo nhỏ, căn trái, giữ xám đầu bảng', () => {
    for (const src of both) {
      expect(src).toContain(
        'his-crud-table his-crud-scroll min-w-0 max-w-none overflow-x-auto rounded-sm border border-[#d8dde0] bg-white text-left',
      );
      expect(src).toContain('w-full shadow-none [&_table]:w-full');
      // Xám còn lại đúng chỗ mẫu 3 vòng 50/65: đầu bảng, di
      // chuột dòng, dòng chứa tiêu điểm — không nền xám tĩnh.
      expect(src).toContain('[&_thead_th]:!bg-[#f0f4f5]');
      expect(src).toContain('[&_tbody_tr:hover]:!bg-[#f0f4f5]');
      expect(src).not.toContain('bg-[#f0f4f5] px-');
      expect(src).not.toContain('bg-[#f0f4f5] p-');
    }
    expect(orgs).toContain('data-testid="orgs-table"');
    expect(apps).toContain('data-testid="apps-table"');
  });

  it('panel chi tiết và phần trong panel trắng hết ngang căn trái', () => {
    for (const src of both) {
      expect(src).toContain(`className="${DETAIL_BOX}"`);
      expect(src).toContain(
        '<div className="flex w-full min-w-0 max-w-none flex-col items-start gap-2 bg-white text-left">', // vòng 79 S2: nút đóng chi tiết căn trái dưới tiêu đề
      );
      expect(src).toContain(
        '<dl className="mt-3 grid w-full min-w-0 max-w-none grid-cols-1 gap-x-6 gap-y-2 bg-white text-left text-sm sm:grid-cols-2">',
      );
    }
    expect(orgs).toContain('data-testid="org-detail"');
    expect(apps).toContain('data-testid="app-detail"');
    expect(orgs).toContain(
      'className="mt-3 w-full min-w-0 max-w-none bg-white text-left text-sm text-[#4c6272]"',
    );
  });

  it('TopOrgsClient không tự khai màu/lớp, thừa hưởng lưới trắng dùng chung', () => {
    const src = read('src/components/TopOrgsClient.tsx');
    expect(src).toContain('BaseCrudClient');
    expect(src).toContain('Vòng 69 S2');
    expect(src).not.toMatch(/#[0-9a-fA-F]{6}/);
    expect(src).not.toContain('className');
  });

  it('cả cụm không gradient/đa sắc/căn giữa hộp/nền xám phủ khối', () => {
    for (const rel of [
      'src/components/OrgsClient.tsx',
      'src/components/SystemAppsClient.tsx',
      'src/components/TopOrgsClient.tsx',
    ]) {
      const code = strip(read(rel));
      expect(code, rel).not.toMatch(/gradient/i);
      expect(code, rel).not.toMatch(
        /(bg|text|border)-(amber|yellow|green|emerald|teal|cyan|sky|indigo|violet|purple|pink|rose|orange|lime)-\d/,
      );
      expect(code, rel).not.toMatch(/bg-(gray|slate|zinc|neutral|stone)-\d/);
      expect(code, rel).not.toContain('text-center');
      expect(code, rel).not.toContain('mx-auto');
      expect(code, rel).not.toContain('border-dashed');
      expect(code, rel).not.toMatch(/shadow-(sm|md|lg|xl|2xl|inner)\b/);
    }
  });
});
