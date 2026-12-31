import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 57 S2 web-base-web — giao diện mẫu 3 (trắng, một xanh
 * #003087, nội dung trải hết màn hình, không gradient/thẻ nhiều
 * màu), chỉ src/components/** trừ Shell.tsx.
 *
 * Khuyết hiển thị thật đã sửa: Mau3States vòng 55 đã chuẩn hóa
 * trạng thái tải/lỗi thành hộp trắng trải hết chiều ngang, vạch
 * trái một xanh (đỏ chỉ cho lỗi thật), nhưng ba component
 * OrgsClient/SystemAppsClient/AppOrgAuthClient vẫn tự vẽ trạng
 * thái riêng lệch hẳn: đang tải chỉ là dòng chữ xám #4c6272 trần
 * (khó thấy, trang nhảy bố cục khi bảng hiện), hộp lỗi viền hồng
 * mỏng border-red-200 không vạch trái, hộp rỗng/thông báo/cũ
 * nền xám #f0f4f5 phủ cả khối. Nay đồng bộ
 * tại chỗ theo đúng hộp Mau3States, giữ nguyên chữ, data-testid,
 * ref/tiêu điểm, vai trò live (alert chỉ bọc câu chữ lỗi, nút
 * hành động ngoài vùng live) và đích chạm 44px của nút thử lại.
 *
 * Lưu ý globals.css gắn vạch trái currentColor cho mọi
 * [role='alert'] và p/div[role='status'] trong main: hộp tải/
 * thông báo đặt màu chữ #003087 để vạch đúng một xanh, chữ thật
 * trong span tối #212b32; vạch đó trên câu lỗi trong hộp được
 * gỡ bằng variant [&_[role=alert]]:!border-l-0 trên hộp ngoài
 * để không thành vạch đỏ thứ hai lồng nhau (câu lỗi giữ nguyên
 * văn <p role="alert"> như các vòng trước đã khóa).
 *
 * Residual trung thực: chưa kiểm trực tiếp trên trình duyệt
 * trong slice này — web-checker xác nhận máy tính và điện thoại
 * sau khi parent hợp nhất; panel chi tiết cơ sở/ứng dụng vẫn
 * khung xám nhạt #f0f4f5 như cũ (test vòng 20 khóa khung này,
 * ngoài phạm vi trạng thái của vòng này) và dòng "không tìm
 * thấy cơ sở" trong danh sách tích chọn vẫn nền xám của hàng
 * danh sách như cũ.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const strip = (src: string) =>
  src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n')
    .filter((line) => !line.trimStart().startsWith('//'))
    .join('\n');

const orgs = strip(read('src/components/OrgsClient.tsx'));
const apps = strip(read('src/components/SystemAppsClient.tsx'));
const auth = strip(read('src/components/AppOrgAuthClient.tsx'));
const all = [orgs, apps, auth];

const LOAD_BOX =
  'flex min-h-[96px] w-full min-w-0 max-w-none items-center gap-3 rounded-sm border border-[#d8dde0] border-l-4 border-l-[#003087] bg-white px-4 py-4 text-sm font-medium text-[#003087] shadow-none';
const ERROR_BOX =
  'w-full min-w-0 max-w-none rounded-sm border border-[#d8dde0] border-l-4 border-l-red-700 bg-white px-4 py-4 text-sm font-bold leading-relaxed text-red-800 shadow-none [overflow-wrap:anywhere] [&_[role=alert]]:!border-l-0 [&_[role=alert]]:!pl-0';
// Vòng 69 S2: hộp lỗi/tải OrgsClient/SystemAppsClient khai
// tường minh căn trái text-left như hộp trạng thái vòng 68;
// AppOrgAuthClient ngoài phạm vi vòng 69 nên giữ hộp cũ.
const LOAD_BOX_LEFT = LOAD_BOX.replace('px-4 py-4 text-sm', 'px-4 py-4 text-left text-sm');
const ERROR_BOX_LEFT = ERROR_BOX.replace('px-4 py-4 text-sm', 'px-4 py-4 text-left text-sm');

describe('vòng 57 S2 — trạng thái tải/lỗi ba component theo hộp mẫu 3', () => {
  it('đang tải là hộp trắng vạch trái một xanh, không còn dòng chữ xám trần', () => {
    expect(orgs).toContain(`data-testid="orgs-loading" role="status" aria-live="polite" className="${LOAD_BOX_LEFT} focus:outline-2`); // vòng 69 S2: căn trái tường minh
    expect(apps).toContain(`data-testid="apps-loading" role="status" aria-live="polite" className="${LOAD_BOX_LEFT} focus:outline-2`); // vòng 69 S2: căn trái tường minh
    expect(auth).toContain(`data-testid="app-org-auth-loading" role="status" aria-live="polite" className="${LOAD_BOX}"`);
    expect(auth).toContain(`data-testid="app-org-auth-orgs-loading" role="status" aria-live="polite" className="mt-3 ${LOAD_BOX}"`);
    for (const src of all) {
      expect(src).not.toContain('className="text-sm font-medium text-[#4c6272]">');
      expect(src).not.toContain('className="mt-3 text-sm font-medium text-[#4c6272]">');
      // Chữ tải thật vẫn tối trên trắng, vòng quay chỉ trang trí.
      expect(src).toContain('className="his-crud-spinner shrink-0"');
      expect(src).toContain('break-words text-[#212b32] [overflow-wrap:anywhere]">Đang tải');
    }
    expect(orgs).toContain('>Đang tải dữ liệu…</span>');
    expect(apps).toContain('>Đang tải dữ liệu…</span>');
    expect(auth).toContain('>Đang tải danh sách ứng dụng…</span>');
    expect(auth).toContain('>Đang tải danh sách cơ sở…</span>');
  });

  it('hộp lỗi trắng vạch trái đỏ, câu lỗi gỡ vạch globals để không lồng hai vạch', () => {
    expect(orgs).toContain(`data-testid="orgs-error" className="${ERROR_BOX_LEFT}"`); // vòng 69 S2: căn trái tường minh
    expect(apps).toContain(`data-testid="apps-error" className="${ERROR_BOX_LEFT}"`); // vòng 69 S2: căn trái tường minh
    expect(auth).toContain(`data-testid="app-org-auth-error" className="${ERROR_BOX} focus:outline-none`);
    expect(auth).toContain(`data-testid="app-org-auth-error" className="mt-3 ${ERROR_BOX} font-medium focus:outline-none`);
    for (const src of all) {
      expect(src).toContain('<p role="alert">{error}</p>');
      expect(src).not.toContain('rounded border border-red-200 bg-white px-3 py-3');
      expect(src).not.toContain('rounded border border-red-200 bg-white px-3 py-2');
      // Nút thử lại giữ nguyên chữ, testid và đích chạm 44px,
      // nằm ngoài vùng live alert.
      expect(src).toContain('min-h-[44px] min-w-[44px]');
    }
    expect(orgs).toContain('data-testid="orgs-retry"');
    expect(apps).toContain('data-testid="apps-retry"');
    expect(auth).toContain('data-testid="app-org-auth-retry"');
    expect(auth).toContain('data-testid="app-org-auth-orgs-retry"');
  });

  it('hộp rỗng/thông báo/cũ bỏ nền xám phủ khối, về trắng vạch xanh', () => {
    expect(auth).toContain('data-testid="app-org-auth-empty" role="status" className="flex min-h-[72px] w-full min-w-0 max-w-none items-center rounded-sm border border-[#d8dde0] border-l-4 border-l-[#003087] bg-white px-4 py-4 text-left'); // vòng 68 S2: bỏ viền đứt
    expect(auth).toContain('data-testid="app-org-auth-stale" className="mt-3 w-full min-w-0 max-w-none rounded-sm border border-[#d8dde0] border-l-4 border-l-[#003087] bg-white px-4 py-4 text-sm font-medium leading-relaxed text-[#212b32] shadow-none [overflow-wrap:anywhere] [&_[role=alert]]:!border-l-0 [&_[role=alert]]:!pl-0"');
    expect(auth).toContain('<p role="alert">');
    expect(auth).toContain('data-testid="app-org-auth-notice" role="status" aria-live="polite" className="mt-3 flex min-h-[44px] w-full min-w-0 max-w-none items-center rounded-sm border border-[#d8dde0] border-l-4 border-l-[#003087] bg-white px-4 py-3 text-sm font-medium text-[#003087] shadow-none');
    expect(auth).not.toContain('bg-[#f0f4f5] px-3 py-3 text-sm font-medium');
    expect(auth).not.toContain('bg-[#f0f4f5] px-3 py-2 text-sm font-medium');
    // Lỗi chọn nhóm cũng thành hộp trắng (vạch trái đỏ do
    // globals.css currentColor gắn cho [role='alert']).
    expect(auth).toContain('className="mt-2 w-full min-w-0 max-w-none rounded-sm border border-[#d8dde0] bg-white px-4 py-3 text-sm font-semibold text-red-700 shadow-none [overflow-wrap:anywhere]"');
  });

  it('giữ nguyên mẫu 3: một xanh, không gradient, không màu lạ trong ba file', () => {
    for (const src of all) {
      expect(src).toContain('#003087');
      expect(src).not.toMatch(/gradient/i);
      expect(src).not.toMatch(/bg-(teal|emerald|amber|violet|purple|pink|orange|cyan|sky|indigo|lime|fuchsia|rose)-/);
      expect(src).not.toMatch(/shadow-(md|lg|xl)/);
    }
  });
});
