import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 67 S2 web-base-web — giao diện mẫu 3 (thanh trên xanh
 * đậm #003087, menu ngang, không thanh bên, trắng nghiêm túc
 * một xanh, nội dung trải hết màn hình, không gradient/thẻ
 * nhiều màu, đỏ chỉ cho lỗi thật). Quy trình: Planning →
 * Review → Development → Testing → Review → Publishing (chỉ
 * commit branch, không merge/push; Publishing thuộc parent).
 *
 * Planning/Review: rà ba tệp được giao (DetailGroups,
 * VisitNumChart, TopOrgsClient). Hộp rỗng/cảnh báo đã trắng
 * vạch trái một xanh từ vòng 61–62; không còn nền xám tĩnh,
 * căn giữa hay đa màu trong ba tệp — xám còn lại đúng chỗ mẫu
 * 3 (tiêu đề bảng, di chuột, nét đứt nội trú phân biệt chuỗi
 * dữ liệu, test vòng 28/35 khóa). Lệch thật còn lại: ba khung
 * gốc VisitNumChart (hai trạng thái lỗi, một biểu đồ) chưa
 * khai trải hết chiều ngang/căn trái, dải đầu nhóm chi tiết,
 * lưới tổng và hàng chú giải biểu đồ chưa khai
 * hết ngang, khung biểu đồ còn giới hạn bề rộng tối đa theo
 * khung cha thay vì trải hết.
 *
 * Senior tự duyệt: các khung/hộp trên về trắng trải hết chiều
 * ngang, căn trái, giữ vạch trái/vạch trên một xanh #003087
 * sẵn có, bo nhỏ, không bóng. TopOrgsClient không tự khai
 * màu/lớp trình bày (test vòng 35 khóa) — thừa hưởng lưới
 * dùng chung trắng hết ngang, chỉ ghi nhận rà soát vòng 67.
 * Giữ nguyên điều kiện hiện, câu chữ, vai trò, data-testid và
 * toàn bộ logic — chỉ trình bày, không sửa test vòng cũ.
 *
 * Residual trung thực: chưa kiểm trực tiếp trên trình duyệt
 * trong slice này — web-checker xác nhận máy tính và điện
 * thoại sau khi parent hợp nhất; nét đứt nội trú xám giữ để
 * phân biệt chuỗi dữ liệu với ngoại trú một xanh.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const strip = (src: string) =>
  src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n')
    .filter((line) => !line.trimStart().startsWith('//'))
    .join('\n');

describe('vòng 67 S2 — khung/hộp trắng hết ngang mẫu 3, căn trái một xanh', () => {
  it('VisitNumChart: ba khung gốc trắng hết ngang căn trái, giữ testid', () => {
    const src = strip(read('src/components/VisitNumChart.tsx'));
    expect(
      src.split(
        '<div className="mt-3 w-full min-w-0 max-w-none bg-white text-left" data-testid="visit-num-error">',
      ).length - 1,
    ).toBe(2);
    expect(src).toContain(
      '<div className="mt-3 w-full min-w-0 max-w-none bg-white text-left" data-testid="visit-num-chart">',
    );
    expect(src).not.toContain('className="mt-3 min-w-0 max-w-full"');
  });

  it('VisitNumChart: đầu biểu đồ, lưới tổng, chú giải và khung vẽ hết ngang', () => {
    const src = strip(read('src/components/VisitNumChart.tsx'));
    expect(src).toContain(
      '<div className="mt-2 flex w-full min-w-0 max-w-none flex-col items-start gap-3 bg-white text-left">', // vòng 79 S2: huy hiệu phạm vi căn trái dưới eyebrow
    );
    expect(src).toContain(
      '<dl className="mt-3 grid w-full min-w-0 max-w-none gap-3 text-left sm:grid-cols-2">',
    );
    expect(
      src.split('className="min-h-[44px] w-full min-w-0 max-w-none rounded-sm border border-[#D0D7DE] border-l-4') // vòng 84 S2: rounded-[2px] về rounded-sm
        .length - 1,
    ).toBe(2);
    // Vạch trái thẻ tổng: ngoại trú một xanh, nội trú xám nét đứt
    // phân biệt chuỗi dữ liệu (khóa vòng 28/35, residual ghi rõ).
    expect(src).toContain('border-l-4 border-l-[#003087] bg-white p-4 shadow-none');
    expect(src).toContain('border-l-4 border-l-[#768692] bg-white p-4 shadow-none');
    expect(src).toContain(
      '<p className="mt-2 flex w-full min-w-0 max-w-none flex-col gap-2 bg-white text-left text-sm font-semibold text-[#003087]">', // vòng 74 S2: chú giải thành hàng hết ngang
    );
    expect(src).toContain(
      'className="mt-3 w-full min-w-0 max-w-none overflow-x-auto rounded-sm border border-[#D0D7DE] bg-white p-2 border-t-4 border-t-[#003087] shadow-none', // vòng 84 S2
    );
    expect(src).toContain('aria-label="Biểu đồ số lượng người khám 12 tháng"');
    expect(src).toContain('data-testid="visit-num-empty-note"');
  });

  it('DetailGroups: dải đầu nhóm và hộp nhóm rỗng trắng hết ngang căn trái', () => {
    const src = strip(read('src/components/DetailGroups.tsx'));
    expect(src).toContain(
      // Vòng 78 S2 cập nhật stale: đầu nhóm cột căn trái, hộp rỗng rounded-sm + max-w-none.
      '<div className="flex w-full min-w-0 max-w-none flex-col items-start gap-1 border-b border-[#d8dde0] bg-white pb-3 text-left">',
    );
    expect(src).toContain(
      '<p role="status" className="mt-3 flex min-h-[72px] w-full min-w-0 max-w-none items-center rounded-sm border border-[#d8dde0] border-l-4 border-l-[#003087] bg-white px-3 py-4 text-left text-sm font-semibold leading-6 text-[#003087] shadow-none forced-colors:border-l-[Highlight]">',
    );
    expect(src).toContain('data-testid="detail-groups"');
    expect(src).toContain('data-testid="detail-groups-empty"');
    expect(src).toContain('Nhóm này chưa có thông tin chi tiết.');
  });

  it('TopOrgsClient: không tự khai màu/lớp, thừa hưởng lưới trắng dùng chung', () => {
    const src = read('src/components/TopOrgsClient.tsx');
    expect(src).toContain('BaseCrudClient');
    expect(src).toContain('Vòng 67 S2');
    expect(src).not.toMatch(/#[0-9a-fA-F]{6}/);
    expect(src).not.toContain('className');
  });

  it('cả cụm không gradient/đa sắc/bóng nặng, không căn giữa hộp trạng thái', () => {
    for (const rel of [
      'src/components/DetailGroups.tsx',
      'src/components/VisitNumChart.tsx',
      'src/components/TopOrgsClient.tsx',
    ]) {
      const code = strip(read(rel));
      expect(code, rel).not.toMatch(/gradient/i);
      expect(code, rel).not.toMatch(
        /(bg|text|border)-(amber|yellow|green|emerald|teal|cyan|sky|indigo|violet|purple|pink|rose|orange|lime)-\d/,
      );
      expect(code, rel).not.toMatch(/shadow-(sm|md|lg|xl|2xl|inner)\b/);
      expect(code, rel).not.toContain('text-center');
      expect(code, rel).not.toContain('mx-auto');
    }
  });
});
