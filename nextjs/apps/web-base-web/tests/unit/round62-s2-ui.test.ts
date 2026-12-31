import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 62 S2 web-base-web — giao diện mẫu 3 cho ghi chú số 0
 * của VisitNumChart. Quy trình: Planning → Review →
 * Development → Testing → Review → Publishing (chỉ commit
 * branch, không merge/push).
 *
 * Planning/Review: rà toàn bộ component (trừ Shell.tsx) theo
 * chuẩn mẫu 3 — trắng, một xanh #003087, đỏ chỉ lỗi thật,
 * full ngang, không gradient/emoji trạng thái. Không còn
 * gradient hay emoji trạng thái trong component; các hộp rỗng
 * viền đứt còn lại đang bị test vòng cũ khóa trực tiếp nên
 * ngoài phạm vi slice này. Defect thật chưa bị khóa: ghi chú
 * khi cả hai tổng bằng 0 là khối nền xám #F0F4F5 phủ toàn
 * đoạn với chữ xanh #003087 toàn đoạn, không viền bao, thấp
 * hơn chuẩn hộp rỗng 72px — lệch hẳn hộp trắng vạch trái một
 * xanh, chữ tối của các vòng 55–61.
 *
 * Senior tự duyệt: ghi chú về nền trắng trải hết chiều
 * ngang, viền xám mảnh #D0D7DE vuông góc, vạch trái 4px một
 * xanh #003087, chữ căn trái nghiêm túc, không gradient/
 * nhiều màu/bóng nặng. Màu chữ hộp ngoài giữ #003087 vì
 * globals.css gắn vạch trái currentColor cho p/div
 * role="status" trong main; chữ thật tối #212B32 trong span.
 * Giữ nguyên điều kiện hiện, câu chữ, data-testid, dữ liệu
 * biểu đồ/bảng và nhãn truy cập — chỉ trình bày.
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

const code = strip(read('src/components/VisitNumChart.tsx'));

describe('vòng 62 S2 — ghi chú số 0 VisitNumChart trắng mẫu 3, vạch trái một xanh', () => {
  it('hộp ghi chú: trắng full ngang, vạch trái #003087, căn trái, chữ thật tối', () => {
    expect(code).toContain(
      '<p data-testid="visit-num-empty-note" className="mt-3 flex min-h-[72px] w-full min-w-0 max-w-none items-center rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-4 text-left text-sm font-medium leading-relaxed text-[#003087] shadow-none">',
    );
    expect(code).toContain(
      '<span className="min-w-0 break-words text-[#212B32] [overflow-wrap:anywhere]">Hệ thống gốc đã trả số liệu nhưng chưa ghi nhận lượt khám ngoại trú hay nội trú nào trong 12 tháng đang hiển thị. Các số 0 dưới đây là số liệu thật hệ thống trả về, không phải số liệu mẫu.</span>',
    );
  });

  it('không còn nền xám phủ khối, căn giữa, gradient hay bóng nặng ở ghi chú', () => {
    expect(code).not.toContain('bg-[#F0F4F5] px-3 py-2');
    expect(code).not.toContain(
      'min-h-[44px] min-w-0 break-words border-l-4 border-l-[#003087] bg-[#F0F4F5]',
    );
    expect(code).not.toContain('text-center');
    expect(code).not.toMatch(/gradient/i);
    expect(code).not.toMatch(/shadow-(sm|md|lg|xl|2xl|inner)\b/);
    expect(code).not.toMatch(
      /\b(teal|emerald|amber|indigo|violet|purple|fuchsia|slate)-[0-9]/,
    );
  });

  it('giữ nguyên điều kiện hiện, dữ liệu và nhãn truy cập biểu đồ', () => {
    expect(code).toContain(
      'data.outpatientTotal === 0 && data.inpatientTotal === 0',
    );
    expect(code).toContain('data-testid="visit-num-chart"');
    expect(code).toContain('aria-label="Biểu đồ số lượng người khám 12 tháng"');
    expect(code).toContain('Tổng ngoại trú — nét liền');
    expect(code).toContain('Tổng nội trú — nét đứt');
    expect(code).not.toContain('fetch(');
  });
});
