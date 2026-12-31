import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 79 S2 web-base-web — giao diện mẫu 3 trong
 * src/components: thanh trên xanh đậm #003087, menu ngang,
 * không sidebar, trắng nghiêm túc, nội dung full màn hình
 * căn trái, một xanh, đỏ chỉ lỗi/phá hủy thật, đích chạm
 * 44px, tiếng Việt có dấu. Quy trình: Planning → Review →
 * Development → Testing → Review → Publishing (chỉ commit
 * branch, không merge/push; Publishing thuộc parent).
 *
 * Planning/Review (quét trên nền c7f544ffd, toàn bộ 18
 * component): đa sắc/gradient/bóng nặng/bo lớn/mx-auto/
 * text-center đều 0 ngoài Shell (shadow-lg menu thả +
 * text-center thanh dưới di động, ngoài cụm này). Lệch còn
 * sót cùng một họ với vòng 78 (DetailGroups số mục bị đẩy
 * sang phải): justify-between ở đầu mục đẩy chữ phạm vi/
 * số lượng/nút hành động sang phải, rời trục căn trái —
 * ChargeFeeBrowse ("Tra cứu chỉ đọc"), BaseDot160Tools ×2
 * (chữ phạm vi BHYT/Excel), ClientsDataPanel ×3 (nút Tải
 * lại, số cơ sở, hàng tìm từ điển items-end), OrgsClient +
 * SystemAppsClient (nút Đóng chi tiết), VisitNumChart
 * (huy hiệu phạm vi). Shell giữ justify-between duy nhất:
 * chevron của summary menu thả là chức năng, không phải
 * meta trang trí.
 *
 * Senior tự duyệt: mọi đầu mục trên về hàng dọc căn trái
 * hết ngang (flex-col items-start, w-full min-w-0
 * max-w-none, nền trắng, text-left tường minh chỗ thiếu);
 * nút hành động nằm dưới tiêu đề phía trái, đích chạm
 * 44px giữ nguyên; nhãn tìm từ điển hết ngang trong trần
 * sm:max-w-sm đã duyệt vòng 39 (kích thước điều khiển,
 * giữ nguyên cùng max-w-40 lỗi ô bảng BaseDot160Tools mà
 * CSS vòng 77 S5 phụ thuộc). Giữ nguyên: câu chữ, aria,
 * data-testid, logic, đỏ chỉ lỗi thật.
 * Test cũ stale khóa chuỗi cũ được cập nhật kèm ghi chú:
 * round66-s2 (đầu ClientsDataPanel), round67-s2 (đầu
 * VisitNumChart), round69-s2 (đầu chi tiết Orgs/SystemApps),
 * round70-s2 (đầu ChargeFeeBrowse). Đỏ sẵn trên nền
 * c7f544ffd (stash chứng minh, cùng 7 test): round66-s2
 * ×3, round69-s2 ×2, round70-s2 ×2 — khẳng định đã cập
 * nhật trong các tệp đó không nằm trong diff đỏ.
 * Residual: chưa kiểm trực tiếp trên trình duyệt trong
 * slice này, web-checker xác nhận sau hợp nhất; Shell
 * shadow-lg/text-center và BaseCrudClient rounded-none
 * ×12 còn chờ cụm riêng.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const strip = (src: string) =>
  src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
    .split('\n')
    .filter((line) => !line.trimStart().startsWith('//'))
    .join('\n');

const files: Record<string, string> = {
  charge: 'src/components/ChargeFeeBrowse.tsx',
  dot160: 'src/components/BaseDot160Tools.tsx',
  clients: 'src/components/ClientsDataPanel.tsx',
  orgs: 'src/components/OrgsClient.tsx',
  apps: 'src/components/SystemAppsClient.tsx',
  chart: 'src/components/VisitNumChart.tsx',
};
const code = Object.fromEntries(
  Object.entries(files).map(([k, rel]) => [k, strip(read(rel))]),
);

describe('vòng 79 S2 — đầu mục component mẫu 3 căn trái hết ngang', () => {
  it('ChargeFeeBrowse + BaseDot160Tools chữ phạm vi dưới tiêu đề căn trái', () => {
    expect(code.charge).toContain(
      '<div className="flex w-full min-w-0 max-w-none flex-col items-start gap-1 border-b border-[#d0d7de] bg-white pb-3 text-left">',
    );
    expect(code.charge).toContain('Tra cứu chỉ đọc');
    expect(
      code.dot160.split(
        '<div className="flex w-full min-w-0 max-w-none flex-col items-start gap-1 bg-white text-left">',
      ).length - 1,
    ).toBe(2);
    expect(code.dot160).toContain('BHYT · Theo tính chất');
    expect(code.dot160).toContain('Excel · Dữ liệu nhân viên');
    // Vòng 81 S2: chữ lỗi ô bảng hết ngang, bỏ trần max-w-40.
    expect(code.dot160).not.toContain('max-w-40');
  });

  it('ClientsDataPanel nút tải lại/số cơ sở/hàng tìm căn trái hết ngang', () => {
    expect(code.clients).toContain(
      '<div className="flex w-full min-w-0 max-w-none flex-col items-start gap-3 border-b border-[#d8dde0] bg-white px-4 pb-4 pt-5 text-left sm:px-5">',
    );
    expect(code.clients).toContain(
      '<div className="mt-6 flex w-full min-w-0 max-w-none flex-col items-start gap-1 bg-white text-left">',
    );
    expect(code.clients).toContain(
      '<div className="mt-5 flex w-full min-w-0 max-w-none flex-col items-start gap-3 bg-white text-left">',
    );
    expect(code.clients).toContain(
      '<label className="w-full min-w-0 max-w-none text-left text-sm text-[#212b32]">',
    );
    expect(code.clients).toContain('Cơ sở cấp cao nhất');
    expect(code.clients).toContain('Từ điển dùng chung');
    expect(code.clients).toContain('min-h-[44px] min-w-[44px]');
  });

  it('Orgs/SystemApps nút đóng chi tiết + VisitNumChart huy hiệu căn trái', () => {
    for (const src of [code.orgs, code.apps]) {
      expect(src).toContain(
        '<div className="flex w-full min-w-0 max-w-none flex-col items-start gap-2 bg-white text-left">',
      );
      expect(src).toContain('Đóng chi tiết');
    }
    expect(code.chart).toContain(
      '<div className="mt-2 flex w-full min-w-0 max-w-none flex-col items-start gap-3 bg-white text-left">',
    );
    expect(code.chart).toContain('Theo tài khoản đăng nhập');
  });

  it('cụm đã sửa hết justify-between/đa sắc/gradient/bóng nặng/căn giữa', () => {
    for (const [name, src] of Object.entries(code)) {
      expect(src, name).not.toContain('justify-between');
      expect(src, name).not.toMatch(/gradient/i);
      expect(src, name).not.toMatch(
        /(bg|text|border|ring|outline)-(amber|yellow|green|emerald|teal|cyan|sky|indigo|violet|purple|pink|rose|orange|lime|blue)-\d/,
      );
      expect(src, name).not.toMatch(/bg-(gray|slate|zinc|neutral|stone)-\d/);
      expect(src, name).not.toMatch(/shadow-(sm|md|lg|xl|2xl|inner)\b/);
      expect(src, name).not.toMatch(/rounded-(md|lg|xl|2xl|3xl)\b/);
      expect(src, name).not.toContain('mx-auto');
      expect(src, name).not.toContain('text-center');
    }
  });
});
