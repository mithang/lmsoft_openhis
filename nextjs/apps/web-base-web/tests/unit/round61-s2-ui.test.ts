import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 61 S2 web-base-web — giao diện mẫu 3 cho DetailGroups
 * (residual vòng 58/59/60: hai hộp rỗng còn nền xám #f0f4f5,
 * viền đứt, căn giữa). Quy trình: Planning → Review →
 * Development → Testing → Review → Publishing (chỉ commit
 * branch, không merge/push).
 *
 * Senior tự duyệt: hộp rỗng (không nhóm / nhóm không dòng) về
 * nền trắng trải hết chiều ngang, viền xám mảnh vuông góc,
 * vạch trái 4px một xanh #003087, chữ căn trái nghiêm túc,
 * không gradient/nhiều màu/bóng nặng. Màu chữ hộp ngoài giữ
 * #003087 vì globals.css gắn vạch trái currentColor cho
 * p/div role="status" trong main; chữ thật tối #212b32 trong
 * span. Khung nhóm và lưới dòng cũng full ngang nền trắng.
 * Giữ nguyên props, dữ liệu, câu chữ, role, aria-labelledby,
 * data-testid và khóa React — chỉ trình bày.
 *
 * Test cũ khóa trực tiếp DetailGroups đã cập nhật vì stale:
 * dot-r27-s2-premium (khóa bg-[#f0f4f5]) và round60-s2-ui
 * (khóa text-center ×2 ở hai hộp rỗng).
 *
 * Residual trung thực: chưa kiểm trực tiếp trên trình duyệt
 * trong slice này — web-checker xác nhận máy tính và điện
 * thoại sau khi parent hợp nhất.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const strip = (src: string) =>
  src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n')
    .filter((line) => !line.trimStart().startsWith('//'))
    .join('\n');

const code = strip(read('src/components/DetailGroups.tsx'));

describe('vòng 61 S2 — DetailGroups mẫu 3 trắng, vạch trái một xanh', () => {
  // Vòng 78 S2 cập nhật stale: hộp rỗng rounded-none → rounded-sm + max-w-none.
  it('hộp rỗng không nhóm: trắng full ngang, vạch trái #003087, căn trái', () => {
    expect(code).toContain(
      '<p role="status" data-testid="detail-groups-empty" className="mt-4 flex min-h-[88px] w-full min-w-0 max-w-none items-center rounded-sm border border-[#d8dde0] border-l-4 border-l-[#003087] bg-white px-4 py-6 text-left text-sm font-semibold leading-6 text-[#003087] shadow-none forced-colors:border-l-[Highlight]">',
    );
    expect(code).toContain(
      '<span className="min-w-0 break-words text-[#212b32] [overflow-wrap:anywhere]">Chưa có thông tin chi tiết để hiển thị.</span>',
    );
  });

  it('hộp rỗng trong nhóm: trắng full ngang, vạch trái #003087, căn trái', () => {
    expect(code).toContain(
      '<p role="status" className="mt-3 flex min-h-[72px] w-full min-w-0 max-w-none items-center rounded-sm border border-[#d8dde0] border-l-4 border-l-[#003087] bg-white px-3 py-4 text-left text-sm font-semibold leading-6 text-[#003087] shadow-none forced-colors:border-l-[Highlight]">',
    );
    expect(code).toContain(
      '<span className="min-w-0 break-words text-[#212b32] [overflow-wrap:anywhere]">Nhóm này chưa có thông tin chi tiết.</span>',
    );
  });

  it('không còn nền xám, viền đứt, căn giữa, gradient hay bóng nặng', () => {
    expect(code).not.toContain('bg-[#f0f4f5]');
    expect(code).not.toContain('border-dashed');
    expect(code).not.toContain('text-center');
    // Chỉ cấm căn giữa ngang ở hộp rỗng; ô dòng vẫn căn dọc.
    expect(code).not.toContain('items-center justify-center');
    expect(code).not.toMatch(/gradient/i);
    expect(code).not.toMatch(/shadow-(sm|md|lg|xl|2xl|inner)\b/);
    expect(code).not.toMatch(
      /\b(teal|emerald|amber|indigo|violet|purple|fuchsia|slate)-[0-9]/,
    );
  });

  it('khung nhóm và lưới dòng trắng full ngang, đầu nhóm vạch một xanh', () => {
    expect(code).toContain(
      '<div className="mt-4 flex w-full min-w-0 flex-col gap-6" data-testid="detail-groups">',
    );
    expect(code).toContain(
      'className="w-full min-w-0 rounded-sm border border-[#d8dde0] bg-white p-4 shadow-none sm:p-5"',
    );
    expect(code).toContain('border-l-4 border-l-[#003087] pl-3');
    expect(code).toContain('<dl className="mt-3 grid w-full min-w-0 gap-2 md:grid-cols-2">');
  });

  it('giữ nguyên props, dữ liệu, aria và khóa React', () => {
    expect(code).toContain(
      'export function DetailGroups({ groups }: { groups: DetailGroup[] })',
    );
    expect(code).toContain('aria-labelledby={`detail-group-title-${uid}-${gi}`}');
    expect(code).toContain('id={`detail-group-title-${uid}-${gi}`}');
    expect(code).toContain('key={`${g.title}-${gi}`}');
    expect(code).toContain('key={`${r.label}-${ri}`}');
    expect(code).toContain("r.value.trim() === '' || r.value.trim() === '—'");
    expect(code).toContain('mục thông tin');
    expect(code).not.toContain('fetch(');
  });
});
