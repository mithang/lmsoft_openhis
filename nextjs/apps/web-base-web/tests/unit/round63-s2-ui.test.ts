import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 63 S2 web-base-web — giao diện mẫu 3 (thanh trên xanh
 * đậm #003087, menu ngang, không thanh bên, trắng chủ đạo một
 * xanh, nội dung trải hết màn hình, không gradient/thẻ nhiều
 * màu/bóng nặng/bo lớn, đỏ chỉ lỗi thật). Quy trình: Planning
 * → Review → Development → Testing → Review → Publishing (chỉ
 * commit branch, không merge/push).
 *
 * Planning/Review: rà toàn bộ component (trừ Shell.tsx) theo
 * chuẩn mẫu 3. Không còn gradient, bóng nặng, bo lớn hay màu
 * lạ; nền xám tĩnh còn lại phần lớn là tiêu đề bảng, trạng
 * thái vô hiệu, di chuột hoặc bị test vòng cũ khóa trực tiếp
 * (khối lọc BaseDot160Tools, khung chi tiết OrgsClient/
 * SystemAppsClient, dòng không tìm thấy cơ sở AppOrgAuthClient,
 * ô đang tải BaseCrudClient) nên ngoài phạm vi slice này.
 * Hai chỗ lệch thật chưa bị khóa:
 * 1) Thanh mở loại từ điển (summary) trong ClientsDataPanel
 *    nền xám #f0f4f5 tĩnh phủ toàn thanh, dù khung ngoài đã
 *    trắng — lệch trắng chủ đạo, xám chỉ nên là nền di chuột.
 * 2) Ô rỗng của bảng BaseCrudClient chữ căn giữa và ba nút
 *    hành động căn giữa, lệch hộp rỗng căn trái trải hết chiều
 *    ngang của các vòng 55–62.
 *
 * Senior tự duyệt: summary về nền trắng trải hết chiều ngang,
 * giữ vạch trái 4px một xanh #003087, xám #f0f4f5 chỉ khi di
 * chuột, chữ căn trái; ô rỗng bảng về căn trái trên nền trắng,
 * nút hành động căn trái. Giữ nguyên câu chữ, điều kiện hiện,
 * data-testid, nhãn truy cập, đích chạm và toàn bộ logic —
 * chỉ trình bày.
 *
 * Residual trung thực: chưa kiểm trực tiếp trên trình duyệt
 * trong slice này — web-checker xác nhận máy tính và điện
 * thoại sau khi parent hợp nhất. Ô đang tải BaseCrudClient
 * vẫn căn giữa vì test vòng 48 khóa trực tiếp chuỗi đó.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const strip = (src: string) =>
  src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n')
    .filter((line) => !line.trimStart().startsWith('//'))
    .join('\n');

const panel = strip(read('src/components/ClientsDataPanel.tsx'));
const crud = strip(read('src/components/BaseCrudClient.tsx'));

describe('vòng 63 S2 — summary loại từ điển trắng mẫu 3, xám chỉ khi di chuột', () => {
  it('summary: trắng full ngang, vạch trái #003087, căn trái, không bóng', () => {
    expect(panel).toContain(
      '<summary className="flex min-h-[44px] w-full min-w-0 max-w-none cursor-pointer flex-wrap items-center gap-2 border-l-4 border-l-[#003087] bg-white px-3 py-2 text-left text-sm text-[#212b32] shadow-none transition hover:bg-[#f0f4f5] focus:outline-none focus-visible:outline-2 focus-visible:!outline-offset-[-2px] focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#003087]">',
    );
  });

  it('không còn nền xám tĩnh phủ thanh summary, giữ ngữ nghĩa loại từ điển', () => {
    expect(panel).not.toContain(
      'border-l-4 border-l-[#003087] bg-[#f0f4f5] px-3 py-2',
    );
    expect(panel).toContain('<span className="sr-only">Loại từ điển: </span>');
    expect(panel).not.toMatch(/gradient/i);
    expect(panel).not.toMatch(/shadow-(sm|md|lg|xl|2xl|inner)\b/);
  });
});

describe('vòng 63 S2 — ô rỗng bảng BaseCrudClient căn trái mẫu 3', () => {
  it('ô rỗng: trắng, căn trái, trải hết cột; nút hành động căn trái', () => {
    expect(crud).toContain(
      '<td className="bg-white px-3 py-6 text-left text-sm text-[#425466]" colSpan={columns.length + 1}>',
    );
    expect(crud.match(/<span className="mt-3 flex justify-start">/g)).toHaveLength(3);
    expect(crud).not.toContain('<span className="mt-3 flex justify-center">');
  });

  it('giữ nguyên câu chữ trạng thái rỗng và nhãn nút hành động', () => {
    expect(crud).toContain('Chưa có dữ liệu.');
    expect(crud).toContain('Không tìm thấy bản ghi phù hợp với điều kiện lọc hiện tại.');
    expect(crud).toContain('Tải lại danh sách');
    expect(crud).toContain('Xóa điều kiện lọc');
    expect(crud).toContain('Thêm mới');
    expect(crud).not.toMatch(/gradient/i);
  });
});
