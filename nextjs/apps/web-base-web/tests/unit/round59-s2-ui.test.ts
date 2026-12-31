import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 59 S2 web-base-web — giao diện mẫu 3 (thanh trên #003087,
 * menu ngang không sidebar, trắng nghiêm túc một xanh, nội dung
 * trải hết màn hình, không gradient/thẻ nhiều màu), chỉ
 * src/components/**.
 *
 * Khuyết hiển thị thật đã sửa: Mau3States vòng 55 và các vòng
 * 57–58 đã chuẩn hóa trạng thái tải/lỗi/rỗng thành hộp trắng
 * trải hết chiều ngang, vạch trái một xanh #003087 (đỏ chỉ cho
 * lỗi thật), căn trái; nhưng BaseDot160Tools (tỉ lệ BHYT, xuất
 * Excel nhân viên) còn sót kiểu cũ lệch hẳn: hộp lỗi viền hồng
 * mỏng border-red-200, hộp thông báo và cảnh báo đổi mã nền xám
 * #f0f4f5 phủ cả khối, hộp rỗng nền xám căn giữa, và vạch trái
 * của p[role='status'] bị globals.css gắn theo currentColor
 * (main :where(p, div)[role='status']) nên thành xám đậm
 * #212b32 thay một xanh dù class border-l-[#003087] forced-colors:border-l-[Highlight] có mặt.
 * Hộp lỗi BaseCrudClient cũng viền hồng mỏng và span
 * role="alert" lồng trong hộp bị globals.css gắn thêm vạch đỏ
 * + đệm trái thành vạch thứ hai. Nay đồng bộ tại chỗ theo đúng
 * hộp Mau3States: nền trắng, vạch trái một xanh/đỏ lỗi, căn
 * trái, màu chữ hộp ngoài đặt theo vạch để currentColor đúng
 * màu, chữ thật trong span tối #212b32, vạch lồng trong hộp
 * CRUD được gỡ bằng variant [&_[role=alert]]:!border-l-0
 * !pl-0 như vòng 58. Giữ nguyên câu chữ, vai trò live, nút tải
 * lại ngoài vùng live, đích chạm và toàn bộ logic/API.
 *
 * Residual trung thực: chưa kiểm trực tiếp trên trình duyệt
 * trong slice này — web-checker xác nhận máy tính và điện thoại
 * sau khi parent hợp nhất; hộp rỗng DetailGroups vẫn nền xám
 * căn giữa như cũ vì test dot-r27 khóa sự hiện diện bg-[#f0f4f5]
 * trong file đó (parent cập nhật test cũ khi hợp nhất nếu muốn
 * đồng bộ nốt, như residual vòng 58 đã ghi); các p[role='alert']
 * cảnh báo trong BaseCrudClient vẫn chữ tối nên vạch trái theo
 * currentColor là xám đậm, và khung biểu mẫu xám nhạt
 * #f0f4f5 của BaseDot160Tools giữ nguyên như khung lọc.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const strip = (src: string) =>
  src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n')
    .filter((line) => !line.trimStart().startsWith('//'))
    .join('\n');

const tools = strip(read('src/components/BaseDot160Tools.tsx'));
const crud = strip(read('src/components/BaseCrudClient.tsx'));
const all = [tools, crud];

const SPAN = 'min-w-0 break-words text-[#212b32] [overflow-wrap:anywhere]';

describe('vòng 59 S2 — trạng thái hai biểu mẫu dot-160 và hộp lỗi CRUD theo hộp mẫu 3', () => {
  it('hộp lỗi trắng vạch trái đỏ, bỏ viền hồng mỏng, giữ vai trò alert', () => {
    expect(tools).toContain(
      '<p role="alert" className="mt-3 w-full min-w-0 max-w-none rounded-sm border border-[#d8dde0] border-l-4 border-l-red-700 forced-colors:border-l-[Highlight] bg-white px-4 py-4 text-sm font-bold leading-relaxed text-red-800 shadow-none [overflow-wrap:anywhere]">',
    );
    expect(crud).toContain(
      '<div className="mt-3 flex w-full min-w-0 max-w-none flex-wrap items-center gap-2 rounded-sm border border-[#d8dde0] border-l-4 border-l-red-700 bg-white px-4 py-4 text-sm font-bold leading-relaxed text-red-800 shadow-none [&_[role=alert]]:!border-l-0 [&_[role=alert]]:!pl-0 forced-colors:border-l-[Highlight]">', // vòng 78 S3: vạch đỏ Highlight
    );
    // Nút tải lại vẫn ngoài vùng live, span lỗi giữ nguyên.
    expect(crud).toContain(
      '<span role="alert" className="min-w-0 flex-1 basis-64 break-words [overflow-wrap:anywhere]">{error}</span>',
    );
    expect(crud).toContain("aria-label={`Tải lại danh sách ${config.title}`}");
    for (const src of all) {
      expect(src).not.toContain('border-red-200 bg-white px-3 py-2');
      expect(src).not.toContain('border border-red-200 border-l-4');
    }
  });

  it('thông báo/cảnh báo đổi mã là hộp trắng vạch một xanh, không còn nền xám phủ khối', () => {
    expect(tools).toContain(
      `<p role="status" aria-live="polite" className="mt-3 flex min-h-[72px] w-full min-w-0 max-w-none items-center rounded-sm border border-[#d8dde0] border-l-4 border-l-[#003087] forced-colors:border-l-[Highlight] bg-white px-4 py-4 text-left text-sm font-medium leading-relaxed text-[#003087] shadow-none">\n          <span className="${SPAN}">{notice}</span>`,
    );
    expect(tools).toContain(
      `<span className="${SPAN}">Mã hạng mục đã đổi so với dữ liệu tỉ lệ đang hiển thị (mã {loadedCode}). Vui lòng tải lại tỉ lệ cho mã mới trước khi lưu.</span>`,
    );
    expect(tools).not.toContain('border-l-[#003087] forced-colors:border-l-[Highlight] bg-[#f0f4f5] px-4 py-3');
  });

  it('hộp rỗng trắng vạch xanh căn trái, không còn nền xám căn giữa', () => {
    expect(tools).toContain(
      `<p role="status" className="mt-3 flex min-h-[72px] w-full min-w-0 max-w-none items-center rounded-sm border border-[#d8dde0] border-l-4 border-l-[#003087] forced-colors:border-l-[Highlight] bg-white px-4 py-4 text-left text-sm font-medium leading-relaxed text-[#003087] shadow-none">\n          <span className="${SPAN}">Hạng mục này chưa có dòng tỉ lệ BHYT nào từ hệ thống gốc.</span>`,
    );
    expect(tools).not.toContain('bg-[#f0f4f5] px-4 py-6 text-center');
  });

  it('vạch trái trạng thái đúng một xanh: màu chữ hộp ngoài #003087, chữ thật tối trong span', () => {
    expect(tools).toContain(
      'className="mt-3 flex min-h-[44px] w-full min-w-0 max-w-none flex-wrap items-center gap-x-2 rounded-sm border border-[#d8dde0] border-l-4 border-l-[#003087] forced-colors:border-l-[Highlight] bg-white px-4 py-3 text-sm font-medium text-[#003087] shadow-none"',
    );
    expect(tools).toContain(
      `<span className="min-w-0 break-words font-bold text-[#212b32] [overflow-wrap:anywhere]">Đã tải mã {loadedCode}</span>`,
    );
    expect(tools).toContain(
      `<span className="${SPAN}">Đã chọn {chosen.length} / {STAFF_EXPORT_COLS.length} cột xuất.</span>`,
    );
    // Không còn p[role=status] chữ tối trực tiếp làm vạch xám đậm.
    expect(tools).not.toContain(
      'border-l-[#003087] forced-colors:border-l-[Highlight] bg-white px-3 py-2 text-sm font-medium text-[#212b32]',
    );
    expect(tools).not.toContain(
      'border-l-[#003087] forced-colors:border-l-[Highlight] bg-white px-3 py-2 text-sm font-semibold tabular-nums text-[#212b32]',
    );
  });

  it('giữ nguyên mẫu 3: một xanh, không gradient, không màu lạ trong hai file', () => {
    for (const src of all) {
      expect(src).toContain('#003087');
      expect(src).not.toMatch(/gradient/i);
      expect(src).not.toMatch(/bg-(teal|emerald|amber|violet|purple|pink|orange|cyan|sky|indigo|lime|fuchsia|rose)-/);
      expect(src).not.toMatch(/shadow-(md|lg|xl)/);
    }
  });
});
