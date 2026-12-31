import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 65 S2 web-base-web — giao diện mẫu 3 (thanh trên xanh
 * đậm #003087, menu ngang, không thanh bên, trắng nghiêm túc
 * một xanh, nội dung trải hết màn hình, không gradient/thẻ
 * nhiều màu, đỏ chỉ cho lỗi thật). Quy trình: Planning →
 * Review → Development → Testing → Review → Publishing (chỉ
 * commit branch, không merge/push; Publishing thuộc parent).
 *
 * Planning/Review: rà hộp trạng thái/bảng/form còn nền xám cũ
 * (trừ BaseCrudClient.tsx, ClientsDataPanel.tsx, globals.css,
 * lib session/typed, docs). Cụm lệch thật: hai khung chi tiết
 * OrgsClient/SystemAppsClient, hai khối biểu mẫu/lọc
 * BaseDot160Tools và dòng không tìm thấy cơ sở
 * AppOrgAuthClient còn nền xám #F0F4F5 tĩnh (vòng 64 đã ghi
 * nhận bị test vòng cũ khóa), cộng ô chữ cái đầu bảng người
 * dùng và thẻ mã IDENTITY_SIG_INVALID. Xám còn giữ đúng chỗ:
 * tiêu đề bảng, di chuột, trạng thái vô hiệu/chỉ đọc và nền
 * trang Shell (ngoài phạm vi slice này).
 *
 * Senior tự duyệt: cả cụm về nền trắng trải hết chiều ngang,
 * viền xám mảnh, vạch trái 4px một xanh #003087 cho khung
 * chi tiết/biểu mẫu/trạng thái rỗng, chữ căn trái, bo nhỏ,
 * không bóng; ô tích đã chọn trong khối lọc trắng phân biệt
 * bằng viền xanh đậm thay nền xám. Giữ nguyên điều kiện hiện,
 * câu chữ, vai trò, data-testid và toàn bộ logic — chỉ trình
 * bày. Test vòng cũ khóa nền xám (vòng 20, vòng 48, dot-r30,
 * dot3370) cập nhật theo chuẩn mới.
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

const detailBox =
  'mt-6 w-full min-w-0 max-w-none rounded-sm border border-[#d8dde0] border-l-4 border-l-[#003087] bg-white p-4 text-left shadow-none sm:p-5'; // vòng 69 S2: căn trái tường minh
const formBox =
  'mt-4 grid w-full min-w-0 max-w-none grid-cols-1 gap-3 rounded-sm border border-[#d8dde0] border-l-4 border-l-[#003087] bg-white p-3 shadow-none sm:grid-cols-3 sm:p-4';

describe('vòng 65 S2 — hộp trạng thái/bảng/form trắng mẫu 3, bỏ nền xám cũ', () => {
  it('khung chi tiết cơ sở và ứng dụng: trắng full ngang, vạch trái một xanh', () => {
    const orgs = strip(read('src/components/OrgsClient.tsx'));
    const apps = strip(read('src/components/SystemAppsClient.tsx'));
    expect(orgs).toContain(`className="${detailBox}"`);
    expect(orgs).toContain('data-testid="org-detail"');
    expect(apps).toContain(`className="${detailBox}"`);
    expect(apps).toContain('data-testid="app-detail"');
    expect(orgs).not.toContain('bg-[#f0f4f5] p-4');
    expect(apps).not.toContain('bg-[#f0f4f5] p-4');
  });

  it('hai khối biểu mẫu/lọc BaseDot160Tools trắng, ô tích đã chọn viền xanh đậm', () => {
    const tools = strip(read('src/components/BaseDot160Tools.tsx'));
    expect(tools.split(`className="${formBox}"`).length - 1).toBe(2);
    expect(tools).not.toContain('rounded border border-[#d8dde0] bg-[#f0f4f5]');
    expect(tools).toContain(
      'has-[:checked]:border-[#003087] has-[:checked]:bg-white',
    );
    // Tiêu đề bảng vẫn xám nhạt đúng mẫu, không đổi nghiệp vụ.
    expect(tools).toContain('<thead className="bg-[#f0f4f5] text-[#212b32]">');
  });

  it('dòng không tìm thấy cơ sở ủy quyền: trắng, vạch trái xanh, căn trái', () => {
    const auth = strip(read('src/components/AppOrgAuthClient.tsx'));
    expect(auth).toContain(
      '<li className="border-l-4 border-l-[#003087] bg-white px-4 py-4 text-left text-sm font-medium text-[#212b32]">',
    );
    expect(auth).toContain(
      '<p role="status" aria-live="polite">Không tìm thấy cơ sở nào khớp từ khóa hiện tại.</p>',
    );
    expect(auth).not.toContain('<li className="bg-[#f0f4f5]');
    expect(auth).not.toContain('<li role="status"');
  });

  it('ô chữ cái đầu bảng người dùng và thẻ mã lỗi: trắng viền xám mảnh', () => {
    const users = strip(read('src/app/quan-tri/nguoi-dung/UsersClient.tsx'));
    const coSo = strip(read('src/app/co-so/page.tsx'));
    expect(users).toContain(
      'flex h-11 w-11 shrink-0 items-center justify-center rounded-[2px] border border-[#D0D7DE] bg-white shadow-none text-sm font-bold text-[#003087]',
    );
    expect(users).not.toContain('bg-[#F0F4F5] shadow-none');
    expect(coSo).toContain(
      '<code className="break-all rounded-sm border border-[#D0D7DE] bg-white px-1.5 py-0.5 font-mono text-xs font-semibold text-[#003087]">IDENTITY_SIG_INVALID</code>',
    );
  });

  it('không gradient/đa sắc/bóng nặng trong cụm đã sửa, đỏ chỉ lỗi thật', () => {
    for (const rel of [
      'src/components/OrgsClient.tsx',
      'src/components/SystemAppsClient.tsx',
      'src/components/BaseDot160Tools.tsx',
      'src/components/AppOrgAuthClient.tsx',
    ]) {
      const code = strip(read(rel));
      expect(code, rel).not.toMatch(/gradient/i);
      expect(code, rel).not.toMatch(
        /(bg|text|border)-(amber|yellow|green|emerald|teal|cyan|sky|indigo|violet|purple|pink|rose|orange|lime)-\d/,
      );
      expect(code, rel).not.toMatch(/shadow-(sm|md|lg|xl|2xl|inner)\b/);
    }
  });
});
