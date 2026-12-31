import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 64 S2 web-base-web — giao diện mẫu 3 (thanh trên xanh
 * đậm #003087, menu ngang, không thanh bên, trắng nghiêm túc
 * một xanh, nội dung trải hết màn hình, không gradient/thẻ
 * nhiều màu/bóng nặng/bo lớn). Quy trình: Planning → Review →
 * Development → Testing → Review → Publishing (chỉ commit
 * branch, không merge/push; Publishing thuộc parent).
 *
 * Planning/Review: rà component và trang (trừ Shell.tsx,
 * globals.css và ClientsDataPanel.tsx thuộc S3) theo chuẩn
 * mẫu 3. Nền xám tĩnh còn lại phần lớn là tiêu đề bảng, trạng
 * thái vô hiệu, di chuột hoặc bị test vòng cũ khóa trực tiếp
 * (khối lọc BaseDot160Tools, khung chi tiết OrgsClient/
 * SystemAppsClient, dòng không tìm thấy cơ sở AppOrgAuthClient,
 * ô đang tải trong bảng BaseCrudClient) nên ngoài phạm vi
 * slice này. Cụm lệch thật chưa bị khóa: bốn hộp trạng thái
 * trong BaseCrudClient — đang tải danh sách chọn, danh sách
 * chọn rỗng, đếm mục đã chọn và đang tải bản ghi để sửa — vẫn
 * là chữ xám trần không khung hoặc hộp trắng thiếu vạch trái,
 * chưa trải hết chiều ngang như hộp trạng thái các vòng trước.
 *
 * Senior tự duyệt: cả cụm về nền trắng trải hết chiều ngang,
 * viền xám mảnh #D0D7DE bo nhỏ, vạch trái 4px một xanh
 * #003087, chữ căn trái nghiêm túc, không bóng; màu chữ hộp
 * ngoài giữ #003087 vì globals.css gắn vạch trái currentColor
 * cho p/div role="status" trong main, chữ thật tối #1F2A33
 * trong span. Giữ nguyên điều kiện hiện, câu chữ, role và
 * toàn bộ logic chọn/lưu — chỉ trình bày.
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

const code = strip(read('src/components/BaseCrudClient.tsx'));

const statusBox =
  'mt-3 flex min-h-[44px] w-full min-w-0 max-w-none items-center rounded-sm border border-[#d0d7de] border-l-4 border-l-[#003087] bg-white px-4 py-3 text-left text-sm font-medium leading-relaxed text-[#003087] shadow-none';

describe('vòng 64 S2 — cụm hộp trạng thái BaseCrudClient trắng mẫu 3, vạch trái một xanh', () => {
  it('ba trạng thái danh sách chọn: trắng full ngang, vạch trái #003087, căn trái, chữ thật tối', () => {
    expect(code).toContain(
      `<p className="${statusBox}" role="status">\n              <span className="min-w-0 break-words text-[#1f2a33] [overflow-wrap:anywhere]">Đang tải danh sách {checkPanel.action.checkSelector.label.toLowerCase()}…</span>`,
    );
    expect(code).toContain(
      `<p className="${statusBox}">\n              <span className="min-w-0 break-words text-[#1f2a33] [overflow-wrap:anywhere]">Chưa có {checkPanel.action.checkSelector.label.toLowerCase()} nào đang dùng trong danh mục.</span>`,
    );
    expect(code).toContain(
      `<p className="${statusBox}" role="status">\n                <span className="min-w-0 break-words tabular-nums text-[#1f2a33] [overflow-wrap:anywhere]">Đã chọn {checkPanel.selected.length.toLocaleString('vi-VN')}/{checkPanel.options.length.toLocaleString('vi-VN')} mục.</span>`,
    );
  });

  it('đang tải bản ghi để sửa: trắng full ngang, vạch trái #003087, căn trái', () => {
    expect(code).toContain(
      '<p role="status" className="mt-4 flex min-h-[72px] w-full min-w-0 max-w-none items-center rounded-sm border border-[#d0d7de] border-l-4 border-l-[#003087] bg-white px-4 py-4 text-left text-sm font-medium leading-relaxed text-[#003087] shadow-none">\n          <span className="min-w-0 break-words text-[#1f2a33] [overflow-wrap:anywhere]">Đang tải bản ghi để sửa…</span>',
    );
  });

  it('không còn chữ xám trần hay hộp trắng thiếu vạch trái ở cụm trạng thái', () => {
    expect(code).not.toContain('<p className="mt-3 text-sm text-[#425466]"');
    expect(code).not.toContain(
      'mt-4 rounded-none border border-[#d0d7de] bg-white p-4 text-sm text-[#425466]',
    );
    expect(code).not.toMatch(/gradient/i);
    expect(code).not.toMatch(/shadow-(sm|md|lg|xl|2xl|inner)\b/);
  });

  it('giữ nguyên điều kiện hiện và logic chọn/lưu', () => {
    expect(code).toContain("checkState === 'loading'");
    expect(code).toContain('checkPanel.options.length === 0');
    expect(code).toContain('{editLoading ? (');
    expect(code).toContain('aria-disabled={checkState !== \'ready\' || checkSaving || saving || actionBusy}');
  });
});
